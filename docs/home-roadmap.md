# Bosh menyu yaxshilash yo'l xaritasi (2026-07-09 audit asosida)

> Manba: 17-agentli global-raqobatchi auditi (Duolingo-sinf, Quizlet/Kahoot, Testbook/Unacademy,
> Telegram Mini App'lar, dashboard-UX). 25 band, foydalanuvchi HAMMASINI tasdiqladi.
> To'liq hisobot: /home/hsm/tmp/home_audit_report.md (nusxasi kerak bo'lsa auditni qayta ishlatish).
> Qoida: har band halol-data printsipida (soxta ko'rsatkich YO'Q), har inkrement build+test+deploy.

## FAZA A — Tezkor g'alabalar (№1-13)

### A1: sof-frontend Home to'plami — ✅ BAJARILDI
- [x] №3 Oxirgi test natijasi kartasi (GET /attempts endi `total` ham qaytaradi → AttemptReview from:"home")
- [x] №9 Empty-state CTA'lar (stat strip 0-test holati + bo'sh haftalik reyting → "Birinchi testni yeching")
- [x] №11 Skeleton loading (Shimmer komponenti: stat strip, hero, haftalik reyting)
- [x] №12 Pull-to-refresh (touch, .noscroll scrollTop<=0 da; faqat Home-lokal datani qayta yuklaydi)
- [x] №13 Live countdown Home bannerida (<24h qolganda fmtCountdown, active→"Jonli") + o'tgan live'dagi real o'rin kartasi
- [x] №10 addToHomeScreen (3-sessiyadan, faqat status="missed", bir martalik) + haptic: BottomNav/hero/grid/kartalar
- [x] Bonus bug: Chrome header til-pill'lari qattiq ["uz","ru","en"] edi — endi LANGS registridan (kk ko'rinadi)

### A2: personalizatsiya + kichik backend — ✅ BAJARILDI
- [x] №1 Davom etish kartasi (CourseListItem.percentage backend'да allaqachon bor edi) + vaqtga mos salomlashish
- [x] №2 "Boshlang'ich qadamlar" checklist (test/sim/dars/sertifikat/referral — har biri real serverdan; dismiss localStorage)
- [x] №4 Streak: xavf rejimi (seriya>0 && daily!done && soat>=18 — qizil pulse plitka + banner) + 7/30/100 bir martalik milestone
- [x] №5 Attestatsiya sanasi: User.examDate (m9 migratsiya) + GET/PATCH /user/exam-date + Home countdown/kiritish kartasi
- [x] №8 Global qidiruv v1: tests/courses/materials/simulators sarlavha filtri; test→to'g'ridan start (premium→Premium ekrani), kurs/material→detail

### A3: viral — ✅ BAJARILDI
- [x] №6 Referral Home kartasi ("Taklif qilish" → t.me/share) + ikkitomonlama mukofot
      (referrer 3 kun, taklif qilingan 1 kun — grantPremiumDays helper; REFERRAL_WELCOME_DAYS env).
      referral_reward_hint matni real mantiqqa moslandi (avval "har 2 taklif→1 kun" deb noto'g'ri edi)
- [x] №7 Ulashish: CertificateView'да "Ulashish" (t.me/share, verify havola) + "Story'ga"
      (shareToStory, media = yangi PUBLIC GET /certificates/:code/qr.png — real 512px QR PNG,
      widget_link verify sahifaga). Boy PNG-karta generatsiyasi keyingi sayqal sifatida qoldi

## FAZA B — Strategik (№14-21, 23) — ✅ BAJARILDI
- [x] №14 Bot re-engagement (soatlik tsikl + streak/live/takrorlash, opt-out, deep-link) — 5bd54c0
- [x] №16 Zaif mavzular paneli — GET /user/weak-topics + Home kartasi (ca54084)
- [x] №15 Kunlik vazifalar — 3 quest + claim (server-verified) — 51e4f89
- [x] №19 Readiness skori — GET /user/readiness + Home gauge (formula UI'da ochiq)
- [x] №21 E'lonlar banneri (Announcement + admin CRUD + Home banner) — 51e4f89
- [x] №20 Streak freeze (haftada 1 + bonus; kalendarda ochiq ko'k belgi) — 51e4f89
- [x] №23 Faollik kalendari (84 kun heatmap) + 7 kunlik quest seriyasi → +1 freeze — 51e4f89
- [x] №18 Takrorlash navbati → test-flow T11 (a7f158a)
- [x] №17 Tayyorgarlik yo'li (material→dars→test→sim, real progress) — 5c36dd7

## FAZA C — Og'ir toplar — ✅ BAJARILDI
- [x] №24 Mashq rejimi (practice-attempt + explanation) → test-flow T10 (a7f158a)
- [x] №22 Jamoa/maktab musobaqasi (Group + kod + jamoa reytingi)
- [x] №25 Liga tizimi (divizionlar, LEAGUES_ENABLED flag ortida)

## 🏁 YAKUN: 25/25 band bajarildi (2026-07-10)
Har band jonli verify bilan. Liga (№25) faol baza o'sganda `LEAGUES_ENABLED=1` bilan yoqiladi.

### Qayta-audit izohi (2026-07-10)
Test-oqimi qayta-auditi aniqladi: **№16 (zaif mavzular)** kodi to'g'ri bo'lsa-da, amalda
DORMANT edi — u `Test.moduleId` va `Question.topicId` ga tayanadi, lekin admin bu maydonlarni
hech qanday UI orqali kirita olmasdi (operator yaratgan har test `moduleId=null`). Xuddi shu
sabab bilan №24 (mashq izohlari) banneri hech qachon ko'rinmasdi. Bu **kontent-qarz emas,
kod-bo'shliq** edi; admin-yozish qatlami bilan yopildi (f4eb976) — batafsil:
`docs/test-flow-roadmap.md` → 7-bosqich.

## Bajarilganlar jurnali
(har band tugagach commit hash bilan shu yerga ko'chadi)
