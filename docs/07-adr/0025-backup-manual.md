# ADR-0025: Backup — qo'lda

**Status:** Qabul qilindi · **Sana:** 2026-07-07 · **Bosqich:** 10-operations

## Ko'rilgan variantlar
1. Kunlik avtomat + off-site — *CTO tavsiyasi*
2. Faqat lokal snapshot
3. **Qo'lda backup** ← tanlandi

## Qaror
Backup **qo'lda** — `scripts/backup.sh` (DB + .env + content), har deploy oldidan.

## Oqibatlar
- ➕ Sodda, arzon, boshqarish oson
- ➖ ⚠️ **Unutish/inson xatosi xavfi** → ma'lumot yo'qolishi mumkin; muntazamlik kafolatланmaydi
- 🛡 Yumshatish: bir-buyruqli skript; deploy skripti backup'ni **avtomat chaqiradi**; haftalik eslatma. **CTO tavsiyasi:** production o'sса avtomat kunlik + off-site'ga o'tish.
