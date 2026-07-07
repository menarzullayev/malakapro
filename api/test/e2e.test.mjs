/**
 * E2E harness [MP-099] — real Nest serverni ephemeral portda vaqtinchalik DB
 * nusxasi bilan ishga tushiradi va HTTP orqali kritik happy-path'ni tekshiradi:
 *   login (crafted initData) → tests list → start attempt → answer → finish →
 *   sertifikat (cert-eligible) + refresh token rotatsiyasi (reuse rad etiladi).
 *
 * Deterministik: to'g'ri variantlar temp DB'dan Prisma orqali o'qiladi
 * (server javobida `is_correct` oshkor QILINMAYDI — server-only scoring).
 *
 * Ishga tushirish `pnpm --filter @malakapro/api test` ichida — `dist/` build
 * mavjud bo'lishi kerak (test'dan oldin `nest build`).
 */
import { test } from "node:test";
import assert from "node:assert";
import { spawn } from "node:child_process";
import { createHmac } from "node:crypto";
import { copyFileSync, existsSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const __dirname = dirname(fileURLToPath(import.meta.url));
const apiDir = join(__dirname, "..");

const SEED_DB = join(apiDir, "prisma", "malakapro.db");
const TMP_DB = join(apiDir, "prisma", `e2e-${process.pid}.db`);
const PORT = 8000 + (process.pid % 900); // ephemeral, prod 8010/8011'dan uzoq
const BASE = `http://127.0.0.1:${PORT}/api/v1`;
const BOT_TOKEN = "e2e-test-bot-token-1234567890";

function craftInitData(user) {
  const p = new URLSearchParams();
  p.set("user", JSON.stringify(user));
  p.set("auth_date", String(Math.floor(Date.now() / 1000)));
  p.set("query_id", "AAE_E2E");
  const dcs = [...p.entries()].map(([k, v]) => `${k}=${v}`).sort().join("\n");
  const secret = createHmac("sha256", "WebAppData").update(BOT_TOKEN).digest();
  p.set("hash", createHmac("sha256", secret).update(dcs).digest("hex"));
  return p.toString();
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const jget = async (r) => ({ ok: r.ok, status: r.status, body: await r.json() });

async function waitReady(timeoutMs = 25000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/health`);
      if (r.ok) return true;
    } catch {
      /* hali ko'tarilmadi */
    }
    await sleep(300);
  }
  return false;
}

test("E2E: login → tests → attempt → answer → finish → cert + refresh rotation", async (t) => {
  if (!existsSync(SEED_DB)) {
    t.skip("seed DB yo'q (prisma/malakapro.db) — E2E o'tkazib yuborildi");
    return;
  }
  if (!existsSync(join(apiDir, "dist", "main.js"))) {
    t.skip("dist/main.js yo'q — avval `nest build` kerak");
    return;
  }

  // 1) Vaqtinchalik DB nusxasi (prod DB'ga tegilmaydi).
  copyFileSync(SEED_DB, TMP_DB);

  const env = {
    ...process.env,
    PORT: String(PORT),
    DATABASE_URL: `file:./e2e-${process.pid}.db`,
    BOT_TOKEN,
    JWT_SECRET: "e2e-jwt-secret",
    JWT_ACCESS_TTL: "3600",
    JWT_REFRESH_TTL: "2592000",
    NODE_ENV: "test",
    BOT_MODE: "polling",
    CORS_ORIGINS: "",
    ROOT_TELEGRAM_IDS: "",
  };

  const proc = spawn(process.execPath, [join(apiDir, "dist", "main.js")], {
    cwd: apiDir,
    env,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let serverLog = "";
  proc.stdout.on("data", (d) => (serverLog += d));
  proc.stderr.on("data", (d) => (serverLog += d));

  const require2 = require;
  let prisma;
  try {
    const ready = await waitReady();
    assert.ok(ready, `server ${PORT} portda ko'tarilmadi:\n${serverLog}`);

    // Prisma bilan temp DB'dan to'g'ri variantlarni o'qiymiz (deterministik).
    const { PrismaClient } = require2("@prisma/client");
    prisma = new PrismaClient({ datasources: { db: { url: `file:${TMP_DB}` } } });

    // 2) Login (crafted initData).
    const login = await jget(
      await fetch(`${BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ initData: craftInitData({ id: 999000111, first_name: "E2E", language_code: "uz" }) }),
      }),
    );
    assert.equal(login.status, 201, `login status: ${JSON.stringify(login.body)}`);
    const access = login.body.data.accessToken;
    const refresh1 = login.body.data.refreshToken;
    assert.ok(access && refresh1, "access/refresh token berilmadi");
    const H = { Authorization: `Bearer ${access}` };

    // 3) Testlar ro'yxati.
    const list = await jget(await fetch(`${BASE}/tests?lang=uz`, { headers: H }));
    assert.equal(list.status, 200);
    assert.ok(list.body.data.length > 0, "seed'da test yo'q");

    // To'g'ri variantli, savoli bor testni tanlaymiz.
    const dbTests = await prisma.test.findMany({
      where: { isDeleted: false },
      include: { questions: { where: { isDeleted: false }, include: { options: { where: { isDeleted: false } } } } },
    });
    const chosen = dbTests.find((x) => x.questions.length > 0 && x.questions.every((q) => q.options.some((o) => o.isCorrect)));
    assert.ok(chosen, "to'g'ri variantli test topilmadi");
    const correctByQ = new Map(
      chosen.questions.map((q) => [q.id, q.options.find((o) => o.isCorrect).id]),
    );

    // 4) Urinish boshlash.
    const start = await jget(
      await fetch(`${BASE}/attempts/start`, {
        method: "POST",
        headers: { ...H, "Content-Type": "application/json" },
        body: JSON.stringify({ testId: chosen.id, lang: "uz" }),
      }),
    );
    assert.equal(start.status, 201, `start: ${JSON.stringify(start.body)}`);
    const attemptId = start.body.data.attemptId;
    // Detalda is_correct sizmasligini tasdiqlaymiz.
    assert.ok(!/is_?correct/i.test(JSON.stringify(start.body)), "is_correct LEAK (xato!)");

    // 5) Har savolga TO'G'RI javob (100% → cert-eligible).
    for (const q of start.body.data.questions) {
      const optionId = correctByQ.get(q.id);
      const a = await jget(
        await fetch(`${BASE}/attempts/${attemptId}/answer`, {
          method: "POST",
          headers: { ...H, "Content-Type": "application/json" },
          body: JSON.stringify({ questionId: q.id, optionId }),
        }),
      );
      assert.equal(a.status, 201);
      assert.equal(a.body.data.isCorrect, true, "to'g'ri variant xato deb baholandi");
    }

    // 6) Yakunlash → 100%.
    const fin = await jget(await fetch(`${BASE}/attempts/${attemptId}/finish`, { method: "POST", headers: H }));
    assert.equal(fin.status, 201);
    assert.equal(fin.body.data.percentage, 100, `kutilgan 100%, keldi ${fin.body.data.percentage}%`);
    assert.equal(fin.body.data.status, "completed");

    // 7) Cert-eligible: o'tgan urinishga sertifikat beriladi.
    const cert = await jget(
      await fetch(`${BASE}/certificates`, {
        method: "POST",
        headers: { ...H, "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId }),
      }),
    );
    assert.equal(cert.status, 201, `cert: ${JSON.stringify(cert.body)}`);
    assert.ok(cert.body.data.code?.startsWith("MP-"), "sertifikat kodi noto'g'ri");

    // 8) Refresh token rotatsiyasi [MP-088]: yangi token beriladi, eskisi bekor.
    const ref1 = await jget(
      await fetch(`${BASE}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: refresh1 }),
      }),
    );
    assert.equal(ref1.status, 201, `refresh#1: ${JSON.stringify(ref1.body)}`);
    const refresh2 = ref1.body.data.refreshToken;
    assert.notEqual(refresh2, refresh1, "refresh rotatsiya qilinmadi (bir xil token)");

    // Eski refreshni QAYTA ishlatish → RAD (reuse detection).
    const reuse = await jget(
      await fetch(`${BASE}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: refresh1 }),
      }),
    );
    assert.equal(reuse.status, 401, `eski refresh qayta ishlatildi (kutilgan 401): ${JSON.stringify(reuse.body)}`);
  } finally {
    if (prisma) await prisma.$disconnect().catch(() => {});
    proc.kill("SIGKILL");
    await sleep(200);
    for (const f of [TMP_DB, `${TMP_DB}-journal`, `${TMP_DB}-wal`, `${TMP_DB}-shm`]) {
      try {
        if (existsSync(f)) rmSync(f);
      } catch {
        /* tozalash best-effort */
      }
    }
  }
});
