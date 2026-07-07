# ADR-0014: O'chirish siyosati — kontent soft, log hard

**Status:** Qabul qilindi · **Sana:** 2026-07-07 · **Bosqich:** 05-domain-model

## Kontekst
O'chirish siyosati audit, tiklash va baza murakkabligини belgilaydi.

## Ko'rilgan variantlar
1. **Kontent soft-delete, log hard-delete** ← tanlandi (*CTO tavsiyasi*)
2. Hamma joyда soft-delete
3. Hamma joyда hard-delete

## Qaror
Kontent entity'lar (test, savol, variant, material, kurs, simulyator...) — **soft-delete** (`is_deleted`, `deleted_at`). Ephemeral/log (AnswerLog, session, ba'zi hodisalar) — **hard-delete**.

## Oqibatlar
- ➕ Kontent uchun audit + tiklash + tarix; log toza qoladi, baza shishmaydi
- ➖ Kontent so'rovларда `is_deleted=false` filtri kerak (unutilса bug); qisman murakkablik
- 🛡 Yumshatish: repository/base-query darajasида **avtomatik** `is_deleted` filtri (global scope); indeks `(is_deleted)`.
