import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { createHmac } from "crypto";
import type { AuthResponse, Lang, Role, UserDto } from "@malakapro/shared";
import { PrismaService } from "../../shared/infrastructure/prisma/prisma.service";
import { evaluateRefresh, refreshExpiry } from "../domain/refresh-rotation";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  /** Telegram WebApp initData ni HMAC bilan tekshirish */
  private verifyInitData(initData: string): Record<string, string> & { id: number } {
    const token = process.env.BOT_TOKEN;
    if (!token) throw new UnauthorizedException("BOT_TOKEN sozlanmagan");
    const params = new URLSearchParams(initData);
    const hash = params.get("hash");
    if (!hash) throw new UnauthorizedException("initData: hash yo'q");
    params.delete("hash");
    const dataCheckString = [...params.entries()]
      .map(([k, v]) => `${k}=${v}`)
      .sort()
      .join("\n");
    const secret = createHmac("sha256", "WebAppData").update(token).digest();
    const computed = createHmac("sha256", secret).update(dataCheckString).digest("hex");
    if (computed !== hash) throw new UnauthorizedException("initData: imzo noto'g'ri");
    const authDate = Number(params.get("auth_date") ?? 0);
    if (!authDate || Math.floor(Date.now() / 1000) - authDate > 86400) {
      throw new UnauthorizedException("initData: eskirgan");
    }
    const userJson = params.get("user");
    if (!userJson) throw new UnauthorizedException("initData: user yo'q");
    // userJson is covered by the HMAC check above (Telegram-signed), so this cast is the trust boundary.
    return JSON.parse(userJson) as Record<string, string> & { id: number };
  }

  async login(initData: string): Promise<AuthResponse> {
    const tg = this.verifyInitData(initData);
    const telegramId = String(tg.id);
    const roots = (process.env.ROOT_TELEGRAM_IDS ?? "").split(",").map((s) => s.trim());
    const isSuper = roots.includes(telegramId);
    const fullName = [tg.first_name, tg.last_name].filter(Boolean).join(" ") || "User";
    // Yangi foydalanuvchi HAR DOIM o'zbek tili bilan boshlanadi — Telegram
    // `language_code`'iga tayanmaymiz (auditoriya o'zbek, lekin ko'p hollarda
    // Telegram mijoz tili inglizcha bo'ladi). Til faqat foydalanuvchining O'ZI
    // "Tilni tanlang" ekranida yoki Profildan ochiq tanlashi bilan o'zgaradi.
    const language: Lang = "uz";

    const user = await this.prisma.user.upsert({
      where: { telegramId },
      create: {
        telegramId,
        fullName,
        username: tg.username ?? null,
        language,
        role: isSuper ? "superadmin" : "user",
      },
      update: {
        fullName,
        username: tg.username ?? null,
        ...(isSuper ? { role: "superadmin" } : {}),
      },
    });
    if (user.isBlocked) throw new UnauthorizedException("Hisob bloklangan");
    return this.issue(user);
  }

  /**
   * Refresh token rotatsiyasi [MP-088, ADR-0030]. Taqdim etilgan tokenning
   * `jti` (RefreshToken qatori) holatini tekshiradi; qabul qilinsa eskisini
   * bekor qiladi va YANGI token beradi. Bekor qilingan/mavjud bo'lmagan token
   * qayta ishlatishga urinilsa RAD etiladi (reuse detection).
   */
  async refresh(refreshToken: string): Promise<AuthResponse> {
    let decoded: { sub: string; typ?: string; jti?: string };
    try {
      decoded = this.jwt.verify(refreshToken);
    } catch {
      throw new UnauthorizedException("refresh: noto'g'ri");
    }
    if (decoded.typ !== "refresh") throw new UnauthorizedException("refresh: tur noto'g'ri");
    if (!decoded.jti) throw new UnauthorizedException("refresh: jti yo'q");

    const stored = await this.prisma.refreshToken.findUnique({ where: { id: decoded.jti } });
    const decision = evaluateRefresh(
      stored ? { revokedAt: stored.revokedAt, expiresAt: stored.expiresAt } : null,
    );
    if (!decision.ok) {
      throw new UnauthorizedException(`refresh: rad etildi (${decision.reason})`);
    }

    const user = await this.prisma.user.findUnique({ where: { id: decoded.sub } });
    if (!user) throw new UnauthorizedException("refresh: user topilmadi");
    if (user.isBlocked) throw new UnauthorizedException("Hisob bloklangan");

    if (!stored) throw new UnauthorizedException("refresh: rad etildi");
    // Eski tokenni bekor qilamiz (rotatsiya) — endi qayta ishlatilmaydi.
    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    return this.issue(user);
  }

  async profile(userId: string): Promise<UserDto> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException();
    return this.toDto(user);
  }

  private toDto(user: {
    id: string;
    telegramId: string;
    fullName: string;
    language: string;
    isPremium: boolean;
    role: string;
  }): UserDto {
    return {
      id: user.id,
      telegramId: user.telegramId,
      fullName: user.fullName,
      language: user.language as Lang,
      isPremium: user.isPremium,
      role: user.role as Role,
    };
  }

  private async issue(user: {
    id: string;
    telegramId: string;
    fullName: string;
    language: string;
    isPremium: boolean;
    role: string;
  }): Promise<AuthResponse> {
    const accessToken = this.jwt.sign(
      { sub: user.id, tid: user.telegramId, role: user.role },
      { expiresIn: Number(process.env.JWT_ACCESS_TTL ?? 3600) },
    );

    // Refresh rotatsiyasi [MP-088]: har token bir DB qatori (jti) bilan bog'lanadi.
    const ttl = Number(process.env.JWT_REFRESH_TTL ?? 2592000);
    const row = await this.prisma.refreshToken.create({
      data: { userId: user.id, expiresAt: refreshExpiry(ttl) },
    });
    const refreshToken = this.jwt.sign(
      { sub: user.id, typ: "refresh", jti: row.id },
      { expiresIn: ttl },
    );
    return { user: this.toDto(user), accessToken, refreshToken };
  }
}
