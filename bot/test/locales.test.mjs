/**
 * Fluent locales (0007.16): every key in uz must exist in ru and en, and the other way round.
 * A missing translation fails here, not in front of a user.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";
import { test } from "vitest";

const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "i18n", "locales");
const keys = (lang) =>
  new Set(
    readFileSync(join(dir, lang, "bot.ftl"), "utf8")
      .split("\n")
      .map((line) => /^([a-z][a-z0-9-]*) =/.exec(line)?.[1])
      .filter(Boolean),
  );

test("uz, ru and en define the same message keys", () => {
  const uz = keys("uz");
  assert.ok(uz.size >= 8, "uz has keys");
  assert.deepStrictEqual([...keys("ru")].sort(), [...uz].sort());
  assert.deepStrictEqual([...keys("en")].sort(), [...uz].sort());
});

test("a dropped key is detected (negative case)", () => {
  const uz = keys("uz");
  const ru = keys("ru");
  ru.delete("open-app");
  assert.notDeepStrictEqual([...ru].sort(), [...uz].sort());
});
