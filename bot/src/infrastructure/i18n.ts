import { I18n } from "@grammyjs/i18n";
import type { Context } from "grammy";

/**
 * Fluent messages (0007.16, as in the tg-template-ts bot): uz by default; Telegram's language_code picks ru or en.
 * useIsolating off: no bidi marks around variables inside Telegram HTML messages.
 */
export function createI18n<C extends Context>(localesDir: string): I18n<C> {
  return new I18n<C>({
    defaultLocale: "uz",
    directory: localesDir,
    fluentBundleOptions: { useIsolating: false },
  });
}
