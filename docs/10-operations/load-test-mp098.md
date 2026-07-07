# 🏋️ Load Test — MP-098

**Sana:** 2026-07-07 · **Doira:** E9 (Xavfsizlik & QA) · **Skript:** `scripts/loadtest.mjs`

## Uslub

- **Nishon:** THROWAWAY API instansi (`PORT=8771`, DB nusxasi `api/prisma/mp-load.db`).
  Jonli prod (`:8010`) TEGILMADI.
- **Vosita:** `node scripts/loadtest.mjs <base> <path> <concurrency> <total> [bearer]` —
  `fetch` bilan bir vaqtli worker'lar, p50/p95/p99 latency + throughput (req/s).
- **Redis:** `redis:"up"` (health) — RedisService jonli ulangan (cache-aside `/tests`).

## Natijalar

### A. Burst (rate-limit ostidagi xatti-harakat) — `/api/v1/tests` authed, 20 conc × 200

| Ko'rsatkich | Qiymat |
|---|---|
| 200 (xizmat ko'rsatildi) | ~60 |
| 429 (rate-limited) | ~140 |
| Throughput (wall) | ~830 req/s |
| p50 / p95 / p99 (ms) | 11.3 / 95.9 / 101.3 |

➡️ Global throttler (60 so'rov/min, ADR-0030) burst'да ISHLAYDI — ~60 so'rov o'tadi,
qolgani `429`. Bu anti-abuse himoyasini tasdiqlaydi (MP-097).

### B. Limit ostida sof latency — `/api/v1/tests` authed, 10 conc × 50

| Ko'rsatkich | Qiymat |
|---|---|
| 200 / jami | 50 / 50 |
| Throughput (wall) | ~411 req/s |
| **p50 (ms)** | **8.9** |
| **p95 (ms)** | **39.5** |
| p99 (ms) | 77.6 |
| min / max (ms) | 4.4 / 77.6 |

### C. `/health` — 20 conc × 200 (burst)

| Ko'rsatkich | Qiymat |
|---|---|
| p50 / p95 / p99 (ms) | 10.2 / 35.2 / 42.4 |
| Throughput (wall) | ~1100 req/s |

## Xulosa

- **p95 < 300ms maqsadi (MP-084) BAJARILDI** — xizmat ko'rsatilgan so'rovlar uchun
  p95 ≈ 40ms (`/tests`), ≈ 35ms (`/health`). p99 ham < 100ms.
- **Rate-limit** burst'да to'g'ri ishlaydi (60/min → 429).
- Seeded kontent yuk ostida ham to'g'ri qaytadi (6 test, 4 tasi original seed).
- SQLite bitta-instans deploy uchun yetarli. Ko'p-instans/yuqori trafik bo'lsa:
  PostgreSQL'ga o'tish + throttler Redis storage (RedisService tayyor) tavsiya etiladi.

**Cheklov (halol):** Bu mahalliy (127.0.0.1) throwaway instansdagi o'lchov — tarmoq/tunnel
latency'sini o'z ichiga olmaydi (Cloudflare tunnel qo'shimcha ~RTT qo'shadi). Real-time
Socket.IO (live/duel) alohida yuk sinovi qilinmadi — REST yo'llar bilan cheklandi.
