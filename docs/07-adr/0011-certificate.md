# ADR-0011: Sertifikat — ichki platform + QR verifikatsiya

**Status:** Qabul qilindi · **Sana:** 2026-07-07 · **Bosqich:** 04-prd

## Kontekst
Sertifikat modeli qiymat, ishonch va marketingни belgilaydi.

## Ko'rilgan variantlar
1. **Ichki platform sertifikati + QR verifikatsiya** ← tanlandi (*CTO tavsiyasi*)
2. Rasmiy hamkorlik (ta'lim organi)
3. Tugatish belgisi (badge)
4. Uchinchi tomon (Accredible)

## Qaror
Platforma **o'z sertifikatini** beradi; har biri noyob **QR/kod** bilan ochiq `verify` sahifasида tekshiriladi (soxtalashtirishga qarshi). Rasmiy tan olinish — kelajak hamkorlik bosqichи.

## Oqibatlar
- ➕ Tez, mustaqil, ishonchli ko'rinish; marketing kuchli ("tekshiriladigan sertifikat")
- ➖ Rasmiy huquqiy tan olinish yo'q (dastlab); "haqiqiy qiymat" idroki hamkorlik bilan oshadi
- 🛡 Yumshatish: verify sahifasi + noyob ID + imzo (server); keyin ta'lim organi bilan hamkorlik.
- 🔗 Texnik: sertifikat generatsiya (server-side PDF + QR) — `08-technical-spec`.
