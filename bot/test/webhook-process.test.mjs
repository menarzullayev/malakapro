/**
 * A real child process in webhook mode, with no ops port and no Healthchecks key. Telegram is a local stub.
 * The process must stay alive: its getMe loop keeps it running, nothing polls. Built with tsc into a temp
 * folder that mirrors the bot layout, so the locale path resolves as it does in production.
 */
import { afterAll, beforeAll, describe, test } from "vitest";
import assert from "node:assert";
import { execFileSync, spawn } from "node:child_process";
import { cpSync, mkdtempSync, rmSync, mkdirSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const BOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ROOT = resolve(BOT, "..");
const TOKEN = ["123456", "AAbbCCddEEffGGhhIIjjKKllMMnnOOppQQ"].join(":");
const BOT_INFO = {
  id: 123456,
  is_bot: true,
  first_name: "t",
  username: "t",
  can_join_groups: false,
  can_read_all_group_messages: false,
  supports_inline_queries: false,
  can_connect_to_business: false,
  has_main_web_app: false,
};

let tmp;
let stub;
let getMeCalls = 0;
let apiBase;

beforeAll(async () => {
  tmp = mkdtempSync(join(tmpdir(), "bot-webhook-"));
  execFileSync(
    process.execPath,
    [
      join(ROOT, "node_modules", "typescript", "bin", "tsc"),
      "-p",
      join(BOT, "tsconfig.json"),
      "--outDir",
      join(tmp, "bot", "dist"),
    ],
    { stdio: "pipe" },
  );
  mkdirSync(join(tmp, "bot", "src"), { recursive: true });
  cpSync(join(BOT, "src", "i18n"), join(tmp, "bot", "src", "i18n"), { recursive: true });
  stub = createServer((req, res) => {
    if (req.url?.endsWith("/getMe")) getMeCalls += 1;
    const result = req.url?.endsWith("/getMe") ? BOT_INFO : true;
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, result }));
  });
  await new Promise((r) => stub.listen(0, "127.0.0.1", r));
  apiBase = `http://127.0.0.1:${stub.address().port}`;
}, 120_000);

afterAll(async () => {
  await new Promise((r) => stub?.close(r));
  rmSync(tmp, { recursive: true, force: true });
});

describe("webhook mode, real process", () => {
  test("stays alive after start, calls getMe, and does not poll", async () => {
    const child = spawn(process.execPath, [join(tmp, "bot", "dist", "index.js")], {
      env: {
        PATH: process.env.PATH,
        SystemRoot: process.env.SystemRoot,
        NODE_PATH: [join(BOT, "node_modules"), join(ROOT, "node_modules")].join(
          process.platform === "win32" ? ";" : ":",
        ),
        BOT_TOKEN: TOKEN,
        TELEGRAM_API_BASE: apiBase,
        BOT_MODE: "webhook",
        WEBAPP_URL: "https://app.test/",
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let out = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (out += d));
    try {
      // Wait for the first getMe (a start-up under load can take longer than a fixed sleep), then keep
      // watching: the process must still be alive a little later, with no exit and no polling.
      const deadline = Date.now() + 30_000;
      while (getMeCalls < 1 && child.exitCode === null && Date.now() < deadline) {
        await new Promise((r) => setTimeout(r, 100));
      }
      assert.strictEqual(child.exitCode, null, `process ended early:\n${out}`);
      assert.ok(getMeCalls >= 1, "getMe was called");
      await new Promise((r) => setTimeout(r, 2000));
      assert.strictEqual(child.exitCode, null, `process ended after start:\n${out}`);
      assert.strictEqual(child.signalCode, null);
      assert.match(out, /webhook rejimi/);
      assert.doesNotMatch(out, /polling ishga tushdi/);
    } finally {
      child.kill("SIGKILL");
    }
  }, 60_000);
});
