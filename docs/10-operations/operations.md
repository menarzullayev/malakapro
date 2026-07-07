# Malaka Pro — Operations

**Sana:** 2026-07-07 · **Status:** Draft v1 · **Muhit:** HSM server (HestiaCP jail) [ADR-0016]

## 1. Deployment arxitekturasi
- **supervisord** dasturlar:
  - `malakapro-api` — NestJS (`node dist/main.js`): REST + Socket.IO + **webhook** (prod)
  - `malakapro-worker` — BullMQ worker (bildirishnoma, sertifikat generatsiya)
  - `malakapro-bot` — grammY (dev'да polling; prod'да webhook api orqali → alohida process ixtiyoriy)
  - `malakapro-tunnel` — cloudflared (public URL: webhook + webapp)
- **webapp** — `vite build` → statik, cloudflared/nginx orqali (yoki api static)
- **PostgreSQL + Redis** — HestiaCP host'да
- **Persistence:** `--die-with-parent` jail → supervisord + PHP-FPM watchdog patterni [ADR-0016]

## 2. CI/CD — GitHub Actions → auto-deploy webhook  ·  [ADR-0026]
```
push (main) → GitHub Actions: install, lint, test, build
   → serverга webhook (HMAC) → pull + prisma migrate deploy + build + supervisorctl restart
```
- BMI webhook auto-pull patterni asosida (HMAC imzo, ~2–5s pull+restart)
- Rollback: oldingi commit'ga `git checkout` + restart

## 3. Monitoring — minimal  ·  [ADR-0024]
- **Structured log** (pino) → fayl (`~/logs/malakapro/`)
- **Telegram alert bot**: xato (500)/downtime → adminга xabar
- Uptime: cloudflared health + oddiy cron ping → alert
> Kelajak: Sentry/Grafana (o'sса).

## 4. Backup — qo'lda  ·  [ADR-0025]
⚠️ Qo'lda — **unutish xavfi bor**. Yengillashtirish uchun bir-buyruqli skript:
```bash
# scripts/backup.sh
pg_dump "$DATABASE_URL" | gzip > ~/backups/malakapro/db-$(date +%F).sql.gz
tar czf ~/backups/malakapro/content-$(date +%F).tgz content/ .env
# tavsiya: boshqa joyга nusxa (rsync/cloud)
```
- **Har deploy oldidan** ishga tushiring
- Nusxalanadi: **DB + .env + content/** (yuklangan fayllar/kontent)
- Restore test — vaqti-vaqti bilan
> CTO eslatmasi: production o'sса **avtomat kunlik + off-site**ga o'tish tavsiya etiladi.

## 5. Runbooklar
| Vazifa | Amal |
|---|---|
| Deploy | push → Actions → auto (yoki `scripts/deploy.sh`) |
| Rollback | `git checkout <prev>` + `supervisorctl restart malakapro-*` |
| Restart | `supervisorctl restart malakapro-api` |
| DB backup | `bash scripts/backup.sh` |
| DB restore | `gunzip < db-YYYY-MM-DD.sql.gz | psql "$DATABASE_URL"` |
| Log tekshirish | `tail -f ~/logs/malakapro/*.log` |
| Incident | log → sabab → rollback/fix → admin alert |

## 6. Secrets / xavfsizlik ops
- `.env` — **git'да YO'Q** (.gitignore); server'да chmod 600
- Rotatsiya: `BOT_TOKEN` (BotFather /revoke), `JWT_SECRET`, `WEBHOOK_SECRET` — kerak bo'lsa
- Webhook: `secret_token` majburiy; API `/webhook` faqat Telegram'дан
- Auditda: to'lov tasdiqlari, admin amallari log qilinadi

## 7. Masshtab (kelajak)
- API stateless → gorizontal; Redis Socket.IO adapter
- grammY runner (bot yuki)
- Fayllar → object storage/CDN
- O'sса: VPS/Docker'ga ko'chirish (12-factor tayyor)

## 8. Qarorlar
| ADR | Qaror |
|---|---|
| [0024](../07-adr/0024-monitoring-minimal.md) | Monitoring: minimal (log + Telegram alert) |
| [0025](../07-adr/0025-backup-manual.md) | Backup: qo'lda (+ skript, xavf eslatmasi) |
| [0026](../07-adr/0026-cicd-github-webhook.md) | CI/CD: GitHub Actions → auto-deploy webhook |
