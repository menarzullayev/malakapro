# Malaka Pro — @MalakaProBot

Menejerlik / direktorlik **sertifikat test platformasi** (Telegram Bot + Mini App).
Ta'lim menejerlari uchun ko'p tilli super-app: testlar, simulyatorlar, darslar, jonli musobaqalar, sertifikat.

## Stack (Node/TS unified)
| Qatlam | Texnologiya |
|---|---|
| Bot | **grammY** (TypeScript) — polling/webhook dual-mode |
| Backend | **NestJS** + **Socket.IO gateway** — Mini App API, REST, real-time (live) |
| Auth | Telegram **initData → HMAC → JWT** (access + refresh) |
| DB | **PostgreSQL** + Prisma/TypeORM (i18n tarjima jadvallari) |
| Cache/Realtime | **Redis** |
| Mini App | **React 18 + Vite** (TMA) — yangi UI/UX |
| Umumiy | **packages/shared** — bot+api+webapp umumiy TS tiplar |
| Deploy | HestiaCP jail + supervisord + cloudflared |

## Tuzilma (monorepo)
```
malakapro/
├── bot/              grammY (TS) bot
├── api/              NestJS + Socket.IO
├── webapp/           React + Vite Mini App
├── packages/shared/  umumiy TS tiplar
├── db/               PostgreSQL sxema + migratsiya
├── content/          BIZNING original kontent
├── docs/             10-bosqichli hujjatlar (zero→production)
├── infra/            deploy config
└── scripts/          yordamchi skriptlar
```

## Prinsiplar
- **O'z kontentimiz** — uchinchi tomon savol-banki ko'chirilmaydi.
- **Adolat:** `is_correct` submit'gача client'ga **hech qachon** yuborilmaydi (server-side scoring).
- **i18n-first:** uz default + ru/en → 100+ til (global).
- **Production-first** — MVP-minimalizm yo'q, barcha modullar.

## Hujjatlar
To'liq rejalashtirish: [`docs/`](docs/README.md) — 01-vision … 10-operations + ADR jurnali.

## Holat
🟢 Rejalashtirish (docs) davom etmoqda. Keyin: DB sxema + auth skeleti + bot/webapp.
