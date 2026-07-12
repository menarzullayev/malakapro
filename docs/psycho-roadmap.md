# Psixologik profil o'yini (arxetip) — Interaktiv 4-tur

> Foydalanuvchi qarori (2026-07-12): vaziyatli **arxetip profil** · Mini App'da o'yin + **bot xabari** ·
> **ballsiz halol insight** (statistika/streakdan istisno). Simulyator engine qayta ishlatildi (mode="psycho").

## Nega va qanday

Test topshirish tranzaksion — foydalanuvchini ushlab qolish uchun "test tugagach o'zini bilib olish"
tajribasi. Simulyator engine (*vaziyat → tanlov → server-only effekt → dominant → natija*) psixologik
profil mexanikasiga deyarli mos. Yangi vertikal QURILMADI — `Simulator.mode` diskriminatori qo'shildi.

## Arxitektura

- **Ma'lumot modeli:** `Simulator.mode ("sim"|"psycho")` + `archetypes` JSON (`ranks` o'rniga). `stats`
  psycho'da TRAIT ta'riflari. `Situation`/`Choice`/`SimulatorAttempt` o'zgarishsiz qayta ishlatildi.
  Migratsiya: `20260712004257_psycho_mode` (additive, ma'lumot-saqlovchi).
- **Baholash:** `scoring.ts` `computeArchetype()` — dominant trait (argmax) → arxetip (key ↔ trait).
  Teng bo'lsa arxetip tartibida birinchi (deterministik). Ball/daraja YO'Q.
- **Server-adolat:** `situationAt`/`choose` trait effektlarini submitdan OLDIN YUBORMAYDI (Simulyator bilan
  bir xil server-only yo'l). PsychoRun jonli bar/verdikt KO'RSATMAYDI (bias oldi olinadi).
- **Istisno (strukturaviy + muhrlangan):** `user.service` `simulatorsCompleted` va `streak` `simulator:{mode:"sim"}`
  bilan filtrlaydi → psycho statistika/streakka KIRMAYDI. `psycho-e2e` MUTATSIYA-TASDIQLI (filtr olib
  tashlansa `simulatorsCompleted=1` bo'lib test yiqiladi).
- **Bot hook:** `tests.service.finalizeAttempt` — BIRINCHI real test yakunlangач bir marta `sendMessage`
  + `web_app` tugma (`WEBAPP_URL?p=psycho`). Gating: mashq emas, realCount===1, faol psycho mavjud,
  telegramId bor. `PSYCHO_PROMPT_ENABLED=0` bilan o'chiriladi. Best-effort (finalize'ni bloklamaydi).
- **Webapp:** yangi `PsychoIntro`/`PsychoRun`/`PsychoResult` (Simulyator ekranlariga TEGILMADI). SimRun
  qayta ishlatilmadi — u ✓/✕ verdikt ko'rsatib "to'g'ri javob yo'q"ни buzardi. Interaktiv hub 4-karta.
  Deep-link `?p=psycho`. i18n uz/ru/en/kk.

## Kontent (seed)

"Qanday ta'lim menejerisiz?" — 8 vaziyat, 5 trait, 5 arxetip:
🎯 Strateg · 🌱 Murabbiy-lider · 🏗️ Tizim-quruvchi · ✨ Ilhomlantiruvchi · ⚖️ Muvozanat-saqlovchi.
Har arxetip: nom + tavsif + kuchli tomonlar + rivoj uchun (i18n). Natijada halol izoh MAJBURIY:
"ilmiy psixologik tashxis emas — mulohaza uchun".

## Holat — ✅ BAJARILDI va JONLI

- api test **121/121** (psycho-e2e mutatsiya-tasdiqli); webapp tsc PASS; to'liq build PASS.
- Jonli verify: psycho list 200, server-adolat ✅, finish→🎯 Strateg, `simulatorsCompleted` sizmadi (0→0),
  default sim listда psycho yo'q. Bot sog'lom.
- Admin: psycho sim admin ro'yxatда ko'rinadi (🧭 belgili), vaziyat/tanlovlar AdminSimContent orqali
  tahrirlanadi (trait-effekt inputlari statDefs'dan generatsiya).

## Ataylab keyinga qoldirilgan (halol qayd)

- **Arxetip/trait-DEF muharrir UI** — admin hozir arxetiplar va trait ta'riflarini UI'dan yaratolmaydi
  (faqat seed/xom API). Bu Simulyatorning mavjud `stats`/`ranks` authoring bo'shlig'i bilan bir xil
  (interaktiv-roadmap O4-dan keyingi bosqich). Vaziyat/tanlov tahriri esa ISHLAYDI.
- **Yangi psycho sim'ni noldan UI'dan yaratish** (mode+trait+arxetip) — yuqoridagi muharrirga bog'liq.
