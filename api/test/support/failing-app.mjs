// A real Nest app with the real AllExceptionsFilter and requestId middleware, and routes that fail in the ways
// the log and answer tests need. Decorators are applied by hand so the test files stay .mjs.
import "reflect-metadata";
import {
  BadRequestException,
  Controller,
  Get,
  Injectable,
  Module,
  UseGuards,
} from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { Prisma } from "@prisma/client";
import { LoginRequest } from "@malakapro/shared";
import { AllExceptionsFilter } from "../../src/shared/presentation/exception.filter.ts";
import { requestId } from "../../src/shared/presentation/request-id.ts";

export const PHONE = ["+99890", "2223344"].join("");
export const NAME = ["Dilnoza", "Karimova"].join(" ");
export const USER_ID = "user-42";

// Sets req.user the way JwtGuard does.
class FakeJwtGuard {
  canActivate(ctx) {
    ctx.switchToHttp().getRequest().user = { sub: USER_ID };
    return true;
  }
}
Injectable()(FakeJwtGuard);

class FixtureController {
  fail() {
    throw new Error(`payment failed for ${PHONE}`);
  }
  prisma() {
    throw new Prisma.PrismaClientValidationError(
      `Invalid \`prisma.user.create()\` invocation: data: { name: "${NAME}", phone: "${PHONE}" }`,
      { clientVersion: "7.10.1" },
    );
  }
  badRequest() {
    throw new BadRequestException("bad request text");
  }
  validation() {
    throw new BadRequestException(["name must be a string", "phone must be a phone number"]);
  }
  zod() {
    // A body that does not fit its schema: the filter answers 400 with the path and the schema message.
    LoginRequest.parse({ initData: 98765 });
  }
}
const routes = {
  fail: "fail",
  prisma: "prisma",
  badRequest: "bad-request",
  validation: "validation",
  zod: "zod",
};
for (const [method, path] of Object.entries(routes)) {
  const desc = Object.getOwnPropertyDescriptor(FixtureController.prototype, method);
  Get(path)(FixtureController.prototype, method, desc);
  if (method === "fail") UseGuards(FakeJwtGuard)(FixtureController.prototype, method, desc);
  Object.defineProperty(FixtureController.prototype, method, desc);
}
Controller("fixture")(FixtureController);

// eslint-disable-next-line @typescript-eslint/no-extraneous-class -- the Nest decorator is applied below, by hand
class FixtureModule {}
Module({ controllers: [FixtureController] })(FixtureModule);

/** Starts the app on a free port; returns its base URL and a close function. */
export async function startFailingApp() {
  const app = await NestFactory.create(FixtureModule, { logger: false });
  app.use(requestId);
  app.useGlobalFilters(new AllExceptionsFilter());
  await app.listen(0, "127.0.0.1");
  return { base: await app.getUrl(), close: () => app.close() };
}
