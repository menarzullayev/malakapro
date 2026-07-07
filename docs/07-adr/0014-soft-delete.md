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

## Amalga oshirish holati (MP-005, 2026-07-07)
Ikki qatlamli yakuniy implementatsiya:
1. **ENFORCED (jonli):** Har bir kontent so'rovi `where: { isDeleted: false }` ni
   ANIQ uzatadi. Barcha servislar audit qilindi — 45+ o'qish filtrlangan, hech
   biri o'chirilgan qatorni ochmaydi, hech qanday yozuv `isDeleted` ni WHERE'da
   ishlatmaydi, barcha o'chirishlar `update({data:{isDeleted:true,deletedAt}})`.
2. **GLOBAL SCOPE mexanizmi:** `api/src/prisma/soft-delete.ts` —
   `applySoftDeleteWhere` (sof funksiya, chaqiruvchi `isDeleted`/`OR`/`NOT`
   bermаган bo'lsa `isDeleted:false` qo'shadi; restore/trash uchun override
   qoldiradi) + `softDeleteExtension()` (`$extends` query kengaytmasi kontent
   modellari uchun). 7 unit-test bilan qamrab olingan (`test/soft-delete.test.mjs`).

Jonli `PrismaService` oddiy qoldirildi (aniq filtrlar + past risk); global-scope
kengaytma kelajakdagi yangi servislar uchun tayyor mexanizm sifatida mavjud.
Prisma 6'да `$use` middleware typing'dan olib tashlangani uchun `$extends` yo'li
tanlandi.
