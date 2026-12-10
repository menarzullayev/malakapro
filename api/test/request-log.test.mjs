/**
 * The error line of a failing route (real Nest app, real AllExceptionsFilter and requestId middleware).
 * The route is guarded and sets req.user the way JwtGuard does. The log line keeps the exception message as
 * before (logs stay on the host; only Sentry is scrubbed). Decorators are applied by hand, so this file stays .mjs.
 */
import { afterEach, beforeEach, describe, test } from "vitest";
import assert from "node:assert";
import "reflect-metadata";
import { Controller, Get, Injectable, Module, UseGuards } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AllExceptionsFilter } from "../src/shared/presentation/exception.filter.ts";
import { requestId } from "../src/shared/presentation/request-id.ts";

const PHONE = ["+99890", "2223344"].join("");
const USER_ID = "user-42";

class FakeJwtGuard {
  canActivate(ctx) {
    ctx.switchToHttp().getRequest().user = { sub: USER_ID };
    return true;
  }
}
Injectable()(FakeJwtGuard);

class FailingController {
  fail() {
    throw new Error(`payment failed for ${PHONE}`);
  }
}
const failDesc = Object.getOwnPropertyDescriptor(FailingController.prototype, "fail");
Get("fail")(FailingController.prototype, "fail", failDesc);
UseGuards(FakeJwtGuard)(FailingController.prototype, "fail", failDesc);
Object.defineProperty(FailingController.prototype, "fail", failDesc);
Controller("fixture")(FailingController);

// eslint-disable-next-line @typescript-eslint/no-extraneous-class -- the Nest decorator is applied below, by hand
class FixtureModule {}
Module({ controllers: [FailingController] })(FixtureModule);

let app;
let base;
let errorLines;
const realError = console.error;
const realWarn = console.warn;

beforeEach(async () => {
  errorLines = [];
  console.error = (line) => errorLines.push(line);
  console.warn = () => undefined;
  app = await NestFactory.create(FixtureModule, { logger: false });
  app.use(requestId);
  app.useGlobalFilters(new AllExceptionsFilter());
  await app.listen(0, "127.0.0.1");
  base = await app.getUrl();
});

afterEach(async () => {
  console.error = realError;
  console.warn = realWarn;
  await app.close();
});

describe("failing route: one error line with request_id and user_id", () => {
  test("a 500 on a guarded route logs one line with the request id and the user id", async () => {
    const res = await fetch(`${base}/fixture/fail`, {
      headers: { Authorization: "Bearer x", "X-Request-Id": "req-abcdef12" },
    });
    assert.strictEqual(res.status, 500);
    assert.strictEqual(res.headers.get("x-request-id"), "req-abcdef12");
    const errors = errorLines.map((l) => JSON.parse(l)).filter((l) => l.level === "error");
    assert.strictEqual(errors.length, 1, "exactly one error line");
    assert.strictEqual(errors[0].msg, "unhandled_exception");
    assert.strictEqual(errors[0].request_id, "req-abcdef12");
    assert.strictEqual(errors[0].user_id, USER_ID);
    assert.strictEqual(errors[0].path, "/fixture/fail");
  });

  test("an invalid incoming X-Request-Id is replaced by a new id that is logged", async () => {
    const res = await fetch(`${base}/fixture/fail`, {
      headers: { Authorization: "Bearer x", "X-Request-Id": "bad id!" },
    });
    const sent = res.headers.get("x-request-id");
    assert.match(sent, /^[0-9a-f-]{36}$/);
    const line = JSON.parse(errorLines.find((l) => l.includes("unhandled_exception")));
    assert.strictEqual(line.request_id, sent);
  });
});
