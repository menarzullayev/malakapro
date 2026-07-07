/**
 * Signed URL token — sof funksiyalar (test qilinadigan).
 * HMAC(id + "." + expiry, secret) → yuklab olish tokeni. Server tomonda tekshiriladi;
 * tier/demo gate ham serverда qo'llanadi [ADR-0027, docs/08-technical-spec §10].
 */
import { createHmac, timingSafeEqual } from "crypto";

/** Imzo qismini (base64url HMAC-SHA256) hisoblaydi — `id.expiry` ustidan. */
export function signPayload(id: string, expiry: number, secret: string): string {
  return createHmac("sha256", secret)
    .update(`${id}.${expiry}`)
    .digest("base64url");
}

/**
 * Yuklab olish tokeni: `<expiry>.<sig>` (base64url imzo). `ttlSec` — amal muddati
 * (soniya). `now` deterministik test uchun kiritiladi (default Date.now()).
 */
export function makeToken(
  id: string,
  secret: string,
  ttlSec: number,
  now: number = Date.now(),
): string {
  const expiry = Math.floor(now / 1000) + Math.max(1, Math.floor(ttlSec));
  const sig = signPayload(id, expiry, secret);
  return `${expiry}.${sig}`;
}

/**
 * Tokenni tekshiradi: format, imzo (constant-time) va muddat. `now` deterministik
 * test uchun. Qaytadi: true (haqiqiy va amal qilyapti) yoki false.
 */
export function verifyToken(
  id: string,
  token: string,
  secret: string,
  now: number = Date.now(),
): boolean {
  if (typeof token !== "string") return false;
  const dot = token.indexOf(".");
  if (dot <= 0) return false;
  const expiryStr = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expiry = Number(expiryStr);
  if (!Number.isFinite(expiry) || !sig) return false;
  const expected = signPayload(id, expiry, secret);
  // Uzunliklar teng bo'lmasa constant-time solishtirish xato beradi — oldindan tekshir.
  if (sig.length !== expected.length) return false;
  const ok = timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  if (!ok) return false;
  // Muddat: expiry (soniya) hozirgi vaqtdan katta bo'lishi kerak.
  return expiry > Math.floor(now / 1000);
}
