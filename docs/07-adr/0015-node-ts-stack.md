# ADR-0015: Backend + bot stack — Node/TS unified (NestJS + grammY + React)

**Status:** Qabul qilindi · **Sana:** 2026-07-07 · **Bosqich:** 06-architecture

## Kontekst
Til/framework tanlovi butun ishlab chiqishни belgilaydi. Mini App React (TS), real-time Socket.IO (Node-native), guardbot bu loyihaga aloqasiz.

## Ko'rilgan variantlar
1. Python: aiogram 3 + FastAPI — *CTO dastlabki tavsiyasi (guardbot reuse)* → **rad**, chunki guardbot aloqasiz va jamoa Node/TS'ni afzal ko'rdi
2. **Node/TS: NestJS + grammY + React (unified)** ← tanlandi
3. Aralash (Python bot + Node API)

## Qaror
Butun stack **TypeScript**: **NestJS** (API+Socket.IO+webhook) + **grammY** (bot) + **React 18/Vite** (Mini App) + **packages/shared** (umumiy tiplar).

## Asos
- Bitta til → bot+api+webapp umumiy tiplar (**end-to-end type-safety**)
- **Socket.IO Node-native** → real-time birinchi darajali
- **grammY** eng so'nggi Bot API'ni tez qo'llaydi (tiplari rasmiy spetsifikatsiyadan avto-generatsiya): Stars/XTR, Mini Apps, business, reaksiya, forum; plaginlar (conversations/sessions/i18n/runner)

## Oqibatlar
- ➕ Yaxlit stack, umumiy tiplar, tez frontend↔backend integratsiya, katta ekotizim
- ➖ AI/ML uchun Python qulayroq (AI keyingа qoldirilgan — muammo emas); Node async xatoliklarини ehtiyot bilan boshqarish
- 🛡 ORM (Prisma/TypeORM) `08`da; grammY runner + Redis adapter masshtab uchun.
