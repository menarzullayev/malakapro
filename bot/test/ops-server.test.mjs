/**
 * Ops server (infrastructure/ops-server.ts): /health, /ready and /metrics on 127.0.0.1 only, with the
 * method and path cases that must not leak anything. Port 0 gives a free port for each test.
 */
import { afterEach, describe, test } from "vitest";
import assert from "node:assert";
import { startOpsServer } from "../src/infrastructure/ops-server.ts";

let server;
afterEach(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  server = undefined;
});

async function start(ready) {
  server = await startOpsServer({ port: 0, ready, version: "1.2.3" });
  return `http://127.0.0.1:${server.address().port}`;
}

describe("ops server", () => {
  test("listens on 127.0.0.1 only", async () => {
    await start(() => true);
    assert.strictEqual(server.address().address, "127.0.0.1");
  });

  test("/health is always 200 and does not depend on readiness", async () => {
    const base = await start(() => false);
    const res = await fetch(`${base}/health`);
    assert.strictEqual(res.status, 200);
    assert.deepStrictEqual(await res.json(), { status: "ok" });
  });

  test("/ready is 200 when ready and 503 when not, with no-store", async () => {
    let up = true;
    const base = await start(() => up);
    const ok = await fetch(`${base}/ready`);
    assert.strictEqual(ok.status, 200);
    assert.strictEqual(ok.headers.get("cache-control"), "no-store");
    assert.deepStrictEqual(await ok.json(), { status: "ready" });
    up = false;
    const bad = await fetch(`${base}/ready`);
    assert.strictEqual(bad.status, 503);
    assert.deepStrictEqual(await bad.json(), { status: "not_ready" });
  });

  test("/metrics exposes build info, uptime and the ready gauge, no labels from user data", async () => {
    const base = await start(() => true);
    const res = await fetch(`${base}/metrics`);
    assert.strictEqual(res.status, 200);
    const text = await res.text();
    assert.match(text, /^malakapro_bot_build_info\{version="1\.2\.3"\} 1$/m);
    assert.match(text, /^malakapro_bot_process_uptime_seconds [0-9.]+$/m);
    assert.match(text, /^malakapro_bot_ready 1$/m);
    assert.doesNotMatch(text, /chat_id|user_id|token/);
  });

  test("a POST is 405, an unknown path is 404, a query string does not change the route", async () => {
    const base = await start(() => true);
    const post = await fetch(`${base}/health`, { method: "POST" });
    assert.strictEqual(post.status, 405);
    const missing = await fetch(`${base}/nope`);
    assert.strictEqual(missing.status, 404);
    const withQuery = await fetch(`${base}/health?x=1`);
    assert.strictEqual(withQuery.status, 200);
  });

  test("a busy port rejects the start, so the caller can log it", async () => {
    await start(() => true);
    const port = server.address().port;
    await assert.rejects(startOpsServer({ port, ready: () => true, version: "x" }), {
      code: "EADDRINUSE",
    });
  });
});
