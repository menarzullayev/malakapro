# ADR-0016: Hosting — mavjud HSM server (HestiaCP jail)

**Status:** Qabul qilindi · **Sana:** 2026-07-07 · **Bosqich:** 06-architecture

## Kontekst
Deployment muhiti xarajat, persistence va operatsiyalarni belgilaydi.

## Ko'rilgan variantlar
1. **HestiaCP jail + supervisord + cloudflared** ← tanlandi (*CTO tavsiyasi*)
2. VPS/dedicated + Docker (root)
3. Managed cloud (Railway/Render/Fly)
4. Kubernetes

## Qaror
Mavjud **HSM server** (HestiaCP jail) — supervisord + cloudflared.

## Oqibatlar
- ➕ Arzon, tanish, darhol mavjud; PostgreSQL/Redis allaqachon ishlaydi
- ➖ **`--die-with-parent`** jail — SSH uzilsa jarayon o'ladi; root yo'q (paket cheklovi); masshtab cheklangan
- 🛡 Yumshatish: supervisord + **PHP-FPM watchdog** patterni (jarayon persist); cloudflared tunnel; kelajakда o'sса VPS/Docker'ga ko'chirish oson (12-factor + env).
- 🔗 Batafsil: `10-operations`.
