import { Injectable } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import { PrismaService } from "../prisma/prisma.service";
import { logger } from "../common/logger";
import { shouldActivateNow, shouldFinishNow } from "./scheduler";

/**
 * Jonli sessiya scheduler [MP-056].
 *
 * Har daqiqa:
 *  1) `scheduledTime` yetgan faol testlar uchun (ochiq sessiyasi bo'lmasa)
 *     `active` sessiya YARATADI — idempotent (ochiq sessiya bor bo'lsa tegmaydi).
 *  2) vaqt chegarasidan oshgan `active` sessiyalarni `finished`ga o'tkazadi.
 *
 * Sof qaror predikatlari `scheduler.ts`da (unit-test qilingan); bu servis
 * faqat DB o'qish/yozishni bog'laydi.
 */
@Injectable()
export class LiveSchedulerService {
  constructor(private readonly prisma: PrismaService) {}

  @Cron(CronExpression.EVERY_MINUTE, { name: "live-session-tick" })
  async tick(now: Date = new Date()): Promise<void> {
    try {
      const activated = await this.activateDue(now);
      const finished = await this.finishExpired(now);
      if (activated > 0 || finished > 0) {
        logger.info("live_scheduler_tick", { activated, finished });
      }
    } catch (e) {
      // Scheduler hech qachon jarayonni yiqitmasin — best-effort.
      logger.error("live_scheduler_error", { error: (e as Error).message });
    }
  }

  /** `scheduledTime` yetgan testlar uchun (agar ochiq sessiya yo'q bo'lsa) active sessiya yaratadi. */
  private async activateDue(now: Date): Promise<number> {
    const tests = await this.prisma.liveTest.findMany({
      where: { isDeleted: false, isActive: true, scheduledTime: { not: null } },
      select: { id: true, scheduledTime: true, isActive: true, isDeleted: true },
    });
    let activated = 0;
    for (const test of tests) {
      if (!shouldActivateNow(test, now)) continue;
      // Idempotent: allaqachon ochiq (scheduled|active) sessiya bo'lsa yaratmaymiz.
      const open = await this.prisma.liveSession.findFirst({
        where: { liveTestId: test.id, status: { in: ["scheduled", "active"] } },
        select: { id: true },
      });
      if (open) continue;
      await this.prisma.liveSession.create({
        data: { liveTestId: test.id, status: "active" },
      });
      activated++;
    }
    return activated;
  }

  /** Vaqt chegarasidan oshgan active sessiyalarni finished qiladi. */
  private async finishExpired(now: Date): Promise<number> {
    const sessions = await this.prisma.liveSession.findMany({
      where: { status: "active" },
      select: { id: true, createdAt: true, liveTest: { select: { timeLimitMinutes: true } } },
    });
    let finished = 0;
    for (const s of sessions) {
      const limit = s.liveTest.timeLimitMinutes;
      // Vaqt chegarasi + 1 daqiqa bufer; chegara 0 bo'lsa avtomatik yakunlanmaydi.
      const durationMs = limit > 0 ? (limit + 1) * 60 * 1000 : 0;
      if (!shouldFinishNow(s.createdAt, now, durationMs)) continue;
      await this.prisma.liveSession.update({
        where: { id: s.id },
        data: { status: "finished", finishedAt: now },
      });
      finished++;
    }
    return finished;
  }
}
