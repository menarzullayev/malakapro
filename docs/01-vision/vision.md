# Malaka Pro — Vizyon

**Sana:** 2026-07-07 · **Status:** Draft v1 · **Loyiha:** @MalakaProBot

## 1. Missiya
O'zbekistondagi ta'lim menejerlarini — rahbarlar va rahbarlikка intiluvchilarni — zamonaviy, amaliy va sertifikatlangan bilim bilan kuchaytirish.

## 2. Vizyon (North-star)
Ta'lim menejmenti bo'yicha O'zbekistondagi **№1 platforma** — bir joyda test, kurs, simulyator, jonli musobaqa va sertifikat.

## 3. Mahsulot mohiyati — Super-app  ·  [ADR-0002]
Malaka Pro bitta Telegram Mini App'да:
- Testlar va **attestatsiya tayyorgarligi**
- Kurslar va darslar
- **Amaliy simulyatorlar** (direktor stsenariylari)
- Jonli musobaqalar (live testlar, duel)
- Materiallar (pdf / audio / video)
- Sertifikat, reyting, referral

## 4. Auditoriya  ·  [ADR-0001]
**Barcha ta'lim menejerlari** — MTT va maktab rahbarlari, o'rinbosarlar, metodistlar va rahbarlikка intiluvchi o'qituvchilar.
> Vizyon keng; **ijro bosqichli** (§8) — MVP bitta beachhead segmentдан boshlanadi.

## 5. Pozitsiya
> "Ta'lim menejeri uchun yagona super-app — o'rganishdan sertifikatgача, testdan amaliy simulyatorgача, hammasi Telegramда."

## 6. Biznes model  ·  [ADR-0003]
**Freemium + Premium obuna:**
- **Bepul:** asosiy testlar, cheklangan darslar
- **Premium:** chuqur kontent, simulyatorlar, live musobaqalar, sertifikat, statistika
- **Kelajak:** B2B litsenziya (tuman / maktab ta'lim bo'limlari)

## 7. Farqlanish  ·  [ADR-0004]
Uch ustun (AI-yordamchi — keyingi bosqichда):
1. **Sifatli simulyatorlar** — chuqur, realistik direktor stsenariylari (referensning eng zaif joyi)
2. **Yaxshiroq UX/dizayn** — toza, tez, zamonaviy Mini App
3. **Kengroq/yangilangan kontent** — o'z original, muntazam yangilanadigan baza

## 8. Yetkazish strategiyasi — production-first, bosqichli qurilish  ·  [ADR-0005]
**MVP-minimalizm YO'Q.** Barcha personalar va muammolar qamraladi; darhol **production-sifat**. Bosqichlilik = **qurilish tartibi (build order)**, doira qisqartirish emas ("BOOM" reja).
- **Poydevor (avval):** auth, DB, bot+webapp skeleti, CI, monitoring — production-grade
- **Modullar (build order):** test/attestatsiya → simulyator → kurs/dars → live/duel → material → premium/referral
- Har modul **to'liq sifatда** yetkaziladi. (AI-yordamchi — keyingi bosqich.)
> Batafsil tartib: `09-development-plan`.

## 9. North-star metrika
Haftalik faol **premium** foydalanuvchilar × **sertifikatlangan tugatishlar** (haqiqiy o'rganish natijasi).

## 10. Qarorlar
| ADR | Qaror |
|---|---|
| [0001](../07-adr/0001-target-segment.md) | Auditoriya — barcha ta'lim menejerlari |
| [0002](../07-adr/0002-positioning-superapp.md) | Pozitsiya — super-app |
| [0003](../07-adr/0003-business-model.md) | Freemium + Premium |
| [0004](../07-adr/0004-differentiation.md) | Farqlanish — simulyator + UX + kontent |
