import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../shared/infrastructure/prisma/prisma.service";
import { computeExpiry } from "../domain/subscription";
import { msg } from "../../shared/infrastructure/i18n/request-locale";

interface ReviewDto {
  status: "approved" | "rejected";
  note?: string;
}

interface SettingsDto {
  cardNumber?: string;
  cardHolder?: string;
  instructions?: string;
  priceStandart?: number;
  pricePro?: number;
}

@Injectable()
export class PaymentAdminService {
  constructor(private readonly prisma: PrismaService) {}

  /** Barcha to'lov so'rovlari (filtr: status). */
  async listRequests(status?: string) {
    const rows = await this.prisma.paymentRequest.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { user: { select: { id: true, fullName: true, username: true } } },
    });
    return rows.map((r) => ({
      id: r.id,
      userId: r.userId,
      userName: r.user.fullName,
      username: r.user.username,
      tier: r.tier,
      amount: r.amount,
      method: r.method,
      status: r.status,
      note: r.note,
      hasReceipt: !!r.receiptStorageKey,
      createdAt: r.createdAt,
      reviewedAt: r.reviewedAt,
      reviewedBy: r.reviewedBy,
    }));
  }

  /**
   * To'lov so'rovini tasdiqlaydi/rad etadi.
   * approve → obuna yaratadi/uzaytiradi (mavjud faolni uzaytiradi) + user.isPremium=true.
   */
  async review(id: string, reviewerId: string, dto: ReviewDto) {
    if (dto.status !== "approved" && dto.status !== "rejected") {
      throw new BadRequestException(msg("err-055"));
    }
    const request = await this.prisma.paymentRequest.findUnique({ where: { id } });
    if (!request) throw new NotFoundException(msg("err-056"));
    if (request.status !== "pending") {
      throw new BadRequestException(msg("err-057"));
    }

    const updated = await this.prisma.paymentRequest.update({
      where: { id },
      data: {
        status: dto.status,
        note: dto.note ?? null,
        reviewedBy: reviewerId,
        reviewedAt: new Date(),
      },
    });

    if (dto.status !== "approved") {
      return { id: updated.id, status: updated.status };
    }

    // Tasdiqlash: mavjud faol obunani uzaytiramiz yoki yangi yaratamiz.
    const now = Date.now();
    const existing = await this.prisma.subscription.findFirst({
      where: {
        userId: request.userId,
        status: "active",
        expiresAt: { gt: new Date() },
      },
      orderBy: { expiresAt: "desc" },
    });
    const currentExpiry = existing?.expiresAt ? existing.expiresAt.getTime() : null;
    const expiresAt = new Date(computeExpiry(request.tier, now, currentExpiry));

    let subscriptionId: string;
    if (existing) {
      const sub = await this.prisma.subscription.update({
        where: { id: existing.id },
        data: { tier: request.tier, expiresAt, status: "active" },
      });
      subscriptionId = sub.id;
    } else {
      const sub = await this.prisma.subscription.create({
        data: {
          userId: request.userId,
          tier: request.tier,
          startedAt: new Date(now),
          expiresAt,
          status: "active",
        },
      });
      subscriptionId = sub.id;
    }

    await this.prisma.user.update({
      where: { id: request.userId },
      data: { isPremium: true },
    });

    return {
      id: updated.id,
      status: updated.status,
      subscriptionId,
      tier: request.tier,
      expiresAt,
    };
  }

  /** To'lov sozlamalari (karta+summa) — bo'lmasa default qatorni yaratadi. */
  async getSettings() {
    const s = await this.prisma.paymentSettings.upsert({
      where: { id: "singleton" },
      create: { id: "singleton" },
      update: {},
    });
    return {
      cardNumber: s.cardNumber,
      cardHolder: s.cardHolder,
      instructions: s.instructions,
      priceStandart: s.priceStandart,
      pricePro: s.pricePro,
      updatedAt: s.updatedAt,
    };
  }

  /** Sozlamani yangilaydi. */
  async updateSettings(dto: SettingsDto) {
    const s = await this.prisma.paymentSettings.upsert({
      where: { id: "singleton" },
      create: {
        id: "singleton",
        cardNumber: dto.cardNumber ?? "",
        cardHolder: dto.cardHolder ?? "",
        instructions: dto.instructions ?? "",
        priceStandart: dto.priceStandart ?? 0,
        pricePro: dto.pricePro ?? 0,
      },
      update: {
        cardNumber: dto.cardNumber ?? undefined,
        cardHolder: dto.cardHolder ?? undefined,
        instructions: dto.instructions ?? undefined,
        priceStandart: dto.priceStandart ?? undefined,
        pricePro: dto.pricePro ?? undefined,
      },
    });
    return {
      cardNumber: s.cardNumber,
      cardHolder: s.cardHolder,
      instructions: s.instructions,
      priceStandart: s.priceStandart,
      pricePro: s.pricePro,
      updatedAt: s.updatedAt,
    };
  }
}
