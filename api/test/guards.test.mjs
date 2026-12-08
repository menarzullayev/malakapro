// Characterization of the auth guards: they pin the behaviour the typing PR must keep.
import { test } from "vitest";
import assert from "node:assert";
import { JwtGuard } from "../dist/shared/presentation/guards/jwt.guard.js";
import { RolesGuard } from "../dist/shared/presentation/guards/roles.guard.js";
import { ResponseInterceptor } from "../dist/shared/presentation/response.interceptor.js";

/** A fake ExecutionContext exposing only what the guards read. */
function ctxOf(req, res = {}) {
  return {
    switchToHttp: () => ({ getRequest: () => req, getResponse: () => res }),
    getHandler: () => undefined,
    getClass: () => undefined,
  };
}

/** A fake JwtService: accepts only the token "good", which decodes to { sub: "u1", role: "admin" }. */
const fakeJwt = {
  verify(token) {
    if (token !== "good") throw new Error("bad token");
    return { sub: "u1", role: "admin" };
  },
};

test("JwtGuard: no Bearer header -> UnauthorizedException", () => {
  const guard = new JwtGuard(fakeJwt);
  assert.throws(() => guard.canActivate(ctxOf({ headers: {} })), {
    message: "Token yo'q",
  });
});

test("JwtGuard: invalid token -> UnauthorizedException, no user set", () => {
  const guard = new JwtGuard(fakeJwt);
  const req = { headers: { authorization: "Bearer nope" } };
  assert.throws(() => guard.canActivate(ctxOf(req)), {
    message: "Token noto'g'ri yoki eskirgan",
  });
  assert.equal(req.user, undefined);
});

test("JwtGuard: valid token -> true and req.user is the verified payload", () => {
  const guard = new JwtGuard(fakeJwt);
  const req = { headers: { authorization: "Bearer good" } };
  assert.equal(guard.canActivate(ctxOf(req)), true);
  assert.deepEqual(req.user, { sub: "u1", role: "admin" });
});

test("RolesGuard: no roles metadata -> allowed", () => {
  const reflector = { getAllAndOverride: () => undefined };
  assert.equal(new RolesGuard(reflector).canActivate(ctxOf({ user: {} })), true);
});

test("RolesGuard: role not in the list (or no user) -> ForbiddenException", () => {
  const reflector = { getAllAndOverride: () => ["admin"] };
  const guard = new RolesGuard(reflector);
  assert.throws(() => guard.canActivate(ctxOf({ user: { role: "user" } })), {
    message: "Ruxsat yo'q (admin talab qilinadi)",
  });
  assert.throws(() => guard.canActivate(ctxOf({})), {
    message: "Ruxsat yo'q (admin talab qilinadi)",
  });
  assert.equal(guard.canActivate(ctxOf({ user: { role: "admin" } })), true);
});

test("ResponseInterceptor: wraps the handler value with status_code, data and message", async () => {
  const { of } = await import("rxjs");
  const interceptor = new ResponseInterceptor();
  const next = { handle: () => of({ a: 1 }) };
  const out = await new Promise((resolve) =>
    interceptor.intercept(ctxOf({}, { statusCode: 201 }), next).subscribe(resolve),
  );
  assert.deepEqual(out, { status_code: 201, data: { a: 1 }, message: "OK" });
});
