# Malaka Pro — Product Requirements (PRD)

**Sana:** 2026-07-07 · **Status:** Draft v1 · **Doira:** to'liq super-app, barcha modullar production [ADR-0009]

## 1. Umumiy ma'lumot
Malaka Pro — ta'lim menejerlari uchun ko'p tilli Telegram super-app: test, attestatsiya, kurs/dars, simulyator, live musobaqa, duel, material, sertifikat, reyting, referral. Barcha modullar production'ga chiqadi; har modulда **bepul demo** bor [ADR-0010].

## 2. Modullar va funksiyalar

| Modul | Asosiy funksiyalar |
|---|---|
| **Testlar** | Mavzu/modul bo'yicha test, natija, xato tahlili, qayta urinish |
| **Attestatsiya** | To'liq imtihon simulyatsiyasi (vaqt, format), ball, o'tdi/o'tmadi |
| **Kurs/Dars** | Bosqichli kurslar, dars-attempt, progress |
| **Simulyator** | Realistik direktor vaziyatlari, stat/ball/daraja (rank) |
| **Live testlar** | Jadvalli jonli musobaqa (Socket.IO), lobby/play/leaderboard, mukofot |
| **Duel** | 1v1 bellashuv (raqib yoki bot), ball |
| **Materiallar** | pdf/audio/video kutubxona, ko'rish/yuklash |
| **Sertifikat** | Ichki QR-verifikatsiyali sertifikat [ADR-0011] |
| **Reyting** | Umumiy/haftalik/oylik leaderboard |
| **Referral** | Taklif → bonus/premium-kun |
| **Premium** | Tarif tanlash, to'lov, funksiya ochish |
| **Profil** | Statistika, til, sozlamalar |
| **Admin** | Kontent CRUD (test/savol/material/simulyator), moderatsiya, i18n |

## 3. Asosiy user stories
- **Test:** "Mavzu bo'yicha test ishlab, natija va xatolarimni ko'rmoqchiman."
- **Attestatsiya:** "Attestatsiya formatida to'liq imtihondan o'tib, tayyorligimni bilmoqchiman."
- **Simulyator:** "Real direktor vaziyatida qaror qabul qilib, oqibat va ballни ko'rmoqchiman."
- **Kurs:** "Kursni bosqichma-bosqich o'rganib, progressni kuzatmoqchiman."
- **Live:** "Belgilangan vaqtда jonli musobaqada qatnashib, reytingда o'rin olmoqchiman."
- **Sertifikat:** "Imtihonни tugatib, QR bilan tekshiriladigan sertifikat olmoqchiman."
- **Til:** "Ilovani o'z tilimда (uz/ru/en) ishlatmoqchiman."
- **Premium:** "Tarifni tanlab, to'lov qilib premium funksiyalarни ochmoqchiman."
- **Admin:** "Kontent qo'shib/tahrirlab, tarjimalarни boshqarmoqchiman."

## 4. Tarif matritsasi (modul bo'yicha + har modulда demo)  ·  [ADR-0010]

| Modul | Bepul (demo) | Standart | Pro |
|---|---|---|---|
| Testlar | bir nechta demo test | to'liq test bazasi | + chuqur tahlil |
| Attestatsiya | demo variant | to'liq simulyatsiya | + sertifikat |
| Kurs/Dars | 1–2 demo dars | to'liq kurslar | + chuqur modullar |
| Simulyator | 1 demo vaziyat | — | to'liq simulyatorlar |
| Live | ko'rish / 1 demo | qatnashish | ustuvor + mukofot |
| Duel | cheklangan | to'liq | + bonuslar |
| Materiallar | demo fayllar | to'liq kutubxona | + yuklash |
| Sertifikat | — | — | ✅ QR sertifikat |

> Har modul demo bilan sinaladi (freemium ilgak). Aniq limitlar sozlanadi.

## 5. Sertifikat modeli  ·  [ADR-0011]
Ichki platform sertifikati; har biri **QR/kod** bilan `verify` sahifasида tekshiriladi (soxtalashtirishga qarshi). Rasmiy tan olinish — kelajak hamkorlik.

## 6. Non-functional talablar (NFR)
- **i18n-first:** barcha matn (savol/variant/material metadata + UI) tarjima qilinadigan; uz/ru/en → 100+ til [ADR-0006]
- **Adolatli baholash:** `is_correct` submit'gача **hech qachon** client'ga yuborilmaydi; scoring **server tomonда**
- **Xavfsizlik:** initData HMAC → JWT; RBAC (user/admin/superadmin); rate-limit
- **Performance:** Mini App tez yuklanishi; API p95 < 300ms; live testlar real-time
- **Production-grade:** CI/CD, monitoring, backup, xatolik kuzatuvi (`10-operations`)
- **Masshtab:** ko'p til + o'suvchi foydalanuvchiga tayyor sxema/indekslar

## 7. Muvaffaqiyat metrikalari (KPI)
| Toifa | Metrika |
|---|---|
| Activation | Ro'yxatdan → birinchi test tugatish % |
| Retention | Haftalik/oylik faol foydalanuvchi (WAU/MAU) |
| Conversion | Bepul → Standart/Pro % |
| Learning | Sertifikatlangan tugatishlar soni |
| Revenue | MRR, ARPU |
| Engagement | Live/duel qatnashish, o'rtacha sessiya |
> North-star: **haftalik faol premium × sertifikatlangan tugatish** [01-vision].

## 8. Doiradan tashqari (hozircha)
- AI-yordamchi (izoh/tavsiya) — 2-faza [ADR-0004]
- To'liq B2B portal — kelajak [ADR-0008]

## 9. Qarorlar
| ADR | Qaror |
|---|---|
| [0009](../07-adr/0009-all-modules-production.md) | Barcha modullar production (bosqichli build order) |
| [0010](../07-adr/0010-tier-matrix.md) | Tarif: modul bo'yicha + har modulда demo |
| [0011](../07-adr/0011-certificate.md) | Sertifikat: ichki + QR verifikatsiya |
