/**
 * Healthchecks heartbeat (0008.11c): four states plus a failing ping.
 *  - no key: no request at all
 *  - key + ready: /start at startup, then success pings
 *  - key + not ready: /fail pings
 *  - readiness check throws: counts as not ready
 *  - a ping that fails or hangs never throws into the process; stop() closes the timer
 */
import { test } from "vitest";
import assert from "node:assert";
import { startHealthchecks } from "../src/shared/infrastructure/healthchecks/healthchecks.ts";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = "https://hc-ping.com/K/malakapro-api";

test("no key: no request is sent and no stop function is returned", async () => {
  const calls = [];
  const stop = startHealthchecks({
    key: undefined,
    slug: "malakapro-api",
    ready: async () => true,
    fetchFn: async (u) => calls.push(u),
    intervalMs: 5,
  });
  await wait(20);
  assert.equal(stop, undefined);
  assert.equal(calls.length, 0);
});

test("key + ready: /start at startup, then success pings", async () => {
  const calls = [];
  const stop = startHealthchecks({
    key: "K",
    slug: "malakapro-api",
    ready: async () => true,
    fetchFn: async (u) => calls.push(u),
    intervalMs: 5,
  });
  await wait(12);
  stop();
  assert.equal(calls[0], `${BASE}/start?create=1`);
  assert.ok(calls.includes(`${BASE}?create=1`));
  assert.ok(!calls.some((u) => u.endsWith("/fail?create=1")));
});

test("key + not ready: /fail pings", async () => {
  const calls = [];
  const stop = startHealthchecks({
    key: "K",
    slug: "malakapro-api",
    ready: async () => false,
    fetchFn: async (u) => calls.push(u),
    intervalMs: 5,
  });
  await wait(12);
  stop();
  assert.ok(calls.includes(`${BASE}/fail?create=1`));
  assert.ok(!calls.includes(`${BASE}?create=1`));
});

test("readiness check throws: counts as not ready", async () => {
  const calls = [];
  const stop = startHealthchecks({
    key: "K",
    slug: "malakapro-api",
    ready: async () => {
      throw new Error("db down");
    },
    fetchFn: async (u) => calls.push(u),
    intervalMs: 5,
  });
  await wait(12);
  stop();
  assert.ok(calls.some((u) => u.endsWith("/fail?create=1")));
});

test("failing ping does not throw; stop() halts further pings", async () => {
  let n = 0;
  const stop = startHealthchecks({
    key: "K",
    slug: "malakapro-api",
    ready: async () => true,
    fetchFn: async () => {
      n += 1;
      throw new Error("network");
    },
    intervalMs: 5,
  });
  await wait(12);
  stop();
  const seen = n;
  await wait(20);
  assert.ok(seen >= 2, "pings were attempted despite errors");
  assert.equal(n, seen, "no pings after stop()");
});
