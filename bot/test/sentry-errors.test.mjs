/**
 * What reaches Sentry for a failure (infrastructure/sentry.ts captureError): the error type only, with a real
 * init and a fake transport. A grammY-style error whose URL carries the bot token must leave no trace of it.
 */
import { test } from "vitest";
import assert from "node:assert";
import { captureError, initSentry, redact } from "../src/infrastructure/sentry.ts";

const TOKEN = ["123456789", "AAbbCCddEEffGGhhIIjjKKllMMnnOOppQQ"].join(":");
const envelopes = [];
const transport = () => ({
  send: async (envelope) => {
    envelopes.push(envelope);
    return { statusCode: 200 };
  },
  flush: async () => true,
});

test("redact removes the token from a Bot API URL", () => {
  const url = `https://api.telegram.org/bot${TOKEN}/getMe`;
  assert.doesNotMatch(redact(url), /AAbbCCdd/);
});

test("a grammY-style error with the token in its URL sends only its type, once", async () => {
  assert.strictEqual(
    initSentry({ SENTRY_DSN: "https://publickey@o1.ingest.sentry.io/1" }, transport),
    true,
  );
  const err = new Error(`Network request to https://api.telegram.org/bot${TOKEN}/getMe failed`);
  err.name = "HttpError";
  captureError(err);
  captureError("a plain string, not an Error");
  const { getClient } = await import("@sentry/node");
  await getClient()?.flush(2000);

  assert.strictEqual(envelopes.length, 2, "one event per failure");
  const wire = JSON.stringify(envelopes);
  assert.doesNotMatch(wire, /AAbbCCdd|123456789/, "no token");
  assert.doesNotMatch(
    wire,
    /api\.telegram\.org|getMe|Network request/,
    "no URL and no message text",
  );
  assert.match(wire, /"type":"HttpError"/);
  assert.match(wire, /"type":"NonError"/);
});
