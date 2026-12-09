/**
 * 0008.22 ops server: /health, /ready, /metrics on 127.0.0.1. Negative cases included: a DB check that
 * fails must not report ready, a POST is refused, and metrics carry no user/chat labels.
 */
import { test } from "vitest";
import assert from "node:assert";
import { startOpsServer } from "../dist/shared/infrastructure/ops/ops-server.js";

async function start(ready) {
  const server = await startOpsServer({ port: 0, ready, version: "test" });
  const base = `http://127.0.0.1:${server.address().port}`;
  return { server, base, close: () => new Promise((r) => server.close(r)) };
}

test("binds 127.0.0.1 only, on the requested port", async () => {
  const { server, close } = await start(async () => true);
  try {
    assert.strictEqual(server.address().address, "127.0.0.1");
  } finally {
    await close();
  }
});

test("/health is always 200 while the process runs", async () => {
  const { base, close } = await start(async () => false);
  try {
    const res = await fetch(`${base}/health`);
    assert.strictEqual(res.status, 200);
    assert.deepStrictEqual(await res.json(), { status: "ok" });
  } finally {
    await close();
  }
});

test("/ready is 200 when the check passes and 503 when it fails or throws", async () => {
  const cases = [
    [async () => true, 200],
    [async () => false, 503],
    [
      async () => {
        throw new Error("db down");
      },
      503,
    ],
  ];
  for (const [check, expected] of cases) {
    const { base, close } = await start(check);
    try {
      assert.strictEqual((await fetch(`${base}/ready`)).status, expected);
    } finally {
      await close();
    }
  }
});

test("/metrics reports readiness and the version, with no user or chat labels", async () => {
  const { base, close } = await start(async () => false);
  try {
    const text = await (await fetch(`${base}/metrics`)).text();
    assert.match(text, /malakapro_build_info\{version="test"\} 1/);
    assert.match(text, /malakapro_ready 0/);
    assert.doesNotMatch(text, /user_id|chat_id/);
  } finally {
    await close();
  }
});

test("unknown paths are 404 and non-GET methods are 405", async () => {
  const { base, close } = await start(async () => true);
  try {
    assert.strictEqual((await fetch(`${base}/nope`)).status, 404);
    assert.strictEqual((await fetch(`${base}/health`, { method: "POST" })).status, 405);
  } finally {
    await close();
  }
});
