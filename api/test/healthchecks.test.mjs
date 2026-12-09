/**
 * Healthchecks heartbeat (0008.11c). Each tick: getMe (probe), then readiness (DB + saved getMe time),
 * then a plain ping only when both pass, otherwise /fail.
 *  - no key: no request at all
 *  - 10 min with no traffic, getMe works and DB works: plain pings only
 *  - getMe fails (status or throw), or DB fails: /fail, never a plain ping
 *  - a failing ping never throws into the process; stop() halts the timer
 */
import { afterEach, expect, test, vi } from "vitest";
import assert from "node:assert";
import { startHealthchecks } from "../src/shared/infrastructure/healthchecks/healthchecks.ts";
import {
  probeGetMe,
  markTelegramOk,
  telegramFresh,
} from "../src/shared/infrastructure/telegram-health.ts";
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

/** Starts the heartbeat with fake timers; returns the ping URLs (the getMe URL is never recorded). */
function start({ getMe, db }) {
  const pings = [];
  const stop = startHealthchecks({
    key: "K",
    slug: "malakapro-api",
    probe: () => probeGetMe("TOKEN", getMe),
    ready: () => isApiReady(db),
    intervalMs: MIN,
    fetchFn: async (u) => {
      pings.push(u);
      return { ok: true };
    },
  });
  return { pings, stop };
}

test("no key: no request is sent and no stop function is returned", async () => {
  vi.useFakeTimers();
  let probed = 0;
  const stop = startHealthchecks({
    key: undefined,
    slug: "malakapro-api",
    probe: async () => {
      probed += 1;
      return true;
    },
    ready: async () => true,
    intervalMs: MIN,
    fetchFn: async () => {
      throw new Error("must not be called");
    },
  });
  await vi.advanceTimersByTimeAsync(10 * MIN);
  expect(stop).toBeUndefined();
  expect(probed).toBe(0);
});

test("10 min with no traffic, getMe works and DB works: plain pings only", async () => {
  vi.useFakeTimers();
  let getMeCalls = 0;
  const getMe = async () => {
    getMeCalls += 1;
    return { ok: true };
  };
  const { pings, stop } = start({ getMe, db: okDb });
  await vi.advanceTimersByTimeAsync(10 * MIN);
  stop();
  assert.equal(pings[0], `${BASE}/start?create=1`);
  const ticks = pings.slice(1);
  assert.ok(ticks.length >= 9, `expected about 10 ticks, got ${ticks.length}`);
  assert.ok(
    ticks.every((u) => u === PLAIN),
    "every tick is a plain ping",
  );
  assert.ok(getMeCalls >= 9, "one getMe per tick");
});

test("getMe fails with a bad status: /fail, not a plain ping", async () => {
  vi.useFakeTimers();
  const { pings, stop } = start({ getMe: async () => ({ ok: false }), db: okDb });
  await vi.advanceTimersByTimeAsync(3 * MIN);
  stop();
  const ticks = pings.slice(1);
  assert.ok(ticks.length >= 2);
  assert.ok(ticks.every((u) => u === FAIL));
});

test("getMe throws: /fail, not a plain ping", async () => {
  vi.useFakeTimers();
  const { pings, stop } = start({
    getMe: async () => {
      throw new Error("network");
    },
    db: okDb,
  });
  await vi.advanceTimersByTimeAsync(3 * MIN);
  stop();
  const ticks = pings.slice(1);
  assert.ok(ticks.length >= 2);
  assert.ok(ticks.every((u) => u === FAIL));
});

test("DB fails while getMe works: /fail, not a plain ping", async () => {
  vi.useFakeTimers();
  const { pings, stop } = start({ getMe: async () => ({ ok: true }), db: downDb });
  await vi.advanceTimersByTimeAsync(3 * MIN);
  stop();
  const ticks = pings.slice(1);
  assert.ok(ticks.length >= 2);
  assert.ok(ticks.every((u) => u === FAIL));
});

test("a failing ping never throws; stop() halts further pings", async () => {
  vi.useFakeTimers();
  let n = 0;
  const stop = startHealthchecks({
    key: "K",
    slug: "malakapro-api",
    probe: async () => true,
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

test("readiness: DB ok and a fresh getMe time is ready; stale time or DB error is not", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-10T00:00:00Z"));
  markTelegramOk();
  assert.equal(await isApiReady(okDb), true);
  assert.equal(await isApiReady(downDb), false);
  vi.setSystemTime(new Date("2026-12-10T00:06:00Z"));
  assert.equal(telegramFresh(), false);
  assert.equal(await isApiReady(okDb), false);
});
