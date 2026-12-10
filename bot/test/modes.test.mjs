/**
 * Both run modes (polling.ts runUpdates, operations.ts). Polling: this process calls start() and retries.
 * Webhook: start() is never called here; readiness still means "a getMe answered in the last 5 minutes",
 * because this process has no other Telegram traffic and no database.
 */
import { afterEach, beforeEach, describe, test, vi } from "vitest";
import assert from "node:assert";
import { runUpdates } from "../src/infrastructure/polling.ts";
import { startOperations } from "../src/infrastructure/operations.ts";
import { resetTelegramHealth } from "../src/infrastructure/telegram-health.ts";

beforeEach(() => {
  resetTelegramHealth();
  vi.useFakeTimers();
  vi.spyOn(console, "log").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function countingPoller() {
  const poller = {
    starts: 0,
    start: async ({ onStart }) => {
      poller.starts += 1;
      onStart();
    },
  };
  return poller;
}

describe("polling mode", () => {
  test("polling: start() is called once and the process polls", async () => {
    const p = countingPoller();
    await runUpdates(p, "polling");
    assert.strictEqual(p.starts, 1);
  });
});

describe("webhook mode", () => {
  test("webhook: start() is never called, and nothing is logged as polling", async () => {
    const p = countingPoller();
    await runUpdates(p, "webhook");
    assert.strictEqual(p.starts, 0);
    assert.ok(console.log.mock.calls.some((c) => String(c[0]).includes("webhook")));
  });

  test("webhook: readiness is Telegram only (getMe), no database is needed", async () => {
    const p = countingPoller();
    await runUpdates(p, "webhook");
    let getMeCalls = 0;
    const ops = startOperations({
      env: {},
      getMe: async () => {
        getMeCalls += 1;
        return { id: 1 };
      },
    });
    assert.strictEqual(ops.ready(), false, "not ready before the first getMe answers");
    await vi.advanceTimersByTimeAsync(0);
    assert.strictEqual(ops.ready(), true);
    await vi.advanceTimersByTimeAsync(4 * 60_000);
    assert.strictEqual(ops.ready(), true, "still fresh: getMe runs every minute");
    ops.stop();
    assert.ok(getMeCalls >= 4);
  });

  test("webhook: when getMe stops answering, readiness drops after 5 minutes", async () => {
    let up = true;
    const ops = startOperations({
      env: {},
      getMe: async () => {
        if (!up) throw new Error("down");
        return { id: 1 };
      },
    });
    await vi.advanceTimersByTimeAsync(0);
    assert.strictEqual(ops.ready(), true);
    up = false;
    await vi.advanceTimersByTimeAsync(6 * 60_000);
    assert.strictEqual(ops.ready(), false);
    ops.stop();
  });
});
