import { Readable } from "stream";

/**
 * Fayl saqlash abstraksiyasi [ADR-0027].
 * Hozir `LocalStorageProvider` (disk); keyin `R2StorageProvider` (Cloudflare R2,
 * S3-compatible) — bir konfig bilan silliq o'tish, kod o'zgarmaydi.
 */
export interface StorageProvider {
  /** Faylni `key` ostiga saqlaydi (mavjud bo'lsa ustidan yozadi). */
  put(key: string, buffer: Buffer, mime?: string): Promise<void>;
  /**
   * Fayl oqimini qaytaradi (o'qish uchun). `range` berilsa faqat shu bayt oralig'i
   * (HTTP 206 / media seek uchun).
   */
  getStream(key: string, range?: { start: number; end: number }): Promise<Readable>;
  /** Fayl baytlar hajmi (mavjud bo'lmasa null). */
  size(key: string): Promise<number | null>;
  /**
   * Imzolangan (signed) yuklab olish URL'i —
   * `/api/v1/files/:id/download?token=<hmac>&u=<userId>`.
   * Token `userId` ga bog'langan (boshqa foydalanuvchiga ishlamaydi), JWT_SECRET
   * bilan HMAC qilinadi va serverда tekshiriladi; qisqa TTL.
   */
  signedUrl(id: string, userId: string, ttlSec: number): string;
  /** Faylni o'chiradi (mavjud bo'lmasa jim o'tadi). */
  delete(key: string): Promise<void>;
}

/** Nest DI token'i — `R2StorageProvider` keyin shu token ostida almashtiriladi. */
export const STORAGE_PROVIDER = Symbol("STORAGE_PROVIDER");
