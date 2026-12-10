import { config } from "dotenv";
import { resolve } from "path";
config({ path: resolve(__dirname, "../../.env") });

import { closeSync, openSync, utimesSync } from "fs";
import { createBot } from "./bot";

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

const bot = createBot({
  token,
  webAppUrl,
  adminIds: ADMIN_IDS,
  localesDir: resolve(__dirname, "../src/i18n/locales"),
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

void main().catch((e) => {
  console.error("[malakapro-bot] ishga tushmadi", e);
  process.exit(1);
});
