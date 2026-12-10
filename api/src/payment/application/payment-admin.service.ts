import { buffer } from "node:stream/consumers";
import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../shared/infrastructure/prisma/prisma.service";
import { grantPremium } from "../../shared/infrastructure/premium-access";
import { STORAGE_PROVIDER, StorageProvider } from "../../shared/domain/storage/storage.provider";
import { detectImage } from "../../shared/domain/image";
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
  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_PROVIDER) private readonly storage: StorageProvider,
  ) {}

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

  /** Yuklangan chek. Tur faqat baytlardan aniqlanadi; rasm bo'lmasa oddiy ikkilik fayl. */
  async receipt(id: string): Promise<{ id: string; mime: string; data: Buffer }> {
    const request = await this.prisma.paymentRequest.findUnique({ where: { id } });
    if (!request) throw new NotFoundException(msg("err-056"));
    const key = request.receiptStorageKey;
    if (!key || (await this.storage.size(key)) === null) {
      throw new NotFoundException(msg("err-061"));
    }
    const data = await buffer(await this.storage.getStream(key));
    return { id: request.id, mime: detectImage(data) ?? "application/octet-stream", data };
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

    // Holat, obuna va isPremium bitta tranzaksiyada: xato bo'lsa so'rov pending qoladi.
    // Holat faqat pending so'rovda o'zgaradi (yuqoridagi tekshiruv faqat tez javob uchun).
    const sub = await this.prisma.$transaction(async (tx) => {
      const decided = await tx.paymentRequest.updateMany({
        where: { id, status: "pending" },
        data: {
          status: dto.status,
          note: dto.note ?? null,
          reviewedBy: reviewerId,
          reviewedAt: new Date(),
        },
      });
      if (decided.count !== 1) return "already-reviewed";
      if (dto.status !== "approved") return null;
      return grantPremium(tx, request.userId, {
        tier: request.tier,
        expiry: (current, now) => computeExpiry(request.tier, now, current),
      });
    });
    if (sub === "already-reviewed") throw new BadRequestException(msg("err-057"));
    if (!sub) return { id, status: dto.status };

    return {
      id,
      status: dto.status,
      subscriptionId: sub.id,
      tier: request.tier,
      expiresAt: sub.expiresAt,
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
