import { Bot, Context, InlineKeyboard } from "grammy";
import { I18n, I18nFlavor } from "@grammyjs/i18n";

/** The bot context with the Fluent `ctx.t` (tg-template-ts: presentation/bot/context.ts). */
type BotContext = Context & I18nFlavor;

export interface BotOptions {
  token: string;
  webAppUrl: string;
  /** Telegram ids that get the file_id reply for uploaded media. */
  adminIds: ReadonlySet<string>;
  /** Directory with uz/, ru/, en/ Fluent locales. */
  localesDir: string;
}

/**
 * [№14] Deep-link payloadlari: `/start <target>` (re-engagement xabarlaridagi
 * tugmadan keladi). `?startapp=` ishlatilmaydi — u BotFather'да "Main Mini App"
 * yoqilishini talab qiladi (has_main_web_app), aks holda klient
 * "Bot Application not found" deydi. `?start=` esa har doim ishlaydi.
 * Target Mini App'ga URL query (`?p=`) orqali uzatiladi.
 */
const START_TARGETS: Record<string, string> = {
  tests: "target-tests",
  live: "target-live",
  review: "target-review",
  psycho: "target-psycho",
};

/** `?p=<target>` ni xavfsiz qo'shadi (yo'l/slash normallashtiriladi). */
function appUrlWith(webAppUrl: string, target: string): string {
  if (!target) return webAppUrl;
  try {
    const u = new URL(webAppUrl);
    u.searchParams.set("p", target);
    return u.toString();
  } catch {
    return webAppUrl;
  }
}

/** [referral] `?ref=ref_<id>` — Mini App birinchi kirishда avto-claim qiladi. */
function appUrlWithRef(webAppUrl: string, ref: string): string {
  try {
    const u = new URL(webAppUrl);
    u.searchParams.set("ref", ref);
    return u.toString();
  } catch {
    return webAppUrl;
  }
}

/**
 * Creates the bot with its i18n middleware and handlers. No network call happens here: Telegram is
 * contacted only when the caller starts polling.
 */
export function createBot(opts: BotOptions): Bot<BotContext> {
  const bot = new Bot<BotContext>(opts.token);

  // Fluent messages (0007.16, as in the tg-template-ts bot): uz by default; Telegram's language_code picks ru or en.
  // useIsolating off: no bidi marks around variables inside Telegram HTML messages.
  const i18n = new I18n<BotContext>({
    defaultLocale: "uz",
    directory: opts.localesDir,
    fluentBundleOptions: { useIsolating: false },
  });
  bot.use(i18n.middleware());

  bot.command("start", async (ctx) => {
    const payload = (ctx.match ?? "").trim();
    // [referral] `ref_<id>` — do'st taklif havolasi: Mini App'ga ?ref= bilan uzatamiz.
    if (payload.startsWith("ref_")) {
      await ctx.reply(ctx.t("referral-invite"), {
        parse_mode: "HTML",
        reply_markup: new InlineKeyboard().webApp(
          ctx.t("open-app"),
          appUrlWithRef(opts.webAppUrl, payload),
        ),
      });
      return;
    }
    const target = Object.hasOwn(START_TARGETS, payload) ? payload : "";
    const url = appUrlWith(opts.webAppUrl, target);
    const label = target ? ctx.t(START_TARGETS[target]) : ctx.t("open-app");
    const text = target ? ctx.t("start-continue") : ctx.t("start-default");
    await ctx.reply(text, {
      parse_mode: "HTML",
      reply_markup: new InlineKeyboard().webApp(label, url),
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
      if (!opts.adminIds.has(String(ctx.from?.id))) return;
      const msg = ctx.message;
      let fileId = "";
      let type = "";
      if (msg?.video) {
        fileId = msg.video.file_id;
        type = "video";
      } else if (msg?.audio) {
        fileId = msg.audio.file_id;
        type = "audio";
      } else if (msg?.voice) {
        fileId = msg.voice.file_id;
        type = "audio";
      } else if (msg?.photo?.length) {
        fileId = msg.photo[msg.photo.length - 1].file_id; // eng katta o'lcham
        type = "image";
      } else if (msg?.document) {
        fileId = msg.document.file_id;
        const m = msg.document.mime_type ?? "";
        type = m.startsWith("video/")
          ? "video"
          : m.startsWith("audio/")
            ? "audio"
            : m.startsWith("image/")
              ? "image"
              : "document";
      }
      if (!fileId) return;
      await ctx.reply(ctx.t("admin-file-id", { type, fileId }), { parse_mode: "HTML" });
    },
  );

  bot.catch((err) => {
    console.error("[malakapro-bot] error", err.error);
  });

  return bot;
}
