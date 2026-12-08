import { Module } from "@nestjs/common";
import { BotService } from "./infrastructure/bot.service";
import { WebhookController } from "./presentation/webhook.controller";

/**
 * Bot webhook modul [MP-009]. `BOT_MODE=webhook` bo'lganда faollashadi;
 * aks holda controller 404 qaytaradi (polling — jonli standart rejim).
 */
@Module({
  providers: [BotService],
  controllers: [WebhookController],
})
export class WebhookModule {}
