/**
 * Sentry slice (0008.11e): scrubbing is the privacy guarantee, so each rule has a case that fails
 * when it stops working. No DSN means no SDK start (no network).
 */
import { test } from "vitest";
import assert from "node:assert";
import { initSentry, redact, scrubEvent } from "../src/shared/infrastructure/sentry/sentry.ts";

test("redact removes bot tokens, initData fields and JWTs, keeps normal text", () => {
  const text = "token 123456:ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdef1234 hash=deadbeef user ok";
  assert.doesNotMatch(redact(text), /ABCDEFGHIJ|deadbeef/);
  assert.match(redact(text), /user ok/);
  const jwt = "eyJhbGciOiJI.eyJzdWIiOiIx.c2lnbmF0dXJl";
  assert.doesNotMatch(redact(`bearer ${jwt}`), /eyJ/);
});

test("scrubEvent drops user, extra, breadcrumbs, body, cookies and sensitive headers", () => {
  const event = {
    user: { id: "42", username: "alice" },
    extra: { chat_id: 7 },
    breadcrumbs: [{ message: "text of a message" }],
    request: {
      url: "https://x/api?initData=secret&auth_date=1",
      query_string: "hash=abc&lang=uz",
      data: { text: "private message" },
      cookies: { session: "s" },
      headers: { authorization: "Bearer t", cookie: "c=1", "content-type": "application/json" },
    },
    message: "failed for 123456:ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdef1234",
    exception: { values: [{ value: "bad initData=zzz" }] },
  };
  const out = scrubEvent(structuredClone(event));
  assert.strictEqual(out.user, undefined);
  assert.strictEqual(out.extra, undefined);
  assert.strictEqual(out.breadcrumbs, undefined);
  assert.strictEqual(out.request.data, undefined);
  assert.strictEqual(out.request.cookies, undefined);
  assert.strictEqual(out.request.headers.authorization, undefined);
  assert.strictEqual(out.request.headers.cookie, undefined);
  assert.strictEqual(out.request.headers["content-type"], "application/json");
  assert.doesNotMatch(out.request.url, /secret/);
  assert.doesNotMatch(out.request.query_string, /abc/);
  assert.strictEqual(out.message, undefined, "the message text is never sent");
  assert.strictEqual(out.exception.values[0].value, undefined, "the exception text is never sent");
});

test("initSentry does nothing without a DSN (unset or empty)", () => {
  assert.strictEqual(initSentry({}), false);
  assert.strictEqual(initSentry({ SENTRY_DSN: "" }), false);
});
