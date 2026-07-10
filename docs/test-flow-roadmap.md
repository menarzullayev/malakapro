# Test yechish oqimi — qayta qurish yo'l xaritasi (2026-07-10 audit asosida)

> Manba: 18-agentli audit (Duolingo-sinf, exam-prep, rasmiy CBT, learning science, TMA, natija-UX).
> To'liq hisobot: /home/hsm/tmp/test_flow_audit_report.md (zaxira: workflow jurnali wf_9ec7a185-acc).
> Foydalanuvchi 35 bandning HAMMASINI tasdiqladi, tartib: 6-bosqich tavsiyasi.
> Ekran baholari (start): Tests 64 · TestRun 55 · TestResult 52 · AttemptReview 68.
> Qoida: har inkrement tsc+build+test → commit → deploy → real-HTTP verify → shu faylga hash.
> Eslatma: Home-roadmap №18 → T11, №24 → T10 (shu yerda yopiladi).

## 1-bosqich — Halollik poydevori (server) — ✅ BAJARILDI (367a7b4, 11/11 jonli verify)
- [x] T6 finish() scoring dedupe + answer() savol-test validatsiyasi (S)
- [x] T7 getTest premium/isActive gating teshigini yopish (S)
- [x] T16 FinishResult'ga server passed/passThreshold/skipped (S) + review.summary (TestResult=AttemptReview bir raqam)
- [x] T1 Server-avtoritativ taymer: deadline enforcement (+30s grace) + lazy avto-yakunlash (M)
- [x] T3 Client taymerini deadline'dan hisoblash + serverNow skew + visibilitychange resync (S)

## 2-bosqich — Mehnat himoyasi — ✅ BAJARILDI (3f867c8, 6/6 jonli verify)
- [x] T4 enableClosingConfirmation + BackButton intercept (S)
- [x] T5 submitAnswer/finishAttempt xato ushlash + retry + NaN/LETTERS guard (S)
- [x] T9 Tests/TestCollectionDetail xato holatlari + retry (S)
- [x] T2 Aktiv urinishni resume qilish (GET /attempts/active + startAttempt idempotent + App resume modali) (L)

## 3-bosqich — Oqim ulanishi (retention loop) — ✅ BAJARILDI (2dc5750)
- [x] T28 Natijalar tarixi → AttemptReview + pagination (S)
- [x] T29 Natija/review'dan davomlovchi CTA (qayta urinish / keyingi test; finish/review'da testId) (S)
- [x] T32 Sertifikat near-miss undovi + halqada pass/cert tick'lari (S)
- [x] T31 Locked premium test → paywall yo'naltirish (S)
- [x] T22 Finish modalidan javobsiz savolga sakrash (S)
- [x] T24 Progress bar answeredCount asosiga (S)

## 4-bosqich — Pedagogik yadro — ✅ BAJARILDI (a7f158a, 16/16 jonli verify)
- [x] T17 Topic kesimida natija breakdown (M) — eslatma: kontentda savollarga topicId biriktirish kerak (admin-kuration)
- [x] T30 Zaif mavzu → maqsadli mashq deep-link (M)
- [x] T12 Xatolar banki + "Xatolarimdan test" rejimi (M)
- [x] T11 [№18] Spaced-repetition takrorlash navbati (1/3/7/16 kun, lazy) (L)
- [x] T10 [№24] Mashq rejimi + QuestionTranslation.explanation izohlari (L) — izoh kontenti admin tomonidan to'ldiriladi
- [x] T15 Interleaving takror sessiyalarda (S)
- [x] T14 Leech-detektor (suspended + hint) (M) — admin "eng ko'p xato savollar" ro'yxati keyinroq

## 5-bosqich — Imtihon-sim va sayqal — ✅ BAJARILDI (b74b0ce + fullscreen commit, 7/7 server verify)
- [x] T13 To'liq CBT semantikasi (attestatsiya/max20: reveal yo'q, javob o'zgartiriladi, neytral palitra, fullscreen+lockOrientation) (L)
- [x] T21 Savolni belgilash (flag) + palitrada amber halqa + finish modal soni (S)
- [x] T27 Bir martalik interfeys tutoriali (S)
- [x] T8 Server-side per-attempt shuffle (meta seed, resume deterministik) (M)
- [x] T23 Taymerni yashirish + 5 daqiqa majburiy ogohlantirish (S)
- [x] T18 Review filtri: Hammasi/Xatolar/Tashlab ketilgan (S)
- [x] T26 Granulyar haptik iyerarxiya (selection/warning/medium) (S)
- [x] T34 Bosqichli natija reveal (count-up + kechikkan verdikt + Mukammal!) (S)
- [x] T35 In-session kombo (faqat mashq rejimida) (S)
- [x] T19 Oldingi urinish bilan trend delta (previousPercentage) (S+)
- [x] T25 Variant eliminator (long-press strikethrough) (S)

## 6-bosqich — O'sish — ✅ BAJARILDI (jonli prepared-message verify)
- [x] T33 Telegram-native ulashish (savePreparedInlineMessage + shareMessage) (M)

## 🏁 YAKUN: 35/35 band bajarildi (2026-07-10)
Bosqich commitlari: 1) 367a7b4 · 2) 3f867c8 · 3) 2dc5750 · 4) a7f158a · 5) b74b0ce+66e2e44 · 6) T33.
Kontent-qarzlar (kod emas): savollarga topicId biriktirish (T17 to'liq ishlashi uchun),
Question.explanation matnlarini to'ldirish (T10), attestatsiya-kind testlar yaratish (T13 CBT).

## Rad etilgan
- T20 per-savol vaqt tahlili — erkin navigatsiyada answeredAt farqi soxta ko'rsatkich (CONFLICT).

## Bajarilganlar jurnali
(har band tugagach commit hash bilan shu yerga)
