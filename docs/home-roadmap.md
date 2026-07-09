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

## FAZA B — Strategik (№14-21, 23)
- [ ] №14 Bot re-engagement (cron + streak/live/vazifa xabarlari, opt-out, deep-link)
- [x] №16 Zaif mavzular paneli — GET /user/weak-topics + Home kartasi (ca54084)
- [ ] №15 Kunlik vazifalar — 3 quest + claim (server-verified)
- [x] №19 Readiness skori — GET /user/readiness + Home gauge (formula UI'da ochiq)
- [ ] №21 E'lonlar banneri (Announcement jadvali + admin CRUD)
- [ ] №20 Streak freeze (haftada 1; kalendarda ochiq belgi)
- [ ] №23 Faollik kalendari (heatmap) + 7 kunlik progressiv mukofot
- [ ] №18 Takrorlash navbati (xato savollar, spaced repetition)
- [ ] №17 Tayyorgarlik yo'li (path — eng katta qayta-dizayn)

## FAZA C — Og'ir toplar (baza kichikligini hisobga olib oxirida)
- [ ] №24 Mashq rejimi (practice-attempt + explanation maydoni)
- [ ] №22 Jamoa/maktab musobaqasi (Group modeli + jamoa reytingi)
- [ ] №25 Liga tizimi (feature flag — faol baza chegaradan oshganda yoqiladi)

## Bajarilganlar jurnali
(har band tugagach commit hash bilan shu yerga ko'chadi)
