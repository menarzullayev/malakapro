import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { Writable } from "stream";
import { PrismaService } from "../prisma/prisma.service";
import { STORAGE_PROVIDER, StorageProvider } from "../storage/storage.provider";
import { verifyToken } from "../storage/signing";
import { canAccessMaterial } from "./access";

/** Express Response'ning bizga kerak bo'lgan minimal qismi (express type'siz). */
export interface HttpResponseLike extends Writable {
  setHeader(name: string, value: string): void;
  json(body: unknown): void;
}

function tr<T extends { lang: string }>(arr: T[], lang: string): T | undefined {
  return arr.find((x) => x.lang === lang) ?? arr.find((x) => x.lang === "uz") ?? arr[0];
}

/** Signed URL amal muddati (soniya). */
const SIGNED_URL_TTL = Number(process.env.FILE_URL_TTL ?? 300);

@Injectable()
export class MaterialsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_PROVIDER) private readonly storage: StorageProvider,
  ) {}

  /** Foydalanuvchi (isPremium/role) — kirish nazorati uchun. */
  private async loadUser(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new ForbiddenException();
    return { isPremium: user.isPremium, role: user.role };
  }

  /** Material modullar ro'yxati — i18n, tier/demo, topics/files soni. */
  async list(userId: string, lang: string) {
    const user = await this.loadUser(userId);
    const modules = await this.prisma.materialModule.findMany({
      where: { isDeleted: false, isActive: true },
      include: {
        translations: true,
        topics: {
          where: { isDeleted: false, isActive: true },
          select: { _count: { select: { files: { where: { isDeleted: false } } } } },
        },
      },
      orderBy: { order: "asc" },
    });
    return modules.map((m) => ({
      id: m.id,
      name: tr(m.translations, lang)?.name ?? "",
      description: tr(m.translations, lang)?.description ?? "",
      category: m.category,
      tier: m.tier,
      isPremium: m.isPremium,
      isDemo: m.isDemo,
      topicsCount: m.topics.length,
      filesCount: m.topics.reduce((sum, t) => sum + t._count.files, 0),
      hasAccess: canAccessMaterial(m, user),
    }));
  }

  /** Material modul detali — mavzular ro'yxati (fayllar soni bilan). */
  async getModule(userId: string, id: string, lang: string) {
    const user = await this.loadUser(userId);
    const module = await this.prisma.materialModule.findFirst({
      where: { id, isDeleted: false },
      include: {
        translations: true,
        topics: {
          where: { isDeleted: false, isActive: true },
          orderBy: { order: "asc" },
          include: {
            translations: true,
            _count: { select: { files: { where: { isDeleted: false } } } },
          },
        },
      },
    });
    if (!module) throw new NotFoundException("Material moduli topilmadi");
    return {
      id: module.id,
      name: tr(module.translations, lang)?.name ?? "",
      description: tr(module.translations, lang)?.description ?? "",
      category: module.category,
      tier: module.tier,
      isPremium: module.isPremium,
      isDemo: module.isDemo,
      hasAccess: canAccessMaterial(module, user),
      topicsCount: module.topics.length,
      topics: module.topics.map((t) => ({
        id: t.id,
        name: tr(t.translations, lang)?.name ?? "",
        order: t.order,
        filesCount: t._count.files,
      })),
    };
  }

  /** Mavzu detali — fayllar ro'yxati (signed URL bilan, agar kirish bo'lsa). */
  async getTopic(userId: string, id: string, lang: string) {
    const user = await this.loadUser(userId);
    const topic = await this.prisma.materialTopic.findFirst({
      where: { id, isDeleted: false },
      include: {
        translations: true,
        module: true,
        files: {
          where: { isDeleted: false },
          orderBy: { order: "asc" },
          include: { translations: true },
        },
      },
    });
    if (!topic) throw new NotFoundException("Mavzu topilmadi");
    const hasAccess = canAccessMaterial(topic.module, user);
    return {
      id: topic.id,
      moduleId: topic.moduleId,
      name: tr(topic.translations, lang)?.name ?? "",
      order: topic.order,
      hasAccess,
      files: topic.files.map((f) => {
        // [A2] Fayl fizik yozilmagan bo'lsa (storageKey bo'sh) — downloadUrl bermaymiz;
        // klient "hali mavjud emas" halol holatini ko'rsatadi (soxta URL emas).
        const available = !!f.storageKey;
        return {
          id: f.id,
          name: tr(f.translations, lang)?.name ?? "",
          type: f.type,
          sizeBytes: f.sizeBytes,
          order: f.order,
          available,
          // URL faqat kirish bo'lsa VA fayl mavjud bo'lsa (server tomonda qayta tekshiriladi).
          downloadUrl:
            hasAccess && available ? this.storage.signedUrl(f.id, userId, SIGNED_URL_TTL) : null,
        };
      }),
    };
  }

  /**
   * Signed URL beradi (JSON). Kirish (tier/demo) serverда tekshiriladi.
   * `stream=true` bilan chaqirilsa — `streamFile` ishlatiladi.
   */
  async getDownloadUrl(userId: string, fileId: string) {
    const { file } = await this.loadFileForUser(userId, fileId);
    if (!file.storageKey) {
      throw new NotFoundException("Fayl hali yuklanmagan");
    }
    return {
      fileId: file.id,
      type: file.type,
      sizeBytes: file.sizeBytes,
      url: this.storage.signedUrl(file.id, userId, SIGNED_URL_TTL),
      expiresIn: SIGNED_URL_TTL,
    };
  }

  /**
   * Signed token'ni tekshiradi + tier/demo kirishni qayta tekshiradi va faylni
   * `res` ga stream qiladi. Token/JWT ikkalasidan biri bo'lishi mumkin (guarded route).
   */
  async streamFile(
    userId: string,
    fileId: string,
    token: string | undefined,
    res: HttpResponseLike,
  ) {
    const secret = process.env.JWT_SECRET || "dev-insecure-secret-change-me";
    if (!token || !verifyToken(fileId, userId, token, secret)) {
      throw new ForbiddenException("Token noto'g'ri yoki eskirgan");
    }
    const { file, name } = await this.loadFileForUser(userId, fileId);
    // [A4/O13] Fayl diskda mavjudligini header YUBORISHDAN OLDIN tekshiramiz:
    // yo'q bo'lsa toza 404 (500-alert spam'i emas). Real hajm HTTP uchun ham kerak.
    const realSize = file.storageKey ? await this.storage.size(file.storageKey) : null;
    if (realSize === null) {
      throw new NotFoundException("Fayl mavjud emas");
    }
    const stream = await this.storage.getStream(file.storageKey);
    // [A4] Oqim xatosi (mijoz uzilishi / disk xatosi) jarayonni yiqitmasin.
    stream.on("error", () => res.destroy());
    res.on("close", () => stream.destroy());
    const mime =
      file.mimeType ??
      (file.type === "pdf"
        ? "application/pdf"
        : file.type === "audio"
          ? "audio/mpeg"
          : file.type === "video"
            ? "video/mp4"
            : "application/octet-stream");
    res.setHeader("Content-Type", mime);
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${encodeURIComponent(name)}"`,
    );
    res.setHeader("Content-Length", String(realSize));
    stream.pipe(res);
  }

  /** Faylni yuklaydi va foydalanuvchi kirishini (tier/demo) tekshiradi. */
  private async loadFileForUser(userId: string, fileId: string) {
    const user = await this.loadUser(userId);
    const file = await this.prisma.materialFile.findFirst({
      where: { id: fileId, isDeleted: false },
      include: {
        translations: true,
        topic: { include: { module: true } },
      },
    });
    if (!file) throw new NotFoundException("Fayl topilmadi");
    if (!canAccessMaterial(file.topic.module, user)) {
      throw new ForbiddenException("Ushbu materialga kirish yopiq (premium)");
    }
    const name =
      file.translations.find((x) => x.lang === "uz")?.name ??
      file.translations[0]?.name ??
      file.id;
    return { file, name };
  }
}
