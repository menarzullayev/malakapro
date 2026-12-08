import type { LocaleMeta, LocaleModule } from "./types";

/**
 * Malaka Pro webapp i18n [ADR-0006, ADR-0012 — 2-avlod arxitektura].
 * Barcha foydalanuvchiga ko'rinadigan UI matnlari `./locales/*.ts` fayllarida.
 * Kontent (test/kurs/material nomlari) backend'дан `?lang=` bilan keladi;
 * bu tizim faqat statik UI kesimini qamrab oladi.
 *
 * YANGI TIL QO'SHISH — FAQAT 1 TA FAYL:
 *   `./locales/<kod>.ts` yarating, `meta` + `messages` eksport qiling
 *   (`Translations` turi — uz.ts'dagi barcha kalitlarni talab qiladi, TypeScript
 *   yetishmayotgan/xato yozilgan kalitni kompilyatsiya vaqtida ushlaydi).
 *   Vite'ning `import.meta.glob` orqali fayl AVTOMATIK topiladi — boshqa
 *   HECH QANDAY faylni (registry/type/selector) qo'lda tahrirlash SHART emas.
 */

// eager:true — barcha tillar bitta bundle'da (hozirgi masshtab — bir necha o'nlab
// tilgacha — uchun to'g'ri yechim: t() sinxron ishlaydi, murakkab kod-splitting
// shart emas). 100+ til amalda faollashsa, shu yagona faylni "lazy" glob'ga
// o'tkazish kifoya (t() imzosi o'zgarmaydi) — chaqiruvchi 570+ joyni tuzatish
// SHART emas.
const modules = import.meta.glob<LocaleModule>("./locales/*.ts", { eager: true });

const registry = new Map<string, LocaleModule>();
for (const path in modules) {
  const mod = modules[path];
  if (!mod?.meta?.code || !mod.messages) continue; // noto'g'ri strukturadagi fayl — jimgina o'tkazamiz
  registry.set(mod.meta.code, mod);
}

/** `key: string` runtime chaqiruvi uchun — `Translations`ning aniq kalit-union'ini chetlab o'tadi. */
function lookup(code: string, key: string): string | undefined {
  return (registry.get(code)?.messages as Record<string, string> | undefined)?.[key];
}

export const DEFAULT_LANG = "uz";
if (!registry.has(DEFAULT_LANG)) {
  throw new Error(`i18n: bazaviy til "${DEFAULT_LANG}" locales/ ichida topilmadi`);
}

/** Ro'yxatdagi barcha til kodlari — `meta.order` bo'yicha tartiblangan. */
export const LANGS: string[] = [...registry.values()]
  .sort((a, b) => a.meta.order - b.meta.order)
  .map((m) => m.meta.code);

/** Har bir til uchun to'liq meta (native nom, bayroq, bcp47, yo'nalish...). */
export const LANG_META: Record<string, LocaleMeta> = Object.fromEntries(
  [...registry.entries()].map(([code, mod]) => [code, mod.meta]),
);

/** Orqaga moslik: eski kod `LANG_LABEL[lang]` bilan native nomni kutadi. */
export const LANG_LABEL: Record<string, string> = Object.fromEntries(
  [...registry.entries()].map(([code, mod]) => [code, mod.meta.native]),
);

// Eski kod bazasi `Lang`ni cheklangan union deb import qiladi (42 ta fayl);
// registry endi dinamik bo'lgani uchun bu shunchaki `string`ning taxallusi —
// mavjud `lang: Lang` propslar/importlar hech narsani o'zgartirmasdan ishlayveradi.
export type Lang = string;

/** Berilgan kod ro'yxatdami — bo'lmasa (yoki berilmasa) bazaviy tilga tushadi. */
export function normLang(code?: string): Lang {
  return code && registry.has(code) ? code : DEFAULT_LANG;
}

/** Til kodi uchun to'liq BCP-47 lokal kodi — `Intl.*` (sana/son formatlash) uchun. */
export function bcp47(lang?: string): string {
  const fallback = registry.get(DEFAULT_LANG);
  if (!fallback) throw new Error(`i18n: bazaviy til "${DEFAULT_LANG}" yo'q`);
  return registry.get(normLang(lang))?.meta.bcp47 ?? fallback.meta.bcp47;
}

/**
 * Kalit bo'yicha tarjima; `params` berilsa matn ichidagi `{param}` o'rniga
 * qo'yiladi. Til yoki kalit topilmasa — bazaviy tilga, keyin kalitning
 * o'ziga fallback (hech qachon bo'sh/undefined qaytmaydi).
 */
export function t(lang: string, key: string, params?: Record<string, string | number>): string {
  const l = normLang(lang);
  let text = lookup(l, key) ?? lookup(DEFAULT_LANG, key) ?? key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      text = text.split(`{${k}}`).join(String(v));
    }
  }
  return text;
}

/**
 * Ko'plik-sezgir tarjima — `Intl.PluralRules` orqali TO'G'RI grammatik shaklni
 * tanlaydi (masalan rus tilida 1/2-4/5-20 uchun turli shakl). Kalit
 * `<key>_<qoida>` shaklida bo'lishi kerak (`_one`/`_few`/`_many`/`_other`);
 * mos qoida topilmasa `_other`ga tushadi. `count` avtomatik `{count}` sifatida
 * interpolyatsiya qilinadi.
 */
export function tp(
  lang: string,
  key: string,
  count: number,
  params?: Record<string, string | number>,
): string {
  const l = normLang(lang);
  let rule: Intl.LDMLPluralRule;
  try {
    rule = new Intl.PluralRules(bcp47(l)).select(count);
  } catch {
    rule = "other";
  }
  const withRule = `${key}_${rule}`;
  const withOther = `${key}_other`;
  const resolvedKey = lookup(l, withRule) !== undefined ? withRule : withOther;
  return t(l, resolvedKey, { count, ...params });
}
