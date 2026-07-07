# ADR-0019: API kontrakt — REST + OpenAPI

**Status:** Qabul qilindi · **Sana:** 2026-07-07 · **Bosqich:** 08-technical-spec

## Ko'rilgan variantlar
1. **REST + OpenAPI** ← tanlandi (*CTO tavsiyasi*)
2. tRPC
3. GraphQL

## Qaror
**REST** (NestJS) + **OpenAPI** (`@nestjs/swagger`); webapp uchun tip/klient generatsiya.

## Oqibatlar
- ➕ Standart, interoperable (webapp + admin + kelajak mobil/tashqi), NestJS-native, versiyalash oson; OpenAPI codegen tip-xavfsizlikni saqlaydi
- ➖ tRPC'chalik "avtomatik" end-to-end tiplar emas (codegen qadami kerak)
- 🛡 Yumshatish: `packages/shared` DTO/zod + OpenAPI generatsiya; konvert standartlashtiriladi.
