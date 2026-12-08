/**
 * Negative and positive tests for the 0007 layer rule (eslint-rules/layers.mjs).
 * Every forbidden edge has an invalid case, so a rule that stops firing fails here.
 */
import { RuleTester } from "eslint";
import tseslint from "typescript-eslint";
import { describe, it } from "vitest";
import layers from "../../eslint-rules/layers.mjs";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const at = (p) => `/repo/api/src/${p}`;
const imp = (spec) => `import x from "${spec}";`;

new RuleTester({ languageOptions: { parser: tseslint.parser } }).run("layers", layers, {
  valid: [
    // domain: pure, same-layer or builtin only
    { filename: at("user/domain/ranking.ts"), code: imp("./weekly-scoring") },
    { filename: at("user/domain/ranking.ts"), code: imp("node:crypto") },
    { filename: at("shared/domain/storage/signing.ts"), code: imp("crypto") },
    { filename: at("payment/domain/tiers.ts"), code: imp("@malakapro/shared") },
    { filename: at("user/domain/ranking.ts"), code: imp("../../payment/domain/tiers") },
    // application: may use domain, infrastructure (Prisma/Redis) and shared presentation types
    { filename: at("user/application/user.service.ts"), code: imp("../domain/ranking") },
    {
      filename: at("user/application/user.service.ts"),
      code: imp("../../shared/infrastructure/prisma/prisma.service"),
    },
    {
      filename: at("user/application/user.service.ts"),
      code: imp("../../payment/domain/subscription"),
    },
    // presentation: may use application and shared guards
    {
      filename: at("user/presentation/user.controller.ts"),
      code: imp("../application/user.service"),
    },
    {
      filename: at("user/presentation/user.controller.ts"),
      code: imp("../../shared/presentation/guards/jwt.guard"),
    },
    // module files may wire their own layers and other modules' module files
    { filename: at("user/user.module.ts"), code: imp("./presentation/user.controller") },
    { filename: at("user/user.module.ts"), code: imp("../payment/payment.module") },
    // infrastructure: may use domain and shared; not the outer layers
    {
      filename: at("materials/infrastructure/telegram-gate.service.ts"),
      code: imp("../../shared/infrastructure/redis/redis.service"),
    },
    // a file outside api/src is not checked
    { filename: "/repo/api/prisma/seed.mjs", code: imp("../src/user/domain/ranking") },
    // composition root may import features
    { filename: at("app.module.ts"), code: imp("./user/user.module") },
  ],
  invalid: [
    // domain purity
    {
      filename: at("user/domain/ranking.ts"),
      code: imp("@nestjs/common"),
      errors: [{ messageId: "domainPure" }],
    },
    {
      filename: at("user/domain/ranking.ts"),
      code: imp("../application/user.service"),
      errors: [{ messageId: "domainOnlyDomain" }],
    },
    {
      filename: at("user/domain/ranking.ts"),
      code: imp("../../shared/infrastructure/logger"),
      errors: [{ messageId: "domainOnlyDomain" }],
    },
    // infrastructure must not call up
    {
      filename: at("webhook/infrastructure/bot.service.ts"),
      code: imp("../application/user.service"),
      errors: [{ messageId: "infraNoOuter" }],
    },
    {
      filename: at("webhook/infrastructure/bot.service.ts"),
      code: imp("../presentation/webhook.controller"),
      errors: [{ messageId: "infraNoOuter" }],
    },
    // application must not import presentation
    {
      filename: at("user/application/user.service.ts"),
      code: imp("../presentation/user.controller"),
      errors: [{ messageId: "appNoPresentation" }],
    },
    // shared must not import a feature
    {
      filename: at("shared/infrastructure/logger.ts"),
      code: imp("../../user/domain/ranking"),
      errors: [{ messageId: "sharedNoFeature" }],
    },
    // cross-feature: only domain or module files
    {
      filename: at("user/presentation/user.controller.ts"),
      code: imp("../../payment/application/payment.service"),
      errors: [{ messageId: "crossFeature" }],
    },
    {
      filename: at("user/presentation/user.controller.ts"),
      code: imp("../../payment/presentation/payment.controller"),
      errors: [{ messageId: "crossFeature" }],
    },
    // features must not import the composition root
    {
      filename: at("user/application/user.service.ts"),
      code: imp("../../app.module"),
      errors: [{ messageId: "noRootImport" }],
    },
    // every module file lives in a layer folder
    {
      filename: at("user/helpers.ts"),
      code: "export const x = 1;",
      errors: [{ messageId: "layout" }],
    },
  ],
});
