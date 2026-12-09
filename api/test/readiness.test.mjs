/**
 * /ready (0008.22) and the Telegram probe. Ready is the same function for /ready and the ping.
 *  - no key and no token: /ready answers from the DB alone (200 when the DB answers, 503 when not)
 *  - token set, getMe failing after a success: ready for 5 min, then 503
 */
import { afterEach, test, vi } from "vitest";
import assert from "node:assert";
import { request } from "node:http";
import { startOpsServer } from "../src/shared/infrastructure/ops/ops-server.ts";
import { isApiReady } from "../src/shared/infrastructure/readiness.ts";
import { startTelegramProbe, telegramFresh } from "../src/shared/infrastructure/telegram-health.ts";

const MIN = 60_000;
const okDb = { $queryRaw: async () => [{ "?column?": 1 }] };
const downDb = {
  $queryRaw: async () => {
    throw new Error("db down");
  },
};

afterEach(() => vi.useRealTimers());

function getStatus(port, path) {
  return new Promise((resolve, reject) => {
    const req = request({ host: "127.0.0.1", port, path, method: "GET" }, (res) => {
      res.resume();
      resolve(res.statusCode);
    });
    req.on("error", reject);
    req.end();
  });
}

async function readyStatus(db, telegramOn) {
  const server = await startOpsServer({
    port: 0,
    version: "test",
    ready: () => isApiReady(db, telegramOn),
  });
  const { port } = server.address();
  try {
    return await getStatus(port, "/ready");
  } finally {
    server.close();
  }
}

test("no key and no token: /ready is 200 when the DB answers, 503 when it does not", async () => {
  assert.equal(await readyStatus(okDb, false), 200);
  assert.equal(await readyStatus(downDb, false), 503);
});

test("token set, getMe fails after a success: ready for 5 min, then 503", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-10T00:00:00Z"));
  let healthy = true;
  const stop = startTelegramProbe("TOKEN", {
    intervalMs: MIN,
    fetchFn: async () => ({ ok: healthy }),
  });
  await vi.advanceTimersByTimeAsync(MIN); // t=1 min: last good getMe at 1 min
  healthy = false;
  await vi.advanceTimersByTimeAsync(4 * MIN); // t=5 min: 4 min old, still fresh
  assert.equal(telegramFresh(), true);
  assert.equal(await isApiReady(okDb, true), true);
  await vi.advanceTimersByTimeAsync(2 * MIN); // t=7 min: 6 min old, stale
  assert.equal(telegramFresh(), false);
  assert.equal(await isApiReady(okDb, true), false);
  stop();
});
