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
- [x] **O5 (admin kontent til)** ✅ (c564b63): sim situatsiya / kurs dars joriy interfeys
      tilida saqlanadi (uz-hardcode o'rniga). To'liq bir-vaqtda 4-til tab — keyingi.
- [ ] **O4 (stats/ranks tarjima) — QOLDI (L, schema):** SimulatorTranslation faqat
      name/introText/desc; stats-label va rank-name/desc uchun til-ustuni yo'q. Yechim
      schema (JSON label → {uz,ru,en,kk}) + admin stats/ranks muharriri (hozir seed-only).
- [ ] **P19 (socket xato i18n) — QOLDI (S, latent):** live.gateway xato matnlari hardcode uz.

## C guruh — Pedagogika, retention & a11y — ✅ BAJARILDI (yadro) + qoldiq
- [x] **P8** Duel post-answer izoh (to'g'ri javob izohi submitdan KEYIN, 💡 banner) ✅ (fa18c7b).
- [x] **P21** CoursesService.complete() status-guard (qayta-finish farming) ✅ (c564b63).
- [x] **P14** DuelPlay watchdog setTimeout ref + cleanup ✅ (c564b63).
- [x] **P11** aria-live/role=status Duel (javob+ball ekran-o'quvchiga) ✅ (c564b63).
- [x] **P16** --faint→--muted ma'noli matnda (DuelResult "—", DuelSearch "VS", SimRun nol-delta) ✅ (c564b63).
- [x] **P12** prefers-reduced-motion global qoida ✅ (42555e8).
- [x] **P10** DuelPlay disconnect/reconnect banner (auto-reconnect) ✅ (42555e8).
- [x] **P20** DuelResult "Yana o'ynash" (rematch) retention CTA ✅ (916dd49).
- [ ] **P7 — ATAYLAB QOLDIRILDI:** duel g'alaba reyting/streak'ga ulanmagan — audit
      "ehtimol ataylab (bot-farming himoyasi)". REAL 1v1 streak faqat PvP tirilganда qo'shiladi.
- [ ] **P2 / P4 / P5 — QOLDI (PvP DORMANT):** finish ikkala tomonni kutmaydi; server-avtoritativ
      per-savol deadline. Real 1v1 (duelQueue) faol bo'lганда dolzarb; hozir latent.
- [ ] **P13 / P15 — QOLDI (PAST):** o'lik duel_result handler (Y1 DATA-idempotentlik bor);
      DuelPlay taymer sub-komponent+useMemo (zamonaviy telefonда sezilmaydi).
- [ ] **P20-tarix — QOLDI (M):** GET /duels sahifalangan + Profil/Natijalarda duel tarixi/win-rate
      (rematch bajarildi; tarix read-path keyingi).

## Rad etilgan da'volar (audit dushman-tasdiqi)
- "SimRun binar To'g'ri/Noto'g'ri verdikt to'qiydi" — RAD: server-adolat buzilmaydi; verdikt REAL
  server-delta yig'indisi ustidagi yorliq, per-KPI +/− chiplar halol; net==0 holat yo'q (DB tekshiruvi).

## Holat (2026-07-11) — A + B(asosiy) + C(yadro) BAJARILDI
Commitlari: A) fe66af0+a101b61 · B) abd4bc5+afc758d+c564b63 · C) c564b63+42555e8+fa18c7b+916dd49.
- **A guruh (INTEGRITET)** TO'LIQ: idempotentlik (Y1/O7 mutatsiya-tasdiqli), authz (Y3), matchmaking (O2),
  zombi-sweep (P1), bot-tablo halol (O1), real jonli raqib (O6), sim guard (O3/P6), opponentId rad (P3).
- **B guruh:** i18n (P9/P17/P18), Y2 admin muharrirlar (SIMULYATOR situatsiya+tanlov+statEffects, KURS dars —
  jonli tasdiq), O5 (kontent joriy til). Qoldiq: O4 (schema tarjima), live-savol muharrir (dormant).
- **C guruh:** P8 (post-answer izoh), P21 (courses guard), P14 (watchdog ref), P11 (aria-live), P16 (kontrast),
  P12 (reduced-motion), P10 (disconnect banner), P20 (rematch). Qoldiq: P7 (ATAYLAB), P2/P4/P5 (PvP dormant),
  P13/P15 (past), P20-tarix (read-path).

`api test` **120/120** (interaktiv-e2e mutatsiya-tasdiqli); TF-1 12/12 · TF-4 16/16 saqlandi.
Qolgan bandlar aniq sabab bilan qayd etilgan: ataylab (P7), PvP dormant (P2/P4/P5), past-perf (P13/P15),
schema-refactor (O4), dormant (live-savol muharrir). Bular kritik yoki foydalanuvchiga ta'sirli emas.
