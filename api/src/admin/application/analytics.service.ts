import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../shared/infrastructure/prisma/prisma.service";
import { buildAnalytics, type AnalyticsResult } from "../domain/analytics";

/**
 * Read-only KPI agregatori. Prisma'dан count/select qiladi va sof
 * `buildAnalytics` funksiyasiga uzatadi (hisob mantiqi test qilinadi).
 */
@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async overview(): Promise<AnalyticsResult> {
    const [
      totalUsers,
      premiumUsers,
      attempts,
      simulatorAttempts,
      lessonAttempts,
      paymentRequests,
      certificates,
      liveParticipations,
      duels,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { isPremium: true } }),
      this.prisma.attempt.findMany({ select: { status: true } }),
      this.prisma.simulatorAttempt.findMany({ select: { status: true } }),
      this.prisma.lessonAttempt.findMany({ select: { status: true } }),
      this.prisma.paymentRequest.findMany({ select: { status: true, amount: true } }),
      this.prisma.certificate.count({ where: { isDeleted: false } }),
      this.prisma.liveParticipant.count(),
      this.prisma.duel.count(),
    ]);

    return buildAnalytics({
      totalUsers,
      premiumUsers,
      attempts,
      simulatorAttempts,
      lessonAttempts,
      paymentRequests,
      certificates,
      liveParticipations,
      duels,
    });
  }
}
