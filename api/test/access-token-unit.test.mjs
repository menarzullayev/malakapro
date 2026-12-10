/**
 * In-process tests of the access checks (access-token.ts, JwtGuard, FileAccessGuard, the live gateway handshake).
 * They run in the test process, so the coverage report counts their lines. The e2e tests in access-token.test.mjs
 * cover the same behaviour through a server process, which the coverage run does not record.
 * Tokens are signed with the same secret as the app's JwtModule and the auth service's refresh token shape.
 */
import "reflect-metadata";
import { describe, test } from "vitest";
import assert from "node:assert";
import { UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { verifyAccessToken } from "../src/shared/presentation/access-token.ts";
import { JwtGuard } from "../src/shared/presentation/guards/jwt.guard.ts";
import { FileAccessGuard } from "../src/shared/presentation/guards/file-access.guard.ts";
import { LiveGateway } from "../src/live/presentation/live.gateway.ts";

const SECRET = "unit-test-secret";
const jwt = new JwtService({ secret: SECRET });
const access = jwt.sign({ sub: "user-1", tid: "111", role: "user" });
const refresh = jwt.sign({ sub: "user-1", typ: "refresh", jti: "row-1" });

const ctxFor = (req) => ({ switchToHttp: () => ({ getRequest: () => req }) });

describe("verifyAccessToken", () => {
  test("an access token (no typ) is accepted and returned", () => {
    assert.strictEqual(verifyAccessToken(jwt, access).sub, "user-1");
  });

  test("a refresh token is refused", () => {
    assert.throws(() => verifyAccessToken(jwt, refresh), /not an access token/);
  });

  test("a bad token is refused by the signature check", () => {
    assert.throws(() => verifyAccessToken(jwt, "not-a-token"));
  });
});

describe("JwtGuard", () => {
  test("an access token sets req.user", () => {
    const req = { headers: { authorization: `Bearer ${access}` } };
    assert.strictEqual(new JwtGuard(jwt).canActivate(ctxFor(req)), true);
    assert.strictEqual(req.user.sub, "user-1");
  });

  test("a refresh token as Bearer is 401", () => {
    const req = { headers: { authorization: `Bearer ${refresh}` } };
    assert.throws(() => new JwtGuard(jwt).canActivate(ctxFor(req)), UnauthorizedException);
    assert.strictEqual(req.user, undefined);
  });
});

describe("FileAccessGuard (Bearer branch)", () => {
  test("an access token as Bearer lets the request through", () => {
    const req = { headers: { authorization: `Bearer ${access}` }, params: {}, query: {} };
    assert.strictEqual(new FileAccessGuard(jwt).canActivate(ctxFor(req)), true);
    assert.strictEqual(req.user.sub, "user-1");
  });

  test("a refresh token as Bearer is 401 (no fallback to the signed link)", () => {
    const req = { headers: { authorization: `Bearer ${refresh}` }, params: {}, query: {} };
    assert.throws(() => new FileAccessGuard(jwt).canActivate(ctxFor(req)), UnauthorizedException);
  });
});

describe("live gateway handshake", () => {
  function socket(auth) {
    const events = [];
    return {
      events,
      handshake: { auth, headers: {} },
      data: {},
      emit: (event, payload) => events.push({ event, payload }),
      disconnect: (close) => events.push({ event: "disconnect", payload: close }),
      join: async () => undefined,
    };
  }

  test("an access token connects: the user id is kept and no error is sent", () => {
    const client = socket({ token: access });
    new LiveGateway(jwt, {}, {}).handleConnection(client);
    assert.strictEqual(client.data.userId, "user-1");
    assert.deepStrictEqual(client.events, []);
  });

  test("a refresh token is refused: auth_error, then disconnect", () => {
    const client = socket({ token: refresh });
    new LiveGateway(jwt, {}, {}).handleConnection(client);
    assert.strictEqual(client.data.userId, undefined);
    assert.deepStrictEqual(
      client.events.map((e) => e.event),
      ["auth_error", "disconnect"],
    );
  });
});
