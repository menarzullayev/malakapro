# Haftalik pul mukofoti + referal-og'ir aralash ball

> User qarori (2026-07-12): haftalik reyting top-3 → pul mukofoti; g'olib referalga ko'proq,
> testga minimal ball. Qarorlar: **aralash ball · faol-do'st+cap+admin-tekshiruv · qat'iy hafta+snapshot+qo'lda payout.**
> Mukofot 100k/50k/25k so'm (admin panelдан sozlanadi). **Tizim ASBOB quradi — pul o'tkazish qo'lda admin qo'lida.**

## Auditning markaziy topilmasi (implement oldidan)

Hozirgi reyting FAQAT test-balli (referal 0%) — g'oyaga TESKARI. Va zarur infratuzilma yo'q edi:
pul-chiqarish 0, haftalik-g'olib jarayoni 0, referal deep-link buzuq (qo'lda), anti-fraud ≈0.
**Pul + referal-og'ir ball = firibgarlik magniti** — shuning uchun anti-fraud birinchi o'rinda.

## Arxitektura

**Ball (weekly-scoring.ts — sof, test qilinadigan):**
- `tashkentWeek(ms)` — UTC+5 kalendar hafta (Dush 00:00 – Yak 23:59), **jail TZ-siz** (UTC arifmetikasi).
- `blendedScore(ref, tests, w)` = `min(ref,refCap)×refWeight + min(tests×testWeight, testCap)`.
- Default: refWeight=50, testWeight=5, refCap=20, testCap=50 → referal ustun (max 1000), test cheklangan (max 50).

**Firibgarlik himoyasi (KRITIK, pul bilan):**
- Referal FAQAT do'st ≥ `activeTests` (default 2) real test yechganда sanaladi (`prize.service.userWeekly`).
- Haftalik referal cap (20). Snapshot admin tomonidan **tekshiriladi** (avtomatik pul YO'Q).
- **Newness-gate** (`user.service.claim`): 24 soatdan eski user referal bo'la olmaydi — eski userlarni "ferma" qilib bo'lmaydi.

**Referal deep-link TUZATILDI:** bot `?start=ref_<id>` → Mini App `?ref=` → login'da avto-claim
(idempotent; server o'zi/allaqachon/yangi-emas gate qiladi). Ilgari bot `ref_`ни tashlab yuborardi (faqat qo'lda kod).

**Snapshot (cron):** `@Cron(30daq)` + `onModuleInit` — tugagan Toshkent-hafta top-3 ni SNAPSHOT qiladi
(`WeeklyWinner`, `@@unique[weekStart,rank]` → idempotent), status=pending, admin'ga Telegram xabar.

**Admin payout nazorati:** g'oliblar ro'yxati (firibgarlik signallari: refCount/testPoints) + "to'landi/rad".
`PrizeSettings` singleton — pul summasi + formula og'irliklari admin panelдан. `enabled=false` default.

**Webapp:** `PrizeBoard` (aralash reyting + mukofot badge + "referal ko'proq ball" + invite CTA, Reyting'дан);
`AdminPrize` (sozlama + g'oliblar + payout). i18n uz/ru/en/kk.

## Holat — ✅ BAJARILDI va JONLI

`api test` **123/123** (prize-e2e MUTATSIYA-TASDIQLI: fraud-gate buzilsa nofaol do'st sanaladi → yiqiladi).
Jonli: weekly-prize 200 (mukofot 100k/50k/25k), admin gate 403, cron ro'yxatда, migratsiya `20260712154959`.
Commit: 9ebaa9d.

## Admin qadamlari (yoqish uchun)

1. Mini App → Admin → 🏆 Haftalik mukofot → **"Pul mukofoti yoqilgan"** belgila + summalarni tasdiqla → Saqlash.
2. Har yakshanba tunda cron top-3 ni muzlatadi va sizga Telegram xabar yuboradi.
3. G'oliblarni tekshirib (referal/test taqsimoti), qo'lda pul o'tkazing va "To'landi" belgilang.

## Keyingi (ixtiyoriy)

- Firibgarlik signallari kengaytmasi (bir qurilma/IP burst, faollik yo'q).
- Avtomatik payout (Payme/Click payout API) — hozir qo'lda.
- Kalendar hafta reset animatsiyasi / o'tgan hafta g'oliblari "shon-shuhrat" ekrani.
