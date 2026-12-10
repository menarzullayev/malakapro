import { Bot } from "grammy";
import { createI18n } from "./infrastructure/i18n";
import type { BotContext } from "./presentation/context";
import { registerHandlers } from "./presentation/handlers";

export interface BotOptions {
  token: string;
  webAppUrl: string;
  /** Telegram ids that get the file_id reply for uploaded media. */
  adminIds: ReadonlySet<string>;
  /** Directory with uz/, ru/, en/ Fluent locales. */
  localesDir: string;
  /** Reports a failed update (for example to Sentry). */
  onError?: (err: unknown) => void;
  /** Telegram API root; unset = https://api.telegram.org (tests point it at a local stub). */
  apiRoot?: string;
}

/**
 * Creates the bot with its i18n middleware and handlers. No network call happens here: Telegram is
 * contacted only when the caller starts polling.
 */
export function createBot(opts: BotOptions): Bot<BotContext> {
  const bot = new Bot<BotContext>(
    opts.token,
    opts.apiRoot ? { client: { apiRoot: opts.apiRoot } } : undefined,
  );
  bot.use(createI18n<BotContext>(opts.localesDir).middleware());
  registerHandlers(bot, {
    webAppUrl: opts.webAppUrl,
    adminIds: opts.adminIds,
    onError: opts.onError,
  });
  return bot;
}
