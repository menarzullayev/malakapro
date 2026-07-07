# ADR-0007: Narx — tabaqali tariflar (Bepul / Standart / Pro)

**Status:** Qabul qilindi · **Sana:** 2026-07-07 · **Bosqich:** 03-market-research

## Kontekst
Narx strategiyasi konversiya, daromad va funksiya-chegaralarni belgilaydi. [ADR-0003] freemium+premium tanlangan edi — bu uni tabaqalashtiradi.

## Ko'rilgan variantlar
1. Referens bilan teng, ko'proq qiymat — *CTO tavsiyasi*
2. Arzonroq
3. Qimmatroq premium
4. **Tabaqali tariflar (bir necha daraja)** ← tanlandi

## Qaror
Uch daraja: **Bepul** (jalb) · **Standart** (kengaytirilgan kontent) · **Pro** (simulyator + live + sertifikat + ustuvorlik).

## Oqibatlar
- ➕ Moslashuvchan; har xil to'lov qobiliyatini qamraydi; upsell yo'li aniq
- ➖ Narxlash/funksiya-matritsasi murakkab; tanlov charchog'i xavfi; chegaralarni to'g'ri sozlash kerak
- 🛡 Yumshatish: dastlab sodda 3 daraja, aniq qiymat farqi; A/B keyin. Aniq funksiya-matritsasi: `04-prd`.
- 🔗 To'lov integratsiyasi: `08-technical-spec`.
