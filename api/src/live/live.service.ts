import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { addScore, rankLeaderboard } from "./scoring";

function tr<T extends { lang: string }>(arr: T[], lang: string): T | undefined {
  return arr.find((x) => x.lang === lang) ?? arr.find((x) => x.lang === "uz") ?? arr[0];
}

function parseIds(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const val = JSON.parse(raw);
    return Array.isArray(val) ? val.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

@Injectable()
export class LiveService {
  constructor(private readonly prisma: PrismaService) {}

  /** Eng dolzarb sessiya (active > scheduled > finished, eng yangisi) + ishtirokchilar soni. */
  private async sessionInfo(liveTestId: string): Promise<{ status: string | null; participantCount: number }> {
    const session = await this.prisma.liveSession.findFirst({
      where: { liveTestId, status: { in: ["scheduled", "active", "finished"] } },
      orderBy: { createdAt: "desc" },
    });
    if (!session) return { status: null, participantCount: 0 };
    const participantCount = await this.prisma.liveParticipant.count({ where: { sessionId: session.id } });
    return { status: session.status, participantCount };
  }

  /** Faol/rejalashtirilgan jonli testlar ro'yxati (i18n) — real sessiya holati + ishtirokchi soni. */
  async list(lang: string) {
    const tests = await this.prisma.liveTest.findMany({
      where: { isDeleted: false, isActive: true },
      include: { translations: true },
      orderBy: [{ scheduledTime: "asc" }, { createdAt: "desc" }],
    });
    return Promise.all(
      tests.map(async (t) => {
        const info = await this.sessionInfo(t.id);
        return {
          id: t.id,
          name: tr(t.translations, lang)?.name ?? "",
          description: tr(t.translations, lang)?.description ?? "",
          scheduledTime: t.scheduledTime,
          timeLimitMinutes: t.timeLimitMinutes,
          basePoints: t.basePoints,
          tier: t.tier,
          isPremium: t.isPremium,
          questionCount: parseIds(t.questionIds).length,
          perQuestionSeconds: t.perQuestionSeconds,
          sessionStatus: info.status,
          participantCount: info.participantCount,
        };
      }),
    );
  }

  /** Jonli test detali — SAVOL VARIANTLARIDA is_correct YO'Q (server-only). */
  async getLiveTest(id: string, lang: string) {
    const test = await this.prisma.liveTest.findFirst({
      where: { id, isDeleted: false },
      include: { translations: true },
    });
    if (!test) throw new NotFoundException("Jonli test topilmadi");
    const questionIds = parseIds(test.questionIds);
    const questions = await this.loadQuestions(questionIds, lang);
    const info = await this.sessionInfo(test.id);
    return {
      id: test.id,
      name: tr(test.translations, lang)?.name ?? "",
      description: tr(test.translations, lang)?.description ?? "",
      scheduledTime: test.scheduledTime,
      timeLimitMinutes: test.timeLimitMinutes,
      basePoints: test.basePoints,
      tier: test.tier,
      isPremium: test.isPremium,
      perQuestionSeconds: test.perQuestionSeconds,
      sessionStatus: info.status,
      participantCount: info.participantCount,
      questions,
    };
  }

  /** M1 Question'larni id massivi bo'yicha yuklaydi — is_correct YUBORILMAYDI. */
  private async loadQuestions(questionIds: string[], lang: string) {
    if (questionIds.length === 0) return [];
    const rows = await this.prisma.question.findMany({
      where: { id: { in: questionIds }, isDeleted: false },
      include: {
        translations: true,
        options: {
          where: { isDeleted: false },
          orderBy: { order: "asc" },
          include: { translations: true },
        },
      },
    });
    // questionIds tartibini saqlash.
    const byId = new Map(rows.map((q) => [q.id, q]));
    return questionIds
      .map((qid) => byId.get(qid))
      .filter((q): q is NonNullable<typeof q> => Boolean(q))
      .map((q) => ({
        id: q.id,
        content: tr(q.translations, lang)?.content ?? "",
        points: q.points,
        options: q.options.map((o) => ({
          id: o.id,
          text: tr(o.translations, lang)?.text ?? "",
          order: o.order,
        })),
      }));
  }

  /** Sessiyaga qo'shilish — bugungi active sessiyani oladi/yaratadi + ishtirokchi. */
  async join(userId: string, liveTestId: string) {
    const test = await this.prisma.liveTest.findFirst({
      where: { id: liveTestId, isDeleted: false, isActive: true },
    });
    if (!test) throw new NotFoundException("Jonli test topilmadi");

    // Ochiq (scheduled|active) sessiyani top yoki yarat.
    let session = await this.prisma.liveSession.findFirst({
      where: { liveTestId, status: { in: ["scheduled", "active"] } },
      orderBy: { createdAt: "desc" },
    });
    if (!session) {
      session = await this.prisma.liveSession.create({
        data: { liveTestId, status: "active" },
      });
    }

    const participant = await this.prisma.liveParticipant.upsert({
      where: { sessionId_userId: { sessionId: session.id, userId } },
      create: { sessionId: session.id, userId },
      update: {},
    });

    return {
      sessionId: session.id,
      liveTestId,
      status: session.status,
      participantId: participant.id,
      score: participant.score,
      isCompleted: participant.isCompleted,
    };
  }

  /**
   * Savolni ko'rsatishни server-tomonda belgilaydi — `perQuestionSeconds`
   * bo'lsa shu vaqtdan boshlab deadline hisoblanadi (answer()да tekshiriladi).
   * Ixtiyoriy (client chaqirmasa ham eski xatti-harakat saqlanadi).
   */
  async markQuestionView(userId: string, sessionId: string): Promise<void> {
    const participant = await this.prisma.liveParticipant.findUnique({
      where: { sessionId_userId: { sessionId, userId } },
    });
    if (!participant) return;
    await this.prisma.liveParticipant.update({
      where: { id: participant.id },
      data: { questionStartedAt: new Date() },
    });
  }

  /**
   * Javobni server-side baholaydi (M1 Option.isCorrect asosida) va ishtirokchi
   * ballini yangilaydi. is_correct javob YUBORILGANDAN KEYIN oshkor — adolatli.
   * `perQuestionSeconds` sozlangan bo'lsa — muddat o'tган javobga ball berilmaydi
   * (to'g'ri/xato haqiqati saqlanadi, faqat ball nolga teng — halol timeout).
   */
  async answer(userId: string, sessionId: string, questionId: string, optionId: string) {
    const session = await this.prisma.liveSession.findUnique({
      where: { id: sessionId },
      include: { liveTest: true },
    });
    if (!session) throw new NotFoundException("Sessiya topilmadi");
    if (session.status === "finished") throw new BadRequestException("Sessiya tugagan");

    const participant = await this.prisma.liveParticipant.findUnique({
      where: { sessionId_userId: { sessionId, userId } },
    });
    if (!participant) throw new ForbiddenException("Sessiyaga qo'shilmagansiz");

    const questionIds = parseIds(session.liveTest.questionIds);
    if (!questionIds.includes(questionId)) {
      throw new BadRequestException("Savol bu jonli testga tegishli emas");
    }
    const option = await this.prisma.option.findFirst({
      where: { id: optionId, questionId, isDeleted: false },
    });
    if (!option) throw new BadRequestException("Variant topilmadi");

    const perQ = session.liveTest.perQuestionSeconds;
    const timedOut =
      !!perQ &&
      !!participant.questionStartedAt &&
      Date.now() - participant.questionStartedAt.getTime() > perQ * 1000;

    const nextScore = timedOut
      ? participant.score
      : addScore(participant.score, option.isCorrect, session.liveTest.basePoints);
    await this.prisma.liveParticipant.update({
      where: { id: participant.id },
      data: { score: nextScore, questionStartedAt: null },
    });

    // isCorrect — HAQIQIY fakt (to'g'ri/xato tanlov); timedOut — ball berilmagani
    // (muddat o'tgani) alohida bayroq — foydalanuvchini chalg'itmaslik uchun ikkalasi ham oshkor.
    return { isCorrect: option.isCorrect, score: nextScore, timedOut };
  }

  /** Ishtirokchini tugatilgan deb belgilaydi. */
  async complete(userId: string, sessionId: string) {
    const participant = await this.prisma.liveParticipant.findUnique({
      where: { sessionId_userId: { sessionId, userId } },
    });
    if (!participant) throw new ForbiddenException("Sessiyaga qo'shilmagansiz");
    const updated = await this.prisma.liveParticipant.update({
      where: { id: participant.id },
      data: { isCompleted: true },
    });
    return { score: updated.score, isCompleted: updated.isCompleted };
  }

  /** Sessiya leaderboard'i (ball bo'yicha saralangan, rank bilan). */
  async leaderboard(sessionId: string) {
    const session = await this.prisma.liveSession.findUnique({ where: { id: sessionId } });
    if (!session) throw new NotFoundException("Sessiya topilmadi");
    const rows = await this.prisma.liveParticipant.findMany({
      where: { sessionId },
      include: { user: true },
    });
    const ranked = rankLeaderboard(
      rows.map((p) => ({
        userId: p.userId,
        fullName: p.user.fullName,
        score: p.score,
        isCompleted: p.isCompleted,
      })),
    );
    return { sessionId, status: session.status, leaderboard: ranked };
  }

  /** Leaderboard'ni liveTestId bo'yicha (ochiq sessiya) qaytaradi (REST uchun). */
  async leaderboardByTest(liveTestId: string) {
    const session = await this.prisma.liveSession.findFirst({
      where: { liveTestId, status: { in: ["scheduled", "active", "finished"] } },
      orderBy: { createdAt: "desc" },
    });
    if (!session) return { sessionId: null, status: null, leaderboard: [] };
    return this.leaderboard(session.id);
  }

  /** Sessiyani tugatadi (barcha ishtirokchilarni yakuniy holatga o'tkazadi). */
  async endSession(sessionId: string) {
    const session = await this.prisma.liveSession.findUnique({ where: { id: sessionId } });
    if (!session) throw new NotFoundException("Sessiya topilmadi");
    await this.prisma.liveSession.update({
      where: { id: sessionId },
      data: { status: "finished", finishedAt: new Date() },
    });
    return this.leaderboard(sessionId);
  }
}
