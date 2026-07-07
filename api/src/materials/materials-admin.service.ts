import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { STORAGE_PROVIDER, StorageProvider } from "../storage/storage.provider";
import { LocalStorageProvider } from "../storage/local-storage.provider";

interface TrIn {
  lang: string;
  name: string;
  description?: string;
}

interface CreateModuleDto {
  category: string;
  order?: number;
  tier?: string;
  isPremium?: boolean;
  isDemo?: boolean;
  translations: TrIn[];
  topics?: {
    order?: number;
    translations: { lang: string; name: string }[];
  }[];
}

interface UpdateModuleDto {
  category?: string;
  order?: number;
  tier?: string;
  isPremium?: boolean;
  isDemo?: boolean;
  isActive?: boolean;
}

interface UploadDto {
  type: string; // pdf | audio | video
  order?: number;
  ext?: string;
  mime?: string;
  base64: string; // fayl mazmuni (base64)
  translations: { lang: string; name: string }[];
}

const ALLOWED_TYPES = ["pdf", "audio", "video"];
const MAX_BYTES = Number(process.env.MATERIAL_MAX_BYTES ?? 10 * 1024 * 1024); // 10MB

@Injectable()
export class MaterialsAdminService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_PROVIDER) private readonly storage: StorageProvider,
  ) {}

  async createModule(dto: CreateModuleDto) {
    const module = await this.prisma.materialModule.create({
      data: {
        category: dto.category,
        order: dto.order ?? 0,
        tier: dto.tier ?? "free",
        isPremium: dto.isPremium ?? false,
        isDemo: dto.isDemo ?? false,
        translations: { create: dto.translations },
        topics: {
          create: (dto.topics ?? []).map((t, ti) => ({
            order: t.order ?? ti + 1,
            translations: { create: t.translations },
          })),
        },
      },
      include: { _count: { select: { topics: true } } },
    });
    return { id: module.id, topicsCount: module._count.topics };
  }

  async listModules() {
    const modules = await this.prisma.materialModule.findMany({
      where: { isDeleted: false },
      include: { translations: true, _count: { select: { topics: true } } },
      orderBy: { order: "asc" },
    });
    return modules.map((m) => ({
      id: m.id,
      name: m.translations.find((x) => x.lang === "uz")?.name ?? m.translations[0]?.name ?? "",
      category: m.category,
      tier: m.tier,
      isPremium: m.isPremium,
      isDemo: m.isDemo,
      topicsCount: m._count.topics,
    }));
  }

  async updateModule(id: string, dto: UpdateModuleDto) {
    const module = await this.prisma.materialModule.findUnique({ where: { id } });
    if (!module) throw new NotFoundException("Material moduli topilmadi");
    const updated = await this.prisma.materialModule.update({
      where: { id },
      data: {
        category: dto.category ?? undefined,
        order: dto.order ?? undefined,
        tier: dto.tier ?? undefined,
        isPremium: dto.isPremium ?? undefined,
        isDemo: dto.isDemo ?? undefined,
        isActive: dto.isActive ?? undefined,
      },
    });
    return { id: updated.id, updated: true };
  }

  async softDeleteModule(id: string) {
    const module = await this.prisma.materialModule.findUnique({ where: { id } });
    if (!module) throw new NotFoundException("Material moduli topilmadi");
    await this.prisma.materialModule.update({
      where: { id },
      data: { isDeleted: true, deletedAt: new Date() },
    });
    return { id, deleted: true };
  }

  // ─────────────── Mavzu (nested) ───────────────
  async createTopic(
    moduleId: string,
    dto: { order?: number; translations: { lang: string; name: string }[] },
  ) {
    const module = await this.prisma.materialModule.findFirst({
      where: { id: moduleId, isDeleted: false },
    });
    if (!module) throw new NotFoundException("Material moduli topilmadi");
    const topic = await this.prisma.materialTopic.create({
      data: {
        moduleId,
        order: dto.order ?? 0,
        translations: { create: dto.translations },
      },
    });
    return { id: topic.id, moduleId };
  }

  async softDeleteTopic(id: string) {
    const topic = await this.prisma.materialTopic.findUnique({ where: { id } });
    if (!topic) throw new NotFoundException("Mavzu topilmadi");
    await this.prisma.materialTopic.update({
      where: { id },
      data: { isDeleted: true, deletedAt: new Date() },
    });
    return { id, deleted: true };
  }

  // ─────────────── Fayl yuklash ───────────────
  /** Mavzuga fayl yuklaydi (base64 body) — StorageProvider orqali saqlaydi. */
  async upload(topicId: string, dto: UploadDto) {
    const topic = await this.prisma.materialTopic.findFirst({
      where: { id: topicId, isDeleted: false },
    });
    if (!topic) throw new NotFoundException("Mavzu topilmadi");
    if (!ALLOWED_TYPES.includes(dto.type)) {
      throw new BadRequestException("type: pdf | audio | video bo'lishi kerak");
    }
    if (!dto.base64) throw new BadRequestException("base64: fayl mazmuni yo'q");

    const buffer = Buffer.from(dto.base64, "base64");
    if (buffer.length === 0) throw new BadRequestException("Fayl bo'sh");
    if (buffer.length > MAX_BYTES) {
      throw new BadRequestException(`Fayl juda katta (max ${MAX_BYTES} bayt)`);
    }

    const count = await this.prisma.materialFile.count({
      where: { topicId, isDeleted: false },
    });
    // Avval fayl yozuvi (id kerak — storage kalitini yasash uchun).
    const file = await this.prisma.materialFile.create({
      data: {
        topicId,
        type: dto.type,
        storageKey: "",
        sizeBytes: buffer.length,
        mimeType: dto.mime ?? null,
        order: dto.order ?? count + 1,
        translations: { create: dto.translations },
      },
    });
    const ext = dto.ext ?? (dto.type === "pdf" ? "pdf" : dto.type === "audio" ? "mp3" : "mp4");
    const key = LocalStorageProvider.buildKey(topicId, file.id, ext);
    await this.storage.put(key, buffer, dto.mime);
    await this.prisma.materialFile.update({
      where: { id: file.id },
      data: { storageKey: key },
    });
    return { id: file.id, topicId, type: file.type, sizeBytes: file.sizeBytes, storageKey: key };
  }

  async softDeleteFile(id: string) {
    const file = await this.prisma.materialFile.findUnique({ where: { id } });
    if (!file) throw new NotFoundException("Fayl topilmadi");
    await this.prisma.materialFile.update({
      where: { id },
      data: { isDeleted: true, deletedAt: new Date() },
    });
    if (file.storageKey) await this.storage.delete(file.storageKey);
    return { id, deleted: true };
  }
}
