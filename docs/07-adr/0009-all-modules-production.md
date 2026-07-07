# ADR-0009: Barcha modullar production'ga chiqadi

**Status:** Qabul qilindi · **Sana:** 2026-07-07 · **Bosqich:** 04-prd

## Kontekst
Build order tanlanayotgan edi (qaysi modul birinchi). Foydalanuvchi barcha modullarни production'ga chiqarishni tanladi.

## Ko'rilgan variantlar
1. Test yadrosi birinchi, keyin ketma-ket — *CTO tavsiyasi (tez chiqish)*
2. Boshqa yakka modul birinchi
3. **Barcha modullar production** ← tanlandi

## Qaror
**To'liq super-app** — barcha modullar production'ga chiqariladi (doira qisqarmaydi). [ADR-0005] bilan mos.

## Oqibatlar
- ➕ To'liq, raqobatbardosh mahsulot; kuchli birinchi taassurot
- ➖ Katta hajm, uzunroq birinchi-chiqish vaqti, sifat nazorati og'ir
- 🛡 Yumshatish: **production-grade poydevor avval** (auth/DB/CI/monitoring), so'ng modullar **parallel/ketma-ket** build order bilan (`09-development-plan`) — lekin **chiqish** to'liq to'plam sifatида rejalashtiriladi.
