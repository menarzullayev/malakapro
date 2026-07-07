# Malaka Pro — Arxitektura

**Sana:** 2026-07-07 · **Status:** Draft v1

## 1. Stack — Node/TS unified  ·  [ADR-0015]
| Qatlam | Texnologiya |
|---|---|
| Bot | **grammY** (TypeScript) — polling/webhook dual-mode |
| Backend | **NestJS** — REST + **Socket.IO gateway** + webhook endpoint |
| Auth | Telegram **initData → HMAC → JWT** (access + refresh) |
| DB | **PostgreSQL** + Prisma yoki TypeORM (ORM — `08`da yakunlanadi) |
| Cache/Realtime/Queue | **Redis** (cache, session, Socket.IO adapter, BullMQ) |
| Mini App | **React 18 + Vite** + Telegram WebApp SDK |
| Umumiy | **packages/shared** — bot+api+webapp umumiy TS tiplar (end-to-end type-safety) |
| Deploy | HestiaCP jail + supervisord + cloudflared [ADR-0016] |

## 2. Monorepo tuzilma
```
malakapro/
├── bot/              grammY (TS) bot
├── api/              NestJS (REST + Socket.IO + webhook)
├── webapp/           React 18 + Vite (TMA)
├── packages/shared/  umumiy TS tiplar (DTO/zod)
├── db/               sxema + migratsiya
├── content/          original kontent
└── infra/            deploy
```
> Monorepo: pnpm workspaces (yoki Turborepo) — umumiy tiplar bot/api/webapp orasида ulashiladi.

## 3. Umumiy oqim
```
Telegram user
   │  /start, menu button (WebApp)
   ▼
grammY bot ──webhook(secret_token)──► NestJS API
   │                                     │  REST + Socket.IO
Mini App (React) ──initData──► POST /auth/login ──HMAC──► JWT
   │◄──── access+refresh ────────────────┘
   ▼
NestJS ◄──► PostgreSQL / Redis
   ▲  Socket.IO (live test, duel)
   └──────── Mini App real-time
```

## 4. Komponentlar
- **Bot (grammY):** handlerlar, sessiya (Redis), webhook NestJS endpoint orqali (secret_token verifikatsiya), dev'да polling. grammY runner — masshtab.
- **API (NestJS):** REST controllerlar, Auth moduli (initData HMAC→JWT), **Socket.IO gateway** (`@nestjs/websockets`), BullMQ navbatlar, ORM.
- **WebApp (React+Vite):** Telegram WebApp SDK, `react-i18next`, TanStack Query, komponent kutubxonasi (yangi UI/UX).
- **DB (PostgreSQL):** UUID, soft-delete, tarjima jadvallari [05].
- **Redis:** cache, bot sessiya, Socket.IO adapter (masshtab), navbatlar.

## 5. Auth oqimi
`initData` → `POST /auth/login` → HMAC-SHA256 (key=`WebAppData`) + `auth_date` replay guard → JWT (access 1h + refresh). Keyingi so'rovlar `Bearer`. RBAC: user/admin/superadmin. (Batafsil: `08`.)

## 6. Real-time — Socket.IO  ·  [ADR-0017]
NestJS Socket.IO gateway; har live sessiya = **room**; Redis adapter (ko'p instans); event: join/answer/leaderboard/tick. Duel ham shu gateway.

## 7. i18n arxitekturasi  ·  [ADR-0006, 0012]
- Kontent: tarjima jadvallari (faqat foydalanuvchi tili yuklanadi), fallback → uz
- UI: `react-i18next` (locale JSON)
- Til aniqlash: `user.language` / WebApp `language_code` / `Accept-Language`

## 8. Deployment  ·  [ADR-0016]
Mavjud **HSM server** (HestiaCP jail): supervisord (jarayon persist + `--die-with-parent` watchdog), **cloudflared tunnel** (webhook + webapp public URL), PostgreSQL + Redis host'да. CI: GitHub → pull → build → restart.

## 9. Xavfsizlik
initData HMAC · JWT · RBAC · rate-limit · **server-side scoring** (`is_correct` yashirin) · UUID (enum yo'q) · webhook secret_token · CORS cheklovi.

## 10. Masshtab
Stateless API (gorizontal) · Redis Socket.IO adapter · grammY runner · DB indekslar · signed URL (fayllar) · CDN (webapp statik).

## 11. Qarorlar
| ADR | Qaror |
|---|---|
| [0015](../07-adr/0015-node-ts-stack.md) | Stack: Node/TS unified (NestJS + grammY + React) |
| [0016](../07-adr/0016-hosting-hsm-jail.md) | Hosting: mavjud HSM server (HestiaCP jail) |
| [0017](../07-adr/0017-realtime-socketio.md) | Real-time: Socket.IO |
