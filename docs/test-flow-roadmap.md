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

## 🏁 35/35 band bajarildi (2026-07-10)
Bosqich commitlari: 1) 367a7b4 · 2) 3f867c8 · 3) 2dc5750 · 4) a7f158a · 5) b74b0ce+66e2e44 · 6) T33.

## 7-bosqich — Qayta-audit tuzatishlari — ✅ BAJARILDI (2026-07-10)

> Manba: /home/hsm/tmp/test_flow_reaudit.md (mustaqil qayta-audit).
> "35/35 bajarildi" raqami YOLG'IZ o'qilmasin edi: audit ikkita KRITIK
> ekspluatatsiyani jonli tizimda isbotladi va bir necha band dormant holatda edi.

### ⚠️ Oldingi bandning tuzatilishi
Yuqorida "kontent-qarzlar (kod emas)" deb yozilgan narsa **noto'g'ri** edi.
topicId / moduleId / kind / passScore admin uchun **hech qanday UI yoki DTO orqali
kiritilmasdi** — bu kontent-qarz emas, **kod-bo'shliq** edi. Ya'ni "admin to'ldirsa
jonlanadi" degan taassurot xato: T15/T17 (mavzu), T13 (operator CBT), T30/№16
(zaif mavzu), T16 (per-test chegara) operator kontentida umuman ishlamas edi.
Endi yozish qatlami yopildi (f4eb976) — bandlar rostdan jonli.
Chinakam kontent-qarz bo'lib faqat bittasi qoldi: savollarga izoh matnini yozish (T10).

### Kritik (sertifikat/reyting yaxlitligi)
- [x] **K1 — javob qulfi** (049f197): non-CBT baholanadigan testda `answer()` har submit'da
      `isCorrect` qaytarardi va oxirgi javob sanalardi → A→B→…→to'g'ri bilan **kafolatlangan 100%**
      (soxta sertifikat + reyting shishishi). Endi `AnswerLog @@unique([attemptId, questionId])`
      (migratsiya m13) + first-wins: boshqa variant 400, ayni variant idempotent (T5 retry saqlanadi).
      CBT'da javobni o'zgartirish oldingidek ruxsat (T13).
- [x] **K2 — CBT kaliti imtihon paytida sizishi** (049f197): xatolar banki/takrorlash navbati
      tugallanmagan urinishlar loglarini ham o'qirdi → CBT savolini belgilab, "Xatolar mashqi"ni
      ochib to'g'ri javobni bilib olish mumkin edi. Endi bank faqat `status='completed'` dan
      yig'iladi; CBT xatolari navbatga faqat `finalizeAttempt()` da qo'yiladi.
- [x] **Regressiya qorovuli** (4d9056e): `api/test/integrity-e2e.test.mjs` — real HTTP + real DB.
      Mutatsiya bilan tasdiqlangan: eski (buzuq) mantiq tiklansa test ikkala holatda ham yiqiladi.

### Yuqori / Orta
- [x] Y1 Home "Oxirgi natija" kartasi mashq urinishini baholangan natija deb ko'rsatardi (52dee93)
- [x] Y2/O4/O5/O7 **Admin-yozish qatlami** (f4eb976): AdminForm'da kind + modul + passScore;
      AdminQuestions'da mavzu tanlagich; Topic CRUD + DTO. Bu bitta ish T13/T15/T17/T30/№16/T16 ni jonlantirdi.
- [x] O1 Onboarding namunasi orfan urinish qoldirardi (har yangi userga "davom ettirish" modali) (52dee93)
- [x] O2 `?p=review` deep-link eskirgan `lang` closure ishlatardi (52dee93)
- [x] O3 Premium paywall resume'da chetlab o'tilardi (049f197)
- [x] O6 Izoh (explanation) ko'p tilli yozilmasdi (52dee93)

### Past (12 sayqal, e32be24)
- [x] T23 banner auto-dismiss · flag/eliminator localStorage · savol almashganda skroll reset
- [x] Xatolar banki ro'yxati ekrani (o'lik `GET /practice/mistakes` jonlandi; to'g'ri javob KO'RSATILMAYDI)
- [x] Natijada mavzu kesimi · takrorlash navbati kalendari (`nextDueAt`) · natijadan mashqqa CTA
- [x] Kind chip i18n · Natijalarda mashq nomi · `types.ts` `isCorrect: boolean | null`
- [x] a11y: aria-pressed/aria-live, taymer aria-label i18n · nav-palitra 20+ savolda flexWrap

### Yakuniy holat (2026-07-10)
- Jonli verifikatsiya: TF-1 **12/12** · TF-2 **6/6** · TF-4 **16/16**
- `pnpm --filter api test`: **116/116** (yangi yaxlitlik testi bilan)
- `PRACTICE_KINDS` endi `@malakapro/shared` da yagona manba (ilgari 5 joyda takrorlangan) — 4d9056e

## Rad etilgan
- T20 per-savol vaqt tahlili — erkin navigatsiyada answeredAt farqi soxta ko'rsatkich (CONFLICT).

## Bajarilganlar jurnali
(har band tugagach commit hash bilan shu yerga)
