# ADR-0013: Birlamchi kalit — UUID

**Status:** Qabul qilindi · **Sana:** 2026-07-07 · **Bosqich:** 05-domain-model

## Kontekst
PK strategiyasi xavfsizlik, masshtab va integratsiyaga ta'sir qiladi.

## Ko'rilgan variantlar
1. **UUID** ← tanlandi (*CTO tavsiyasi*)
2. Auto-increment bigint
3. ULID

## Qaror
Barcha entity'larда **UUID** birlamchi kalit.

## Oqibatlar
- ➕ Enumeratsiya qilinmaydi (referensning IDOR/ID-taxmin xavfini yopadi); distributed/merge-safe; referens bilan mos
- ➖ Bigint'дан kattaroq (16 bayt); tartibsiz insert → indeks fragmentatsiyasi
- 🛡 Yumshatish: agar tartib kerak bo'lsa `created_at` indeksи; PG'да `uuid` tipi + `gen_random_uuid()`.
