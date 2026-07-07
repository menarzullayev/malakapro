# Malaka Pro — Development Plan

**Sana:** 2026-07-07 · **Status:** Draft v1

## 1. Yondashuv — AI-agent-driven  ·  [ADR-0023]
Claude Max (Opus 4.8) **agentlar/workflow'lar** kodни quradi; **foydalanuvchi — reviewer/tester** (har release'ни kuzatadi, sinaydi, tasdiqlaydi). Har milestone Claude Code workflow bilan bajariladi → PR → review/test → merge → release.

## 2. Qurilish tartibi — poydevor avval, keyin modul-modul  ·  [ADR-0021]

### M0 — Poydevor (Foundation)
- Monorepo (pnpm workspaces) + `packages/shared`
- NestJS API skeleti + Prisma sxema + birinchi migratsiya (UUID, soft-delete, tarjima jadvallari)
- **Auth**: initData → HMAC → JWT (+ refresh), RBAC guard
- grammY bot skeleti: `/start` + WebApp menu button (dual-mode)
- React+Vite webapp skeleti: auth oqimi + shell + i18n karkas
- CI (build/lint/test) + deploy (supervisord + cloudflared, HSM jail)
- ✅ **Chiqish:** bot Mini App'ни ochadi → login → bo'sh shell ishlaydi (end-to-end)

### M1 — Test moduli → **Release #1**
Test list/detail, attempt (start/answer/**server-side scoring**/finish), natija, my-attempts; admin CRUD (test/savol/variant); kontent i18n

### M2 — Simulyator → **Release #2**
Simulator/situation/choice, attempt (stats/ranks), admin CRUD

### M3 — Kurs/Dars → **Release #3**
Course/module/lesson, lesson-attempt, progress

### M4 — Live + Duel → **Release #4**
Socket.IO gateway, live sessiya (lobby/play/leaderboard), duel (bot fallback)

### M5 — Materiallar → **Release #5**
Material module/topic/file, signed URL, pdf/audio/video viewer

### M6 — Premium + To'lov + Sertifikat + Referral → **Release #6**
Tariflar, PaymentRequest (P2P qo'lda + admin tasdiq), sertifikat (PDF+QR+verify), referral, reyting, profil statistikasi

### M7 — Polish + i18n (ru/en) + Admin panel + Monitoring → **To'liq super-app**
To'liq i18n, admin panel yakuni, analitika, hardening [10]

## 3. Release strategiyasi — modul-modul public  ·  [ADR-0022]
Har milestone tayyor + test + sifat → **public release**. Foydalanuvchilar uzluksiz yangi qiymat oladi; "to'liq super-app" M7'да yakunlanadi.

## 4. Parallel track — KONTENT (inson bo'g'zi)
Kod AI bilan tez, lekin **original kontent** (savol, simulyator stsenariylari, materiallar) — inson yaratishi/tasdiqlashi kerak. Bu **parallel** ishlaydi va asosiy vaqt omili. AI kontent **qoralamasini** generatsiya qiladi → siz tekshirasiz/tasdiqlaysiz.

## 5. Timeline (taxminiy, AI-tezlashtirilgan)
| Faza | Kod (AI) | Asosiy vaqt omili |
|---|---|---|
| M0 Poydevor | tez (kunlar) | deploy/CI sozlash |
| M1–M6 modullar | har biri tez (kunlar) | **test + kontent** |
| M7 Polish | o'rtacha | i18n + QA |
> Kod skeleti qisqa fursatда; **to'liq production** vaqti — kontent + QA + to'lov/admin iteratsiyasi bilan belgilanadi.

## 6. Xavflar / taxminlar
- ⚠️ **Kontent** — eng katta bo'g'iz (kod emas); erta boshlanishi kerak
- ⚠️ To'lov qo'lда — admin yuki; miqyoslashда avtomatlashtirish kerak [ADR-0020]
- ⚠️ Jail persistence (`--die-with-parent`) — watchdog ishonchliligi [ADR-0016]
- ⚠️ i18n (100+ til) — tarjima operatsion yuki; bosqichli
- ✅ Taxmin: reviewer/tester (foydalanuvchi) doimiy mavjud; agentlar sifatли review bilan ishlaydi

## 7. Qarorlar
| ADR | Qaror |
|---|---|
| [0021](../07-adr/0021-build-sequence.md) | Qurilish: poydevor avval, keyin modul-modul |
| [0022](../07-adr/0022-release-module-by-module.md) | Release: modul-modul public |
| [0023](../07-adr/0023-ai-agent-driven.md) | Yondashuv: AI-agent-driven, user reviewer/tester |
