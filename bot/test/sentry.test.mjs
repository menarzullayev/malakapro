/**
 * Sentry for the bot (infrastructure/sentry.ts). The privacy guarantee is checked two ways: the scrubber
 * unit cases, and a real init with a fake transport that keeps each envelope in memory. Secrets are built
 * at run time, so no literal token sits in this file.
 */
import { describe, test } from "vitest";
import assert from "node:assert";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createBot } from "../src/bot.ts";
import { captureError, initSentry, redact, scrubEvent } from "../src/infrastructure/sentry.ts";

const LOCALES = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "i18n", "locales");
const TOKEN = ["123456789", "AAbbCCddEEffGGhhIIjjKKllMMnnOOppQQ"].join(":");

describe("scrubbing", () => {
  test("redact removes bot tokens, initData fields and JWTs, keeps normal text", () => {
    const jwt = ["eyJhbGciOiJI", "eyJzdWIiOiIx", "c2lnbmF0dXJl"].join(".");
    const text = `token ${TOKEN} hash=deadbeef user ok`;
    assert.doesNotMatch(redact(text), /AAbbCCdd|deadbeef/);
    assert.match(redact(text), /user ok/);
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
      message: `failed for ${TOKEN}`,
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
    assert.doesNotMatch(out.message, /AAbbCCdd/);
    assert.doesNotMatch(out.exception.values[0].value, /zzz/);
  });
});

describe("start and send", () => {
  test("initSentry does nothing without a DSN (unset or empty)", () => {
    assert.strictEqual(initSentry({}), false);
    assert.strictEqual(initSentry({ SENTRY_DSN: "" }), false);
  });

  test("a real init sends one event per error, with the error type and no private values", async () => {
    const envelopes = [];
    const transport = () => ({
      send: async (envelope) => {
        envelopes.push(envelope);
        return { statusCode: 200 };
      },
      flush: async () => true,
    });
    assert.strictEqual(
      initSentry(
        { SENTRY_DSN: "https://publickey@o1.ingest.sentry.io/1", NODE_ENV: "test" },
        transport,
      ),
      true,
    );

    // A failing update goes through bot.catch, which logs and reports it once.
    const bot = createBot({
      token: "123456:TEST",
      webAppUrl: "https://app.test/",
      adminIds: new Set(),
      localesDir: LOCALES,
      onError: captureError,
    });
    bot.api.config.use(async (_prev, method) => {
      if (method === "getMe")
        return {
          ok: true,
          result: {
            id: 1,
            is_bot: true,
            first_name: "b",
            username: "b",
            can_join_groups: false,
            can_read_all_group_messages: false,
            supports_inline_queries: false,
            can_connect_to_business: false,
            has_main_web_app: false,
          },
        };
      throw new Error(`upstream refused ${TOKEN}`);
    });
    await bot.init();
    const originalError = console.error;
    console.error = () => undefined;
    try {
      await bot.handleUpdates([
        {
          update_id: 9,
          message: {
            message_id: 1,
            date: 0,
            chat: { id: 7, type: "private", first_name: "U" },
            from: { id: 1, is_bot: false, first_name: "U" },
            text: "/start tests",
            entities: [{ type: "bot_command", offset: 0, length: 6 }],
          },
        },
      ]);
    } finally {
      console.error = originalError;
    }

    await captureError(new Error("second, direct"));
    const { getClient } = await import("@sentry/node");
    await getClient()?.flush(2000);

    assert.strictEqual(envelopes.length, 2, "one event per error");
    const wire = JSON.stringify(envelopes);
    assert.doesNotMatch(wire, /AAbbCCdd/);
    assert.doesNotMatch(wire, /tests/, "the update text never leaves the process");
    assert.match(wire, /"type":"Error"/);
  });
});
