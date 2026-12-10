/**
 * An uncaught exception in a real process (dist build, the same initSentry as main.ts). Run twice: without a
 * DSN, and with a DSN that points to a local stub. The exit code must be the same in both (today's behaviour),
 * and the stub must receive exactly one event with the error type and a frame, without the private value.
 * Needs `nest build` first (CI builds before it tests).
 */
import { afterAll, beforeAll, describe, test } from "vitest";
import assert from "node:assert";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const API = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SENTRY_JS = join(API, "dist", "shared", "infrastructure", "sentry", "sentry.js");
const PHONE = ["+99890", "7654321"].join("");

let dir;
let stub;
let bodies = [];
let stubUrl;

beforeAll(async () => {
  if (!existsSync(SENTRY_JS)) throw new Error("dist missing: run `nest build` before this test");
  dir = mkdtempSync(join(tmpdir(), "api-uncaught-"));
  const script = join(dir, "child.js");
  writeFileSync(
    script,
    [
      `const { initSentry } = require(${JSON.stringify(SENTRY_JS)});`,
      "initSentry(process.env);",
      `function bootFailure() { throw new TypeError("boom for " + ${JSON.stringify(PHONE)}); }`,
      "setTimeout(bootFailure, 20);",
    ].join("\n"),
  );
  stub = createServer((req, res) => {
    let data = "";
    req.on("data", (c) => (data += c));
    req.on("end", () => {
      bodies.push(data);
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end("{}");
    });
  });
  await new Promise((r) => stub.listen(0, "127.0.0.1", r));
  stubUrl = `http://publickey@127.0.0.1:${stub.address().port}/1`;
  scriptPath = script;
}, 60_000);

let scriptPath;

afterAll(async () => {
  await new Promise((r) => stub?.close(r));
  if (dir) rmSync(dir, { recursive: true, force: true });
});

function runChild(env) {
  return new Promise((resolveRun) => {
    const child = spawn(process.execPath, [scriptPath], {
      env: { PATH: process.env.PATH, ...env },
      stdio: "ignore",
    });
    const timer = setTimeout(() => child.kill("SIGKILL"), 30_000);
    child.on("exit", (code) => {
      clearTimeout(timer);
      resolveRun(code);
    });
  });
}

describe("API uncaught exception: exit behaviour kept, one private-free event", () => {
  test("without a DSN the process exits with 1 (as before)", async () => {
    const code = await runChild({});
    assert.strictEqual(code, 1);
  }, 60_000);

  test("with a DSN the exit code is the same, and the stub gets one event without the phone number", async () => {
    bodies = [];
    const code = await runChild({ SENTRY_DSN: stubUrl, NODE_ENV: "test" });
    assert.strictEqual(code, 1, "same exit code as without Sentry");
    assert.strictEqual(bodies.length, 1, "exactly one envelope");
    const wire = bodies.join("\n");
    assert.match(wire, /"type":"TypeError"/);
    assert.match(wire, /bootFailure/, "a frame names the throwing function");
    assert.doesNotMatch(wire, /"server_name"/, "no machine host name");
    assert.ok(!wire.includes(PHONE), "no phone number");
    assert.ok(!wire.includes("boom for"), "no message text");
  }, 60_000);
});
