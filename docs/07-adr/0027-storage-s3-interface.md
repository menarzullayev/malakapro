# ADR-0027: Fayl saqlash — lokal + S3-mos interfeys (R2-ready)

**Status:** Qabul qilindi · **Sana:** 2026-07-07 · **Bosqich:** 10-operations / 08

## Kontekst
Materiallar (pdf/audio/video), to'lov cheklari, sertifikat PDF saqlanadi. Hozir lokal, keyin bulut.

## Qaror
Kod **`StorageProvider`** interfeysi orqali ishlaydi (`put`, `get`, `signedUrl`, `delete`). Hozir **`LocalProvider`** (disk), keyin **`R2Provider`** (Cloudflare R2, S3-compatible) — bir konfig bilan silliq o'tish, refactor yo'q.

## Oqibatlar
- ➕ Tez start (lokal); R2'ga o'tish arzon (S3 SDK, kod o'zgarmaydi); off-server bardosh keyin
- ➖ Interfeys qatlami qo'shimcha abstraksiya
- 🛡 Signed URL (tier/demo gate serverда); R2 kalitlari `.env` (gitignored).
