import { Body, Controller, HttpCode, NotFoundException, Param, Post } from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import type { Update } from "grammy/types";
import { BotService } from "../infrastructure/bot.service";

/**
 * Telegram webhook endpoint [MP-009].
 *
 * Yakuniy yo'l: `POST /api/v1/webhook/:secret` (global prefix `api/v1`).
 * `:secret` `WEBHOOK_SECRET` bilan solishtiriladi (Telegram `setWebhook`
 * `secret_token` bilan ham qo'shimcha himoya beriladi).
 *
 * Xavfsizlik: sir mos kelmasa yoki bot webhook rejimida bo'lmasa **404** —
 * endpoint mavjudligini oshkor qilmaymiz. Telegram javob body'sini e'tiborsiz
 * qoldiradi, shuning uchun 200 kifoya.
 *
 * `@SkipThrottle`: Telegram burst yuborishi mumkin; global 60/min limit
 * webhook'ni bloklamasligi kerak.
 */
@SkipThrottle()
@Controller("webhook")
export class WebhookController {
  constructor(private readonly bot: BotService) {}

  @Post(":secret")
  @HttpCode(200)
  async receive(@Param("secret") secret: string, @Body() update: Update) {
    const expected = process.env.WEBHOOK_SECRET;
    // Polling rejimida yoki sir noto'g'ri bo'lsa — endpoint "yo'q".
    if (!this.bot.isWebhookMode() || !expected || secret !== expected) {
      throw new NotFoundException();
    }
    await this.bot.handleUpdate(update);
    return { ok: true };
  }
}
