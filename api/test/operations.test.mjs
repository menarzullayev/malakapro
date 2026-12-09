/**
 * Operations wiring (operations.ts) with fake fetch, fake DB and fake ops server; no network.
 *  - token + key: getMe runs at once, /start is sent at once
 *  - token, no key: no hc-ping.com request at all; ready depends on the probe
 *  - no token: exactly one warning, readiness is DB only
 *  - OPS_PORT unset: no ops server; set: started on that port, closed by stop()
 *  - stop() halts the probe
 */
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import assert from "node:assert";
import { startOperations } from "../src/shared/infrastructure/operations.ts";

const okDb = { $queryRaw: async () => [{}] };
const downDb = {
  $queryRaw: async () => {
    throw new Error("db down");
  },
};
const MIN = 60_000;
let prevBase;

beforeEach(() => {
  prevBase = process.env.TELEGRAM_API_BASE;
  process.env.TELEGRAM_API_BASE = "http://fake.test";
});
afterEach(() => {
  if (prevBase === undefined) delete process.env.TELEGRAM_API_BASE;
  else process.env.TELEGRAM_API_BASE = prevBase;
  vi.restoreAllMocks();
  vi.useRealTimers();
});

function recorder(ok = true) {
  const urls = [];
  const fetchFn = async (u) => {
    urls.push(u);
    return { ok };
  };
  return { urls, fetchFn };
}

test("token + key: getMe and /start run at once", async () => {
  const rec = recorder();
  const ops = await startOperations({
    env: { BOT_TOKEN: "TOK", HC_PING_KEY: "K" },
    db: okDb,
    fetchFn: rec.fetchFn,
  });
  assert.ok(rec.urls.includes("http://fake.test/botTOK/getMe"));
  assert.ok(rec.urls.includes("https://hc-ping.com/K/malakapro-api/start?create=1"));
  assert.equal(await ops.ready(), true);
  ops.stop();
});

test("token without key: no hc-ping.com request, readiness follows the probe", async () => {
  const rec = recorder();
  const ops = await startOperations({ env: { BOT_TOKEN: "TOK" }, db: okDb, fetchFn: rec.fetchFn });
  assert.ok(rec.urls.includes("http://fake.test/botTOK/getMe"));
  assert.ok(!rec.urls.some((u) => u.includes("hc-ping")), "no heartbeat request without a key");
  assert.equal(await ops.ready(), true);
  ops.stop();
});

test("token set, getMe fails: not ready", async () => {
  // the saved getMe time is process-wide: move the clock past the 5 min window so an earlier success is stale
  vi.useFakeTimers();
  vi.setSystemTime(Date.now() + 10 * MIN);
  const rec = recorder(false);
  const ops = await startOperations({ env: { BOT_TOKEN: "TOK" }, db: okDb, fetchFn: rec.fetchFn });
  assert.equal(await ops.ready(), false);
  ops.stop();
});

test("no token: one warning, readiness is DB only", async () => {
  const lines = [];
  vi.spyOn(console, "warn").mockImplementation((line) => lines.push(String(line)));
  const rec = recorder();
  const ops = await startOperations({ env: {}, db: okDb, fetchFn: rec.fetchFn });
  assert.equal(rec.urls.length, 0, "no getMe and no heartbeat without a token and a key");
  assert.equal(lines.filter((l) => l.includes("bot_token_missing")).length, 1);
  assert.equal(await ops.ready(), true, "DB answers, Telegram is not required");
  const down = await startOperations({ env: {}, db: downDb, fetchFn: rec.fetchFn });
  assert.equal(await down.ready(), false, "DB down means not ready");
  ops.stop();
  down.stop();
});

test("OPS_PORT unset: no ops server; set: started on that port and closed by stop()", async () => {
  const startOps = vi.fn(async () => ({ close: vi.fn() }));
  await startOperations({ env: {}, db: okDb, fetchFn: recorder().fetchFn, startOps });
  assert.equal(startOps.mock.calls.length, 0);

  const close = vi.fn();
  const started = vi.fn(async () => ({ close }));
  const ops = await startOperations({
    env: { OPS_PORT: "9999", BOT_TOKEN: "TOK" },
    db: okDb,
    fetchFn: recorder().fetchFn,
    startOps: started,
  });
  assert.equal(started.mock.calls[0][0].port, 9999);
  ops.stop();
  assert.equal(close.mock.calls.length, 1);
});

test("stop() halts the probe", async () => {
  vi.useFakeTimers();
  const rec = recorder();
  const ops = await startOperations({ env: { BOT_TOKEN: "TOK" }, db: okDb, fetchFn: rec.fetchFn });
  await vi.advanceTimersByTimeAsync(2 * MIN);
  ops.stop();
  const seen = rec.urls.length;
  await vi.advanceTimersByTimeAsync(3 * MIN);
  expect(rec.urls.length).toBe(seen);
});
