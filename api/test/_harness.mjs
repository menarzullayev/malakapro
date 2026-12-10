/**
 * E2E harness — real Nest serverni ephemeral portda seed DB'ning VAQTINCHALIK
 * nusxasi bilan ko'taradi (prod DB'ga tegilmaydi). e2e.test.mjs va
 * integrity-e2e.test.mjs shu moduldan foydalanadi.
 *
 * Har test fayli alohida jarayonda ishlaydi (`node --test`), shuning uchun
 * port/DB nomi pid'dan olinadi; fayllar bir-biriga xalaqit bermasligi uchun
 * har biri boshqa `portBase` beradi.
 */
import { spawn } from "node:child_process";
import { pathToFileURL } from "node:url";
import { createHmac } from "node:crypto";
import { copyFileSync, existsSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";
import { providerOf } from "../prisma/client-options.cjs";

const require = createRequire(import.meta.url);
const __dirname = dirname(fileURLToPath(import.meta.url));

export const apiDir = join(__dirname, "..");
export const SEED_DB = join(apiDir, "prisma", "e2e-seed.db");
export const BOT_TOKEN = "e2e-test-bot-token-1234567890";

/** V8 raw coverage of the e2e server processes (merged with the in-process coverage by api/test/support/api-coverage.mjs). */
export const E2E_V8_DIR = join(apiDir, "coverage", "v8-e2e");

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const jget = async (r) => ({ ok: r.ok, status: r.status, body: await r.json() });

/** Telegram initData'ni bot tokeni bilan imzolash (login uchun). */
export function craftInitData(user) {
  const p = new URLSearchParams();
  p.set("user", JSON.stringify(user));
  p.set("auth_date", String(Math.floor(Date.now() / 1000)));
  p.set("query_id", "AAE_E2E");
  const dcs = [...p.entries()]
    .map(([k, v]) => `${k}=${v}`)
    .sort()
    .join("\n");
  const secret = createHmac("sha256", "WebAppData").update(BOT_TOKEN).digest();
  p.set("hash", createHmac("sha256", secret).update(dcs).digest("hex"));
  return p.toString();
}

/** Serverni kutish — /health 200 qaytargunicha. */
async function waitReady(port, timeoutMs = 25000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      if ((await fetch(`http://127.0.0.1:${port}/health`)).ok) return true;
    } catch {
      /* hali ko'tarilmadi */
    }
    await sleep(300);
  }
  return false;
}

/** Seed DB va dist mavjudmi (yo'q bo'lsa test skip qilinadi). */
export function prerequisitesMissing() {
  if (!process.env.DATABASE_URL && !existsSync(SEED_DB)) {
    return "seed DB yo'q (prisma/e2e-seed.db, globalSetup)";
  }
  if (!existsSync(join(apiDir, "dist", "main.js"))) return "dist/main.js yo'q — avval `nest build`";
  return null;
}

/**
 * Serverni ko'taradi. Qaytaradi: { BASE, prisma, stop() }.
 * `stop()` — serverni o'ldiradi va temp DB fayllarini tozalaydi (finally'da chaqiring).
 */
export async function startApi({ portBase = 8000, tag = "e2e" } = {}) {
  const port = portBase + (process.pid % 900);
  // SQLite: a per-process copy of the seed. PostgreSQL / MySQL: the one reset test database (global-setup).
  const served = process.env.DATABASE_URL
    ? providerOf(process.env.DATABASE_URL).provider
    : "sqlite";
  const dbFile = `${tag}-${process.pid}.db`;
  const tmpDb = join(apiDir, "prisma", dbFile);
  if (served === "sqlite") copyFileSync(SEED_DB, tmpDb);
  const dbUrl = served === "sqlite" ? `file:./${dbFile}` : process.env.DATABASE_URL;

  // The server is a child process: its V8 coverage is written at exit, so it is stopped with SIGTERM first
  // (preload: exit-on-sigterm.mjs) and SIGKILL only if it does not exit in time.
  const proc = spawn(
    process.execPath,
    [
      "--import",
      pathToFileURL(join(apiDir, "test", "support", "exit-on-sigterm.mjs")).href,
      join(apiDir, "dist", "main.js"),
    ],
    {
      cwd: apiDir,
      env: {
        ...process.env,
        NODE_V8_COVERAGE: E2E_V8_DIR,
        PORT: String(port),
        DATABASE_URL: dbUrl,
        // the seed wrote its material files here (global-setup.mjs), not to api/storage
        STORAGE_ROOT: join(apiDir, "prisma", "e2e-storage"),
        BOT_TOKEN,
        // a closed local port (discard): the getMe probe fails fast and never reaches the internet
        TELEGRAM_API_BASE: "http://127.0.0.1:9",
        JWT_SECRET: "e2e-jwt-secret",
        JWT_ACCESS_TTL: "3600",
        JWT_REFRESH_TTL: "2592000",
        NODE_ENV: "test",
        BOT_MODE: "polling",
        CORS_ORIGINS: "",
        ROOT_TELEGRAM_IDS: "",
        // tests never ping Healthchecks, even when the CI environment has a key
        HC_PING_KEY: "",
        // no Telegram prompts from the e2e server: the psycho invitation is off (it needs a web app URL)
        WEBAPP_URL: "",
        PSYCHO_PROMPT_ENABLED: "0",
      },
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  let serverLog = "";
  proc.stdout.on("data", (d) => (serverLog += d));
  proc.stderr.on("data", (d) => (serverLog += d));

  const stop = async () => {
    if (proc.exitCode === null && proc.signalCode === null) {
      proc.kill("SIGTERM");
      const exited = await new Promise((resolveExit) => {
        const timer = setTimeout(() => resolveExit(false), 3000);
        proc.once("exit", () => {
          clearTimeout(timer);
          resolveExit(true);
        });
      });
      if (!exited) proc.kill("SIGKILL");
    }
    await sleep(200);
    if (served !== "sqlite") return;
    for (const f of [tmpDb, `${tmpDb}-journal`, `${tmpDb}-wal`, `${tmpDb}-shm`]) {
      try {
        if (existsSync(f)) rmSync(f);
      } catch {
        /* tozalash best-effort */
      }
    }
  };

  const ready = await waitReady(port);
  if (!ready) {
    await stop();
    throw new Error(`server ${port} portda ko'tarilmadi:\n${serverLog}`);
  }

  const { PrismaClient } = require("@prisma/client");
  const { prismaOptions } = require("../prisma/client-options.cjs");
  const prisma = new PrismaClient(prismaOptions(dbUrl));

  return {
    BASE: `http://127.0.0.1:${port}/api/v1`,
    prisma,
    serverLog: () => serverLog,
    stop: async () => {
      await prisma.$disconnect().catch(() => {});
      await stop();
    },
  };
}

/** Login → { access, refresh, H } (Authorization header tayyor). */
export async function login(BASE, user) {
  const res = await jget(
    await fetch(`${BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ initData: craftInitData(user) }),
    }),
  );
  if (res.status !== 201) throw new Error(`login: ${JSON.stringify(res.body)}`);
  const { accessToken, refreshToken } = res.body.data;
  return {
    access: accessToken,
    refresh: refreshToken,
    H: { Authorization: `Bearer ${accessToken}` },
  };
}
