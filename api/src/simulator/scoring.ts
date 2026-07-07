/**
 * Simulyator baholash — sof funksiyalar (test qilinadigan).
 * To'g'ri/xato EMAS — stat asosidagi baholash [docs/05-domain-model].
 */

export interface StatDef {
  key: string;
  label?: string;
  color?: string;
  initial: number;
}

export interface RankDef {
  min: number;
  name: string;
  emoji?: string;
  desc?: string;
}

export type StatMap = Record<string, number>;
export type StatEffects = Record<string, number>;

/** Boshlang'ich statlarni stat ta'riflaridan quradi ({key: initial}). */
export function initStats(stats: StatDef[]): StatMap {
  const out: StatMap = {};
  for (const s of stats) out[s.key] = s.initial ?? 0;
  return out;
}

/**
 * Tanlov effektlarini joriy statlarga qo'llaydi (delta qo'shish).
 * Faqat mavjud stat kalitlariga ta'sir qiladi — noma'lum kalit e'tiborsiz.
 */
export function applyEffects(current: StatMap, effects: StatEffects): StatMap {
  const out: StatMap = { ...current };
  for (const [key, delta] of Object.entries(effects)) {
    if (key in out && typeof delta === "number") {
      out[key] = out[key] + delta;
    }
  }
  return out;
}

/** Yakuniy ballni statlar yig'indisi sifatida hisoblaydi. */
export function computeScoreFromStats(stats: StatMap): number {
  return Object.values(stats).reduce((sum, v) => sum + (typeof v === "number" ? v : 0), 0);
}

/**
 * Balldan darajani (rank) aniqlaydi — eng yuqori `min` chegarasi ballдан kichik/teng bo'lganини tanlaydi.
 * Chegara topilmasa null qaytaradi.
 */
export function computeRank(score: number, ranks: RankDef[]): RankDef | null {
  const eligible = ranks
    .filter((r) => score >= r.min)
    .sort((a, b) => b.min - a.min);
  return eligible[0] ?? null;
}
