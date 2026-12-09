import { config } from "dotenv";
import { resolve } from "path";
config({ path: resolve(__dirname, "../../.env") });

import { closeSync, openSync, utimesSync } from "fs";
import { Bot, Context, InlineKeyboard } from "grammy";
import { I18n, I18nFlavor } from "@grammyjs/i18n";

/** The bot context with the Fluent `ctx.t` (tg-template-ts: presentation/bot/context.ts). */
type BotContext = Context & I18nFlavor;

/**
 * Heartbeat — jarayon PID-namespace tufayli jaildan `ps` bilan ko'rinmaydi.
 * Shu fayl mtime'i "bot tirik" signalidir (watchdog shuni o'qiydi).
 */
const HEARTBEAT = "/home/hsm/logs/malakapro/bot.heartbeat";
function beat(): void {
  try {
    utimesSync(HEARTBEAT, new Date(), new Date());
  } catch {
    try {
      closeSync(openSync(HEARTBEAT, "w"));
    } catch {
      /* log papkasi yo'q — e'tibor bermaymiz */
    }
  }
}

// Jim o'lishning oldini olamiz: sabab HAR DOIM logga tushsin.
process.on("unhandledRejection", (e) => {
  console.error("[malakapro-bot] unhandledRejection", e);
});
process.on("uncaughtException", (e) => {
  console.error("[malakapro-bot] uncaughtException", e);
});

const token = process.env.BOT_TOKEN;
if (!token) {
  console.error("[malakapro-bot] BOT_TOKEN yo'q");
  process.exit(1);
}
const webAppUrl = process.env.WEBAPP_URL || "https://example.com";
// [gibrid] Faqat adminlar media yuborganda file_id qaytariladi (oddiy userga sizmasin).
const ADMIN_IDS = new Set(
  (process.env.ROOT_TELEGRAM_IDS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
);

const bot = new Bot<BotContext>(token);

// Fluent messages (0007.16, as in the tg-template-ts bot): uz by default; Telegram's language_code picks ru or en.
// useIsolating off: no bidi marks around variables inside Telegram HTML messages.
const i18n = new I18n<BotContext>({
  defaultLocale: "uz",
  directory: resolve(__dirname, "../src/i18n/locales"),
  fluentBundleOptions: { useIsolating: false },
});
bot.use(i18n.middleware());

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
function appUrlWith(target: string): string {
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
function appUrlWithRef(ref: string): string {
  try {
    const u = new URL(webAppUrl);
    u.searchParams.set("ref", ref);
    return u.toString();
  } catch {
    return webAppUrl;
  }
}

bot.command("start", async (ctx) => {
  const payload = (ctx.match ?? "").trim();
  // [referral] `ref_<id>` — do'st taklif havolasi: Mini App'ga ?ref= bilan uzatamiz.
  if (payload.startsWith("ref_")) {
    await ctx.reply(ctx.t("referral-invite"), {
      parse_mode: "HTML",
      reply_markup: new InlineKeyboard().webApp(ctx.t("open-app"), appUrlWithRef(payload)),
    });
    return;
  }
  const target = Object.hasOwn(START_TARGETS, payload) ? payload : "";
  const url = appUrlWith(target);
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
    if (!ADMIN_IDS.has(String(ctx.from?.id))) return;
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

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

/**
 * Deploy paytida eski nusxa o'ldirilsa ham Telegram uning long-poll ulanishini
 * ~30 soniyagacha ushlab turadi va yangi nusxa `409 Conflict` oladi. Ilgari bu
 * jarayonni butunlay o'ldirar edi (supervisor yo'q — bot o'lik qolardi).
 * Endi 409/tarmoq xatosida qayta urinamiz.
 */
async function startWithRetry(): Promise<void> {
  const MAX_TRIES = 24; // ~2 daqiqa
  for (let i = 1; i <= MAX_TRIES; i++) {
    try {
      await bot.start({
        onStart: () => {
          console.log("[malakapro-bot] polling ishga tushdi");
        },
      });
      return; // bot.stop() chaqirilganda normal chiqish
    } catch (e) {
      const code = (e as { error_code?: number }).error_code;
      const fatal = code != null && code !== 409;
      if (fatal || i === MAX_TRIES) throw e;

      console.warn(
        `[malakapro-bot] ${code ?? "tarmoq"} — 5s dan keyin qayta urinish (${i}/${MAX_TRIES})`,
      );
      await sleep(5000);
    }
  }
}

async function main(): Promise<void> {
  await bot.api
    .setChatMenuButton({
      menu_button: { type: "web_app", text: "Malaka Pro", web_app: { url: webAppUrl } },
    })
    .catch(() => undefined);
  await bot.api
    .setMyCommands([{ command: "start", description: "Botni ishga tushirish" }])
    .catch(() => undefined);

  beat();
  setInterval(beat, 30_000).unref(); // tirik ekanini doimiy bildiradi (retry paytida ham)

  const mode = process.env.BOT_MODE || "polling";
  if (mode === "polling") {
    await startWithRetry();
  } else {
    console.log("[malakapro-bot] webhook rejimi — update'lar api orqali qabul qilinadi");
  }
}

// Testlar uchun (handler'ni Telegram'siz tekshirish): jonli oqimga ta'sir qilmaydi.
export { bot };

void main().catch((e) => {
  console.error("[malakapro-bot] ishga tushmadi", e);
  process.exit(1);
});
