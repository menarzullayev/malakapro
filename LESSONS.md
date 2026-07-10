# LESSONS.md — Malaka Pro

> Xato takrorlanmasligi uchun o'zimga yozilgan qoidalar. Har tuzatishdan keyin qo'shiladi.

## 1. "Bajarildi" ≠ "hujumga qarshi tekshirildi" (2026-07-10)

**Nima bo'ldi:** Test-oqimi roadmap'ida 35/35 band "✅ BAJARILDI" deb belgilangan, har biri
jonli verify bilan. Mustaqil qayta-audit shundan keyin **ikkita kritik ekspluatatsiyani** topdi
(K1 — javob qulfi yo'q → kafolatlangan 100%; K2 — CBT javob kaliti imtihon paytida sizadi).
Ikkalasi ham jonli tizimda ishlagan.

**Sabab:** Verifikatsiya skriptlarim **kutilgan oqimni** tekshirardi ("to'g'ri javob → 100%"),
**dushman oqimni** emas ("qayta-submit → 100%?"). Happy-path yashil bo'lgani "xavfsiz" degani emas.

**Qoida:** Ball, sertifikat, reyting yoki premium'ga ta'sir qiladigan har endpoint uchun
verify skriptida kamida bitta **suiiste'mol ssenariysi** bo'lsin: qayta yuborish, o'zgartirish,
tartibni buzish, muddatdan keyin yuborish, boshqa foydalanuvchi resursiga tegish.

## 2. Kritik fix mutatsiya bilan tasdiqlansin, aks holda "yashil" bo'sh (2026-07-10)

**Qoida:** Xavfsizlik/yaxlitlik fix'iga yozilgan test o'tgani yetarli emas — **eski buzuq mantiqni
vaqtincha tiklab**, test rostdan yiqilishini ko'ring. K1/K2 testi (`api/test/integrity-e2e.test.mjs`)
shunday tasdiqlangan: `dist`da qulf o'chirilganda ikkala assert ham yiqildi.

**Bonus qoida:** Kritik fix uchun **repo ichida** doimiy test bo'lsin. `/home/hsm/tmp/*.mjs`
skriptlari CI'da ishlamaydi va keyingi sessiyada unutiladi.

## 3. "Kontent-qarz" deyishdan oldin YOZISH yo'lini tekshir (2026-07-10)

**Nima bo'ldi:** `topicId` / `moduleId` / `kind` / `passScore` bo'sh bo'lgani uchun ularni
"kontent-qarz — admin to'ldiradi" deb yozdim. Aslida bu maydonlarni kiritadigan **UI ham, DTO ham
yo'q edi** — ya'ni kod-bo'shliq. Natijada T13/T15/T17/T30/№16/T16 bandlari "bajarildi" deb
belgilangan holda operator kontentida **umuman ishlamas** edi.

**Qoida:** "Ma'lumot yo'q" ni "ma'lumot kiritilmagan" deb hisoblashdan oldin, o'sha maydon uchun
**to'liq yozish yo'lini** kuzat: UI input → DTO → service → schema. Bittasi ham yo'q bo'lsa —
bu kod-bo'shliq, kontent-qarz emas. Xususiyat "dormant" bo'lsa, roadmap'da shunday deb belgilansin.

## 4. Halol raqam — yolg'iz raqam emas (2026-07-10)

**Qoida:** "32/35 ISHLAYDI" kabi ballni kontekstsiz bermang. Agar bandlar dormant, degrade yoki
ekspluatatsiyaga ochiq bo'lsa, raqam bilan birga shu **ogohlantirish** ham yozilsin. Foydalanuvchi
"maximum professional holatga keldimi?" deb so'raganda javob **baho**, targ'ibot emas.

## 5. Guard tartibi: metadata ≠ header-siz media (2026-07-10, materiallar auditi)

**Nima bo'ldi:** Fayl download route klass-darajali `@UseGuards(JwtGuard)` ostida edi. Signed URL
(`?token=`) header-siz ishlashga mo'ljallangan, lekin guard `Bearer` header talab qilardi. Brauzer
iframe/`<video>`/`<a>` navigatsiyasi Authorization header qo'sha OLMAYDI → har fayl 401, butun imzo
mexanizmi o'lik kod. Happy-path test (fetch + Bearer) buni ushlamasdi — chunki fetch header yuboradi.

**Qoida:** Fayl/media stream route'ini brauzer TO'G'RIDAN navigatsiya qiladi (fetch emas) — u yerda
JWT-Bearer guard ishlamaydi. Signed-token guard kerak, va token foydalanuvchiga bog'lansin
(HMAC(id.userId.expiry)) — URL uzatilsa boshqasiga ishlamasin. E2E test HEADER-SIZ `fetch(url)` bilan
sinovdan o'tkazilsin (brauzer taqlidi), Bearer bilan emas.

## 6. TMA'da `<a target=_blank>` va `window.open` no-op (2026-07-10)

**Qoida:** Telegram Mini App WebView'da (ayniqsa iOS) oddiy anchor/`window.open` ko'pincha ishlamaydi.
Fayl ochish/yuklab olish uchun `Telegram.WebApp.openLink()` shart. Media uchun HTTP Range/206 ham
majburiy (iOS WKWebView seek uni talab qiladi) — audit "platforma mosligi" linzasi buni ochdi.

## 7. Seed metadatasi fizik fayldan olinsin (2026-07-10)

**Qoida:** Fayl yozuvining `sizeBytes`/`type`/`mime` metadatasini qo'lda YOZMA — real fayldan ol.
Auditda seed "PDF · 512 B" ko'rsatardi, orqasida bayt yo'q edi (2-tamoyil buzilishi). Endi seed real
PDF generatsiya qiladi va metadata `Buffer.length`/mime'dan keladi (disk bilan mos: 1005=1005).
