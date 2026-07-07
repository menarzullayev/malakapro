# ADR-0026: CI/CD — GitHub Actions → auto-deploy webhook

**Status:** Qabul qilindi · **Sana:** 2026-07-07 · **Bosqich:** 10-operations

## Ko'rilgan variantlar
1. **GitHub Actions → auto-deploy webhook** ← tanlandi (*CTO tavsiyasi*)
2. Qo'lda deploy (git pull + restart)
3. Docker image → deploy

## Qaror
Push (main) → Actions (lint/test/build) → server **webhook** (HMAC) → pull + `prisma migrate deploy` + build + `supervisorctl restart`.

## Oqibatlar
- ➕ Tez, avtomat, izchil; test-gate; BMI webhook patterni mavjud (~2–5s)
- ➖ Webhook xavfsizligi (HMAC) va migratsiya xavfsizligiga e'tibor kerak; jail muhitига moslash
- 🛡 Yumshatish: HMAC imzo; **deploy oldidan avtomat backup** [ADR-0025]; migratsiya oldinga-mos; rollback runbook.
