# ADR-0018: ORM — Prisma

**Status:** Qabul qilindi · **Sana:** 2026-07-07 · **Bosqich:** 08-technical-spec

## Ko'rilgan variantlar
1. **Prisma** ← tanlandi (*CTO tavsiyasi*)
2. TypeORM (referens ham)
3. Drizzle

## Qaror
**Prisma** — `schema.prisma`, `prisma migrate`.

## Oqibatlar
- ➕ To'liq type-safe, a'lo DX, oson migratsiya, katta jamoa/hujjat; NestJS bilan mos
- ➖ Murakkab raw SQL/partial holatларда kamroq moslashuvchan; soft-delete global filtri qo'lда (middleware/extension)
- 🛡 Yumshatish: soft-delete uchun Prisma extension; tarjima jadvallari relation bilan; kerakли joyда `queryRaw`.
