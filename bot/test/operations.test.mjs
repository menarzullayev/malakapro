/**
 * Bot operations (infrastructure/operations.ts): the getMe loop, readiness, the Healthchecks ping and the ops
 * server, with fake fetch and fake getMe. No network.
 *  - no HC_PING_KEY: no hc-ping request at all; readiness follows getMe
 *  - key set: /start at once, then a plain ping while ready, /fail when not, never a plain ping when not ready
 *  - a quiet bot (no traffic for 10 min) still pings normally, because the getMe loop keeps readiness fresh
 *  - a failing getMe is logged by name only; the URL and the key never reach a log
 */
import { afterEach, beforeEach, describe, test, vi } from "vitest";
import assert from "node:assert";
import { startOperations } from "../src/infrastructure/operations.ts";
import { resetTelegramHealth } from "../src/infrastructure/telegram-health.ts";

const KEY = "PINGKEYVALUE";
const BASE = `https://hc-ping.com/${KEY}/malakapro-bot`;
const MIN = 60_000;

beforeEach(() => {
  resetTelegramHealth();
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** A fake fetch that records every URL it was asked to ping. */
function fakeFetch() {
  const urls = [];
  const fn = async (url) => {
    urls.push(url);
    return { ok: true };
  };
  return { urls, fn };
}

const okGetMe = async () => ({ id: 1 });
const failGetMe = async () => {
  throw new Error("network down");
};

describe("readiness follows getMe", () => {
  test("no key: nothing is sent to Healthchecks, and getMe alone makes the bot ready", async () => {
    const { urls, fn } = fakeFetch();
    const ops = startOperations({ env: {}, getMe: okGetMe, fetchFn: fn });
    assert.strictEqual(ops.ready(), false, "not ready before the first getMe answers");
    await vi.advanceTimersByTimeAsync(0);
    assert.strictEqual(ops.ready(), true);
    assert.deepStrictEqual(urls, []);
    ops.stop();
  });

  test("a failing getMe keeps the bot not ready, and nothing is logged but the error name", async () => {
    const warnings = [];
    vi.spyOn(console, "warn").mockImplementation((...args) => warnings.push(args));
    const ops = startOperations({ env: {}, getMe: failGetMe });
    await vi.advanceTimersByTimeAsync(0);
    assert.strictEqual(ops.ready(), false);
    assert.strictEqual(warnings.length, 1);
    assert.deepStrictEqual(warnings[0][1], { err: "Error" });
    assert.doesNotMatch(JSON.stringify(warnings), /network down|PINGKEY/);
    ops.stop();
  });
});

describe("Healthchecks ping", () => {
  test("with a key: /start at once, then a plain ping every minute while ready", async () => {
    const { urls, fn } = fakeFetch();
    const ops = startOperations({ env: { HC_PING_KEY: KEY }, getMe: okGetMe, fetchFn: fn });
    await vi.advanceTimersByTimeAsync(0);
    assert.strictEqual(urls[0], `${BASE}/start?create=1`);
    await vi.advanceTimersByTimeAsync(MIN);
    assert.strictEqual(urls[1], `${BASE}?create=1`);
    ops.stop();
  });

  test("unhealthy: /fail, and never a plain ping", async () => {
    const { urls, fn } = fakeFetch();
    const ops = startOperations({ env: { HC_PING_KEY: KEY }, getMe: failGetMe, fetchFn: fn });
    await vi.advanceTimersByTimeAsync(2 * MIN);
    const after = urls.slice(1);
    assert.ok(after.length >= 2);
    for (const url of after) assert.strictEqual(url, `${BASE}/fail?create=1`);
    ops.stop();
  });

  test("a quiet bot (no traffic for 10 minutes) still sends normal pings", async () => {
    const { urls, fn } = fakeFetch();
    let calls = 0;
    const quietGetMe = async () => {
      calls += 1;
      return { id: 1 };
    };
    const ops = startOperations({ env: { HC_PING_KEY: KEY }, getMe: quietGetMe, fetchFn: fn });
    await vi.advanceTimersByTimeAsync(10 * MIN);
    assert.ok(calls >= 10, "the getMe loop ran every minute");
    const plain = urls.filter((u) => u === `${BASE}?create=1`);
    assert.ok(plain.length >= 9, `expected normal pings, got ${plain.length}`);
    assert.ok(urls.every((u) => !u.includes("/fail")));
    ops.stop();
  });

  test("a failed ping is logged by slug and signal only, the key never appears", async () => {
    const warnings = [];
    vi.spyOn(console, "warn").mockImplementation((...args) => warnings.push(args));
    const brokenFetch = async () => {
      throw new TypeError("fetch failed");
    };
    const ops = startOperations({
      env: { HC_PING_KEY: KEY },
      getMe: okGetMe,
      fetchFn: brokenFetch,
    });
    await vi.advanceTimersByTimeAsync(0);
    const pingWarnings = warnings.filter((w) => w[0] === "healthchecks_ping_failed");
    assert.ok(pingWarnings.length >= 1);
    assert.deepStrictEqual(pingWarnings[0][1], {
      slug: "malakapro-bot",
      signal: "start",
      err: "TypeError",
    });
    assert.doesNotMatch(JSON.stringify(warnings), new RegExp(KEY));
    ops.stop();
  });

  test("stop() halts both the getMe loop and the pings", async () => {
    const { urls, fn } = fakeFetch();
    let calls = 0;
    const ops = startOperations({
      env: { HC_PING_KEY: KEY },
      getMe: async () => {
        calls += 1;
        return { id: 1 };
      },
      fetchFn: fn,
    });
    ops.stop();
    const before = [calls, urls.length];
    await vi.advanceTimersByTimeAsync(5 * MIN);
    assert.deepStrictEqual([calls, urls.length], before);
  });
});

describe("ops port", () => {
  test("a busy BOT_OPS_PORT is logged and the bot goes on: readiness still works", async () => {
    vi.useRealTimers(); // the port callbacks need real timers
    const { createServer } = await import("node:http");
    const busy = createServer();
    await new Promise((resolve) => busy.listen(0, "127.0.0.1", resolve));
    const port = busy.address().port;
    const errors = [];
    vi.spyOn(console, "error").mockImplementation((...args) => errors.push(args));
    try {
      const ops = startOperations({ env: { BOT_OPS_PORT: String(port) }, getMe: okGetMe });
      await new Promise((r) => setTimeout(r, 100));
      assert.strictEqual(ops.ready(), true, "the bot is ready although the ops port is busy");
      assert.ok(
        errors.some((e) => e[0] === "[malakapro-bot] ops_failed" && e[1].code === "EADDRINUSE"),
      );
      ops.stop();
    } finally {
      await new Promise((resolve) => busy.close(resolve));
    }
  });
});
