/**
 * Polling retry (infrastructure/polling.ts) and the heartbeat file (infrastructure/heartbeat.ts).
 * Retry: 409 and network errors retry, any other error stops at once, and the 24th failure is final.
 * Heartbeat: the file is created when missing, its mtime moves, and a missing folder is not an error.
 */
import { afterEach, beforeEach, describe, test, vi } from "vitest";
import assert from "node:assert";
import { mkdtempSync, rmSync, statSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startWithRetry } from "../src/infrastructure/polling.ts";
import { beat } from "../src/infrastructure/heartbeat.ts";

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  vi.spyOn(console, "log").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** A poller whose start() fails with each error in order, then resolves. */
function poller(errors) {
  let calls = 0;
  return {
    get calls() {
      return calls;
    },
    start: async ({ onStart }) => {
      calls += 1;
      if (calls <= errors.length) throw errors[calls - 1];
      onStart();
    },
  };
}

describe("startWithRetry", () => {
  test("a 409 conflict is retried after 5 s until polling starts", async () => {
    const p = poller([{ error_code: 409 }, { error_code: 409 }]);
    const done = startWithRetry(p);
    await vi.advanceTimersByTimeAsync(10_000);
    await done;
    assert.strictEqual(p.calls, 3);
  });

  test("a network error (no error_code) is retried too", async () => {
    const p = poller([new Error("ECONNRESET")]);
    const done = startWithRetry(p);
    await vi.advanceTimersByTimeAsync(5_000);
    await done;
    assert.strictEqual(p.calls, 2);
  });

  test("a fatal Telegram error (for example 401) is thrown at once, without retry", async () => {
    const p = poller([{ error_code: 401 }]);
    await assert.rejects(startWithRetry(p), { error_code: 401 });
    assert.strictEqual(p.calls, 1);
  });

  test("after 24 failed tries the last error is thrown", async () => {
    const errors = Array.from({ length: 30 }, () => ({ error_code: 409 }));
    const p = poller(errors);
    const done = startWithRetry(p);
    const outcome = assert.rejects(done, { error_code: 409 });
    await vi.advanceTimersByTimeAsync(24 * 5_000 + 1_000);
    await outcome;
    assert.strictEqual(p.calls, 24);
  });
});

describe("heartbeat file", () => {
  let dir;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "bot-hb-"));
  });
  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  test("creates the file when it is missing and moves its mtime forward", async () => {
    const file = join(dir, "bot.heartbeat");
    vi.useRealTimers();
    beat(file);
    assert.ok(existsSync(file));
    const first = statSync(file).mtimeMs;
    await new Promise((r) => setTimeout(r, 1100));
    beat(file);
    assert.ok(statSync(file).mtimeMs > first);
  });

  test("a missing folder is not an error: the call returns and nothing is created", () => {
    const file = join(dir, "no-such-folder", "bot.heartbeat");
    beat(file);
    assert.strictEqual(existsSync(file), false);
  });
});
