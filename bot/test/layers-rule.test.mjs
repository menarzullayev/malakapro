/**
 * Negative and positive tests for the layer rule on bot/src (eslint-rules/layers.mjs). The api cases
 * are in api/test/layers-rule.test.mjs; here every forbidden bot edge has an invalid case.
 */
import { RuleTester } from "eslint";
import tseslint from "typescript-eslint";
import { describe, it } from "vitest";
import layers from "../../eslint-rules/layers.mjs";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const at = (p) => `/repo/bot/src/${p}`;
const imp = (spec) => `import x from "${spec}";`;

new RuleTester({ languageOptions: { parser: tseslint.parser } }).run("layers-bot", layers, {
  valid: [
    // domain: pure, same-layer or builtin only
    { filename: at("domain/deep-link.ts"), code: imp("node:url") },
    { filename: at("domain/upload.ts"), code: imp("./deep-link") },
    // application: uses domain only
    { filename: at("application/start-reply.ts"), code: imp("../domain/deep-link") },
    { filename: at("application/upload-reply.ts"), code: imp("../domain/upload") },
    // presentation: uses application and its own layer
    { filename: at("presentation/handlers.ts"), code: imp("../application/start-reply") },
    { filename: at("presentation/handlers.ts"), code: imp("./context") },
    // infrastructure: uses external packages and its own layer
    { filename: at("infrastructure/i18n.ts"), code: imp("@grammyjs/i18n") },
    { filename: at("infrastructure/polling.ts"), code: imp("./heartbeat") },
    // composition root may import every layer
    { filename: at("bot.ts"), code: imp("./presentation/handlers") },
    { filename: at("index.ts"), code: imp("./bot") },
    // a file outside bot/src is not checked
    { filename: "/repo/bot/test/handlers.test.mjs", code: imp("../src/domain/upload") },
  ],
  invalid: [
    // domain purity: no framework package, no outer layer
    {
      filename: at("domain/deep-link.ts"),
      code: imp("grammy"),
      errors: [{ messageId: "domainPure" }],
    },
    {
      filename: at("domain/upload.ts"),
      code: imp("../application/upload-reply"),
      errors: [{ messageId: "domainOnlyDomain" }],
    },
    {
      filename: at("domain/upload.ts"),
      code: imp("../infrastructure/i18n"),
      errors: [{ messageId: "domainOnlyDomain" }],
    },
    // infrastructure must not call up
    {
      filename: at("infrastructure/i18n.ts"),
      code: imp("../application/start-reply"),
      errors: [{ messageId: "infraNoOuter" }],
    },
    {
      filename: at("infrastructure/polling.ts"),
      code: imp("../presentation/handlers"),
      errors: [{ messageId: "infraNoOuter" }],
    },
    // application must not use presentation
    {
      filename: at("application/start-reply.ts"),
      code: imp("../presentation/context"),
      errors: [{ messageId: "appNoPresentation" }],
    },
    // features never import the composition root
    {
      filename: at("presentation/handlers.ts"),
      code: imp("../bot"),
      errors: [{ messageId: "noRootImport" }],
    },
    {
      filename: at("application/upload-reply.ts"),
      code: imp("../index"),
      errors: [{ messageId: "noRootImport" }],
    },
    // a file that is not in one of the four layers is reported
    {
      filename: at("misc/helper.ts"),
      code: imp("../domain/upload"),
      errors: [{ messageId: "layout" }],
    },
  ],
});
