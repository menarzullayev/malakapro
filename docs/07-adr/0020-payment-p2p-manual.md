# ADR-0020: To'lov — P2P qo'lda + admin tasdiq

**Status:** Qabul qilindi · **Sana:** 2026-07-07 · **Bosqich:** 08-technical-spec

## Kontekst
Telegram Stars — ko'pchilik ishlata olmaydi. Payme/Click — hali **yuridik maqom/merchant yo'q**. Shu sabab avtomat gateway hozircha mumkin emas.

## Ko'rilgan variantlar
1. Telegram Stars birinchi — *CTO tavsiyasi* → **rad** (foydalanuvchi qamrovi past)
2. Payme/Click — **rad** (yuridik maqom yo'q)
3. Hammasi birga — **rad**
4. **P2P qo'lda + admin tasdiq** ← tanlandi

## Qaror
**Qo'lda P2P:** bot karta raqam + summa ko'rsatadi → foydalanuvchi o'tkazadi → chek yuklaydi → **admin tasdiqlaydi** → premium faollashadi. Yoki admin **qo'lda** beradi. Kod **provayder-abstraksiya** (`PaymentProvider`) bilan yoziladi.

## Oqibatlar
- ➕ Yuridik maqomsiz darhol ishlaydi; sodda; nazorat admin'да
- ➖ Qo'lda mehnat (admin yuki); kechikish; miqyoslash qiyin; chek soxtalashtirish xavfi
- 🛡 Yumshatish: `PaymentProvider` interfeysi → keyin `Stars/Payme/Click` uzluksiz qo'shiladi; admin panel tez tasdiq; chek + audit log.
