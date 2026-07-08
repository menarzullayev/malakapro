import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { addScore, botScore, duelWinner } from "./scoring";

const DUEL_BASE_POINTS = 100;
const DUEL_QUESTION_COUNT = 5;
const BOT_ACCURACY = 0.6;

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
export class DuelService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Duel boshlaydi. `opponentId` bo'lmasa bot bilan (user2Id=null).
   * `liveTestId` berilsa uning savollari, aks holda mavjud savollardan
   * DUEL_QUESTION_COUNT ta tanlanadi.
   */
  async start(userId: string, opts: { opponentId?: string; liveTestId?: string; lang?: string } = {}) {
    const questionIds = await this.pickQuestionIds(opts.liveTestId);
    if (questionIds.length === 0) {
      throw new BadRequestException("Duel uchun savol yo'q");
    }

    let opponentId: string | null = null;
    if (opts.opponentId && opts.opponentId !== userId) {
      const opp = await this.prisma.user.findUnique({ where: { id: opts.opponentId } });
      if (!opp) throw new NotFoundException("Raqib topilmadi");
      opponentId = opp.id;
    }
    const vsBot = opponentId === null;

    const duel = await this.prisma.duel.create({
      data: {
        user1Id: userId,
        user2Id: opponentId,
        questionIds: JSON.stringify(questionIds),
        status: "active",
        // Bot fallback: raqib bali darhol hisoblanadi (server-side, ko'rinmas).
        score2: vsBot ? botScore(questionIds.length, DUEL_BASE_POINTS, BOT_ACCURACY) : 0,
      },
    });

    const questions = await this.loadQuestions(questionIds, opts.lang ?? "uz");
    return {
      duelId: duel.id,
      vsBot,
      opponentId,
      status: duel.status,
      basePoints: DUEL_BASE_POINTS,
      questions,
      // score2 (bot/raqib bali) client'ga oshkor QILINMAYDI — natijada ko'rinadi.
    };
  }

  /**
   * Real 1v1 matchmaking navbatiga qo'shiladi. Boshqa kutayotgan (topilmagan)
   * foydalanuvchi bo'lsa — DARHOL Duel yaratiladi (haqiqiy raqib, score2
   * BOT kabi oldindan hisoblanmaydi — har ikki tomon o'z answer() chaqiruvi
   * bilan yangilaydi). Topilmasa — navbatga qo'shiladi, keyin queueStatus
   * orqali poll qilinadi. Frontend timeout'da halol botga o'tadi (startDuel).
   */
  async joinQueue(userId: string, lang: string) {
    const existing = await this.prisma.duelQueue.findUnique({ where: { userId } });
    if (existing) {
      if (existing.matchedDuelId) {
        const dto = await this.buildDuelStartFor(existing.matchedDuelId, userId, lang);
        await this.prisma.duelQueue.deleteMany({ where: { userId } });
        return { matched: true, duel: dto };
      }
      return { matched: false, queued: true };
    }

    const other = await this.prisma.duelQueue.findFirst({
      where: { userId: { not: userId }, matchedDuelId: null },
      orderBy: { createdAt: "asc" },
    });

    if (other) {
      const questionIds = await this.pickQuestionIds();
      if (questionIds.length === 0) throw new BadRequestException("Duel uchun savol yo'q");
      const duel = await this.prisma.$transaction(async (tx) => {
        const created = await tx.duel.create({
          data: {
            user1Id: userId,
            user2Id: other.userId,
            questionIds: JSON.stringify(questionIds),
            status: "active",
          },
        });
        await tx.duelQueue.updateMany({
          where: { userId: other.userId, matchedDuelId: null },
          data: { matchedDuelId: created.id },
        });
        return created;
      });
      const dto = await this.buildDuelStartFor(duel.id, userId, lang);
      return { matched: true, duel: dto };
    }

    await this.prisma.duelQueue.create({ data: { userId, lang } });
    return { matched: false, queued: true };
  }

  /** Navbat holatini so'raydi (poll) — boshqa user topib, Duel yaratsa shu yerdan bilinadi. */
  async queueStatus(userId: string, lang: string) {
    const row = await this.prisma.duelQueue.findUnique({ where: { userId } });
    if (!row) return { matched: false, queued: false };
    if (row.matchedDuelId) {
      const dto = await this.buildDuelStartFor(row.matchedDuelId, userId, lang);
      await this.prisma.duelQueue.deleteMany({ where: { userId } });
      return { matched: true, duel: dto };
    }
    return { matched: false, queued: true };
  }

  /** Navbatdan chiqish (bekor qilish/timeout/unmount) — halol tozalash. */
  async leaveQueue(userId: string): Promise<{ left: boolean }> {
    await this.prisma.duelQueue.deleteMany({ where: { userId } });
    return { left: true };
  }

  /** DuelStart DTO'ni CHAQIRUVCHI nuqtai nazaridan quradi (opponentId/ism tomonga qarab farqlanadi). */
  private async buildDuelStartFor(duelId: string, forUserId: string, lang: string) {
    const duel = await this.prisma.duel.findUnique({
      where: { id: duelId },
      include: { user1: true, user2: true },
    });
    if (!duel) throw new NotFoundException("Duel topilmadi");
    const questionIds = parseIds(duel.questionIds);
    const questions = await this.loadQuestions(questionIds, lang);
    const isUser1 = duel.user1Id === forUserId;
    const opponentId = isUser1 ? duel.user2Id : duel.user1Id;
    const opponentName = isUser1 ? (duel.user2?.fullName ?? null) : duel.user1.fullName;
    return {
      duelId: duel.id,
      vsBot: false,
      opponentId,
      opponentName,
      status: duel.status,
      basePoints: DUEL_BASE_POINTS,
      questions,
    };
  }

  /** Duel javobini server-side baholaydi va user1 (chaqiruvchi) balini yangilaydi. */
  async answer(userId: string, duelId: string, questionId: string, optionId: string) {
    const duel = await this.prisma.duel.findUnique({ where: { id: duelId } });
    if (!duel) throw new NotFoundException("Duel topilmadi");
    if (duel.status === "finished") throw new BadRequestException("Duel tugagan");
    const isUser1 = duel.user1Id === userId;
    const isUser2 = duel.user2Id === userId;
    if (!isUser1 && !isUser2) throw new ForbiddenException();

    const questionIds = parseIds(duel.questionIds);
    if (!questionIds.includes(questionId)) {
      throw new BadRequestException("Savol bu duelga tegishli emas");
    }
    const option = await this.prisma.option.findFirst({
      where: { id: optionId, questionId, isDeleted: false },
    });
    if (!option) throw new BadRequestException("Variant topilmadi");

    const field = isUser1 ? "score1" : "score2";
    const current = isUser1 ? duel.score1 : duel.score2;
    const next = addScore(current, option.isCorrect, DUEL_BASE_POINTS);
    await this.prisma.duel.update({ where: { id: duelId }, data: { [field]: next } });

    return { isCorrect: option.isCorrect, score: next };
  }

  /** Duelni tugatadi va natijani (g'olib) qaytaradi. */
  async finish(userId: string, duelId: string) {
    const duel = await this.prisma.duel.findUnique({ where: { id: duelId } });
    if (!duel) throw new NotFoundException("Duel topilmadi");
    if (duel.user1Id !== userId && duel.user2Id !== userId) throw new ForbiddenException();
    if (duel.status !== "finished") {
      await this.prisma.duel.update({
        where: { id: duelId },
        data: { status: "finished", finishedAt: new Date() },
      });
    }
    return this.buildResult(duel.id);
  }

  /** Duel natijasi (g'olib, ballar). */
  async result(userId: string, duelId: string) {
    const duel = await this.prisma.duel.findUnique({ where: { id: duelId } });
    if (!duel) throw new NotFoundException("Duel topilmadi");
    if (duel.user1Id !== userId && duel.user2Id !== userId) throw new ForbiddenException();
    return this.buildResult(duel.id);
  }

  private async buildResult(duelId: string) {
    const duel = await this.prisma.duel.findUnique({
      where: { id: duelId },
      include: { user1: true, user2: true },
    });
    if (!duel) throw new NotFoundException("Duel topilmadi");
    const winner = duelWinner(duel.score1, duel.score2);
    return {
      duelId: duel.id,
      status: duel.status,
      vsBot: duel.user2Id === null,
      score1: duel.score1,
      score2: duel.score2,
      user1: { id: duel.user1Id, fullName: duel.user1.fullName },
      user2: duel.user2
        ? { id: duel.user2.id, fullName: duel.user2.fullName }
        : { id: null, fullName: "🤖 Bot" },
      winner, // "user1" | "user2" | "draw"
    };
  }

  private async pickQuestionIds(liveTestId?: string): Promise<string[]> {
    if (liveTestId) {
      const lt = await this.prisma.liveTest.findFirst({
        where: { id: liveTestId, isDeleted: false },
      });
      const ids = parseIds(lt?.questionIds);
      if (ids.length > 0) return ids.slice(0, DUEL_QUESTION_COUNT);
    }
    // Fallback: mavjud faol savollardan tanlash.
    const qs = await this.prisma.question.findMany({
      where: { isDeleted: false, isActive: true },
      select: { id: true },
      take: DUEL_QUESTION_COUNT,
      orderBy: { createdAt: "desc" },
    });
    return qs.map((q) => q.id);
  }

  private async loadQuestions(questionIds: string[], lang: string) {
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
}
