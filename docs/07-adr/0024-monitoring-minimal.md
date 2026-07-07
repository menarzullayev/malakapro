# ADR-0024: Monitoring — minimal (log + Telegram alert)

**Status:** Qabul qilindi · **Sana:** 2026-07-07 · **Bosqich:** 10-operations

## Ko'rilgan variantlar
1. Sentry + Uptime + Telegram — *CTO tavsiyasi*
2. Self-hosted Prometheus + Grafana
3. **Minimal: log fayl + Telegram alert** ← tanlandi
4. To'liq stack (Loki/ELK)

## Qaror
Structured log (fayl) + **Telegram alert** (xato/downtime → admin).

## Oqibatlar
- ➕ Arzon, tez, jail'да yengil, saqlash yuki yo'q
- ➖ Cheklangan ko'rinish; xato tahlili/trend qo'lda; tarixiy metrika kam
- 🛡 Yumshatish: log struktura (pino, JSON) qidiruvni osonlashtiradi; kritik yo'llar alert bilan; o'sса Sentry qo'shiladi.
