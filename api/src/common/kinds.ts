/**
 * [TF-4] Urinish turlari. PRACTICE_KINDS — o'rganish rejimlari: reyting,
 * statistika, readiness va kunlik vazifa hisobiga KIRMAYDI (halollik:
 * mashq bilan ball shishirib bo'lmaydi). Streak esa istalgan faoliyatni sanайди.
 */
export const PRACTICE_KINDS = ["practice", "mistakes", "review"] as const;
export type PracticeKind = (typeof PRACTICE_KINDS)[number];

export function isPracticeKind(kind: string): boolean {
  return (PRACTICE_KINDS as readonly string[]).includes(kind);
}
