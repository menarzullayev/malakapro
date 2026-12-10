/**
 * Fatal errors and stack frames (infrastructure/sentry.ts). One real init with a fake transport whose send and
 * flush behave like the real ones: send resolves when delivered, flush waits for pending sends. Secrets are
 * built at run time.
 */
import { afterEach, describe, test } from "vitest";
import assert from "node:assert";
import {
  captureError,
  frameLines,
  initSentry,
  reportFatalAndExit,
} from "../src/infrastructure/sentry.ts";

const TOKEN = ["123456789", "AAbbCCddEEffGGhhIIjjKKllMMnnOOppQQ"].join(":");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let mode = "deliver";
const delivered = [];
const pending = new Set();
const transport = () => ({
  send: (envelope) => {
    const p = (async () => {
      if (mode === "hang") await new Promise(() => undefined);
      if (mode === "delay") await sleep(200);
      delivered.push(envelope);
      return { statusCode: 200 };
    })();
    pending.add(p);
    p.finally(() => pending.delete(p));
    return p;
  },
  flush: async () => {
    await Promise.all([...pending]);
    return true;
  },
});

assert.strictEqual(
  initSentry({ SENTRY_DSN: "https://publickey@o1.ingest.sentry.io/1" }, transport),
  true,
);

afterEach(() => {
  mode = "deliver";
  delivered.length = 0;
});

/** Throws from a named function, so the stack has a frame that names it. */
function boomInBot() {
  return new TypeError(`bad value ${TOKEN} at https://api.telegram.org/bot${TOKEN}/getMe`);
}

async function sentWire() {
  const { getClient } = await import("@sentry/node");
  await getClient()?.flush(2000);
  return JSON.stringify(delivered);
}

describe("stack frames", () => {
  test("the envelope has a frame of the throwing function, and no token, URL or message text", async () => {
    captureError(boomInBot());
    const wire = await sentWire();
    assert.match(wire, /"function":"boomInBot"/, "a frame names the throwing function");
    assert.doesNotMatch(wire, /AAbbCCdd|123456789/, "no token");
    assert.doesNotMatch(wire, /api\.telegram\.org|getMe/, "no URL");
    assert.doesNotMatch(wire, /bad value/, "no message text");
  });

  test("frameLines keeps only the `    at ` lines and drops the message lines", () => {
    const err = new Error("first line\nsecond line with " + TOKEN);
    err.stack = `Error: first line\nsecond line with ${TOKEN}\n    at fn (/app/x.js:1:2)\n    at other (/app/y.js:3:4)`;
    const frames = frameLines(err);
    assert.strictEqual(frames.split("\n").length, 2);
    assert.doesNotMatch(frames, /first line|second line|AAbbCCdd/);
  });
});

describe("reportFatalAndExit", () => {
  test("the event is delivered before exit is called", async () => {
    mode = "delay";
    let deliveredAtExit = -1;
    await reportFatalAndExit(boomInBot(), () => {
      deliveredAtExit = delivered.length;
    });
    assert.strictEqual(deliveredAtExit, 1, "one event was delivered when exit ran");
  });

  test("exit is called with 1 even when the transport never answers", async () => {
    mode = "hang";
    const started = Date.now();
    let code;
    await reportFatalAndExit(boomInBot(), (c) => (code = c), 300);
    assert.strictEqual(code, 1);
    assert.ok(Date.now() - started < 5000, "bounded by the flush timeout");
  });
});
