# Malaka Pro — Technical Specification

**Sana:** 2026-07-07 · **Status:** Draft v1 · **Stack:** Node/TS (NestJS + grammY + React) [06]

## 1. Data qatlami — Prisma  ·  [ADR-0018]
- **Prisma** ORM; `schema.prisma` — UUID (`@default(uuid())`), soft-delete (kontent), tarjima jadvallari [05, ADR-0012/0013/0014]
- Migratsiya: `prisma migrate`; soft-delete global filtri (Prisma extension/middleware)

## 2. API uslubi — REST + OpenAPI  ·  [ADR-0019]
- NestJS controllerlar; **OpenAPI** (`@nestjs/swagger`) → tip/klient generatsiya (webapp uchun)
- Konvert: `{ status_code, data, message }`; xato: `{ statusCode, error, message[] }`
- Versiyalash: `/api/v1`

## 3. Auth spetsifikatsiyasi (initData → JWT)
```
POST /api/v1/auth/login  { initData }
  1. initData parse (querystring)
  2. data_check_string = sorted(k=v, hash'siz)
  3. secret = HMAC_SHA256(key="WebAppData", msg=BOT_TOKEN)
  4. computed = HMAC_SHA256(key=secret, msg=data_check_string)
  5. compare_digest(computed, hash)  → xato bo'lsa 401
  6. auth_date replay guard (max 86400s)
  7. user upsert → JWT access(1h) + refresh(30d)
POST /api/v1/auth/refresh  { refresh_token } → yangi access
```
- Header: `Authorization: Bearer <access>`
- **RBAC:** `user | admin | superadmin` — NestJS Guard + `@Roles()`

## 4. To'lov oqimi — P2P qo'lda  ·  [ADR-0020]
**Avtomat gateway YO'Q** (Stars/Payme/Click keyin). Provayder abstraksiyasi: `PaymentProvider` interfeysi (hozir `ManualProvider`).

```
1. Foydalanuvchi tarif tanlaydi (Standart/Pro + davomiylik)
2. Bot/Mini App: KARTA RAQAM + SUMMA + izoh(order_id) ko'rsatadi
3. Foydalanuvchi P2P o'tkazadi
4. CHEK (rasm) yuklaydi → PaymentRequest(status=pending)
5. ADMIN panelда ko'radi → tasdiqlaydi / rad etadi
6. Tasdiq → Subscription faollashadi (tier, expires_at)
   Muqobil: foydalanuvchi adminга murojaat → admin QO'LDA grant
```
**Entity qo'shimcha:**
- `PaymentRequest` {id, user_id, tier, amount, method(p2p/manual), receipt_url, status(pending/approved/rejected), reviewed_by, reviewed_at, created_at}
- `PaymentSettings` {card_number, card_holder, instructions} — admin sozlaydi
> Kelajak: `StarsProvider`, `PaymeProvider`, `ClickProvider` — bir xil interfeys.

## 5. Asosiy API endpointlar (REST)
| Guruh | Endpoint |
|---|---|
| Auth | `POST /auth/login`, `POST /auth/refresh` |
| Profil | `GET/PATCH /user/profile`, `GET /user/referral` |
| Test | `GET /tests`, `GET /tests/:id`, `POST /attempts/start`, `POST /attempts/:id/answer`, `POST /attempts/:id/finish`, `GET /attempts/:id/result` |
| Kurs/Dars | `GET /courses`, `GET /modules/:id`, `GET /lessons/:id`, `POST /lesson-attempts/*` |
| Simulyator | `GET /simulators`, `GET /simulators/:id`, `POST /simulator-attempts/*` |
| Material | `GET /material-modules`, `GET /material-topics/:id`, `GET /files/:id/download` (signed) |
| Live | `GET /live-tests`, `GET /live-tests/:id`, `POST /live-tests/:id/join` (+ Socket.IO) |
| Duel | `POST /duels`, `POST /duels/:id/answer`, `GET /duels/:id/result` |
| Sertifikat | `POST /certificates` (issue), `GET /certificates/:code/verify` (public) |
| To'lov | `GET /payment/tiers`, `GET /payment/instructions`, `POST /payment/requests`, `GET /payment/requests` (my) |
| Reyting | `GET /leaderboard?period=` |
| i18n | `GET /languages` |
| Admin | `.../admin/*` (kontent CRUD, `PATCH /admin/payment-requests/:id`, i18n) |

## 6. Real-time (Socket.IO) event kontrakti
- **Ulanish:** JWT auth (handshake)
- **Live:** `join_session` · `answer` · `leaderboard_update` · `session_tick` · `session_end`
- **Duel:** `duel_start` · `duel_answer` · `duel_result`
- Room: har live sessiya / duel = alohida room; Redis adapter

## 7. Baholash (adolat)
- `option.is_correct` **hech qachon** client javobларда yuborilmaydi
- Scoring **server**да: `POST /attempts/:id/answer` → to'g'ri/xato server hisoblaydi; natija `finish`да
- Anti-cheat: server vaqt tekshiruvi, urinish rate-limit

## 8. Sertifikat generatsiya
- Pro foydalanuvchi imtihondan o'tса → `Certificate` yoziladi (noyob `code`)
- Server-side **PDF + QR** (QR → `WEBAPP_URL/verify/:code`)
- Public `GET /certificates/:code/verify` → haqiqiylik + ma'lumot

## 9. i18n texnik
- So'rov tili: `Accept-Language` / `user.language` / WebApp `language_code`
- Kontent: tarjima jadvallari, `UNIQUE(entity_id, lang)`, fallback → `uz`
- UI: `react-i18next` (locale JSON)
- Admin i18n paneli: yetishmagan tarjimalar

## 10. Fayl saqlash
- Materiallar: object storage / disk; **signed URL** (`GET /files/:id/download` → token URL, muddatли)
- Ruxsat: tier + demo tekshiruvi serverда

## 11. Qarorlar
| ADR | Qaror |
|---|---|
| [0018](../07-adr/0018-orm-prisma.md) | ORM: Prisma |
| [0019](../07-adr/0019-api-rest-openapi.md) | API: REST + OpenAPI |
| [0020](../07-adr/0020-payment-p2p-manual.md) | To'lov: P2P qo'lda + admin tasdiq |
