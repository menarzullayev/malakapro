/**
 * Healthchecks ping (0008.11c). Sends nothing without HC_PING_KEY; otherwise /start, then a plain ping when
 * ready and /fail when not. The Telegram probe is independent (see readiness.test.mjs).
 */
import { afterEach, expect, test, vi } from "vitest";
import assert from "node:assert";
import { startHealthchecks } from "../src/shared/infrastructure/healthchecks/healthchecks.ts";
import { startTelegramProbe } from "../src/shared/infrastructure/telegram-health.ts";
import { isApiReady } from "../src/shared/infrastructure/readiness.ts";

const BASE = "https://hc-ping.com/K/malakapro-api";
const PLAIN = `${BASE}?create=1`;
const FAIL = `${BASE}/fail?create=1`;
const MIN = 60_000;
const okDb = { $queryRaw: async () => [{ "?column?": 1 }] };
const downDb = {
  $queryRaw: async () => {
    throw new Error("db down");
  },
};

afterEach(() => vi.useRealTimers());

test("no key: zero requests to hc-ping.com over 10 min, and no stop function", async () => {
  vi.useFakeTimers();
  let hcCalls = 0;
  const stop = startHealthchecks({
    key: undefined,
    slug: "malakapro-api",
    ready: async () => true,
    intervalMs: MIN,
    fetchFn: async () => {
      hcCalls += 1;
      return { ok: true };
    },
  });
  await vi.advanceTimersByTimeAsync(10 * MIN);
  expect(stop).toBeUndefined();
  expect(hcCalls).toBe(0);
});

test("10 min with no traffic, telegram and DB both fine: plain pings only", async () => {
  vi.useFakeTimers();
  const stopProbe = startTelegramProbe("TOKEN", {
    intervalMs: MIN,
    fetchFn: async () => ({ ok: true }),
  });
  const pings = [];
  const stop = startHealthchecks({
    key: "K",
    slug: "malakapro-api",
    ready: () => isApiReady(okDb, true),
    intervalMs: MIN,
    fetchFn: async (u) => {
      pings.push(u);
      return { ok: true };
    },
  });
  await vi.advanceTimersByTimeAsync(10 * MIN);
  stop();
  stopProbe();
  assert.equal(pings[0], `${BASE}/start?create=1`);
  const ticks = pings.slice(1);
  assert.ok(ticks.length >= 9, `expected about 10 ticks, got ${ticks.length}`);
  assert.ok(
    ticks.every((u) => u === PLAIN),
    "every tick is a plain ping",
  );
});

test("DB down: /fail on every tick", async () => {
  vi.useFakeTimers();
  const pings = [];
  const stop = startHealthchecks({
    key: "K",
    slug: "malakapro-api",
    ready: () => isApiReady(downDb, false),
    intervalMs: MIN,
    fetchFn: async (u) => {
      pings.push(u);
      return { ok: true };
    },
  });
  await vi.advanceTimersByTimeAsync(3 * MIN);
  stop();
  const ticks = pings.slice(1);
  assert.ok(ticks.length >= 2);
  assert.ok(ticks.every((u) => u === FAIL));
});

test("readiness check throws: /fail, not a plain ping", async () => {
  vi.useFakeTimers();
  const pings = [];
  const stop = startHealthchecks({
    key: "K",
    slug: "malakapro-api",
    ready: async () => {
      throw new Error("boom");
    },
    intervalMs: MIN,
    fetchFn: async (u) => {
      pings.push(u);
      return { ok: true };
    },
  });
  await vi.advanceTimersByTimeAsync(3 * MIN);
  stop();
  assert.ok(pings.slice(1).every((u) => u === FAIL));
});

test("a failing ping never throws; stop() halts further pings", async () => {
  vi.useFakeTimers();
  let n = 0;
  const stop = startHealthchecks({
    key: "K",
    slug: "malakapro-api",
    ready: async () => true,
    intervalMs: MIN,
    fetchFn: async () => {
      n += 1;
      throw new Error("network");
    },
  });
  await vi.advanceTimersByTimeAsync(3 * MIN);
  stop();
  const seen = n;
  await vi.advanceTimersByTimeAsync(3 * MIN);
  assert.ok(seen >= 2, "pings were attempted despite errors");
  assert.equal(n, seen, "no pings after stop()");
});

test("ping error logs only slug, signal and error type; no key, no log line", async () => {
  vi.useFakeTimers();
  const lines = [];
  const spy = vi.spyOn(console, "warn").mockImplementation((line) => lines.push(String(line)));
  const stop = startHealthchecks({
    key: "SECRETKEY",
    slug: "malakapro-api",
    ready: async () => true,
    intervalMs: MIN,
    fetchFn: async (u) => {
      throw new TypeError(`fetch failed for ${u}`);
    },
  });
  await vi.advanceTimersByTimeAsync(MIN);
  stop();
  spy.mockRestore();
  assert.ok(lines.length >= 1);
  const rec = JSON.parse(lines[0]);
  assert.equal(rec.msg, "healthchecks_ping_failed");
  assert.equal(rec.slug, "malakapro-api");
  assert.equal(rec.signal, "start");
  assert.equal(rec.err, "TypeError");
  assert.ok(!lines.join("").includes("SECRETKEY"), "key never logged");
  assert.ok(!lines.join("").includes("hc-ping"), "URL never logged");

  const quiet = [];
  const spy2 = vi.spyOn(console, "warn").mockImplementation((line) => quiet.push(String(line)));
  const stop2 = startHealthchecks({
    key: undefined,
    slug: "malakapro-api",
    ready: async () => true,
    intervalMs: MIN,
  });
  await vi.advanceTimersByTimeAsync(MIN);
  if (stop2) stop2();
  spy2.mockRestore();
  assert.equal(quiet.length, 0, "no key: nothing logged");
});
