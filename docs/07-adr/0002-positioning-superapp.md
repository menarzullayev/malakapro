# ADR-0002: Pozitsiya — Super-app

**Status:** Qabul qilindi · **Sana:** 2026-07-07 · **Bosqich:** 01-vision

## Kontekst
Mahsulot bitta ehtiyojga (attestatsiya-prep) fokuslanadimi yoki keng super-app bo'ladimi.

## Ko'rilgan variantlar
1. Attestatsiyaga tayyorgarlik (exam-prep) — *CTO tavsiyasi* (aniq, kichik MVP)
2. Malaka rivojlantirish (skill platform)
3. Simulyator-first
4. **Super-app (hammasi birga)** ← tanlandi

## Qaror
**Super-app** — test + kurs + simulyator + live + material bir joyda.

## Oqibatlar
- ➕ Yuqori qiymat, uzoq ushlab turish (retention); referens bilan bevosita, kengroq raqobat
- ➖ MVP hajmi katta; har modul sifatini ushlash qiyin
- 🛡 Yo'nalish: **production-first**, bosqichli **build order** — doira qisqartirilmaydi ([ADR-0005], `09-development-plan`).
