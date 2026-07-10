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

// [T16] Sertifikatga yaroqlilik chegarasi — certificates.service bilan BIR manba (env).
const CERT_PASS_PERCENT = Number(process.env.CERT_PASS_PERCENT ?? 60);
// [T1] Deadline'dan keyingi tarmoq-kechikish uchun imtiyoz oynasi.
const DEADLINE_GRACE_MS = 30_000;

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

  /**
   * [T7] Test detali — kirish nazorati bilan: inactive test oddiy foydalanuvchiga
   * ko'rinmaydi, premium test esa attempt ochmasdan ham to'lovsiz o'qilmaydi
   * (startAttempt'dagi FIX-1 fail-closed naqshi shu yerga ham).
   */
  async getTest(userId: string, id: string, lang: string) {
    const test = await this.prisma.test.findFirst({
      where: { id, isDeleted: false },
      select: { tier: true, isDemo: true, isActive: true },
    });
    if (!test) throw new NotFoundException("Test topilmadi");
    const gated = test.tier !== "free" && !test.isDemo;
    if (!test.isActive || gated) {
      const u = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { isPremium: true, role: true },
      });
      const isAdmin = u?.role === "admin" || u?.role === "superadmin";
      if (!test.isActive && !isAdmin) throw new NotFoundException("Test topilmadi");
      if (gated && !isAdmin && u?.isPremium !== true) {
        throw new ForbiddenException("Bu test premium — tarifni yangilang");
      }
    }
    return this.loadTestDetail(id, lang);
  }

  /** Test + savollar — VARIANTLARDA is_correct YO'Q (server-only, adolat). Kirish nazorati YO'Q — chaqiruvchi tekshiradi. */
  private async loadTestDetail(id: string, lang: string) {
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
    // [T7] isActive ham shart — o'chirib qo'yilgan test ID orqali boshlanmasin
    const test = await this.prisma.test.findFirst({
      where: { id: testId, isDeleted: false, isActive: true },
    });
    if (!test) throw new NotFoundException("Test topilmadi");
    // [T2] Mavjud in_progress urinish bo'lsa — yangisini ochmaymiz, O'SHANI qaytaramiz
    // (TMA swipe-down'da mehnat yo'qolmasin); muddati o'tgan bo'lsa avval yakunlaymiz.
    const existing = await this.prisma.attempt.findFirst({
      where: { userId, testId, status: "in_progress" },
      orderBy: { startedAt: "desc" },
    });
    if (existing) {
      const dl = this.deadlineOf(existing.startedAt, test.timeLimit);
      if (dl && Date.now() > dl.getTime() + DEADLINE_GRACE_MS) {
        await this.finalizeAttempt(existing.id);
      } else {
        return this.attemptPayload(existing, test.timeLimit, lang, true);
      }
    }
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
    return this.attemptPayload(attempt, test.timeLimit, lang, false);
  }

  /**
   * [T2] Urinish payload'i — savollar + (resume'da) berilgan javoblar.
   * Javoblarda faqat allaqachon submit paytida oshkor bo'lgan isCorrect bor — adolatga mos.
   */
  private async attemptPayload(
    attempt: { id: string; testId: string | null; startedAt: Date },
    timeLimit: number | null | undefined,
    lang: string,
    resumed: boolean,
  ) {
    const detail = await this.loadTestDetail(attempt.testId ?? "", lang);
    const deadline = this.deadlineOf(attempt.startedAt, timeLimit);
    let answers: { questionId: string; optionId: string; isCorrect: boolean }[] = [];
    if (resumed) {
      const logs = await this.prisma.answerLog.findMany({
        where: { attemptId: attempt.id },
        orderBy: { answeredAt: "asc" },
      });
      const last = new Map<string, (typeof logs)[number]>();
      for (const a of logs) last.set(a.questionId, a); // asc — oxirgisi qoladi
      answers = [...last.values()]
        .filter((a) => a.optionId)
        .map((a) => ({ questionId: a.questionId, optionId: a.optionId as string, isCorrect: a.isCorrect }));
    }
    return {
      attemptId: attempt.id,
      startedAt: attempt.startedAt,
      deadlineAt: deadline ? deadline.toISOString() : null,
      serverNow: new Date().toISOString(),
      resumed,
      answers,
      ...detail,
    };
  }

  /**
   * [T2] Foydalanuvchining aktiv (in_progress) urinishi — resume uchun.
   * Muddati o'tganlar lazy yakunlanadi; topilmasa null.
   */
  async activeAttempt(userId: string, lang: string) {
    const open = await this.prisma.attempt.findMany({
      where: { userId, status: "in_progress", testId: { not: null } },
      orderBy: { startedAt: "desc" },
      include: { test: { select: { timeLimit: true, isDeleted: true, isActive: true } } },
      take: 10,
    });
    for (const a of open) {
      if (!a.test || a.test.isDeleted) continue;
      const dl = this.deadlineOf(a.startedAt, a.test.timeLimit);
      if (dl && Date.now() > dl.getTime() + DEADLINE_GRACE_MS) {
        await this.finalizeAttempt(a.id);
        continue;
      }
      return this.attemptPayload(a, a.test.timeLimit, lang, true);
    }
    return null;
  }

  /** [T1] timeLimit>0 bo'lsa deadline; aks holda null. */
  private deadlineOf(startedAt: Date, timeLimit: number | null | undefined): Date | null {
    if (!timeLimit || timeLimit <= 0) return null;
    return new Date(startedAt.getTime() + timeLimit * 60_000);
  }

  /**
   * [T6/T16] Yakuniy hisob — YAGONA semantika: har savol bo'yicha OXIRGI javob
   * (reviewAttempt bilan bir xil), faqat testning haqiqiy savollari sanaladi
   * (begona savol log'i score bermaydi). Skipped/passed ham shu yerdan.
   */
  private async computeFinish(attemptId: string) {
    const attempt = await this.prisma.attempt.findUnique({
      where: { id: attemptId },
      include: {
        answers: true,
        test: {
          select: {
            passScore: true,
            questions: { where: { isDeleted: false }, select: { id: true } },
          },
        },
      },
    });
    if (!attempt) throw new NotFoundException("Urinish topilmadi");
    const validIds = new Set((attempt.test?.questions ?? []).map((q) => q.id));
    const lastByQuestion = new Map<string, (typeof attempt.answers)[number]>();
    for (const a of attempt.answers) {
      if (validIds.size > 0 && !validIds.has(a.questionId)) continue;
      const prev = lastByQuestion.get(a.questionId);
      if (!prev || a.answeredAt > prev.answeredAt) lastByQuestion.set(a.questionId, a);
    }
    const answered = lastByQuestion.size;
    const total = validIds.size > 0 ? validIds.size : answered;
    const correct = [...lastByQuestion.values()].filter((a) => a.isCorrect).length;
    const percentage = computeScore(correct, total);
    const passThreshold = attempt.test?.passScore ?? 60;
    return {
      attempt,
      result: {
        attemptId: attempt.id,
        testId: attempt.testId, // [T29] qayta urinish CTA uchun
        score: correct,
        total,
        percentage,
        skipped: Math.max(0, total - answered),
        passed: percentage >= passThreshold,
        passThreshold,
        certEligible: percentage >= CERT_PASS_PERCENT,
        certThreshold: CERT_PASS_PERCENT, // [T32] near-miss undovi uchun
        status: "completed" as const,
      },
    };
  }

  /** [T1] Yakunlash — idempotent: allaqachon completed bo'lsa qayta yozmaydi. */
  private async finalizeAttempt(attemptId: string) {
    const { attempt, result } = await this.computeFinish(attemptId);
    if (attempt.status === "in_progress") {
      await this.prisma.attempt.update({
        where: { id: attemptId },
        data: {
          status: "completed",
          finishedAt: new Date(),
          score: result.score,
          percentage: result.percentage,
        },
      });
    }
    return result;
  }

  /** Javob — server to'g'ri/xatoni HISOBLAYDI (client is_correct yubormaydi) */
  async answer(userId: string, attemptId: string, questionId: string, optionId: string) {
    const attempt = await this.prisma.attempt.findUnique({
      where: { id: attemptId },
      include: { test: { select: { timeLimit: true } } },
    });
    if (!attempt || attempt.userId !== userId) throw new ForbiddenException();
    if (attempt.status !== "in_progress") throw new BadRequestException("Urinish tugagan");
    // [T1] Deadline serverda: muddat (+grace) o'tgan bo'lsa javob QABUL QILINMAYDI,
    // urinish lazy yakunlanadi — client {expired} bilan natijaga o'tadi.
    const deadline = this.deadlineOf(attempt.startedAt, attempt.test?.timeLimit);
    if (deadline && Date.now() > deadline.getTime() + DEADLINE_GRACE_MS) {
      await this.finalizeAttempt(attemptId);
      return { isCorrect: false, expired: true };
    }
    // [T6] Variant o'sha savolga, savol esa o'sha testga tegishli bo'lishi shart
    const option = await this.prisma.option.findFirst({
      where: {
        id: optionId,
        questionId,
        isDeleted: false,
        question: {
          isDeleted: false,
          ...(attempt.testId ? { testId: attempt.testId } : {}),
        },
      },
    });
    if (!option) throw new BadRequestException("Variant topilmadi");
    await this.prisma.answerLog.create({
      data: { attemptId, questionId, optionId, isCorrect: option.isCorrect },
    });
    return { isCorrect: option.isCorrect }; // submit'DAN KEYIN oshkor — adolatli
  }

  async finish(userId: string, attemptId: string) {
    const attempt = await this.prisma.attempt.findUnique({
      where: { id: attemptId },
      select: { userId: true },
    });
    if (!attempt || attempt.userId !== userId) throw new ForbiddenException();
    return this.finalizeAttempt(attemptId);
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
    // [T16] Xulosa — computeFinish bilan BIR semantika (oxirgi javob, faqat test
    // savollari); TestResult va AttemptReview endi bitta raqamni ko'rsatadi.
    const totalQ = questions.length;
    const answered = questions.filter((q) => !q.skipped).length;
    const correct = questions.filter((q) => q.isCorrect).length;
    const percentage = computeScore(correct, totalQ);
    const passThreshold = attempt.test?.passScore ?? 60;
    return {
      attemptId: attempt.id,
      testId: attempt.testId, // [T29] review'dan qayta urinish uchun
      testTitle: tr(attempt.test?.translations ?? [], lang)?.title ?? "",
      summary: {
        score: correct,
        total: totalQ,
        percentage,
        skipped: totalQ - answered,
        passed: percentage >= passThreshold,
        passThreshold,
      },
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
