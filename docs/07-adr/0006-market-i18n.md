# ADR-0006: Bozor va tillar — uz default, ru/en launch, global-ready i18n

**Status:** Qabul qilindi · **Sana:** 2026-07-07 · **Bosqich:** 03-market-research

## Kontekst
Bozor qamrovi va tillar tanlovi kontent, UI va arxitekturani (i18n) tubdan belgilaydi.

## Ko'rilgan variantlar
1. Butun O'zbekiston, faqat o'zbek — *CTO tavsiyasi (sodda boshlanish)*
2. Yirik shaharlar
3. Bilingual (uz+ru)
4. **O'zbek default + rus + ingliz, kelajakda global 100+ til** ← tanlandi

## Qaror
**Default o'zbek**, launch'da **rus + ingliz**; arxitektura **100+ tilga** (global) tayyor bo'ladi.

## Oqibatlar
- ➕ Global ambitsiya; keng bozor; kuchli farqlanish (raqobat faqat o'zbek)
- ➖ **i18n-first** talab: barcha matn (savol/variant/material metadata + UI) tarjima qilinadigan bo'lishi shart — kontent va sxemani murakkablashtiradi; tarjima operatsion yuk
- 🛡 Yumshatish: i18n poydevorдан boshlab quriladi (locale jadvallar / matn kalitlari); tillar bosqichli qo'shiladi, lekin sxema kunidan tayyor.
- 🔗 Ta'sir: `06-architecture` (i18n dizayn), `08-technical-spec` (locale sxema).
