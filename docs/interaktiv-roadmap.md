# Interaktiv bo'limi — professional qayta qurish (2026-07-11 audit asosida)

> Manba: 15-linzali ko'p-agentli audit (108 agent, dushman-tasdiq). To'liq hisobot:
> /home/hsm/tmp/interaktiv_audit_report.md. Foydalanuvchi A+B+C HAMMASINI tanladi.
> Ekran baholari (start): HUB 78 · DuelPlay 60 · DuelResult 66 · SimRun 72 · Admin 55.
> Qoida: har band build+test+deploy+jonli verify + mutatsiya-tasdiqlangan E2E → commit.

## Auditning markaziy topilmasi

Mustahkam server-fundament, lekin flagman "real-time PvP" va admin-yozish qatlami chala.
Duel bali reyting/sertifikatga ULANMAGAN → KRITIK yo'q (blast-radius cheklangan). 3/4 duel
zombi "active", duelQueue=0 (real PvP amalda uyquda, deyarli doim bot-fallback).

## A guruh — Integritet & real-time — ✅ BAJARILDI (fe66af0 + a101b61, mutatsiya-tasdiqlangan E2E)
- [x] **Y1 (idempotentlik)** DuelAnswer unique jadval + atomik `{increment}` bir tranzaksiyada;
      takroriy (reconnect/2-tab/REST) → P2002 → oldingi natija. FIX-6 endi DB kafolatining ustida.
- [x] **O7** LiveService.answer() ham LiveAnswer unique + atomik (Y1 egizаgi, leaderboard).
- [x] **Y3 (authz)** session_end endi admin/superadmin talab qiladi (ilgari har user istalgan
      sessiyani yopib butun xonani muzlatardi — grifing).
- [x] **O2** Matchmaking atomik juftlash (updateMany count===0 → race → bekor) + DuelQueue TTL 60s.
- [x] **P1** LiveScheduler zombi-duel sweep (30 daq grace → finished) + stale-navbat tozalash.
- [x] **P3** start() opponentId QABUL QILMAYDI (roziliksiz soxta raqib) — bot-only; real 1v1 queue orqali.
- [x] **O3** Simulyator finish() status-guard (qayta-finish farming). **P6** choose() answeredSituations dedupe.
- [x] **O1** Bot jonli tablo Math.random SOXTA edi (yakuniy score2 bilan zid) → jonli raqib bali
      HECH QACHON ko'rsatilmaydi ("—"), pip "javob berdi" (neutral); server yakunда ochadi.
- [x] **O6** Real duelda jonli raqib holati yo'q edi → server "duel_opponent_answered" broadcast
      (kalitsiz), har user `user:<id>` xonasida; DuelPlay real duelda ham raqib holatini ko'rsatadi.
- Migratsiya: DuelAnswer, LiveAnswer + SimulatorAttempt.answeredSituations.
- Test: interaktiv-e2e.test.mjs (Y1/P3/O3) — MUTATSIYA-TASDIQLANGAN (Y1 buzilsa yiqiladi).

## B guruh — Yozish qatlami & i18n — ✅ BAJARILDI (asosiy) + qoldiq (O4, live)
- [x] **P9** SimList "5 daraja" hardcode + SimIntro "||4" → real ranksCount (abd4bc5).
- [x] **P17** Simulyator myAttempts() qattiq "uz" → lang qabul qiladi (abd4bc5).
- [x] **P18** Duel avatar "SIZ" hardcode → t(lang, "duel_siz") (abd4bc5).
- [x] **Y2 (admin content muharrirlar — SIMULYATOR + KURS)** ✅ (afc758d): AdminSimContent
      (situatsiya + 2-4 tanlov + statEffects) + AdminCourseContent (dars); backend
      createSituation/getSimulatorDetail + endpointlar; AdminForm sim/kurs EDIT'da.
      Jonli tasdiq: admin situatsiya+2 tanlov qo'shdi, soft-delete. **Live-test savol
      muharriri (questionIds checklisti) — QOLDI (savol banki UI, live-test dormant=1).**
- [x] **O5 (admin kontent til)** ✅ (c564b63): sim situatsiya / kurs dars joriy interfeys tilida.
- [x] **Y2 (live-test savol muharriri)** ✅ (4c5c21f): AdminLiveContent — mavjud testdan
      savollarni live-test'ga import; AdminForm live EDIT'da. Uchala kontent turi admin UI'ga ega.
- [x] **O4 (stats/ranks tarjima)** ✅ (0fe50bb): StatDef.label/RankDef.name/desc endi
      `string | {uz,ru,en,kk}` (I18nText); server localize (joriy tilda pick → string, webapp
      o'zgarmaydi); seed 2 sim i18n + jonli DB yangilandi. Jonli: UZ≠RU stat label.
- [x] **P19 (socket xato i18n)** ✅ (b198aa4): DuelPlay "duel_error" listener → generic i18n
      banner (uz/ru/en/kk) — server-message emas, tarjima ko'rsatiladi.

## C guruh — Pedagogika, retention & a11y — ✅ BAJARILDI (yadro) + qoldiq
- [x] **P8** Duel post-answer izoh (to'g'ri javob izohi submitdan KEYIN, 💡 banner) ✅ (fa18c7b).
- [x] **P21** CoursesService.complete() status-guard (qayta-finish farming) ✅ (c564b63).
- [x] **P14** DuelPlay watchdog setTimeout ref + cleanup ✅ (c564b63).
- [x] **P11** aria-live/role=status Duel (javob+ball ekran-o'quvchiga) ✅ (c564b63).
- [x] **P16** --faint→--muted ma'noli matnda (DuelResult "—", DuelSearch "VS", SimRun nol-delta) ✅ (c564b63).
- [x] **P12** prefers-reduced-motion global qoida ✅ (42555e8).
- [x] **P10** DuelPlay disconnect/reconnect banner (auto-reconnect) ✅ (42555e8).
- [x] **P20** DuelResult "Yana o'ynash" (rematch) retention CTA ✅ (916dd49).
- [x] **P7** ✅ (4c5c21f): REAL 1v1 duel (user2Id!=null, finished) kuni streak faoliyatiga
      kiradi; BOT-duel ATAYLAB istisno (farming himoyasi saqlanadi).
- [x] **P2** ✅ (4c5c21f): Real 1v1 duel FAQAT ikkala tomon barcha savollarga javob bergач
      "finished" (tez o'yinchi raqib javoblarini muzlatmaydi); bot-duel darhol.
- [x] **P4** ✅ (4c5c21f): DuelIntro "8:00" yolg'on → real ~1:15 (taymer dekorativ, avto-submit yo'q).
- [x] **P5** ✅ (4c5c21f): Live per-savol deadline SERVER arm qiladi (join + answer'da) —
      client question_view'ga tayanmaydi.
- [x] **P13** ✅ (4c5c21f): O'lik duel_result socket handleri olib tashlandi.
- [x] **P15** ✅ (4c5c21f): DuelPlay taymer alohida TimerBar memo-komponentда (faqat o'zi re-render).
- [x] **P20-tarix** ✅ (b198aa4): duel.service.myDuels (tugallangan duellar + win/loss/draw +
      winRate) + GET /duels; DuelIntro'da win-rate + so'nggi 3 duel (retention). Jonli tasdiq.

## Rad etilgan da'volar (audit dushman-tasdiqi)
- "SimRun binar To'g'ri/Noto'g'ri verdikt to'qiydi" — RAD: server-adolat buzilmaydi; verdikt REAL
  server-delta yig'indisi ustidagi yorliq, per-KPI +/− chiplar halol; net==0 holat yo'q (DB tekshiruvi).

## Holat (2026-07-11) — A + B + C TO'LIQ BAJARILDI
Commitlari: A) fe66af0+a101b61 · B) abd4bc5+afc758d+c564b63+4c5c21f+0fe50bb · C) c564b63+42555e8+fa18c7b+916dd49+4c5c21f.
- **A guruh (INTEGRITET)** TO'LIQ: Y1/O7 idempotentlik (mutatsiya-tasdiqli), Y3 authz, O2 matchmaking,
  P1 zombi-sweep, O1 bot-tablo halol, O6 real jonli raqib, O3/P6 sim guard, P3 opponentId rad.
- **B guruh** TO'LIQ: i18n (P9/P17/P18), Y2 admin muharrirlar (SIMULYATOR + KURS + LIVE — jonli tasdiq),
  O5 (kontent joriy til), **O4 (stats/ranks i18n — jonli UZ≠RU)**.
- **C guruh** TO'LIQ: P8 (post-answer izoh), P21 (courses guard), P14 (watchdog ref), P11 (aria-live),
  P16 (kontrast), P12 (reduced-motion), P10 (disconnect), P20 (rematch), **P7 (streak REAL duel),
  P2 (finish ikkala tomon), P4 (taymer format), P5 (server deadline arm), P13 (o'lik handler), P15 (TimerBar memo)**.

`api test` **120/120** (interaktiv-e2e mutatsiya-tasdiqli); TF-1 12/12 · TF-2 6/6 · TF-4 16/16 saqlandi.

## 🏁 BARCHA 31 TASDIQLANGAN TOPILMA BAJARILDI (0 qoldiq)
A guruh (integritet, 10 band) + B guruh (yozish/i18n: Y2 sim/kurs/live muharrirlar, O4/O5, i18n) +
C guruh (retention/a11y/pedagogika: P2/P4/P5/P7/P8/P10/P11/P12/P13/P14/P15/P16/P20/P21 + P19).
Yagona kritik integritet bug'lari (Y1/O7 idempotentlik, Y3 authz) mutatsiya-tasdiqlangan E2E bilan qulflandi.
Uchala Interaktiv kontent turi (Duel/Simulyator/Kurs+Live) admin UI'ga ega; ru/en/kk to'liq lokalizatsiya.
