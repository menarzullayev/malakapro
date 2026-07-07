# ADR-0005: Doira va yetkazish — keng qamrov, production-first ("BOOM")

**Status:** Qabul qilindi · **Sana:** 2026-07-07 · **Bosqich:** 02-problem-discovery

## Kontekst
Auditoriya keng, super-app tanlandi [ADR-0001, 0002]. Yetkazishni tor **MVP** (beachhead + 1 wedge) yoki to'liq **production** (keng qamrov) tarzida qilamizmi?

## Ko'rilgan variantlar
1. Lean MVP — beachhead persona + bitta wedge, keyin kengaytirish *(CTO dastlabki tavsiyasi)*
2. **Keng qamrov, production-first, bosqichli qurilish ("BOOM")** ← tanlandi

## Qaror
**MVP-minimalizm YO'Q.** Barcha personalar (P1–P5) va barcha muammolar (P-1…P-5) qamraladi. Maqsad — **darhol production-sifat**. "BOOM" = keng, puxta reja. **Bosqichlilik = qurilish tartibi (build order), doira qisqartirish emas.** Hujjatlar puxta yoziladi.

## Oqibatlar
- ➕ To'liq mahsulot; referens bilan to'liq raqobat; kuchli bozorга kirish
- ➖ Katta ishlab chiqish hajmi, uzunroq vaqt, ko'proq resurs; sifatни barcha modulларда bir vaqtда ushlash qiyin
- 🛡 Yumshatish: **production-grade poydevor avval** (auth, DB, CI, monitoring), so'ng modullar bosqichli build order bilan — lekin har biri to'liq sifatда. Tartib: `09-development-plan`.

## Aloqasi
**Supersedes:** ADR-0001 va ADR-0002 dagi "MVP beachhead" yumshatishlari → "production-first, bosqichli build order" bilan almashtirildi.
