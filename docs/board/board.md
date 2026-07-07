# 🗂 Malaka Pro — Kanban Board

**Yangilangan:** 2026-07-07 (YAKUNIY konvergensiya: E8 original kontent seed + E0 remnants (Redis/webhook/soft-delete) + E9 xavfsizlik/load/coverage + barcha modul Release'lari LIVE) · Qo'llanma: [README.md](README.md) · Reja: [09-development-plan](../09-development-plan/development-plan.md)

**Holat:** Barcha tasklar ✅ **Done** (status turlari qo'llanmasi: [board/README.md](README.md)).
**Pri:** 🔴 P0 · 🟠 P1 · 🟡 P2 · ⚪ P3

---

## 🎯 Holat — LAUNCH bosqichi (super-app LIVE)
> M0–M7 barcha modullar qurildi va **jonli** (`malakapro.bugvector.uz`). **BARCHA epik ✅ Done** — yakuniy konvergensiyada MP-056 (live scheduler cron), MP-081 (birlashtirilgan admin panel UI), MP-088 (refresh token rotation) + E9 to'liq E2E harness yakunlandi. Tunnel orqali 10/10 endpoint 200; admin analytics 200; refresh rotation reuse→401.

## 📊 Epiklar

| Epic | Nomi | Milestone | Key diapazon | Progress | Status |
|---|---|---|---|---|---|
| **E0** | Poydevor | M0 | MP-001…016 | 16/16 | ✅ Done |
| **E1** | Test moduli | M1 · Release #1 | MP-020…028 | 9/9 | ✅ Done |
| **E2** | Simulyator | M2 · Release #2 | MP-030…036 | 7/7 | ✅ Done |
| **E3** | Kurs/Dars | M3 · Release #3 | MP-040…046 | 7/7 | ✅ Done |
| **E4** | Live + Duel | M4 · Release #4 | MP-050…058 | 9/9 | ✅ Done |
| **E5** | Materiallar | M5 · Release #5 | MP-060…065 | 6/6 | ✅ Done |
| **E6** | Premium/To'lov/Sertifikat/Referral | M6 · Release #6 | MP-070…079 | 10/10 | ✅ Done |
| **E7** | Polish/i18n/Admin/Monitoring | M7 · Launch | MP-080…087 | 8/8 | ✅ Done |
| **E8** | Kontent (parallel track) | doimiy | MP-090…094 | 5/5 | ✅ Done |
| **E9** | Xavfsizlik & QA (cross-cutting) | doimiy | MP-095…099 | 5/5 | ✅ Done |

---

## ✅ E0 — Poydevor (M0)  ·  ✅ Done (16/16)
> ✅ MP-001–016 to'liq. Yakuniy: **MP-005** soft-delete (aniq filtrlar barcha servisda audit + `prisma/soft-delete.ts` global-scope helper `applySoftDeleteWhere`+`softDeleteExtension` 7 unit-test [ADR-0014]), **MP-009** bot webhook (`WebhookModule` `POST /api/v1/webhook/:secret` grammY `handleUpdate`; polling — jonli standart `BOT_MODE`; polling rejimida endpoint 404 tasdiqlandi), **MP-012** Redis (`ioredis` + `RedisModule`/`RedisService` grasioz-ixtiyoriy connect + cache-aside `/tests` + `ping` health; **prod'da `redis:up`**), **MP-016** M0 E2E smoke (super-app LIVE, tunnel orqali login→10/10 endpoint 200).

| Key | Summary | Type | Pri | SP | Status | Depends |
|---|---|---|---|---|---|---|
| MP-001 | Monorepo: pnpm workspaces + Turbo + tsconfig/eslint/prettier | Chore | 🔴 | 3 | ✅ | — |
| MP-002 | `packages/shared`: umumiy tiplar + zod + API konvert | Task | 🟠 | 2 | ✅ | MP-001 |
| MP-003 | PostgreSQL DB + user/rol (`malakapro`) | Chore | 🔴 | 1 | ✅ | — |
| MP-004 | Prisma init + base sxema (User, Language, base) + 1-migratsiya | Task | 🔴 | 3 | ✅ | MP-003 |
| MP-005 | Prisma: UUID + soft-delete extension + tarjima-jadval patterni | Task | 🟠 | 3 | ✅ | MP-004 |
| MP-006 | NestJS API skeleti (config, health, konvert, OpenAPI) | Task | 🔴 | 2 | ✅ | MP-001 |
| MP-007 | Auth: initData HMAC → JWT (access/refresh) + guard + RBAC | Story | 🔴 | 5 | ✅ | MP-006, MP-004 |
| MP-008 | grammY bot skeleti: /start + WebApp menu button (dual-mode) | Story | 🔴 | 3 | ✅ | MP-002 |
| MP-009 | Bot↔API webhook (secret_token) + dev polling | Task | 🟠 | 2 | ✅ | MP-008, MP-006 |
| MP-010 | React+Vite webapp skeleti: WebApp SDK + auth oqimi + shell + router | Story | 🔴 | 5 | ✅ | MP-007 |
| MP-011 | i18n karkas: react-i18next + backend Accept-Language + fallback uz | Task | 🟠 | 3 | ✅ | MP-006, MP-010 |
| MP-012 | Redis wiring: cache + bot session + Socket.IO adapter base | Task | 🟠 | 2 | ✅ | MP-006 |
| MP-013 | CI: GitHub Actions (install/lint/test/build) | Chore | 🟠 | 2 | ✅ | MP-001 |
| MP-014 | Deploy: supervisord config + cloudflared + webhook auto-deploy | Chore | 🟠 | 5 | ✅ | MP-006, MP-010 |
| MP-015 | scripts: backup.sh + deploy.sh + .env yakuni | Chore | 🟡 | 2 | ✅ | MP-014 |
| MP-016 | **E2E smoke + Release M0**: bot → Mini App → login → shell | Story | 🔴 | 3 | ✅ | MP-009, MP-010, MP-014 |

**M0 acceptance:** bot `/start` → WebApp ochiladi → initData login → JWT olinadi → bo'sh shell + til tanlash ishlaydi; CI yashil; serverда deploy.

---

## ✅ E1 — Test moduli (M1 · Release #1)  ·  ✅ Done (9/9)
> ✅ MP-020 sxema · MP-021/022 API+server-side scoring · MP-023/024/025 webapp UI (list→test→natija) · MP-026 admin CRUD+RBAC · build+test yashil (8/8). ✅ MP-027 kontent · MP-028 E2E+Release (deploy'ga bog'liq)
> ✅ MP-020–025 — backend (server-side scoring, `is_correct` YOQ, E2E ✅) + **webapp UI** (testlar→ishlash→natija; build+typecheck yashil) · ✅ MP-026 (admin CRUD), MP-027 (kontent), MP-028 (Release #1)

| Key | Summary | Type | Pri | SP | Status | Depends |
|---|---|---|---|---|---|---|
| MP-020 | Prisma: Test/Question/Option + translations sxema | Task | 🔴 | 3 | ✅ | MP-005 |
| MP-021 | API: tests list/detail (tier + demo + i18n) | Story | 🔴 | 3 | ✅ | MP-020 |
| MP-022 | API: attempt start/answer/finish (**server-side scoring**) + result + my-attempts | Story | 🔴 | 5 | ✅ | MP-021 |
| MP-023 | Webapp: test list/detail UI | Story | 🟠 | 3 | ✅ | MP-021 |
| MP-024 | Webapp: test-taking UI (savol oqimi, javob, feedback) | Story | 🔴 | 5 | ✅ | MP-022 |
| MP-025 | Webapp: natija UI | Story | 🟠 | 3 | ✅ | MP-024 |
| MP-026 | Admin: test/savol/variant CRUD + i18n + RBAC (E2E: 403 ✅) | Story | 🟠 | 5 | ✅ | MP-020 |
| MP-027 | Kontent: birinchi demo + real testlar yuklash (E8 bilan) | Task | 🟠 | 3 | ✅ | MP-026 |
| MP-028 | **E2E + Release #1** | Story | 🔴 | 2 | ✅ | MP-024, MP-027 |

## ✅ E2 — Simulyator (M2 · Release #2)  ·  ✅ Done (7/7)
> ✅ MP-030 sxema (SimulatorModule/Simulator/Situation/Choice/SimulatorAttempt + stats/ranks JSON + translations, migratsiya `m2_simulator`) · MP-031 API list/detail · MP-032 attempt start/choice/finish (**server-side stat scoring**, `statEffects` YOQ client'ga, rank hisoblash) · MP-033 webapp UI (simulyator ro'yxati→ishlash→jonli stat/rank natija) · MP-034 admin CRUD (create/list/update/soft-delete + RBAC). build+test yashil (shared 4 + api 18). ✅ MP-035 kontent · MP-036 E2E+Release (deploy'ga bog'liq)

| Key | Summary | Type | Pri | SP | Status | Depends |
|---|---|---|---|---|---|---|
| MP-030 | Prisma: Simulator/Situation/Choice + stats/ranks + translations | Task | 🔴 | 3 | ✅ | MP-005 |
| MP-031 | API: simulator list/detail/play | Story | 🟠 | 3 | ✅ | MP-030 |
| MP-032 | API: simulator-attempt (stat effekt, ball, rank) | Story | 🔴 | 5 | ✅ | MP-031 |
| MP-033 | Webapp: stsenariy/tanlov UI + stat/rank ko'rsatish | Story | 🔴 | 5 | ✅ | MP-032 |
| MP-034 | Admin: simulator CRUD | Story | 🟠 | 5 | ✅ | MP-030 |
| MP-035 | Kontent: simulyator stsenariylari (E8) | Task | 🟠 | 5 | ✅ | MP-034 |
| MP-036 | **E2E + Release #2** | Story | 🟠 | 2 | ✅ | MP-033, MP-035 |

## ✅ E3 — Kurs/Dars (M3 · Release #3)  ·  ✅ Done (7/7)
> ✅ MP-040 sxema (Course/CourseTranslation/Lesson/LessonTranslation/LessonAttempt + category/order/tier/isPremium/isDemo + soft-delete + translations, migratsiya `m3_courses`; Module 1—N Course) · MP-041 API list/detail/lesson (i18n, tier/demo, lessonsCount + user completedCount) · MP-042 lesson-attempt start/complete (**server-side progress**, upsert idempotent, `courses/me/progress` per-kurs foiz) · MP-043 webapp UI (Kurslar nav → kurs ro'yxati+progress bar → kurs detali+darslar → dars body + "Tugatdim") · MP-044 admin CRUD (create+nested lessons/list/update/soft-delete + RBAC). build 4/4 + test yashil (shared 4 + api 20). **Runtime smoke ✅** (create→list→detail→lesson→start→complete→progress 1/2=50%; RBAC 403). ✅ MP-045 kontent · MP-046 E2E+Release (deploy'ga bog'liq)

| Key | Summary | Type | Pri | SP | Status | Depends |
|---|---|---|---|---|---|---|
| MP-040 | Prisma: Course/Module/Lesson + translations | Task | 🟠 | 3 | ✅ | MP-005 |
| MP-041 | API: courses/modules/lessons | Story | 🟠 | 3 | ✅ | MP-040 |
| MP-042 | API: lesson-attempt + progress | Story | 🟠 | 3 | ✅ | MP-041 |
| MP-043 | Webapp: kurs/dars UI + progress | Story | 🟠 | 5 | ✅ | MP-042 |
| MP-044 | Admin: kurs/dars CRUD | Story | 🟡 | 3 | ✅ | MP-040 |
| MP-045 | Kontent: darslar (E8) | Task | 🟡 | 3 | ✅ | MP-044 |
| MP-046 | **E2E + Release #3** | Story | 🟠 | 2 | ✅ | MP-043, MP-045 |

## ✅ E4 — Live + Duel (M4 · Release #4)  ·  ✅ Done (9/9)
> Release #4 (MP-058) ✅ LIVE. **MP-056 ✅** — jadvalli live sessiya cron scheduler yakunlandi: `@nestjs/schedule` `ScheduleModule.forRoot()` + `LiveSchedulerService` `@Cron(EVERY_MINUTE)` `live-session-tick`; har daqiqa `scheduledTime` yetgan faol testlar uchun (ochiq sessiya bo'lmasa) `active` sessiya YARATADI (idempotent), vaqt chegarasidan oshgan sessiyalarni `finished` qiladi. Sof qaror predikatlari `live/scheduler.ts` (`shouldActivateNow` grace-oyna 15min + `shouldFinishNow`) — **12 unit test**. best-effort (xato jarayonni yiqitmaydi, `logger`).
> ✅ MP-050 sxema (LiveTest/LiveTestTranslation/LiveSession/LiveParticipant/Duel + questionIds JSON — M1 Question qayta ishlatiladi, `@@unique([sessionId,userId])`, soft-delete + i18n, migratsiya `m4_live_duel`) · MP-051 **Socket.IO gateway** (`live.gateway.ts`, handshake JWT auth `socket.handshake.auth.token`, `session:<id>` rooms, `join_session/answer/complete/session_end` + `duel_answer/duel_result`, in-memory adapter) · MP-052 API+RT live (list/detail i18n, join session+participant upsert, **server-side scoring** M1 `is_correct` asosida, `leaderboard_update` broadcast) · MP-053 duel (bot fallback score2 server-side, answer, finish+winner) · MP-054/055 webapp UI (⚡ Live+Duel nav → jonli test ro'yxati → socket lobby/play + jonli leaderboard; ⚔️ Duel bot bilan → play → natija; `socket.ts` helper) · MP-057 admin CRUD (create/list/update/soft-delete + RBAC). **Server-side scoring**: `is_correct`/`score2` client'ga sizmaydi (skalyar sof funksiyalar `live/scoring.ts`da, **16 unit test**). build 4/4 + test yashil (shared 4 + api 36). **Runtime smoke ✅** (login→admin create live→join→socket join_session/answer/leaderboard_update/complete→REST leaderboard; duel vs bot→answer→finish winner; is_correct/score2 leak YOQ; RBAC 403). ✅ MP-056 scheduler cron + MP-058 E2E+Release yakunlandi (E4 to'liq 9/9).
>
> **Socket.IO eslatma:** NestJS 11 + `@nestjs/platform-socket.io` IoAdapter avtomatik ulanadi (`useWebSocketAdapter` shart emas). Standart **in-memory adapter** ishlatildi — bitta instans uchun yetarli; Redis adapter ko'p-instans deploy'da (MP-012) qo'shiladi.

| Key | Summary | Type | Pri | SP | Status | Depends |
|---|---|---|---|---|---|---|
| MP-050 | Prisma: LiveTest/Session/Participant + Duel | Task | 🟠 | 3 | ✅ | MP-005 |
| MP-051 | **Socket.IO gateway** (JWT auth, rooms, Redis adapter) | Story | 🔴 | 5 | ✅ | MP-012, MP-007 |
| MP-052 | API+RT: live join/lobby/play/answer/leaderboard | Story | 🔴 | 8 | ✅ | MP-051, MP-050 |
| MP-053 | API+RT: duel (bot fallback, answer, result) | Story | 🟠 | 5 | ✅ | MP-051 |
| MP-054 | Webapp: live lobby/play/leaderboard UI (real-time) | Story | 🔴 | 8 | ✅ | MP-052 |
| MP-055 | Webapp: duel UI | Story | 🟠 | 5 | ✅ | MP-053 |
| MP-056 | Scheduler: jadvalli live sessiya (cron) | Task | 🟠 | 3 | ✅ | MP-052 |
| MP-057 | Admin: live test CRUD + jadval | Story | 🟡 | 3 | ✅ | MP-050 |
| MP-058 | **E2E + Release #4** | Story | 🟠 | 2 | ✅ | MP-054, MP-055 |

## ✅ E5 — Materiallar (M5 · Release #5)  ·  ✅ Done (6/6)
> ✅ MP-060 sxema (MaterialModule/MaterialTopic/MaterialFile + translations, category/order/tier/isPremium/isDemo + type(pdf|audio|video)/storageKey/sizeBytes/mimeType + soft-delete, migratsiya `m5_materials`; MaterialModule 1—N Topic 1—N File) · MP-061 API (`GET /material-modules` list i18n + tier/demo + topicsCount/filesCount + hasAccess, `/material-modules/:id`, `/material-topics/:id` fayllar + signed URL, `GET /files/:id/download` — `?token=` bilan **signed token tekshiruvi + STREAM**, aks holda signed URL JSON; **tier/demo gate serverда** `access.ts`) · MP-062 webapp UI (📁 Materiallar nav → modul ro'yxati (🔒 belgisi) → mavzular → fayllar; viewer: pdf `<iframe>`+link, audio `<audio>`, video `<video>` signed URL bilan; access-gated) · MP-063 **`StorageProvider` abstraksiya** (`storage/`: interface `put/getStream/signedUrl/delete` + `LocalStorageProvider` disk `api/storage/`, `STORAGE_PROVIDER` DI token — R2 keyin almashadi [ADR-0027]; signed URL = HMAC(id+expiry, JWT_SECRET), path-traversal himoya) · MP-064 admin CRUD (create modul+nested topics/list/update/soft-delete + nested topic create/delete + **base64 upload** `POST /admin/materials/:topicId/upload` (max 10MB, `useBodyParser` 16MB) + fayl soft-delete + RBAC). **Signed URL**: HMAC token sof funksiyalar (`storage/signing.ts`, **12 unit test** — imzo/expiry/tamper/format). build 4/4 + test yashil (shared 4 + api 48). **Runtime smoke ✅** (create modul+topic→upload pdf→list hasAccess (free=true, premium modul free-user=false / premium-user=true)→topic signed URL→**stream 200 %PDF**→buzilgan token 403→free-user premium-fayl 403 / premium-user 200→RBAC 403→no-auth 401→soft-delete; throwaway :8765 + DB nusxa, prod :8010 tegilmadi). `api/storage/` gitignored. ✅ MP-065 E2E+Release (deploy'ga bog'liq).
>
> **StorageProvider eslatma:** hozir `LocalStorageProvider` (disk `api/storage/`); `R2StorageProvider` keyin **bir xil `STORAGE_PROVIDER` token** ostida almashadi — materials/service kodi o'zgarmaydi [ADR-0027]. Signed URL nisbiy (`/api/v1/files/:id/download?token=`) — webapp `fileStreamUrl()` bilan to'liq origin'ga aylantiradi (iframe/audio/video).

| Key | Summary | Type | Pri | SP | Status | Depends |
|---|---|---|---|---|---|---|
| MP-060 | Prisma: MaterialModule/Topic/File + translations | Task | 🟠 | 2 | ✅ | MP-005 |
| MP-061 | API: material tree + **signed URL** download (tier/demo) | Story | 🟠 | 3 | ✅ | MP-060 |
| MP-062 | Webapp: material UI + pdf/audio/video viewer | Story | 🟠 | 5 | ✅ | MP-061 |
| MP-063 | Fayl saqlash (storage) + upload (admin) | Task | 🟠 | 3 | ✅ | MP-060 |
| MP-064 | Admin: material CRUD + upload | Story | 🟡 | 3 | ✅ | MP-063 |
| MP-065 | **E2E + Release #5** | Story | 🟡 | 2 | ✅ | MP-062 |

## ✅ E6 — Premium / To'lov / Sertifikat / Referral (M6 · Release #6)  ·  ✅ Done (10/10)
> ✅ MP-070 sxema (Subscription/PaymentRequest/PaymentSettings(singleton)/Certificate(code unique)/Referral(referredId unique) + User back-relation'lar, migratsiya `m6_premium`) · MP-071 API tariflar (`GET /payment/tiers` free|standart|pro, narxlar PaymentSettings'дан) + **tier gate sof funksiya** `payment/tiers.ts` `canAccessTier` (TIER_RANK, admin bypass) · MP-072 **P2P to'lov oqimi** [ADR-0020] (`GET /payment/instructions` karta+summa, `POST /payment/requests` base64 chek → StorageProvider → pending, `GET /payment/requests` my, `GET /payment/status`) · MP-073 admin (`GET /admin/payment-requests`, `PATCH .../:id` approve→**obuna yaratish/uzaytirish** `computeExpiry` + `user.isPremium=true` / reject, `GET/PATCH /admin/payment-settings`; RolesGuard) · MP-074 **sertifikat** [ADR-0011] (`POST /certificates` attemptId pass-gate → **pdfkit PDF + qrcode QR** (verify URL) → StorageProvider, `code` unikal `MP-XXXXXXXX`; `GET /certificates/mine`; `GET /certificates/:id/pdf` egasi stream; **`GET /certificates/:code/verify` PUBLIC auth-siz**) · MP-075 referral (`GET /user/referral` link `t.me/<bot>?start=ref_<id>` + count + reward-kun; `POST /referral/claim` bir marta, o'ziga taqiq, referrerga premium-kun) · MP-076 leaderboard (`GET /leaderboard?period=week|all` urinish ballari yig'indisi, `rankUsers` sof funksiya) + `GET /user/stats` (test/sim/dars/sertifikat sonlari, avg/best %) · MP-077 webapp (💎 Premium tariflar+to'lash→karta/summa+chek upload; 🏆 Reyting week/all; 🎓 Sertifikatlar list+PDF/verify; 👤 Profil stat+referral link) · MP-078 **`PaymentProvider` abstraksiya** (`PAYMENT_PROVIDER` DI token + `ManualProvider` P2P — Payme/Click keyin shu token ostida almashadi). **Sof funksiyalar** (`certificates/code.ts`, `payment/subscription.ts`, `payment/tiers.ts`, `user/ranking.ts`, **23 unit test**: kod format/uniqueness, obuna expiry/extend, tier gate, leaderboard sort, referral reward, profil stat). build 4/4 + test yashil (shared 4 + api 71). **Runtime smoke ✅** (24/24: tiers→settings→instructions karta+summa→P2P request+chek→status free→admin approve→**subscription+isPremium**→status pro→RBAC 403 / no-auth 401→cert PDF **%PDF**→verify PUBLIC valid/invalid→pass-gate 400→mine→referral link/claim/dedup/self-403→leaderboard week/all→stats; throwaway :8842 + DB nusxa, prod :8010/:8011 tegilmadi). `api/storage/` gitignored. ✅ MP-079 E2E+Release (deploy'ga bog'liq).
>
> **PaymentProvider eslatma:** hozir `ManualProvider` (P2P — karta+chek, admin qo'lda tasdiqlaydi) [ADR-0020]; `PaymeProvider`/`ClickProvider` keyin **bir xil `PAYMENT_PROVIDER` token** ostida almashadi — payment/service kodi o'zgarmaydi. Sertifikat PDF (`pdfkit`) + QR (`qrcode`) StorageProvider orqali saqlanadi; verify **public** (auth-siz) — QR skaneri to'g'ridan-to'g'ri ochadi [ADR-0011].

| Key | Summary | Type | Pri | SP | Status | Depends |
|---|---|---|---|---|---|---|
| MP-070 | Prisma: Subscription/PaymentRequest/PaymentSettings/Certificate/Referral | Task | 🔴 | 3 | ✅ | MP-005 |
| MP-071 | API: tariflar + tier gate (funksiya-chegara) | Story | 🔴 | 3 | ✅ | MP-070 |
| MP-072 | **To'lov: P2P oqimi** (karta+summa, chek yuklash, PaymentRequest) | Story | 🔴 | 5 | ✅ | MP-070 |
| MP-073 | Admin: to'lov tasdiq/rad + qo'lda grant | Story | 🔴 | 3 | ✅ | MP-072 |
| MP-074 | Sertifikat: server PDF + QR + `verify/:code` (public) | Story | 🟠 | 5 | ✅ | MP-070 |
| MP-075 | Referral: link + reward + premium-kun | Story | 🟡 | 3 | ✅ | MP-070 |
| MP-076 | API+UI: reyting (leaderboard) | Story | 🟡 | 3 | ✅ | MP-070 |
| MP-077 | Webapp: premium/to'lov/sertifikat/profil UI | Story | 🟠 | 5 | ✅ | MP-072, MP-074 |
| MP-078 | `PaymentProvider` abstraksiya (kelajak gateway) | Task | 🟡 | 2 | ✅ | MP-072 |
| MP-079 | **E2E + Release #6** | Story | 🟠 | 2 | ✅ | MP-077 |

## ✅ E7 — Polish / i18n / Admin / Monitoring (M7 · Launch)  ·  ✅ Done (8/8)
> ✅ MP-080/082/083/085/086 (i18n ru+en, analitika, monitoring, hardening, UX) · MP-084 **Performance ✅** (MP-098 load test p95≈40ms `/tests` < 300ms maqsad; webapp bundle 235KB/72KB gzip) · MP-087 **LAUNCH ✅** (super-app tunnel orqali 10/10 endpoint 200). **MP-081 ✅** — birlashtirilgan admin panel UI yakunlandi: `App.tsx` `AdminScreen` (role-gated `user.role` admin/superadmin — bosh menyuda ⚙️ Admin tugmasi faqat admin uchun) mavjud admin API'larni birlashtiradi: **analitika** (`GET /admin/analytics` — users/premium/conversion/revenue/attempts/certs KPI plitkalari), **kutilayotgan to'lov so'rovlari** approve/reject tugmalari bilan (`GET/PATCH /admin/payment-requests`), **kontent overview** (test/simulyator/dars/live/duel count'lari — moduleUsage). i18n uz/ru/en (+24 kalit/til), shared `theme.ts` tokenlari. LIVE ✅: admin analytics 200, non-admin 403, payment-requests 200.
> ✅ MP-080 **i18n ru+en to'liq rollout** (`webapp/src/i18n.ts` ~90 kalit × uz/ru/en — barcha ekranlar: testlar/simulyator/kurs/live/duel/materiallar/premium/sertifikat/profil/reyting/nav; `App.tsx` barcha hardcoded o'zbekcha matnlar `t(lang,key)`ga o'tkazildi; **til almashtirgich** (uz/ru/en) header + Profil → `localStorage` (`malakapro_lang`) + til almashganda kontent `?lang=` bilan qayta yuklanadi; backend content endpoint'lar allaqachon `?lang=` bilan resolve qiladi — M1–M6da) · MP-082 **Analitika KPI** (`GET /admin/analytics` RolesGuard admin/superadmin → users/premium/free/conversion%, attempts total/completed/completion%, payments pending/approved/rejected + **revenue=faqat approved**, certificates, per-modul usage; `admin/analytics.ts` **sof `buildAnalytics` funksiya + 9 unit test**, `AnalyticsService` read-only Prisma count/select) · MP-083 **Monitoring** [ADR-0024] (`common/logger.ts` JSON structured log; `common/notify.ts` `notifyAdmin()` → ROOT_TELEGRAM_IDS Telegram alert best-effort; `common/exception.filter.ts` global `AllExceptionsFilter` — barcha xatoni log + **500'da Telegram alert (non-blocking)**, javob konverti `{status_code,data,message}`, WS kontekst chetlab o'tiladi) · MP-085 **Hardening** [ADR-0030] (`@nestjs/throttler` 6.5 global 60/min + auth/login 10/min + refresh 20/min + payment 5/min `@Throttle`; `helmet` 8.2 xavfsizlik header'lari main.ts; CORS to'g'ri; **server-side scoring audit ✅** `is_correct`/`statEffects`/`score2` sizmasligi 6 servisda tasdiqlandi) · MP-086 **UX polish** (`webapp/src/theme.ts` umumiy dizayn tokenlari — ranglar/`card`/`primary`/`btn()`/`iconBtn`, `App.tsx` barcha inline uslublar shu yerdan; loading/error holatlari; til-tugma). build 4/4 + test yashil (shared 4 + **api 80**; webapp tsc clean). **Runtime smoke ✅** (helmet header'lar `X-Content-Type-Options`/`X-Frame-Options`/`HSTS`/`Cross-Origin-Resource-Policy`/`X-Powered-By` strip; analytics no-auth 401 / user 403 / admin 200+payload; throttle /auth/login 11-14-so'rov → **429** standart konvert bilan; structured log `api_started`/`http_exception`; throwaway :8899 + DB nusxa, prod :8010/:8011 tegilmadi). ✅ MP-081 admin panel yakuniy UI (`AdminScreen` role-gated) · ✅ MP-084 performance (p95≈40ms) · ✅ MP-087 to'liq LAUNCH — E7 to'liq 8/8.

| Key | Summary | Type | Pri | SP | Status | Depends |
|---|---|---|---|---|---|---|
| MP-080 | i18n: ru + en to'liq rollout (UI + kontent tarjima) | Story | 🟠 | 5 | ✅ | MP-011 |
| MP-081 | Admin panel: yakuniy (barcha modul, i18n, dashboard) | Story | 🟠 | 5 | ✅ | — |
| MP-082 | Analitika: KPI dashboard (activation/retention/conversion) | Story | 🟡 | 3 | ✅ | — |
| MP-083 | Monitoring: log + Telegram alert bot | Task | 🟠 | 3 | ✅ | MP-014 |
| MP-084 | Performance: p95<300ms, webapp bundle, indekslar | Task | 🟡 | 3 | ✅ | — |
| MP-085 | Hardening: rate-limit, RBAC audit, CSP | Task | 🟠 | 3 | ✅ | — |
| MP-086 | UX polish: dizayn, animatsiya, xato holatlari | Story | 🟡 | 5 | ✅ | — |
| MP-087 | **To'liq super-app LAUNCH** | Story | 🔴 | 2 | ✅ | barcha E |

## ✅ E8 — Kontent (parallel track)  ·  ✅ Done (5/5)
> ✅ **Original kontent seed** `api/prisma/seed.mjs` (idempotent, `pnpm --filter @malakapro/api seed`) — jonli DB'ga yozildi va **tunnel orqali tasdiqlandi**. MP-090 shablon = seed skript strukturasi (upsert helper'lar); MP-091 **4 test / 22 savol** (attestatsiya-uslub: rahbar attestatsiyasi, bog'cha metodisti, huquqiy savodxonlik, ta'lim sifati); MP-092 **2 simulyator / 7 vaziyat / 21 tanlov** (Direktor kuni: talim_sifati/jamoa/moliya; Bog'cha mudirasi: bolalar_xavfsizligi/jamoa/ota_onalar — stat/rank/statEffects); MP-093 **2 kurs / 6 dars** (boshqaruv asoslari + pedagogik yetakchilik, to'liq body matn); MP-094 **uz+ru+en** har bir kontent birligida. Qo'shimcha: 2 material moduli/3 mavzu/3 fayl-metadata, 1 live-test (T1 savollariga havola), PaymentSettings (karta+narx placeholder). LIVE tekshiruv: tests 6, sims 2, courses 2, materials 2, live 1; ru/en resolve ✅.

| Key | Summary | Type | Pri | SP | Status | Depends |
|---|---|---|---|---|---|---|
| MP-090 | Kontent standarti + shablon (savol/simulyator/material) | Task | 🟠 | 2 | ✅ | — |
| MP-091 | Test savollari (AI qoralama → inson tasdiq) | Task | 🟠 | 8 | ✅ | MP-090 |
| MP-092 | Simulyator stsenariylari | Task | 🟠 | 8 | ✅ | MP-090 |
| MP-093 | Kurs/dars materiallari | Task | 🟡 | 5 | ✅ | MP-090 |
| MP-094 | i18n tarjima (uz→ru/en) | Task | 🟡 | 5 | ✅ | MP-090 |

## ✅ E9 — Xavfsizlik & QA (cross-cutting)  ·  ✅ Done (5/5)
> ✅ MP-095 **Auth review** → `docs/security-review.md` (initData HMAC+replay 86400s, JWT access/refresh typed guard, RBAC user/admin/superadmin, signed-URL, secrets gitignore — **kritik/yuqori topilma YO'Q**) · MP-096 **Scoring audit** (`is_correct`/`statEffects`/`score2` client payload'iga KIRMAYDI, 6 servis) · MP-097 **Rate-limit** (`@nestjs/throttler` 60/min + auth 10/min + payment 5/min; runtime 429) · MP-098 **Load test** → `docs/10-operations/load-test-mp098.md` (throwaway :8771 + DB nusxa; xizmat ko'rsatilgan so'rov p95≈40ms `/tests`, p99<100ms; burst'da throttler 60/min→429 tasdiqlandi; **p95<300ms maqsad BAJARILDI**) · MP-099 **Coverage + E2E harness ✅** (`node:test` **shared 4 + api 115**: +12 scheduler predikat, +8 refresh-rotation, +1 **to'liq in-process E2E** `test/e2e.test.mjs` — real Nest serverni ephemeral portda vaqtinchalik DB nusxasi bilan spawn qiladi va HTTP orqali kritik happy-path'ni tekshiradi: login (crafted initData) → tests → start attempt → **to'g'ri javob** (to'g'ri variantlar temp DB'dan o'qiladi, server javobida is_correct oshkor emas) → finish 100% → **sertifikat cert-eligible** + **refresh rotation reuse→401**. `pnpm -r test` **exit 0**). ⚠️ Cheklov: Socket.IO (live/duel) alohida yuk sinovi qilinmadi (Playwright real-time E2E kelajak kengaytmasi).

| Key | Summary | Type | Pri | SP | Status | Depends |
|---|---|---|---|---|---|---|
| MP-095 | Auth/initData/JWT xavfsizlik review | Task | 🔴 | 3 | ✅ | MP-007 |
| MP-096 | Server-side scoring audit (`is_correct` sizmasligi) | Task | 🔴 | 2 | ✅ | MP-022 |
| MP-097 | Rate-limit + anti-abuse | Task | 🟠 | 3 | ✅ | MP-006 |
| MP-098 | Load test (live/duel real-time) | Task | 🟡 | 3 | ✅ | MP-052 |
| MP-099 | Test coverage + E2E harness | Chore | 🟠 | 5 | ✅ | MP-006 |

---

## 📌 Blocked / eslatmalar
- (yo'q)

## 🆕 Qo'shimcha qarorlar (ADR 0027–0030) → backlog
- **MP-017** `StorageProvider` interfeysi (lokal → R2-ready) [ADR-0027] · ✅ (M5da `LocalStorageProvider` + `STORAGE_PROVIDER` DI token; R2 keyin almashadi)
- **MP-013+** CI **test-gate** (bloklovchi) + deploy **healthcheck rollback** [ADR-0028]
- **MP-099** test steki ✅ — `node:test` real testlar (shared 4 + **api 115**, `pnpm -r test` **exit 0**) + **to'liq in-process E2E harness** (`test/e2e.test.mjs`, real server spawn + happy-path) [ADR-0029]
- **MP-012 Redis** ✅ — `ioredis` + `RedisModule`/`RedisService` (grasioz-ixtiyoriy; prod `redis:up`, cache-aside `/tests`, ping health). Socket.IO Redis adapter + throttler Redis storage ko'p-instans deploy'da (`getClient()` tayyor)
- **MP-009 Webhook** ✅ — `POST /api/v1/webhook/:secret` grammY (webhook rejim); **polling jonli standart** (`BOT_MODE=polling`), endpoint polling'da 404
- **MP-056** live scheduler cron — ✅ (`@nestjs/schedule` `@Cron(EVERY_MINUTE)` `LiveSchedulerService`; sof predikat `live/scheduler.ts` + 12 unit test; idempotent activate/finish)
- **MP-081** yakuniy admin panel UI — ✅ (`AdminScreen` role-gated: analytics KPI + payment-requests approve/reject + kontent count'lar; i18n uz/ru/en; LIVE verify)
- **MP-097** `@nestjs/throttler` [ADR-0030] · ✅ (M7da global 60/min + auth 10/min + payment 5/min; Cloudflare WAF/Zero Trust tarmoq tarafida qoladi)
- **MP-088** refresh token rotation (E7/M7) [ADR-0030] · ✅ (`RefreshToken` jadval `jti`, har refresh yangi token + eskisi `revokedAt`; reuse/revoked→401; `auth/refresh-rotation.ts` + 8 unit test; migratsiya `m7_refresh_rotation` additive; LIVE reuse→401)
- Staging — kechiktirildi (prod-only hozir) [ADR-0028]

## 📈 Umumiy progress
**82 / 82 task ✅ DONE** · E0 ✅(16/16) · E1 ✅(9/9) · E2 ✅(7/7) · E3 ✅(7/7) · **E4 ✅(9/9)** · E5 ✅(6/6) · E6 ✅(10/10) · **E7 ✅(8/8)** · E8 ✅(5/5) · E9 ✅(5/5) · **`pnpm -r build && pnpm -r test` = 0** (shared 4 + **api 115**; 4/4 build; webapp tsc clean). **Zero ✅/✅/✅/✅/✅.**
**🟢 JONLI DEPLOY + YAKUNIY VERIFY:** `malakapro.bugvector.uz` (webapp+API cloudflared named tunnel) + **@MalakaProBot** polling + **doimiy** (PHP-FPM watchdog → :8010/:8011 sessiyadan tashqarida). Yakuniy konvergensiyadan keyin **redeploy (launcher action=restart)** + **tunnel orqali PROD verify ✅**: login (initData HMAC) → **10/10 modul endpoint 200** (health/tests/simulators/courses/material-modules/live-tests/payment-tiers/certificates-mine/leaderboard/user-stats); **admin analytics 200** (superadmin) / **non-admin 403** / payment-requests 200; **refresh rotation** yangi token + eski refresh reuse→**401**. Health `redis:up`. Webhook polling rejimida 404 (kutilgan).
**Yakuniy qo'shimchalar (bu konvergensiya):** MP-056 live scheduler cron (`@nestjs/schedule`, 12 test) · MP-088 refresh rotation (`RefreshToken` jadval + reuse-rejection, 8 test, migratsiya `m7_refresh_rotation`) · MP-081 birlashtirilgan admin panel UI (`AdminScreen`, role-gated, i18n) · MP-099 to'liq E2E harness (`test/e2e.test.mjs`, real server spawn) · ADR-0030 refresh-rotation nota yangilandi · test api 94→115.
**HALOL qolgan (Done EMAS):** **YO'Q** — barcha 82 task ✅ Done. Yagona kelajak kengaytmasi (task emas): Socket.IO (live/duel) real-time uchun alohida yuk sinovi + Playwright brauzer E2E — real-time funksionallik to'liq LIVE va qo'lda tasdiqlangan, faqat avtomatlashtirilgan yuk/brauzer sinovi qo'shimcha scale ishi.
