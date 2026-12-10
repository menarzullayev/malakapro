/**
 * [№14] Deep-link payloadlari: `/start <target>` (re-engagement xabarlaridagi
 * tugmadan keladi). `?startapp=` ishlatilmaydi — u BotFather'да "Main Mini App"
 * yoqilishini talab qiladi (has_main_web_app), aks holda klient
 * "Bot Application not found" deydi. `?start=` esa har doim ishlaydi.
 * Target Mini App'ga URL query (`?p=`) orqali uzatiladi.
 */
export const START_TARGETS: Readonly<Record<string, string>> = {
  tests: "target-tests",
  live: "target-live",
  review: "target-review",
  psycho: "target-psycho",
};

export type StartKind =
  { kind: "referral" } | { kind: "target"; target: string } | { kind: "default" };

/** Classifies the text after `/start`. A referral wins over the target table. */
export function startKind(payload: string): StartKind {
  if (payload.startsWith("ref_")) return { kind: "referral" };
  if (Object.hasOwn(START_TARGETS, payload)) return { kind: "target", target: payload };
  return { kind: "default" };
}

/** `?p=<target>` ni xavfsiz qo'shadi (yo'l/slash normallashtiriladi). */
export function appUrlWith(webAppUrl: string, target: string): string {
  if (!target) return webAppUrl;
  try {
    const u = new URL(webAppUrl);
    u.searchParams.set("p", target);
    return u.toString();
  } catch {
    return webAppUrl;
  }
}

/** [referral] `?ref=ref_<id>` — Mini App birinchi kirishда avto-claim qiladi. */
export function appUrlWithRef(webAppUrl: string, ref: string): string {
  try {
    const u = new URL(webAppUrl);
    u.searchParams.set("ref", ref);
    return u.toString();
  } catch {
    return webAppUrl;
  }
}
