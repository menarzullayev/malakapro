/**
 * Healthchecks heartbeat (0008.11c): off without a key (no ping at all); /start at startup; the ping
 * follows readiness (ok -> success ping, not ready or a throwing check -> /fail); a failing ping is ignored.
 */
import { test } from "vitest";
import assert from "node:assert";
import { startHealthchecks } from "../src/shared/infrastructure/healthchecks/healthchecks.ts";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

test("off without a key: no ping is sent", async () => {
  const calls = [];
  const stop = startHealthchecks({ key: undefined, slug: "s", ready: async () => true, fetchFn: async (u) => calls.push(u), intervalMs: 5 });
  await wait(20);
  assert.equal(stop, undefined);
  assert.equal(calls.length, 0);
});

test("with a key: /start at startup, then a success ping while ready, /fail when not ready", async () => {
  const calls = [];
  let ready = true;
  const stop = startHealthchecks({
    key: "K",
    slug: "malakapro-api",
    ready: async () => ready,
    fetchFn: async (u) => calls.push(u),
    intervalMs: 5,
  });
  await wait(12);
  ready = false;
  await wait(15);
  stop();
  assert.equal(calls[0], "https://hc-ping.com/K/malakapro-api/start?create=1");
  assert.ok(calls.includes("https://hc-ping.com/K/malakapro-api?create=1"), "success ping while ready");
  assert.ok(calls.includes("https://hc-ping.com/K/malakapro-api/fail?create=1"), "fail ping when not ready");
});

test("a throwing readiness check is a failure, and a failing ping does not throw", async () => {
  const calls = [];
  const stop = startHealthchecks({
    key: "K",
    slug: "s",
    ready: async () => {
      throw new Error("db down");
    },
    fetchFn: async (u) => {
      calls.push(u);
      throw new Error("network");
    },
    intervalMs: 5,
  });
  await wait(12);
  stop();
  assert.ok(calls.some((u) => u.endsWith("/fail?create=1")));
});
