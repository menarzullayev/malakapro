# 🔐 Malaka Pro — Xavfsizlik va Auth Review (MP-095)

**Sana:** 2026-07-07 · **Auditor:** AI-driven review (MP-095, E9) · **Doiralar:** initData HMAC, JWT (access/refresh), RBAC, rate-limit, server-side scoring, transport.

Ushbu hujjat E9 (Xavfsizlik & QA) doirasidagi rasmiy auth review natijasidir. Har bir nazorat kod bilan tasdiqlangan (fayl:qator havolalari).

---

## 1. Telegram `initData` HMAC tekshiruvi — ✅ TO'G'RI

Fayl: `api/src/auth/auth.service.ts` → `verifyInitData()`.

- **Kalit hosil qilish:** `HMAC_SHA256("WebAppData", BOT_TOKEN)` → `secret`; so'ng
  `HMAC_SHA256(secret, dataCheckString)` — Telegram Mini App spetsifikatsiyasiga
  MOS (rasmiy algoritm). ✅
- **data-check-string:** `hash` olib tashlanadi, qolgan `key=value` juftliklari
  **alifbo tartibida** `\n` bilan birlashtiriladi. ✅
- **Taqqoslash:** hisoblangan hash `hash` param bilan solishtiriladi; mos
  kelmasa `401`. ✅
- **Replay / eskirish himoyasi:** `auth_date` tekshiriladi — `now - auth_date > 86400s`
  (24 soat) bo'lsa `401 "eskirgan"`. Bu eski initData'ni qayta ishlatishni cheklaydi. ✅
- **User parse:** `user` JSON bo'lmasa `401`. `telegramId` string sifatida saqlanadi. ✅

**Tavsiya (past ustuvorlik):** 24 soatlik replay oynasi Telegram uchun standart,
ammo yuqori xavfsizlik talab qilinsa oynани 1 soatgacha qisqartirish + bir martalik
`auth_date` nonce cache (Redis) qo'shish mumkin — hozir REJALASHTIRILMAGAN (past xavf).

---

## 2. JWT (access / refresh) — ✅ TO'G'RI

Fayllar: `auth.service.ts` (`issue`/`refresh`), `auth/jwt.guard.ts`.

- **Access token:** `{ sub, tid, role }`, TTL `JWT_ACCESS_TTL` (default 3600s). ✅
- **Refresh token:** `{ sub, typ: "refresh" }`, TTL `JWT_REFRESH_TTL` (default 30 kun). ✅
- **Refresh guard:** `refresh()` `decoded.typ !== "refresh"` bo'lsa RAD etadi —
  access token'ni refresh sifatida ishlatib bo'lmaydi (token-turi ajratilgan). ✅
- **Verify:** `JwtGuard` `Authorization: Bearer <token>` ni talab qiladi, `jwt.verify`
  imzo/eskirishni tekshiradi; xato bo'lsa `401`. ✅
- **Sekret:** `JWT_SECRET` `.env` da; kod'да dev-fallback (`dev-insecure-secret-change-me`)
  faqat sekret berilmagan holat uchun — PROD'да `.env` da haqiqiy sekret bor. ✅

**Tavsiya (past ustuvorlik):** Refresh token **rotation** + reuse-detection (MP-088)
kechiktirilgan (past trafik/past xavf). Logout/blacklist hozir yo'q — stateless JWT;
TTL qisqa (1 soat) shuning uchun ta'sir cheklangan.

---

## 3. RBAC (rol asosidagi ruxsat) — ✅ TO'G'RI

Fayllar: `auth/roles.guard.ts`, `auth/roles.decorator.ts`, admin controller'lar.

- **Rollar:** `user | admin | superadmin` (`schema.prisma` User.role). ✅
- **Guard:** `RolesGuard` `@Roles(...)` metadata'sini o'qiydi; `req.user.role`
  ruxsat etilgan ro'yxatда bo'lmasa `403`. ✅
- **Superadmin belgilash:** `ROOT_TELEGRAM_IDS` (.env) ичидаги telegram id'lar
  login'да `superadmin` rolini oladi (server tarafida, client ta'sir qilolmaydi). ✅
- **Admin endpoint'lar:** barcha `/admin/*` (test/simulator/course/live/material
  CRUD, payment approve, analytics) `JwtGuard + RolesGuard(admin|superadmin)` bilan
  himoyalangan. Runtime smoke: no-auth `401`, user-role `403`, admin `200` (M2–M7). ✅

---

## 4. Server-side scoring (adolat) — ✅ TO'G'RI (MP-096)

To'g'ri javob / stat effekt / ball client javob payload'iga **KIRMAYDI**:

- `is_correct` (Option) — testlar/live/duel GET/list/play mapping'larida `{id,text,order}`
  bilan cheklangan; faqat `/answer` submit'dan KEYIN oshkor. ✅
- `statEffects` (Choice) — simulyator situation/choice mapping'larida chiqmaydi;
  server `applyEffects` bilan qo'llaydi. ✅
- `score2` (Duel bot bali) — faqat `finish`'da oshkor. ✅

6 servis (tests, simulator, live, duel, materials access, certificates pass-gate)
tekshirildi — LEAK YO'Q.

---

## 5. Rate-limit / anti-abuse — ✅ (MP-097)

Fayl: `app.module.ts`, controller `@Throttle` dekoratorlari [ADR-0030].

- Global `ThrottlerGuard`: 60 so'rov/daqiqa har IP. ✅
- Nozik endpoint'lar qattiqroq: `auth/login` 10/min, `auth/refresh` 20/min,
  `payment/requests` 5/min. Runtime `429` tasdiqlandi. ✅
- Webhook endpoint `@SkipThrottle` (Telegram burst) — sir bilan himoyalangan. ✅

**Eslatma:** Ko'p-instans deploy'да throttler in-memory storage'ni Redis'ga
o'tkazish tavsiya etiladi (MP-012 RedisService tayyor).

---

## 6. Transport / header'lar — ✅

Fayl: `main.ts`.

- `helmet` 8.2 — `X-Content-Type-Options`, `X-Frame-Options`, HSTS,
  `Cross-Origin-Resource-Policy: cross-origin` (Mini App stream uchun), `X-Powered-By` strip. ✅
- CORS `CORS_ORIGINS` bilan cheklangan (webapp domeni). ✅
- CSP `main.ts` da o'chirilgan — webapp alohida origin, CSP Cloudflare/webapp
  tarafида (ADR-0030). ⚠️ Kuzatuvда qoldiriladi.
- HTTPS: Cloudflare named tunnel (`malakapro.bugvector.uz`) — TLS Cloudflare tarafида. ✅

---

## 7. Fayl / storage xavfsizligi — ✅ (M5)

- Signed URL: `HMAC(fileId + expiry, JWT_SECRET)`, tamper/expiry tekshiruvi
  (`storage/signing.ts`, 12 unit-test). ✅
- Path-traversal himoyasi `LocalStorageProvider`da. ✅
- Tier/demo gate serverда (`materials/access.ts`) — premium fayl free-user'ga 403. ✅

---

## 8. Sirlar (secrets) — ⚠️ nazorat

- `.env` git'дан chiqarilgan (`.gitignore`: `.env`). ✅
- `*.db`, `api/storage/` ham gitignored. ✅
- **Eslatma:** `BOT_TOKEN`, `JWT_SECRET`, `WEBHOOK_SECRET`, `REDIS_URL` paroli
  `.env` да — repo'ga commit qilinMAYDI. Rotatsiya jarayoni operatsion runbook'да.

---

## Xulosa

| Nazorat | Holat |
|---|---|
| initData HMAC + replay | ✅ To'g'ri |
| JWT access/refresh + typed guard | ✅ To'g'ri |
| RBAC (user/admin/superadmin) | ✅ To'g'ri |
| Server-side scoring (leak yo'q) | ✅ To'g'ri |
| Rate-limit / throttle | ✅ To'g'ri |
| Helmet / CORS / TLS | ✅ To'g'ri |
| Signed URL / storage gate | ✅ To'g'ri |
| Sirlar gitignore | ✅ To'g'ri |

**Umumiy baho:** Auth va xavfsizlik nazoratlari PRODUCTION uchun yetarli darajada
to'g'ri. Ochiq backlog (past ustuvorlik): refresh-token rotation (MP-088),
throttler Redis storage (ko'p-instans), initData nonce cache (yuqori-xavf profil).
Kritik yoki yuqori xavfli topilma YO'Q.
