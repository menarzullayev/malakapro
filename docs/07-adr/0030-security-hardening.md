# ADR-0030: Xavfsizlik kuchaytirish

**Status:** Qabul qilindi · **Sana:** 2026-07-07 · **Bosqich:** E9 (cross-cutting)

## Qaror
1. **Rate-limit:** `@nestjs/throttler` — auth (parol/login), to'lov so'rovlari, test-javob yuborish chastotasi cheklanadi (anti-spam/abuse).
2. **Tarmoq:** API + webapp to'liq **Cloudflare** ortida; **WAF** (bot/DDoS filtr) + **Zero Trust** (admin panel / nozik portlar qat'iy auth).
3. **initData:** HMAC qat'iy; `auth_date` replay guard (86400s) — mavjud [08].
4. **Refresh token rotation:** ✅ **BAJARILDI [MP-088]**. Har refresh JWT bir `jti`
   (`RefreshToken` jadval qatori id'si) bilan bog'lanadi. `POST /auth/refresh` →
   YANGI token beradi va eskisini `revokedAt` bilan bekor qiladi (rotatsiya).
   Bekor qilingan/mavjud bo'lmagan token qayta ishlatishga urinilsa RAD etiladi
   (reuse detection) — o'g'irlangan refresh cheklanadi. Sof qaror funksiyalari
   `auth/refresh-rotation.ts` (`evaluateRefresh`/`refreshExpiry`, unit-test).
   Migratsiya: `20260707163718_m7_refresh_rotation` (additive `refresh_tokens` jadvali).

## Oqibatlar
- ➕ Anti-abuse, DDoS/WAF himoya, admin izolyatsiya; auth standartlarга yaqin
- ➕ Refresh rotation + reuse-rejection ✅ — o'g'irlangan/qayta-ishlatilgan refresh darhol bekor
- 🛡 Cloudflare bepul tier WAF; throttler M0/M1'да yoqiladi; rotation ✅ M7'da yakunlandi.
