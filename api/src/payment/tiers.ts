/**
 * Tarif metama'lumotlari va tier-gate — sof funksiyalar (test qilinadigan).
 * Tariflar: free | standart | pro [ADR-0007/0010].
 */
import type { TierInfo } from "@malakapro/shared";

/** Tarif tartibi (kirish darajasi) — yuqori indeks = kengroq kirish. */
export const TIER_RANK: Record<string, number> = {
  free: 0,
  standart: 1,
  pro: 2,
};

/** Tarif ro'yxati (narxlar PaymentSettings'дан dinamik keladi; bu yerda default 0). */
export function tierCatalog(prices: {
  standart: number;
  pro: number;
}): TierInfo[] {
  return [
    {
      tier: "free",
      name: "Bepul",
      price: 0,
      features: ["Demo testlar", "Cheklangan materiallar"],
    },
    {
      tier: "standart",
      name: "Standart",
      price: prices.standart,
      features: ["Barcha testlar", "Simulyatorlar", "Kurslar"],
    },
    {
      tier: "pro",
      name: "Pro",
      price: prices.pro,
      features: [
        "Standart barcha imkoniyatlari",
        "Premium materiallar",
        "Live + Duel",
        "Sertifikat",
      ],
    },
  ];
}

/**
 * Foydalanuvchi `userTier` bilan `requiredTier` kontentga kira oladimi?
 * Admin/superadmin hamma narsaga kiradi.
 */
export function canAccessTier(
  requiredTier: string,
  userTier: string,
  role = "user",
): boolean {
  if (role === "admin" || role === "superadmin") return true;
  const need = TIER_RANK[requiredTier] ?? 0;
  const have = TIER_RANK[userTier] ?? 0;
  return have >= need;
}
