import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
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
    translations: { lang: string; content: string; explanation?: string | null }[];
    options: { order?: number; isCorrect: boolean; translations: { lang: string; text: string }[] }[];
  }[];
}

interface UpdateTestDto {
  moduleId?: string;
  timeLimit?: number;
  tier?: string;
  isDemo?: boolean;
  kind?: string;
  isActive?: boolean;
}

interface AddQuestionDto {
  type?: string;
  points?: number;
  order?: number;
  translations: { lang: string; content: string; explanation?: string | null }[];
  options: { order?: number; isCorrect: boolean; translations: { lang: string; text: string }[] }[];
}

interface UpdateQuestionDto {
  type?: string;
  points?: number;
  order?: number;
  isActive?: boolean;
  translations?: { lang: string; content: string; explanation?: string | null }[];
}

interface AddOptionDto {
  order?: number;
  isCorrect: boolean;
  translations: { lang: string; text: string }[];
}

interface UpdateOptionDto {
  order?: number;
  isCorrect?: boolean;
  translations?: { lang: string; text: string }[];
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

interface AddLessonDto {
  order?: number;
  tier?: string;
  translations: { lang: string; title: string; body: string; stepsJson?: string }[];
}

interface UpdateLessonDto {
  order?: number;
  tier?: string;
  isActive?: boolean;
  translations?: { lang: string; title: string; body: string; stepsJson?: string }[];
}

interface CreateCollectionDto {
  order?: number;
  translations: { lang: string; title: string; description?: string }[];
  testIds?: string[];
}

interface UpdateCollectionDto {
  order?: number;
  isActive?: boolean;
  testIds?: string[]; // berilsa — to'plam ichidagi testlar TO'LIQ shu ro'yxatga almashtiriladi
}

interface UpdateUserDto {
  role?: string; // faqat superadmin o'zgartira oladi (controllerda tekshiriladi)
  isPremium?: boolean;
  isBlocked?: boolean;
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
            translations: {
              create: q.translations.map((qt) => ({
                lang: qt.lang,
                content: qt.content,
                explanation: qt.explanation ?? null, // [T10]
              })),
            },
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

  /** Admin-only to'liq test detali — options.isCorrect BILAN (tahrirlash uchun). */
  async getTestDetail(id: string) {
    const test = await this.prisma.test.findFirst({
      where: { id, isDeleted: false },
      include: {
        translations: true,
        questions: {
          where: { isDeleted: false },
          orderBy: { order: "asc" },
          include: {
            translations: true,
            options: {
              where: { isDeleted: false },
              orderBy: { order: "asc" },
              include: { translations: true },
            },
          },
        },
      },
    });
    if (!test) throw new NotFoundException("Test topilmadi");
    return {
      id: test.id,
      title: test.translations.find((x) => x.lang === "uz")?.title ?? test.translations[0]?.title ?? "",
      timeLimit: test.timeLimit,
      tier: test.tier,
      isDemo: test.isDemo,
      kind: test.kind,
      isActive: test.isActive,
      questions: test.questions.map((q) => ({
        id: q.id,
        content: q.translations.find((x) => x.lang === "uz")?.content ?? q.translations[0]?.content ?? "",
        explanation: q.translations.find((x) => x.lang === "uz")?.explanation ?? q.translations[0]?.explanation ?? null, // [T10]
        points: q.points,
        order: q.order,
        options: q.options.map((o) => ({
          id: o.id,
          text: o.translations.find((x) => x.lang === "uz")?.text ?? o.translations[0]?.text ?? "",
          isCorrect: o.isCorrect,
          order: o.order,
        })),
      })),
    };
  }

  async updateTest(id: string, dto: UpdateTestDto) {
    const test = await this.prisma.test.findUnique({ where: { id } });
    if (!test) throw new NotFoundException("Test topilmadi");
    const updated = await this.prisma.test.update({
      where: { id },
      data: {
        moduleId: dto.moduleId ?? undefined,
        timeLimit: dto.timeLimit ?? undefined,
        tier: dto.tier ?? undefined,
        isDemo: dto.isDemo ?? undefined,
        kind: dto.kind ?? undefined,
        isActive: dto.isActive ?? undefined,
      },
    });
    return { id: updated.id, updated: true };
  }

  // ─────────────── Savol / Variant CRUD (mavjud testga) ───────────────
  async addQuestion(testId: string, dto: AddQuestionDto) {
    const test = await this.prisma.test.findUnique({ where: { id: testId } });
    if (!test) throw new NotFoundException("Test topilmadi");
    const question = await this.prisma.question.create({
      data: {
        testId,
        type: dto.type ?? "single_choice",
        points: dto.points ?? 1,
        order: dto.order ?? 0,
        translations: {
          create: dto.translations.map((t) => ({
            lang: t.lang,
            content: t.content,
            explanation: t.explanation ?? null, // [T10]
          })),
        },
        options: {
          create: dto.options.map((o, oi) => ({
            order: o.order ?? oi + 1,
            isCorrect: o.isCorrect,
            translations: { create: o.translations },
          })),
        },
      },
      include: { _count: { select: { options: true } } },
    });
    return { id: question.id, optionCount: question._count.options };
  }

  async updateQuestion(id: string, dto: UpdateQuestionDto) {
    const q = await this.prisma.question.findUnique({ where: { id } });
    if (!q) throw new NotFoundException("Savol topilmadi");
    await this.prisma.question.update({
      where: { id },
      data: {
        type: dto.type ?? undefined,
        points: dto.points ?? undefined,
        order: dto.order ?? undefined,
        isActive: dto.isActive ?? undefined,
      },
    });
    if (dto.translations) {
      for (const t of dto.translations) {
        await this.prisma.questionTranslation.upsert({
          where: { questionId_lang: { questionId: id, lang: t.lang } },
          create: { questionId: id, lang: t.lang, content: t.content, explanation: t.explanation ?? null },
          update: { content: t.content, ...(t.explanation !== undefined ? { explanation: t.explanation } : {}) }, // [T10]
        });
      }
    }
    return { id, updated: true };
  }

  async softDeleteQuestion(id: string) {
    const q = await this.prisma.question.findUnique({ where: { id } });
    if (!q) throw new NotFoundException("Savol topilmadi");
    await this.prisma.question.update({ where: { id }, data: { isDeleted: true } });
    return { id, deleted: true };
  }

  async addOption(questionId: string, dto: AddOptionDto) {
    const q = await this.prisma.question.findUnique({ where: { id: questionId } });
    if (!q) throw new NotFoundException("Savol topilmadi");
    const option = await this.prisma.option.create({
      data: {
        questionId,
        order: dto.order ?? 0,
        isCorrect: dto.isCorrect,
        translations: { create: dto.translations },
      },
    });
    return { id: option.id };
  }

  async updateOption(id: string, dto: UpdateOptionDto) {
    const o = await this.prisma.option.findUnique({ where: { id } });
    if (!o) throw new NotFoundException("Variant topilmadi");
    await this.prisma.option.update({
      where: { id },
      data: {
        order: dto.order ?? undefined,
        isCorrect: dto.isCorrect ?? undefined,
      },
    });
    if (dto.translations) {
      for (const t of dto.translations) {
        await this.prisma.optionTranslation.upsert({
          where: { optionId_lang: { optionId: id, lang: t.lang } },
          create: { optionId: id, lang: t.lang, text: t.text },
          update: { text: t.text },
        });
      }
    }
    return { id, updated: true };
  }

  async softDeleteOption(id: string) {
    const o = await this.prisma.option.findUnique({ where: { id } });
    if (!o) throw new NotFoundException("Variant topilmadi");
    await this.prisma.option.update({ where: { id }, data: { isDeleted: true } });
    return { id, deleted: true };
  }

  // ─────────────── Test to'plamlari (Collections) ───────────────
  async createCollection(dto: CreateCollectionDto) {
    const c = await this.prisma.testCollection.create({
      data: {
        order: dto.order ?? 0,
        translations: { create: dto.translations },
        items: dto.testIds?.length
          ? { create: dto.testIds.map((testId, i) => ({ testId, order: i + 1 })) }
          : undefined,
      },
      include: { _count: { select: { items: true } } },
    });
    return { id: c.id, testCount: c._count.items };
  }

  async listCollectionsAdmin() {
    const rows = await this.prisma.testCollection.findMany({
      where: { isDeleted: false },
      include: { translations: true, _count: { select: { items: true } } },
      orderBy: { order: "asc" },
    });
    return rows.map((c) => ({
      id: c.id,
      title: c.translations.find((x) => x.lang === "uz")?.title ?? c.translations[0]?.title ?? "",
      testCount: c._count.items,
      isActive: c.isActive,
    }));
  }

  async updateCollection(id: string, dto: UpdateCollectionDto) {
    const c = await this.prisma.testCollection.findUnique({ where: { id } });
    if (!c) throw new NotFoundException("To'plam topilmadi");
    await this.prisma.testCollection.update({
      where: { id },
      data: { order: dto.order ?? undefined, isActive: dto.isActive ?? undefined },
    });
    if (dto.testIds) {
      await this.prisma.testCollectionItem.deleteMany({ where: { collectionId: id } });
      if (dto.testIds.length) {
        await this.prisma.testCollectionItem.createMany({
          data: dto.testIds.map((testId, i) => ({ collectionId: id, testId, order: i + 1 })),
        });
      }
    }
    return { id, updated: true };
  }

  async softDeleteCollection(id: string) {
    const c = await this.prisma.testCollection.findUnique({ where: { id } });
    if (!c) throw new NotFoundException("To'plam topilmadi");
    await this.prisma.testCollection.update({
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

  // ─────────────── Dars CRUD (mavjud kursga) ───────────────
  /** Mavjud kursga yangi dars qo'shadi — translations ichida ixtiyoriy stepsJson
   * (interaktiv qadamlar: learn/choice/match/order, frontend Step shape'iga mos JSON string). */
  async addLesson(courseId: string, dto: AddLessonDto) {
    const course = await this.prisma.course.findUnique({ where: { id: courseId } });
    if (!course) throw new NotFoundException("Kurs topilmadi");
    const lesson = await this.prisma.lesson.create({
      data: {
        courseId,
        order: dto.order ?? 0,
        tier: dto.tier ?? "free",
        translations: { create: dto.translations },
      },
    });
    return { id: lesson.id };
  }

  async updateLesson(id: string, dto: UpdateLessonDto) {
    const lesson = await this.prisma.lesson.findUnique({ where: { id } });
    if (!lesson) throw new NotFoundException("Dars topilmadi");
    await this.prisma.lesson.update({
      where: { id },
      data: {
        order: dto.order ?? undefined,
        tier: dto.tier ?? undefined,
        isActive: dto.isActive ?? undefined,
      },
    });
    if (dto.translations) {
      for (const t of dto.translations) {
        await this.prisma.lessonTranslation.upsert({
          where: { lessonId_lang: { lessonId: id, lang: t.lang } },
          create: { lessonId: id, lang: t.lang, title: t.title, body: t.body, stepsJson: t.stepsJson ?? null },
          update: { title: t.title, body: t.body, stepsJson: t.stepsJson ?? null },
        });
      }
    }
    return { id, updated: true };
  }

  async softDeleteLesson(id: string) {
    const lesson = await this.prisma.lesson.findUnique({ where: { id } });
    if (!lesson) throw new NotFoundException("Dars topilmadi");
    await this.prisma.lesson.update({ where: { id }, data: { isDeleted: true, deletedAt: new Date() } });
    return { id, deleted: true };
  }

  // ─────────────── Foydalanuvchilar ───────────────
  /** Ro'yxat — qidiruv (ism/username/telegramId) + rol filtri + sahifalash. */
  async listUsers(opts: { search?: string; role?: string; page?: number; pageSize?: number }) {
    const page = Math.max(1, opts.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, opts.pageSize ?? 20));
    const where = {
      ...(opts.role ? { role: opts.role } : {}),
      ...(opts.search
        ? {
            OR: [
              { fullName: { contains: opts.search } },
              { username: { contains: opts.search } },
              { telegramId: { contains: opts.search } },
            ],
          }
        : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          telegramId: true,
          fullName: true,
          username: true,
          role: true,
          isPremium: true,
          isBlocked: true,
          createdAt: true,
        },
      }),
      this.prisma.user.count({ where }),
    ]);
    return { rows, total, page, pageSize };
  }

  /**
   * Foydalanuvchini tahrirlash — `role` MAYDONI faqat `allowRoleChange=true`
   * (chaqiruvchi superadmin) bo'lsa qabul qilinadi — imtiyoz eskalatsiyasidan himoya.
   */
  async updateUser(id: string, dto: UpdateUserDto, allowRoleChange: boolean) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException("Foydalanuvchi topilmadi");
    if (dto.role && !allowRoleChange) {
      throw new ForbiddenException("Faqat superadmin rolni o'zgartira oladi");
    }
    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        role: allowRoleChange ? (dto.role ?? undefined) : undefined,
        isPremium: dto.isPremium ?? undefined,
        isBlocked: dto.isBlocked ?? undefined,
      },
      select: { id: true, role: true, isPremium: true, isBlocked: true },
    });
    return updated;
  }

  // ─────────────── [№21] E'lonlar CRUD ───────────────
  async listAnnouncements() {
    const rows = await this.prisma.announcement.findMany({
      where: { isDeleted: false },
      include: { translations: true },
      orderBy: [{ order: "asc" }, { createdAt: "desc" }],
    });
    return rows.map((a) => ({
      id: a.id,
      isActive: a.isActive,
      order: a.order,
      startsAt: a.startsAt,
      endsAt: a.endsAt,
      title: a.translations.find((x) => x.lang === "uz")?.title ?? a.translations[0]?.title ?? "",
      body: a.translations.find((x) => x.lang === "uz")?.body ?? a.translations[0]?.body ?? null,
    }));
  }

  async createAnnouncement(dto: {
    order?: number;
    isActive?: boolean;
    startsAt?: string | null;
    endsAt?: string | null;
    translations: { lang: string; title: string; body?: string | null }[];
  }) {
    const a = await this.prisma.announcement.create({
      data: {
        order: dto.order ?? 0,
        isActive: dto.isActive ?? true,
        startsAt: dto.startsAt ? new Date(dto.startsAt) : null,
        endsAt: dto.endsAt ? new Date(dto.endsAt) : null,
        translations: {
          create: dto.translations.map((tr2) => ({ lang: tr2.lang, title: tr2.title, body: tr2.body ?? null })),
        },
      },
    });
    return { id: a.id };
  }

  async updateAnnouncement(
    id: string,
    dto: {
      order?: number;
      isActive?: boolean;
      startsAt?: string | null;
      endsAt?: string | null;
      translations?: { lang: string; title: string; body?: string | null }[];
    },
  ) {
    const a = await this.prisma.announcement.findFirst({ where: { id, isDeleted: false } });
    if (!a) throw new NotFoundException("E'lon topilmadi");
    await this.prisma.announcement.update({
      where: { id },
      data: {
        order: dto.order ?? undefined,
        isActive: dto.isActive ?? undefined,
        startsAt: dto.startsAt !== undefined ? (dto.startsAt ? new Date(dto.startsAt) : null) : undefined,
        endsAt: dto.endsAt !== undefined ? (dto.endsAt ? new Date(dto.endsAt) : null) : undefined,
      },
    });
    for (const tr2 of dto.translations ?? []) {
      await this.prisma.announcementTranslation.upsert({
        where: { announcementId_lang: { announcementId: id, lang: tr2.lang } },
        create: { announcementId: id, lang: tr2.lang, title: tr2.title, body: tr2.body ?? null },
        update: { title: tr2.title, body: tr2.body ?? null },
      });
    }
    return { id, updated: true };
  }

  async deleteAnnouncement(id: string) {
    const a = await this.prisma.announcement.findFirst({ where: { id, isDeleted: false } });
    if (!a) throw new NotFoundException("E'lon topilmadi");
    await this.prisma.announcement.update({ where: { id }, data: { isDeleted: true, isActive: false } });
    return { id, deleted: true };
  }
}
