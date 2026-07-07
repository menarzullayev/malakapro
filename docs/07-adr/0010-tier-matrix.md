# ADR-0010: Tarif matritsasi — modul bo'yicha + har modulда bepul demo

**Status:** Qabul qilindi · **Sana:** 2026-07-07 · **Bosqich:** 04-prd

## Kontekst
[ADR-0007] tabaqali tariflar tanlangan. Tarif nima asosда bo'linadi?

## Ko'rilgan variantlar
1. **Modul bo'yicha** ← tanlandi (*CTO tavsiyasi*)
2. Chuqurlik bo'yicha
3. Hajm/limit bo'yicha
4. Sinov muddati bo'yicha

## Qaror
Tarif **modul bo'yicha** bo'linadi (asosiy test bepul; kengaytirilgan → Standart; simulyator/live/sertifikat → Pro). **Muhim qo'shimcha:** har modulда **bir nechta bepul demo** bo'ladi — foydalanuvchi to'lovдан oldin har modulни sinab ko'radi.

## Oqibatlar
- ➕ Aniq qiymat va upsell; har modul uchun freemium ilgak → yuqoriroq konversiya
- ➖ Demo/limit chegaralarini har modulда sozlash kerak; funksiya-matritsa boshqaruvi
- 🛡 Yumshatish: demo limitlari konfiguratsiyaдан boshqariladi (kod emas), A/B bilan sozlanadi.
