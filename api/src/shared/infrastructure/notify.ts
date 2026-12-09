import { logger } from "./logger";
import { markTelegramOk, telegramApiBase } from "./telegram-health";

/**
 * Telegram admin alert [ADR-0024].
 * ROOT_TELEGRAM_IDS ro'yxatidagi admin(lar)ga xabar yuboradi (best-effort).
 * Xabar yuborishning o'zi xato bersa, hech qachon tashlamaydi (log qiladi).
 */
export async function notifyAdmin(text: string): Promise<void> {
  const token = process.env.BOT_TOKEN;
  const ids = (process.env.ROOT_TELEGRAM_IDS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (!token || ids.length === 0) return; // sozlanmagan — jimgina o'tkazamiz

  const body = text.length > 3900 ? text.slice(0, 3900) + "…" : text;
  await Promise.all(
    ids.map(async (chatId) => {
      try {
        const res = await fetch(`${telegramApiBase()}/bot${token}/sendMessage`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ chat_id: chatId, text: body, parse_mode: "HTML" }),
        });
        if (!res.ok) {
          logger.warn("notifyAdmin: telegram javob xatosi", { chatId, status: res.status });
        } else {
          markTelegramOk();
        }
      } catch (e) {
        logger.warn("notifyAdmin: yuborilmadi", { chatId, err: (e as Error).message });
      }
    }),
  );
}
