/**
 * Second part of the uniform answers. (1) A body that does not fit its zod schema answers 400 with `path: message`
 * and no received value, and is not an internal error (no error log line, no admin alert). (2) A live socket error
 * that is not an HttpException answers the uniform text and logs the real one with the event, user and session ids;
 * an HttpException keeps its text. The gateway is the real class, with fake services.
 */
import "reflect-metadata";
import { afterEach, beforeEach, describe, test } from "vitest";
import assert from "node:assert";
import { NotFoundException } from "@nestjs/common";
import { startFailingApp } from "./support/failing-app.mjs";
import { LiveGateway } from "../src/live/presentation/live.gateway.ts";

let app;
let errorLines;
let warnLines;
const realError = console.error;
const realWarn = console.warn;

beforeEach(async () => {
  errorLines = [];
  warnLines = [];
  console.error = (line) => errorLines.push(line);
  console.warn = (line) => warnLines.push(line);
  app = await startFailingApp();
});

afterEach(async () => {
  console.error = realError;
  console.warn = realWarn;
  await app.close();
});

describe("zod body errors", () => {
  test("a body that does not fit its schema: 400, path and message, no received value, no error line", async () => {
    const res = await fetch(`${app.base}/fixture/zod`);
    const text = await res.text();
    assert.strictEqual(res.status, 400);
    const body = JSON.parse(text);
    assert.match(body.message, /^initData: /);
    assert.ok(!text.includes("98765"), "the received value is never sent");
    assert.strictEqual(
      errorLines.filter((l) => l.includes("unhandled_exception")).length,
      0,
      "not an internal error: no error line, no admin alert",
    );
  });
});

describe("socket error events", () => {
  function fakeClient(userId) {
    const events = [];
    return {
      events,
      data: { userId },
      emit(event, payload) {
        events.push({ event, payload });
      },
      join: async () => undefined,
      disconnect: () => undefined,
    };
  }

  test("a plain error answers the uniform text and logs the real one with the ids", async () => {
    const live = {
      join: async () => {
        throw new Error("db error for +998901112233");
      },
    };
    const gateway = new LiveGateway({}, live, {});
    const client = fakeClient("user-77");
    await gateway.onJoin(client, { liveTestId: "lt-1" });
    assert.deepStrictEqual(client.events, [
      { event: "live_error", payload: { message: "Internal server error" } },
    ]);
    const line = JSON.parse(errorLines.find((l) => l.includes("socket_exception")));
    assert.strictEqual(line.event, "live_error");
    assert.strictEqual(line.user_id, "user-77");
    assert.ok(line.message.includes("+998901112233"), "the real text is in the log");
  });

  test("an HttpException keeps its own text", async () => {
    const live = {
      join: async () => {
        throw new NotFoundException("Jonli test topilmadi");
      },
    };
    const gateway = new LiveGateway({}, live, {});
    const client = fakeClient("user-77");
    await gateway.onJoin(client, { liveTestId: "lt-404" });
    assert.deepStrictEqual(client.events, [
      { event: "live_error", payload: { message: "Jonli test topilmadi" } },
    ]);
    assert.strictEqual(errorLines.filter((l) => l.includes("socket_exception")).length, 0);
  });
});

describe("every socket handler's error branch", () => {
  const fakeClient = (userId) => {
    const events = [];
    return {
      events,
      data: { userId },
      emit: (event, payload) => events.push({ event, payload }),
      join: async () => undefined,
      disconnect: () => undefined,
    };
  };
  const handlers = [
    {
      name: "answer",
      on: "onAnswer",
      svc: "live",
      fn: "answer",
      event: "live_error",
      body: { sessionId: "sess-a", questionId: "q-1", optionId: "o-1" },
      id: "session_id",
      idVal: "sess-a",
    },
    {
      name: "complete",
      on: "onComplete",
      svc: "live",
      fn: "complete",
      event: "live_error",
      body: { sessionId: "sess-c" },
      id: "session_id",
      idVal: "sess-c",
    },
    {
      name: "session_end",
      on: "onSessionEnd",
      svc: "live",
      fn: "endSession",
      event: "live_error",
      body: { sessionId: "sess-e" },
      id: "session_id",
      idVal: "sess-e",
    },
    {
      name: "duel_answer",
      on: "onDuelAnswer",
      svc: "duel",
      fn: "answer",
      event: "duel_error",
      body: { duelId: "duel-d", questionId: "q-1", optionId: "o-1" },
      id: "duel_id",
      idVal: "duel-d",
    },
  ];

  for (const h of handlers) {
    test(`${h.name}: an internal error answers the uniform text and logs event, user and ${h.id}`, async () => {
      const failing = {
        [h.fn]: async () => {
          throw new Error(`store failed for +998901234567`);
        },
      };
      const gateway = new LiveGateway(
        {},
        h.svc === "live" ? failing : {},
        h.svc === "duel" ? failing : {},
      );
      const client = fakeClient("user-88");
      await gateway[h.on](client, h.body);
      assert.deepStrictEqual(client.events, [
        { event: h.event, payload: { message: "Internal server error" } },
      ]);
      const line = JSON.parse(errorLines.find((l) => l.includes("socket_exception")));
      assert.strictEqual(line.event, h.event);
      assert.strictEqual(line.user_id, "user-88");
      assert.strictEqual(line[h.id], h.idVal);
      assert.ok(line.message.includes("+998901234567"), "the real text is in the log");
    });

    test(`${h.name}: an HttpException keeps its text, and nothing is logged as internal`, async () => {
      const failing = {
        [h.fn]: async () => {
          throw new NotFoundException("Sessiya topilmadi");
        },
      };
      const gateway = new LiveGateway(
        {},
        h.svc === "live" ? failing : {},
        h.svc === "duel" ? failing : {},
      );
      const client = fakeClient("user-88");
      await gateway[h.on](client, h.body);
      assert.deepStrictEqual(client.events, [
        { event: h.event, payload: { message: "Sessiya topilmadi" } },
      ]);
      assert.strictEqual(errorLines.filter((l) => l.includes("socket_exception")).length, 0);
    });
  }
});
