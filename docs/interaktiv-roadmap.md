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

## B guruh — Yozish qatlami & i18n — 🔶 QISMAN
- [x] **P9** SimList "5 daraja" hardcode + SimIntro "||4" fabrikatsiya → real ranksCount (server DTO).
- [x] **P17** Simulyator myAttempts() qattiq "uz" → lang qabul qiladi (tarix foydalanuvchi tilida).
- [x] **P18** Duel avatar "SIZ" hardcode → t(lang, "duel_siz") (uz/ru/en/kk).
- [ ] **Y2 (admin content muharrirlar) — QOLDI (L):** simulyator situatsiya+tanlov+statEffects,
      kurs dars, live-test savol muharrirlari UI yo'q → uchala kontent seed-only DORMANT.
      Backend qodir (admin.service/live-admin.service), faqat AdminForm bo'sh `[]` yuboradi.
      Materiallardagi AdminMaterialContent naqshi qo'llanadi (uchta alohida muharrir). KOD-BO'SHLIQ.
- [ ] **O4 (stats/ranks tarjima) — QOLDI (L):** SimulatorTranslation faqat name/introText/desc;
      stats-label va rank-name/desc uchun til-ustuni umuman yo'q → ru/en/kk KPI o'zbekcha.
      Schema o'zgarishi (JSON label → {uz,ru,en,kk} yoki translation jadval).
- [ ] **O5 (admin uz-only) — QOLDI (M):** AdminForm sim/kurs/live doim `[{lang:'uz'}]`; ML_LANGS
      til-tab (materiallardagi kabi) sim/kurs/live formalariga tarqatilishi kerak.
- [ ] **P19 (socket xato matnlari i18n) — QOLDI (S):** live.gateway xato matnlari hardcode uz (latent).

## C guruh — Pedagogika, retention & sayqal — ⏳ QOLDI
- [ ] **P8** Duel/Simulyator post-answer o'rganish qatlami (to'g'ri javob+izoh submitdan KEYIN). (M)
- [ ] **P7** Streak agregatsiyasiga tugallangan REAL 1v1 duel kuni (bot-duel farming ISTISNO). (M)
- [ ] **P20** DuelResult "Yana o'ynash"+share; GET /duels (sahifalangan) + duel tarixi/win-rate. (M)
- [ ] **P2** Duel finish ikkala tomonni kutmaydi (real 1v1 tez o'yinchi natijani muhrlaydi). (M, PvP dormant)
- [ ] **P4/P5** Server-avtoritativ per-savol deadline (client question_view'ga tayanmasin); "8:00" real format. (M)
- [ ] **P10** DuelPlay disconnect/reconnect handleri (uzilishda halol xabar + auto-reconnect resync). (S)
- [ ] **P11** aria-live/role=status Duel/Sim (TestRun naqshi). **P12** prefers-reduced-motion global. (S-M)
- [ ] **P14** DuelPlay 6s watchdog setTimeout ref/cleanup. **P15** taymer sub-komponent+useMemo. (S)
- [ ] **P16** --faint→--muted ma'noli matnda (VS/nol-delta). **P21** courses.complete() status-guard. (S)
- [ ] **P13** o'lik duel_result socket handleri / REST answer (Y1 bilan bir ildiz — DATA-idempotentlik bor endi). (S)

## Rad etilgan da'volar (audit dushman-tasdiqi)
- "SimRun binar To'g'ri/Noto'g'ri verdikt to'qiydi" — RAD: server-adolat buzilmaydi; verdikt REAL
  server-delta yig'indisi ustidagi yorliq, per-KPI +/− chiplar halol; net==0 holat yo'q (DB tekshiruvi).

## Holat (2026-07-11)
Bosqich commitlari: A) fe66af0 (server) + a101b61 (client) · B-i18n) abd4bc5.
A guruh (INTEGRITET — eng kritik) TO'LIQ tugadi va jonli deploy: idempotentlik, authz, matchmaking,
zombi-sweep, bot-tablo halol, real jonli raqib. `api test` 120/120 (interaktiv-e2e mutatsiya-tasdiqli).
Qolgan Y2/O4/O5 (admin content-authoring — Materials AdminMaterialContent naqshi) + C guruh
(retention/a11y/pedagogika) — keyingi bosqich, aniq rejalashtirilgan.
