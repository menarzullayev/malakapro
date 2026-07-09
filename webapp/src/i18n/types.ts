import type { messages as baseMessages } from "./locales/uz";

/** Har bir tarjima faylining o'zi tashishi kerak bo'lgan meta-ma'lumot. */
export interface LocaleMeta {
  /** BCP-47 asosidagi ilova kodi (i18n.ts ichida ishlatiladi, masalan "uz", "kk"). */
  code: string;
  /** Tilning o'z yozuvidagi nomi (til tanlash menyusida ko'rsatiladi). */
  native: string;
  /** Tilning inglizcha nomi (o'z yozuvini o'qiy olmagan foydalanuvchi uchun qidiruv/tanish belgisi). */
  enName: string;
  /** Bayroq emoji. */
  flag: string;
  /** `Intl.*` API'lar (sana/son formatlash, ko'plik qoidalari) uchun to'liq BCP-47 lokal kodi. */
  bcp47: string;
  /** Matn yo'nalishi — kelajakda arabcha/ibroniycha kabi RTL tillar uchun tayyorgarlik. */
  dir: "ltr" | "rtl";
  /** Til tanlash menyusidagi ko'rsatish tartibi (kichik raqam — yuqorida). */
  order: number;
}

/** uz.ts — kanonik/bazaviy til; boshqa barcha tillar aynan shu kalitlar to'plamini talab qiladi. */
export type TranslationKey = keyof typeof baseMessages;

/** Har bir lokal fayl shu turga mos `messages` eksport qilishi SHART — TypeScript
 * kompilyatsiya vaqtida yetishmayotgan yoki ortiqcha (xato yozilgan) kalitni ushlaydi. */
export type Translations = Record<TranslationKey, string>;

export interface LocaleModule {
  meta: LocaleMeta;
  messages: Translations;
}
