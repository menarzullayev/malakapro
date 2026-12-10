/**
 * The answer to the client for failures (real Nest app). Internal errors answer a uniform text and the request
 * id, with none of the real text; the log line keeps the real text. HTTP exceptions answer as before.
 */
import { afterEach, beforeEach, describe, test } from "vitest";
import assert from "node:assert";
import { NAME, PHONE, startFailingApp } from "./support/failing-app.mjs";

let app;
let errorLines;
const realError = console.error;
const realWarn = console.warn;

beforeEach(async () => {
  errorLines = [];
  console.error = (line) => errorLines.push(line);
  console.warn = () => undefined;
  app = await startFailingApp();
});

afterEach(async () => {
  console.error = realError;
  console.warn = realWarn;
  await app.close();
});

async function call(path) {
  const res = await fetch(`${app.base}/fixture/${path}`, {
    headers: { Authorization: "Bearer x", "X-Request-Id": "req-answer-01" },
  });
  return { status: res.status, text: await res.text(), request: res.headers.get("x-request-id") };
}

describe("uniform answer for internal errors", () => {
  test("a Prisma error with a name and a phone number: 500, no private value in the answer, the log has it", async () => {
    const { status, text } = await call("prisma");
    assert.strictEqual(status, 500);
    const body = JSON.parse(text);
    assert.strictEqual(body.message, "Internal server error");
    assert.strictEqual(body.request_id, "req-answer-01");
    assert.ok(!text.includes(NAME) && !text.includes("Dilnoza"), "no name in the answer");
    assert.ok(!text.includes(PHONE), "no phone in the answer");
    assert.ok(!text.includes("invocation"), "no query text in the answer");
    const line = errorLines.find((l) => l.includes("unhandled_exception"));
    assert.ok(line.includes(PHONE), "the log line keeps the real text");
    assert.ok(line.includes(NAME));
  });

  test("a plain Error with a phone number: 500 and the uniform text only", async () => {
    const { status, text } = await call("fail");
    assert.strictEqual(status, 500);
    assert.strictEqual(JSON.parse(text).message, "Internal server error");
    assert.ok(!text.includes(PHONE));
  });

  test("BadRequestException keeps its message: 400 and the same text as before", async () => {
    const { status, text } = await call("bad-request");
    assert.strictEqual(status, 400);
    const body = JSON.parse(text);
    assert.strictEqual(body.message, "bad request text");
    assert.strictEqual(body.request_id, undefined, "no request id on a 4xx answer");
  });

  test("a validation error with several messages joins them as before", async () => {
    const { status, text } = await call("validation");
    assert.strictEqual(status, 400);
    assert.strictEqual(
      JSON.parse(text).message,
      "name must be a string, phone must be a phone number",
    );
  });

  test("the X-Request-Id header is set on every answer", async () => {
    const r = await call("bad-request");
    assert.strictEqual(r.request, "req-answer-01");
  });
});
