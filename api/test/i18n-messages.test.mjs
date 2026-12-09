/**
 * API messages (0007.16 slice 2): uz, ru and en define the same keys; the request locale picks the text;
 * placeholders are filled. Negative cases: an unknown language falls back to uz; a dropped key is detected.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";
import { test } from "vitest";
import {
  localeFromAcceptLanguage,
  msg,
  withLocale,
} from "../src/shared/infrastructure/i18n/request-locale.ts";

const apiDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const keys = (lang) =>
  new Set(
    readFileSync(join(apiDir, "locales", lang, "api.ftl"), "utf8")
      .split("\n")
      .map((line) => /^(err-\d+) =/.exec(line)?.[1])
      .filter(Boolean),
  );

test("uz, ru and en define the same error keys", () => {
  const uz = keys("uz");
  assert.ok(uz.size >= 90, "uz has the messages");
  assert.deepStrictEqual([...keys("ru")].sort(), [...uz].sort());
  assert.deepStrictEqual([...keys("en")].sort(), [...uz].sort());
});

test("a dropped key is detected (negative case)", () => {
  const ru = keys("ru");
  ru.delete("err-001");
  assert.notDeepStrictEqual([...ru].sort(), [...keys("uz")].sort());
});

test("the request locale picks the text; no request means uz", () => {
  assert.strictEqual(msg("err-001"), "Test topilmadi");
  assert.strictEqual(
    withLocale("ru", () => msg("err-001")),
    "Тест не найден",
  );
  assert.strictEqual(
    withLocale("en", () => msg("err-001")),
    "Test not found",
  );
});

test("placeholders are filled in the request locale", () => {
  assert.strictEqual(
    withLocale("en", () => msg("err-030", { passPercent: 70 })),
    "A certificate requires at least 70%",
  );
});

test("Accept-Language: primary tag, unknown or missing falls back to uz", () => {
  assert.strictEqual(localeFromAcceptLanguage("ru-RU,ru;q=0.9,en;q=0.8"), "ru");
  assert.strictEqual(localeFromAcceptLanguage("en"), "en");
  assert.strictEqual(localeFromAcceptLanguage("de-DE"), "uz");
  assert.strictEqual(localeFromAcceptLanguage(undefined), "uz");
});
