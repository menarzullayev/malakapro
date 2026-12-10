import type { Context } from "grammy";
import type { I18nFlavor } from "@grammyjs/i18n";

/** The bot context with the Fluent `ctx.t` (tg-template-ts: presentation/bot/context.ts). */
export type BotContext = Context & I18nFlavor;
