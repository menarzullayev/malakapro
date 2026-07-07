# ADR-0012: i18n — alohida tarjima jadvallari

**Status:** Qabul qilindi · **Sana:** 2026-07-07 · **Bosqich:** 05-domain-model

## Kontekst
[ADR-0006] 100+ tilga global maqsad. Ko'p tilli kontent (savol/variant/material) qanday saqlanadi?

## Ko'rilgan variantlar
1. **Alohida tarjima jadvallari** ← tanlandi (*CTO tavsiyasi*)
2. JSONB ustunlar ({uz,ru,en})
3. Har til uchun alohida yozuv (duplicate)
4. Faqat UI i18n, kontent bitta til

## Qaror
Har kontent entity uchun `<entity>_translations(<entity>_id, lang, ...matn)`, `UNIQUE(entity_id, lang)`.

## Oqibatlar
- ➕ 100+ tilga toza masshtab; faqat kerakli til yuklanadi; indekslanadi; yangi til = sxema o'zgarmaydi
- ➖ Ko'proq jadval + JOIN; tarjima to'liqligini nazorat qilish kerak (fallback til)
- 🛡 Yumshatish: default til (uz) fallback; yetishmagan tarjima uchun graceful fallback; admin i18n paneli.
