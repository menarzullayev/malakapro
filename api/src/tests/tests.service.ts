import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { RedisService } from "../redis/redis.service";
import { computeScore } from "./scoring";

function tr<T extends { lang: string }>(arr: T[], lang: string): T | undefined {
  return arr.find((x) => x.lang === lang) ?? arr.find((x) => x.lang === "uz") ?? arr[0];
}

@Injectable()
export class TestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  /** Test to'plamlari ro'yxati (jamlangan ko'rinish). */
  async listCollections(lang: string) {
    const rows = await this.prisma.testCollection.findMany({
      where: { isDeleted: false, isActive: true },
      include: { translations: true, _count: { select: { items: true } } },
      orderBy: { order: "asc" },
    });
    return rows.map((c) => ({
      id: c.id,
      title: tr(c.translations, lang)?.title ?? "",
      description: tr(c.translations, lang)?.description ?? "",
      testCount: c._count.items,
    }));
  }

  /** Bitta to'plam detali — ichidagi (real, faol) testlar ro'yxati bilan. */
  async getCollection(id: string, lang: string) {
    const c = await this.prisma.testCollection.findFirst({
      where: { id, isDeleted: false },
      include: {
        translations: true,
        items: {
          orderBy: { order: "asc" },
          include: {
            test: {
              include: { translations: true, _count: { select: { questions: true } } },
            },
          },
        },
      },
    });
    if (!c) throw new NotFoundException("To'plam topilmadi");
    return {
      id: c.id,
      title: tr(c.translations, lang)?.title ?? "",
      description: tr(c.translations, lang)?.description ?? "",
      tests: c.items
        .filter((it) => !it.test.isDeleted && it.test.isActive)
        .map((it) => ({
          id: it.test.id,
          title: tr(it.test.translations, lang)?.title ?? "",
          timeLimit: it.test.timeLimit,
          tier: it.test.tier,
          isDemo: it.test.isDemo,
          kind: it.test.kind,
          questionCount: it.test._count.questions,
        })),
    };
  }

  async list(lang: string) {
    // Cache-aside [MP-012]: testlar ro'yxati kam o'zgaradi. Redis yo'q bo'lsa
    // `cached` to'g'ridan-to'g'ri loader'ni ishga tushiradi (DB fallback).
    return this.redis.cached(`tests:list:${lang}`, 60, async () => {
      const tests = await this.prisma.test.findMany({
        where: { isDeleted: false, isActive: true },
        include: { translations: true, _count: { select: { questions: true } } },
        orderBy: { createdAt: "desc" },
      });
      return tests.map((t) => ({
        id: t.id,
        title: tr(t.translations, lang)?.title ?? "",
        timeLimit: t.timeLimit,
        tier: t.tier,
        isDemo: t.isDemo,
        kind: t.kind,
        questionCount: t._count.questions,
      }));
    });
  }

  /** Test + savollar — VARIANTLARDA is_correct YO'Q (server-only, adolat) */
  async getTest(id: string, lang: string) {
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
      title: tr(test.translations, lang)?.title ?? "",
      timeLimit: test.timeLimit,
      questions: test.questions.map((q) => ({
        id: q.id,
        content: tr(q.translations, lang)?.content ?? "",
        points: q.points,
        order: q.order,
        type: q.type,
        options: q.options.map((o) => ({
          id: o.id,
          text: tr(o.translations, lang)?.text ?? "",
          order: o.order,
        })),
      })),
    };
  }

  async startAttempt(userId: string, testId: string, lang: string) {
    const test = await this.prisma.test.findFirst({ where: { id: testId, isDeleted: false } });
    if (!test) throw new NotFoundException("Test topilmadi");
    // [FIX-1] Paywall — server fail-closed: pullik (demo bo'lmagan) testga faqat premium/admin
    if (test.tier !== "free" && !test.isDemo) {
      const u = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { isPremium: true, role: true },
      });
      const allowed = u?.role === "admin" || u?.role === "superadmin" || u?.isPremium === true;
      if (!allowed) throw new ForbiddenException("Bu test premium — tarifni yangilang");
    }
    const attempt = await this.prisma.attempt.create({
      data: { userId, testId, kind: test.kind, status: "in_progress" },
    });
    const detail = await this.getTest(testId, lang);
    return { attemptId: attempt.id, startedAt: attempt.startedAt, ...detail };
  }

  /** Javob — server to'g'ri/xatoni HISOBLAYDI (client is_correct yubormaydi) */
  async answer(userId: string, attemptId: string, questionId: string, optionId: string) {
    const attempt = await this.prisma.attempt.findUnique({ where: { id: attemptId } });
    if (!attempt || attempt.userId !== userId) throw new ForbiddenException();
    if (attempt.status !== "in_progress") throw new BadRequestException("Urinish tugagan");
    const option = await this.prisma.option.findFirst({ where: { id: optionId, questionId } });
    if (!option) throw new BadRequestException("Variant topilmadi");
    await this.prisma.answerLog.create({
      data: { attemptId, questionId, optionId, isCorrect: option.isCorrect },
    });
    return { isCorrect: option.isCorrect }; // submit'DAN KEYIN oshkor — adolatli
  }

  async finish(userId: string, attemptId: string) {
    const attempt = await this.prisma.attempt.findUnique({
      where: { id: attemptId },
      include: {
        answers: true,
        test: { include: { questions: { where: { isDeleted: false } } } },
      },
    });
    if (!attempt || attempt.userId !== userId) throw new ForbiddenException();
    const total = attempt.test?.questions.length ?? attempt.answers.length;
    const correct = attempt.answers.filter((a) => a.isCorrect).length;
    const percentage = computeScore(correct, total);
    const updated = await this.prisma.attempt.update({
      where: { id: attemptId },
      data: { status: "completed", finishedAt: new Date(), score: correct, percentage },
    });
    return { attemptId: updated.id, score: correct, total, percentage, status: updated.status };
  }

  async result(userId: string, attemptId: string) {
    const attempt = await this.prisma.attempt.findUnique({ where: { id: attemptId } });
    if (!attempt || attempt.userId !== userId) throw new ForbiddenException();
    return {
      attemptId: attempt.id,
      score: attempt.score,
      percentage: attempt.percentage,
      status: attempt.status,
      startedAt: attempt.startedAt,
      finishedAt: attempt.finishedAt,
    };
  }

  /**
   * Urinishni per-savol ko'rib chiqish — savol matni + tanlagan variant + to'g'ri
   * variant + qoldirilgan (skipped) holati. FAQAT `status==="completed"` bo'lganda
   * (adolat: to'g'ri javob faqat tugagandan keyin oshkor — xuddi answer() kabi).
   */
  async reviewAttempt(userId: string, attemptId: string, lang: string) {
    const attempt = await this.prisma.attempt.findUnique({
      where: { id: attemptId },
      include: {
        answers: true,
        test: {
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
        },
      },
    });
    if (!attempt || attempt.userId !== userId) throw new ForbiddenException();
    if (attempt.status !== "completed") {
      throw new BadRequestException("Urinish hali yakunlanmagan");
    }
    // Har savol bo'yicha oxirgi javob (bir savolga bir necha marta javob berilishi
    // nazariy jihatdan mumkin — oxirgisi hisobga olinadi, xuddi finish() kabi).
    const lastByQuestion = new Map<string, (typeof attempt.answers)[number]>();
    for (const a of attempt.answers) {
      const prev = lastByQuestion.get(a.questionId);
      if (!prev || a.answeredAt > prev.answeredAt) lastByQuestion.set(a.questionId, a);
    }
    const questions = (attempt.test?.questions ?? []).map((q) => {
      const log = lastByQuestion.get(q.id);
      const yourOption = log?.optionId ? q.options.find((o) => o.id === log.optionId) : undefined;
      const correctOption = q.options.find((o) => o.isCorrect);
      return {
        questionId: q.id,
        content: tr(q.translations, lang)?.content ?? "",
        order: q.order,
        points: q.points,
        skipped: !log,
        yourOptionId: log?.optionId ?? null,
        yourText: yourOption ? tr(yourOption.translations, lang)?.text ?? "" : null,
        isCorrect: log?.isCorrect ?? false,
        correctOptionId: correctOption?.id ?? null,
        correctText: correctOption ? tr(correctOption.translations, lang)?.text ?? "" : null,
      };
    });
    return {
      attemptId: attempt.id,
      testTitle: tr(attempt.test?.translations ?? [], lang)?.title ?? "",
      questions,
    };
  }

  async myAttempts(userId: string) {
    const attempts = await this.prisma.attempt.findMany({
      where: { userId },
      orderBy: { startedAt: "desc" },
      take: 50,
      include: { test: { include: { translations: true, _count: { select: { questions: true } } } } },
    });
    return attempts.map((a) => ({
      attemptId: a.id,
      testTitle: tr(a.test?.translations ?? [], "uz")?.title ?? "Test",
      score: a.score,
      total: a.test?._count.questions ?? 0,
      percentage: a.percentage,
      status: a.status,
      startedAt: a.startedAt,
      finishedAt: a.finishedAt,
    }));
  }
}
