# ADR-0021: Qurilish tartibi — poydevor avval, keyin modul-modul

**Status:** Qabul qilindi · **Sana:** 2026-07-07 · **Bosqich:** 09-development-plan

## Ko'rilgan variantlar
1. **Poydevor avval, keyin modul-modul** ← tanlandi (*CTO tavsiyasi*)
2. Barcha modul parallel
3. Backend to'liq → frontend
4. Frontend prototip → backend

## Qaror
M0 poydevor (auth/DB/CI/bot+webapp skeleti) → so'ng M1..M7 modul-modul.

## Oqibatlar
- ➕ Har qadam ishlaydigan (end-to-end); xavf past; integratsiya doimiy; barqaror progress
- ➖ Birinchi modul poydevorдан keyin chiqadi (biroz kechikish)
- 🛡 Yumshatish: poydevor minimal, lekin to'liq (auth+deploy) — keyin modullar tez ustiga quriladi.
