import { AsyncLocalStorage } from "node:async_hooks";
import { resolve } from "node:path";
import { Fluent } from "@grammyjs/i18n";

// API messages (0007.16 slice 2): one Fluent instance (the @grammyjs/i18n 1.1.2 Fluent, pinned centrally).
// The request's locale is kept in AsyncLocalStorage, so exception constructors call t(key) without a
// locale parameter. Locale files: api/locales/<lang>/api.ftl (the same keys in uz, ru and en).
export const LOCALES = ["uz", "ru", "en"] as const;
export type Locale = (typeof LOCALES)[number];
const DEFAULT_LOCALE: Locale = "uz";
const LOCALE_DIR = resolve(__dirname, "../../../../locales");

const store = new AsyncLocalStorage<Locale>();
const fluent = new Fluent();
for (const locale of LOCALES) {
  fluent.addTranslationSync({
    locales: locale,
    filePath: resolve(LOCALE_DIR, locale, "api.ftl"),
    isDefault: locale === DEFAULT_LOCALE,
    bundleOptions: { useIsolating: false },
  });
}

/** Primary language of an Accept-Language header if the API has it, else uz. */
export function localeFromAcceptLanguage(header: string | undefined): Locale {
  const primary = (header ?? "").split(",")[0]?.trim().slice(0, 2).toLowerCase() ?? "";
  return (LOCALES as readonly string[]).includes(primary) ? (primary as Locale) : DEFAULT_LOCALE;
}

/** Runs fn with the request locale; use as an express middleware around next(). */
export function withLocale<T>(locale: Locale, fn: () => T): T {
  return store.run(locale, fn);
}

/** Message text in the current request's locale (uz outside a request). */
export function msg(key: string, vars?: Record<string, string | number>): string {
  return fluent.translate(store.getStore() ?? DEFAULT_LOCALE, key, vars);
}
