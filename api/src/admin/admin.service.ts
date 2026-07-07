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

interface StatDef {
  key: string;
  label?: string;
  color?: string;
  initial: number;
}

interface RankDef {
  min: number;
  name: string;
  emoji?: string;
  desc?: string;
}

interface CreateSimulatorDto {
  moduleId?: string;
  order?: number;
  tier?: string;
  isDemo?: boolean;
  passPercent?: number;
  color?: string;
  stats?: StatDef[];
  ranks?: RankDef[];
  translations: { lang: string; name: string; introText?: string; description?: string }[];
  situations: {
    order?: number;
    translations: { lang: string; content: string }[];
    choices: {
      order?: number;
      statEffects?: Record<string, number>;
      translations: { lang: string; text: string }[];
    }[];
  }[];
}

interface UpdateSimulatorDto {
  moduleId?: string;
  order?: number;
  tier?: string;
  isDemo?: boolean;
  passPercent?: number;
  color?: string;
  isActive?: boolean;
  stats?: StatDef[];
  ranks?: RankDef[];
}

interface CreateCourseDto {
  moduleId?: string;
  category: string;
  order?: number;
  tier?: string;
  isPremium?: boolean;
  isDemo?: boolean;
  translations: { lang: string; title: string; description?: string }[];
  lessons: {
    order?: number;
    tier?: string;
    translations: { lang: string; title: string; body: string }[];
  }[];
}

interface UpdateCourseDto {
  moduleId?: string;
  category?: string;
  order?: number;
  tier?: string;
  isPremium?: boolean;
  isDemo?: boolean;
  isActive?: boolean;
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

  // ─────────────── Simulyator (M2) ───────────────
  async createSimulator(dto: CreateSimulatorDto) {
    const sim = await this.prisma.simulator.create({
      data: {
        moduleId: dto.moduleId ?? null,
        order: dto.order ?? 0,
        tier: dto.tier ?? "free",
        isDemo: dto.isDemo ?? false,
        passPercent: dto.passPercent ?? 60,
        color: dto.color ?? null,
        stats: JSON.stringify(dto.stats ?? []),
        ranks: JSON.stringify(dto.ranks ?? []),
        translations: { create: dto.translations },
        situations: {
          create: (dto.situations ?? []).map((s, si) => ({
            order: s.order ?? si + 1,
            translations: { create: s.translations },
            choices: {
              create: s.choices.map((c, ci) => ({
                order: c.order ?? ci + 1,
                statEffects: JSON.stringify(c.statEffects ?? {}),
                translations: { create: c.translations },
              })),
            },
          })),
        },
      },
      include: { _count: { select: { situations: true } } },
    });
    return { id: sim.id, situationCount: sim._count.situations };
  }

  async listSimulators() {
    const sims = await this.prisma.simulator.findMany({
      where: { isDeleted: false },
      include: { translations: true, _count: { select: { situations: true } } },
      orderBy: { order: "asc" },
    });
    return sims.map((s) => ({
      id: s.id,
      name: s.translations.find((x) => x.lang === "uz")?.name ?? s.translations[0]?.name ?? "",
      tier: s.tier,
      isDemo: s.isDemo,
      passPercent: s.passPercent,
      situationCount: s._count.situations,
    }));
  }

  async updateSimulator(id: string, dto: UpdateSimulatorDto) {
    const sim = await this.prisma.simulator.findUnique({ where: { id } });
    if (!sim) throw new NotFoundException("Simulyator topilmadi");
    const updated = await this.prisma.simulator.update({
      where: { id },
      data: {
        moduleId: dto.moduleId ?? undefined,
        order: dto.order ?? undefined,
        tier: dto.tier ?? undefined,
        isDemo: dto.isDemo ?? undefined,
        passPercent: dto.passPercent ?? undefined,
        color: dto.color ?? undefined,
        isActive: dto.isActive ?? undefined,
        stats: dto.stats === undefined ? undefined : JSON.stringify(dto.stats),
        ranks: dto.ranks === undefined ? undefined : JSON.stringify(dto.ranks),
      },
    });
    return { id: updated.id, updated: true };
  }

  async softDeleteSimulator(id: string) {
    const sim = await this.prisma.simulator.findUnique({ where: { id } });
    if (!sim) throw new NotFoundException("Simulyator topilmadi");
    await this.prisma.simulator.update({
      where: { id },
      data: { isDeleted: true, deletedAt: new Date() },
    });
    return { id, deleted: true };
  }

  // ─────────────── Kurs / Dars (M3) ───────────────
  async createCourse(dto: CreateCourseDto) {
    const course = await this.prisma.course.create({
      data: {
        moduleId: dto.moduleId ?? null,
        category: dto.category,
        order: dto.order ?? 0,
        tier: dto.tier ?? "free",
        isPremium: dto.isPremium ?? false,
        isDemo: dto.isDemo ?? false,
        translations: { create: dto.translations },
        lessons: {
          create: (dto.lessons ?? []).map((l, li) => ({
            order: l.order ?? li + 1,
            tier: l.tier ?? "free",
            translations: { create: l.translations },
          })),
        },
      },
      include: { _count: { select: { lessons: true } } },
    });
    return { id: course.id, lessonsCount: course._count.lessons };
  }

  async listCourses() {
    const courses = await this.prisma.course.findMany({
      where: { isDeleted: false },
      include: { translations: true, _count: { select: { lessons: true } } },
      orderBy: { order: "asc" },
    });
    return courses.map((c) => ({
      id: c.id,
      title: c.translations.find((x) => x.lang === "uz")?.title ?? c.translations[0]?.title ?? "",
      category: c.category,
      tier: c.tier,
      isPremium: c.isPremium,
      isDemo: c.isDemo,
      lessonsCount: c._count.lessons,
    }));
  }

  async updateCourse(id: string, dto: UpdateCourseDto) {
    const course = await this.prisma.course.findUnique({ where: { id } });
    if (!course) throw new NotFoundException("Kurs topilmadi");
    const updated = await this.prisma.course.update({
      where: { id },
      data: {
        moduleId: dto.moduleId ?? undefined,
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

  async softDeleteCourse(id: string) {
    const course = await this.prisma.course.findUnique({ where: { id } });
    if (!course) throw new NotFoundException("Kurs topilmadi");
    await this.prisma.course.update({
      where: { id },
      data: { isDeleted: true, deletedAt: new Date() },
    });
    return { id, deleted: true };
  }
}
