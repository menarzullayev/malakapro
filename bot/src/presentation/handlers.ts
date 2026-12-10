import { InlineKeyboard, type Bot } from "grammy";
import { planStartReply } from "../application/start-reply";
import { planUploadReply } from "../application/upload-reply";
import type { BotContext } from "./context";

export interface HandlerOptions {
  webAppUrl: string;
  /** Telegram ids that get the file_id reply for uploaded media. */
  adminIds: ReadonlySet<string>;
  /** Reports a failed update (for example to Sentry). The error is logged either way. */
  onError?: (err: unknown) => void;
}

/** Registers /start, the admin media reply and the error log on the bot. */
export function registerHandlers(bot: Bot<BotContext>, opts: HandlerOptions): void {
  bot.command("start", async (ctx) => {
    const reply = planStartReply((ctx.match ?? "").trim(), opts.webAppUrl);
    await ctx.reply(ctx.t(reply.text), {
      parse_mode: "HTML",
      reply_markup: new InlineKeyboard().webApp(ctx.t(reply.button), reply.url),
    });
  });

  /**
   * [gibrid] Admin media (video/audio/photo/document) yuborsa — Telegram file_id'ni
   * qaytaradi. Admin uni Mini App admin panelida "Telegram media qo'shish"ga joylaydi
   * (katta video o'z serverimizda saqlanmaydi). Oddiy foydalanuvchiga file_id BERILMAYDI.
   */
  bot.on(
    ["message:video", "message:audio", "message:voice", "message:photo", "message:document"],
    async (ctx) => {
      const upload = planUploadReply(ctx.from?.id, opts.adminIds, ctx.message);
      if (!upload) return;
      await ctx.reply(ctx.t("admin-file-id", { type: upload.type, fileId: upload.fileId }), {
        parse_mode: "HTML",
      });
    },
  );

  bot.catch((err) => {
    // Context for the log line: ids and the update kind only, never the message text.
    const { update } = err.ctx;
    const kind = Object.keys(update).find((k) => k !== "update_id") ?? "unknown";
    console.error("[malakapro-bot] error", {
      update_id: update.update_id,
      user_id: err.ctx.from?.id,
      chat_id: err.ctx.chat?.id,
      kind,
      err: err.error,
    });
    opts.onError?.(err.error);
  });
}
