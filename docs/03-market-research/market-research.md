# Malaka Pro — Market Research

**Sana:** 2026-07-07 · **Status:** Draft v1 · **Qamrov:** O'zbekiston (uz) → ru/en → global (100+ til) [ADR-0006]

## 1. Bozor hajmi (taxminiy — O'zbekiston)
> Raqamlar taxminiy, keyin rasmiy manba bilan aniqlanadi.

| Segment | Taxminiy hajm |
|---|---|
| Umumta'lim maktablari | ~10,200 |
| MTT (bog'cha, davlat+xususiy) | ~6,000+ |
| Maktab rahbariyati (direktor + o'rinbosarlar) | ~40,000–50,000 |
| MTT rahbarlari + o'rinbosarlar | ~12,000 |
| Metodist / tuman-viloyat ta'lim xodimlari | ~5,000+ |
| **SAM (to'g'ridan-to'g'ri ta'lim menejerlari)** | **~60,000–70,000** |
| Rahbarlikка intiluvchi o'qituvchilar (potentsial) | yuz minglab |

**Global (kelajak, 100+ til):** ta'lim menejmenti — millionlab foydalanuvchili global bozor. Til i18n arxitekturasi shuni ochadi.

## 2. Raqobat tahlili

### Asosiy raqobat — @menejerlikbot (jonli tahlil asosida)
- **Stack:** React 18 + Vite (Mini App) / NestJS / Socket.IO / PostgreSQL
- **Kontent:** 202 test (~3,552 savol), 247 material (155 pdf + 91 audio + 1 video), 70 simulyator vaziyati, 5 kurs, 19 dars, 7 live test
- **Funksiyalar:** test, kurs, dars, simulyator, live musobaqa, duel, premium, referral, sertifikat
- **Monetizatsiya:** premium obuna (ishlaydi)

### Boshqa
- Tarqoq Telegram kanallar/guruhlar (tizimsiz PDF/test)
- Bo'sh/yarim bot'lar (raqobat emas)

## 3. Gap-analysis (raqobat zaif joylari → bizning imkoniyat)
| Raqobat zaifligi | Malaka Pro imkoniyati |
|---|---|
| 🔴 `is_correct` client'ga sizadi (aldash mumkin) | Server-side scoring — **adolatli** test |
| Simulyator sodda (70 vaziyat, yuzaki) | **Chuqur, realistik** simulyatorlar |
| UX oddiy | **Zamonaviy, tez** Mini App |
| Faqat o'zbek tili | **Ko'p tilli** (uz/ru/en → 100+), global |
| Kontent proveniensi noaniq (mualliflik) | **Original/litsenziyalangan** kontent |
| Yagona tarif | **Tabaqali tariflar** (moslashuvchan) |

## 4. Pozitsiya (positioning)
> "Ta'lim menejerlari uchun **eng sifatli, adolatli va ko'p tilli** super-app — arzon emas, **yaxshiroq**."

Farqlanish ustunlari: sifat/UX + chuqur simulyator + ko'p tillilik + adolatli baholash. (Batafsil: [ADR-0004])

## 5. Til va bozor strategiyasi  ·  [ADR-0006]
- **Default:** o'zbek
- **Launch:** + rus + ingliz
- **Kelajak:** 100+ til, global miqyos
- **Talab:** kontent va UI **i18n-first** — barcha matn tarjima qilinadigan (savol/variant/material metadata + interfeys). Arxitekturaга ta'siri: `06-architecture`, `08-technical-spec`.

## 6. Narx — tabaqali tariflar  ·  [ADR-0007]
- **Bepul:** asosiy testlar, cheklangan darslar
- **Standart:** kengaytirilgan test/kurs/material + statistika
- **Pro:** simulyatorlar, live musobaqa, sertifikat, ustuvor kontent
- To'lov usullari (Stars / Payme / Click) — `08-technical-spec`.

## 7. Go-to-market — ko'p kanalli  ·  [ADR-0008]
1. **Referens auditoriyasi + Telegram kanallar** (mavjud talab)
2. **Targetlangan reklama** (Telegram Ads / Instagram)
3. **B2B** (tuman/maktab ta'lim bo'limlari)
4. **Referral** (mahsulot ichida)

## 8. Qarorlar
| ADR | Qaror |
|---|---|
| [0006](../07-adr/0006-market-i18n.md) | Bozor: uz default + ru/en, global-ready i18n (100+ til) |
| [0007](../07-adr/0007-pricing-tiers.md) | Narx: tabaqali tariflar (Bepul/Standart/Pro) |
| [0008](../07-adr/0008-go-to-market.md) | Go-to-market: ko'p kanalli (4 kanal) |
