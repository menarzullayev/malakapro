# ADR-0030: Xavfsizlik kuchaytirish

**Status:** Qabul qilindi · **Sana:** 2026-07-07 · **Bosqich:** E9 (cross-cutting)

## Qaror
1. **Rate-limit:** `@nestjs/throttler` — auth (parol/login), to'lov so'rovlari, test-javob yuborish chastotasi cheklanadi (anti-spam/abuse).
2. **Tarmoq:** API + webapp to'liq **Cloudflare** ortida; **WAF** (bot/DDoS filtr) + **Zero Trust** (admin panel / nozik portlar qat'iy auth).
3. **initData:** HMAC qat'iy; `auth_date` replay guard (86400s) — mavjud [08].
4. **Refresh token rotation:** hozir oddiy refresh; **rotation — M7 hardening'да** [foydalanuvchi qarori] (har refresh → yangi + eskisini bekor).

## Oqibatlar
- ➕ Anti-abuse, DDoS/WAF himoya, admin izolyatsiya; auth standartlarга yaqin
- ➖ Rotation kechiktirildi → o'g'irlangan refresh M7'gача uzoq ishlaydi (past xavf, past trafik)
- 🛡 Cloudflare bepul tier WAF; throttler M0/M1'да yoqiladi; rotation M7 rejasида.
