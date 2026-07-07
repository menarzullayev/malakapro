# ADR-0028: CI/CD kuchaytirish — bloklovchi test-gate + migratsiya rollback

**Status:** Qabul qilindi · **Sana:** 2026-07-07 · **Bosqich:** 10-operations (ADR-0026 refinement)

## Qaror
1. **Test-gate (bloklovchi):** GitHub Actions'да `lint + test` MAJBURIY o'tadi; biror test qulasa → **deploy TO'XTAYDI**.
2. **Migratsiya xavfsizligi:** deploy skripti `prisma migrate deploy` → so'ng **healthcheck** (API 200). Fail bo'lsa → **avtomat rollback** (`git checkout <prev>` + restart + DB oldingi holat).
3. **Staging:** hozircha YO'Q (prod-only) [foydalanuvchi qarori] — o'sish/M7'да `stage.malakapro` qo'shiladi.

## Oqibatlar
- ➕ Sinmagan kod prod'ga o'tmaydi; buzilgan deploy avto-qaytadi
- ➖ Rollback mantiqи + healthcheck skripti kerak; staging yo'qligi — prod'да birinchi sinov
- 🛡 Yumshatish: deploy oldidan backup [ADR-0025]; migratsiya oldinga-mos yoziladi.
