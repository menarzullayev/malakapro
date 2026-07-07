import { config } from "dotenv";
import { resolve } from "path";
config({ path: resolve(__dirname, "../../.env") });

import { Bot, InlineKeyboard } from "grammy";

const token = process.env.BOT_TOKEN;
if (!token) {
  // eslint-disable-next-line no-console
  console.error("[malakapro-bot] BOT_TOKEN yo'q");
  process.exit(1);
}
const webAppUrl = process.env.WEBAPP_URL || "https://example.com";

const bot = new Bot(token);

bot.command("start", async (ctx) => {
  const kb = new InlineKeyboard().webApp("🚀 Malaka Pro'ni ochish", webAppUrl);
  await ctx.reply(
    "Assalomu alaykum! <b>Malaka Pro</b> — ta'lim menejerlari uchun super-app.\n\nMini App'ni ochish uchun tugmani bosing 👇",
    { parse_mode: "HTML", reply_markup: kb },
  );
});

bot.catch((err) => {
  // eslint-disable-next-line no-console
  console.error("[malakapro-bot] error", err.error);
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

  const mode = process.env.BOT_MODE || "polling";
  if (mode === "polling") {
    // eslint-disable-next-line no-console
    console.log("[malakapro-bot] polling ishga tushdi");
    await bot.start();
  } else {
    // eslint-disable-next-line no-console
    console.log("[malakapro-bot] webhook rejimi — update'lar api orqali qabul qilinadi");
  }
}

void main();
