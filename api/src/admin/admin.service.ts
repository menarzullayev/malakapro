import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

interface TrIn {
  lang: string;
  title?: string;
  content?: string;
  text?: string;
  description?: string;
}

interface CreateTestDto {
  moduleId?: string;
  timeLimit?: number;
  tier?: string;
  isDemo?: boolean;
  kind?: string;
  translations: { lang: string; title: string; description?: string }[];
  questions: {
    type?: string;
    points?: number;
    order?: number;
    translations: { lang: string; content: string }[];
    options: { order?: number; isCorrect: boolean; translations: { lang: string; text: string }[] }[];
  }[];
}

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async createTest(dto: CreateTestDto) {
    const test = await this.prisma.test.create({
      data: {
        moduleId: dto.moduleId ?? null,
        timeLimit: dto.timeLimit ?? 0,
        tier: dto.tier ?? "free",
        isDemo: dto.isDemo ?? false,
        kind: dto.kind ?? "test",
        translations: { create: dto.translations },
        questions: {
          create: (dto.questions ?? []).map((q, qi) => ({
            type: q.type ?? "single_choice",
            points: q.points ?? 1,
            order: q.order ?? qi + 1,
            translations: { create: q.translations },
            options: {
              create: q.options.map((o, oi) => ({
                order: o.order ?? oi + 1,
                isCorrect: o.isCorrect,
                translations: { create: o.translations },
              })),
            },
          })),
        },
      },
      include: { _count: { select: { questions: true } } },
    });
    return { id: test.id, questionCount: test._count.questions };
  }

  async listTests() {
    const tests = await this.prisma.test.findMany({
      where: { isDeleted: false },
      include: { translations: true, _count: { select: { questions: true } } },
      orderBy: { createdAt: "desc" },
    });
    return tests.map((t) => ({
      id: t.id,
      title: t.translations.find((x) => x.lang === "uz")?.title ?? t.translations[0]?.title ?? "",
      tier: t.tier,
      isDemo: t.isDemo,
      questionCount: t._count.questions,
    }));
  }

  async softDelete(id: string) {
    const test = await this.prisma.test.findUnique({ where: { id } });
    if (!test) throw new NotFoundException("Test topilmadi");
    await this.prisma.test.update({
      where: { id },
      data: { isDeleted: true, deletedAt: new Date() },
    });
    return { id, deleted: true };
  }
}
