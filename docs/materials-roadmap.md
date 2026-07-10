# Materiallar bo'limi — professional qayta qurish (2026-07-10 audit asosida)

> Manba: 14-linzali ko'p-agentli audit (134 agent, dushman-tasdiq). To'liq hisobot:
> /home/hsm/tmp/materials_audit_report.md. Foydalanuvchi A+B+C guruhlarning HAMMASINI tanladi.
> Ekran baholari (start): Materials 62 · MaterialTopic 48 · FileViewer 30 · Lesson 55 · LessonResult 60 · Admin 35.
> Qoida: har guruh oxirida tsc+build+test → commit → deploy → real-HTTP verify → shu faylga tick.

## Auditning markaziy topilmasi

Bo'lim "ko'rgazma" (scaffold) holatida edi: poydevor (schema/storage/HMAC/tier/i18n) puxta, lekin
YADRO QIYMATI ishlamasdi. Ikki KRITIK: (K1) signed URL header-siz yuklanardi, route esa JwtGuard
Bearer talab qilardi → har fayl 401; (K2) jonli 3/3 fayl diskda yo'q edi + uydirma metadata.
Va oldingi test-flow auditidagi AYNAN o'sha naqsh takrorlangan: admin yozish UI yo'qligi (Y2) →
bo'lim konstruksiya bo'yicha bo'sh. Bu **kod-bo'shliq**, kontent-qarz emas.

## A guruh — Bo'limni TIRIK qilish — ✅ BAJARILDI (03c2924, jonli tasdiq)
- [x] **A1 (K1)** FileAccessGuard — Bearer JWT YOKI `?token=&u=` (signed) qabul qiladi; token endi
      foydalanuvchiga bog'langan (HMAC(fileId.userId.expiry)). Jonli: header-siz stream → 200 PDF; begona userId → 401.
- [x] **A2 (K2)** Seed REAL ochiladigan PDF yozadi (metadata fizik fayldan — disk bilan mos); storageKey bo'sh → `available:false`+downloadUrl=null (halol).
- [x] **A3 (Y2)** AdminMaterialContent (mavzu CRUD + base64 fayl upload, tur auto-detect) + api.ts client; AdminForm material-EDIT'da ko'rsatadi. Jonli: modul→mavzu→fayl to'liq ishlaydi.
- [x] **A4 (O13)** Stream header YUBORISHDAN OLDIN size null tekshiriladi → 404 (500-alert spam emas); oqim xatosi jarayonni yiqitmaydi.
- [x] **A5 (O11)** Upload atomik (put avval, keyin to'la yozuv; DB xatosida storage tozalanadi); `full("")` bo'sh key rad.

## B guruh — Paywall/lifecycle/platforma — ✅ BAJARILDI (b80d93d, jonli tasdiq)
- [x] **B1 (Y1)** assertLessonAccess — kurs YOKI dars premium bo'lsa fail-closed; getLesson VA startAttempt gate.
- [x] **B2 (O3)** deriveFlags(tier) — isDemo/isPremium tier'dan server hosila ("Demo" endi premium'ga qulflanmaydi). Jonli: tier=demo → isDemo=true.
- [x] **B3 (O1)** getModule/getTopic/loadFileForUser non-admin uchun ota-lifecycle filtri (isActive+isDeleted); softDelete kaskad + storage.delete. Jonli: kaskad o'chirish fayl diskdan tozalandi.
- [x] **B4 (O5)** Range/206 + Content-Range + Accept-Ranges + 416 + Cache-Control (iOS media seek). Jonli: bytes=0-99 → 206 bytes 0-99/1005.
- [x] **B5 (O6)** telegram openLink() wrapper; FileViewer download shuni ishlatadi (`<a>` TMA'da no-op).
- [x] **B6 (O4)** categoryLabel() i18n; AdminForm kanonik school/kindergarten (jonli DB bilan mos).
- [x] **B7 (O10)** Premium lock banner bosiluvchi CTA → Premium oqimi; qulf faylda ham.
- [x] **B8 (O2)** AdminForm material til-tab (uz/ru/en/kk); update DTO/service translations upsert.
- [x] **B9 (O15)** backup.sh ga api/storage/ qo'shildi; `|| true` xato-yutish olib tashlandi.

## C guruh — Halol UI, a11y, sinov — ✅ BAJARILDI (92a434d, mutatsiya-tasdiqlangan E2E)
- [x] **C1 (O7)** FileViewer available:false → halol "hali yuklanmagan"; iframe/media onError → "ochib bo'lmadi".
- [x] **C2 (O8)** Tayyorgarlik yo'li material tuguni pass-through (doim ochiq, keyingi qadamni bloklamaydi, progressga kirmaydi).
- [x] **C3 (O9)** "Mavzu bo'yicha test" soxta va'da → halol "Testlar bo'limiga o'tish".
- [x] **C4 (P1)** Dars ochilganda startLesson (in_progress, resume tirik); xatoda halol "saqlanmadi+qayta urinish", soxta 100% emas.
- [x] **C5 (P3/P8)** Soxta PDF pager olib tashlandi (openLink havolasi); yagona learn-qadamli darsda progress fix.
- [x] **C6 (O14)** materials-e2e.test.mjs (real HTTP+DB): K1 signed-stream+token-binding, B4 206, A4 404, A5 available, B3 404, auth. **MUTATSIYA-TASDIQLANGAN** (K1/B3 buzilsa yiqiladi).
- [x] **C7 (O12/P6)** Kontrast --faint→--muted (AA); icon-tugmalarga aria-label + min teginish.

### C guruhda ataylab keyinga qoldirilgan (halol qayd — LATENT/PAST)
Quyidagilar jonli ta'sirsiz (media=0, masshtab yo'q) yoki katta arxitektura refaktori bo'lgani uchun keyingi bosqichga:
- **P4 (captions/transcript)** — LATENT: jonli video/audio = 0. Schema (MaterialFile.captionsKey) + `<track>` — real media qo'shilganda.
- **P5/P14 (Lesson aria-live, fokus boshqaruvi)** — Lesson interaktiv qadamlar dormant (stepsJson=0); WCAG 4.1.3/2.4.3, kelajakda.
- **P7 (MaterialDetailView alohida ekranga)** — kosmetik izchillik.
- **P11 (global ValidationPipe)** — DTO'lar interface (erased); class-validator'ga o'tish loyiha-keng refaktor.
- **P12 (pagination) / P13 (multipart upload)** — LATENT masshtab (kontent admin-kurativ; base64 10MB gacha yetarli).
- **P10 (o'lik `/courses/me/progress`) / P2 (material read-tracking) / P9 (ortga-keshlash) / P15 (qidiruv kengaytmasi)** — PAST/backlog.

## Rad etilgan da'volar (audit dushman-tasdiqi)
- Stored-XSS (dto.mime + inline + CSP off) — RAD: zararli HTML faqat JwtGuard ostidan beriladi, brauzer render-kontekstiga chiqmaydi.
- Dars natijasi boshi-berk-ko'cha — RAD: CourseDetail resumeIdx keyingi darsni ta'kidlaydi.
- Karta bosishda xato jim yutiladi — RAD: GlobalErrorToast ko'rsatadi.

## 🏁 Yakuniy holat (2026-07-10)
Bosqich commitlari: A) 03c2924 · B) b80d93d · C) 92a434d.
Jonli verify: A-guruh header-siz PDF stream + token-binding · B-guruh Range 206/416 + kaskad · C-guruh mutatsiya-tasdiqlangan E2E.
`pnpm --filter api test`: **119/119** (materials-e2e + integrity-e2e bilan). Test-flow regressiya saqlandi: TF-1 12/12 · TF-2 6/6 · TF-4 16/16.
Bo'lim tirikligi: **KO'RGAZMA → ISHLAYDI** (real PDF ochiladi, admin kontent to'ldiradi, paywall/lifecycle/platforma yaxlit).
