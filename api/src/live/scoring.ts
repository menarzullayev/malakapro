/**
 * Live + Duel baholash — sof funksiyalar (test qilinadigan).
 * Server-side scoring: is_correct hech qachon client'ga yuborilmaydi [docs/05-domain-model].
 */

/** Bitta to'g'ri javob uchun ball. Xato javob → 0. */
export function pointsForAnswer(isCorrect: boolean, basePoints: number): number {
  return isCorrect ? Math.max(0, Math.round(basePoints)) : 0;
}

/** Ishtirokchi ballini javobga qarab yangilaydi (delta qo'shish, manfiy bo'lmaydi). */
export function addScore(current: number, isCorrect: boolean, basePoints: number): number {
  return Math.max(0, current + pointsForAnswer(isCorrect, basePoints));
}

export interface LeaderRow {
  userId: string;
  score: number;
  isCompleted?: boolean;
}

/**
 * Leaderboard'ni ball bo'yicha kamayish tartibida saralaydi; teng ballda
 * tugatganlar oldinda (barqaror). `rank` (1-indeksli) qo'shadi.
 */
export function rankLeaderboard<T extends LeaderRow>(rows: T[]): (T & { rank: number })[] {
  return [...rows]
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const ac = a.isCompleted ? 1 : 0;
      const bc = b.isCompleted ? 1 : 0;
      return bc - ac;
    })
    .map((row, i) => ({ ...row, rank: i + 1 }));
}

/**
 * Duel g'olibini aniqlaydi. Qaytadi: "user1" | "user2" | "draw".
 * user2 bot bo'lsa ham (score2) bir xil ishlaydi.
 */
export function duelWinner(score1: number, score2: number): "user1" | "user2" | "draw" {
  if (score1 > score2) return "user1";
  if (score2 > score1) return "user2";
  return "draw";
}

/**
 * Oddiy avto-bot ballini hisoblaydi — har savol uchun `botAccuracy` (0..1)
 * ehtimollik bilan to'g'ri deb hisoblanadi. Deterministik test uchun `rng`
 * kiritish mumkin (default Math.random).
 */
export function botScore(
  questionCount: number,
  basePoints: number,
  botAccuracy = 0.6,
  rng: () => number = Math.random,
): number {
  let score = 0;
  for (let i = 0; i < questionCount; i++) {
    if (rng() < botAccuracy) score += pointsForAnswer(true, basePoints);
  }
  return score;
}
