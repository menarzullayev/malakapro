import { config } from "dotenv";
import { resolve } from "path";
config({ path: resolve(__dirname, "../../.env") });

import { createBot } from "./bot";
import { beat } from "./infrastructure/heartbeat";
import { initSentry, captureError } from "./infrastructure/sentry";
import { startOperations } from "./infrastructure/operations";
import { startWithRetry } from "./infrastructure/polling";

initSentry(); // no-op unless SENTRY_DSN is set

// Jim o'lishning oldini olamiz: sabab HAR DOIM logga tushsin (va Sentry'ga ketadi, agar yoqilgan bo'lsa).
process.on("unhandledRejection", (e) => {
  console.error("[malakapro-bot] unhandledRejection", e);
  captureError(e);
});
process.on("uncaughtException", (e) => {
  console.error("[malakapro-bot] uncaughtException", e);
  captureError(e);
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

const bot = createBot({
  token,
  webAppUrl,
  adminIds: ADMIN_IDS,
  localesDir: resolve(__dirname, "../src/i18n/locales"),
  onError: captureError,
});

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

  startOperations({ env: process.env, getMe: () => bot.api.getMe() });

  const mode = process.env.BOT_MODE || "polling";
  if (mode === "polling") {
    await startWithRetry(bot);
  } else {
    console.log("[malakapro-bot] webhook rejimi — update'lar api orqali qabul qilinadi");
  }
}

void main().catch((e) => {
  console.error("[malakapro-bot] ishga tushmadi", e);
  captureError(e);
  process.exit(1);
});
