# Materiallar media: audio/video/rasm + Telegram-video + kanal gating

> User so'rovi (2026-07-12): darsliklar audio/video/rasm; videolar kanalga qo'shilish YOKI premium;
> media'ni botga yuklash. Qaror: **gibrid hosting · kanal a'zosi YOKI premium · ikkala yuklash yo'li**.

## Auditning markaziy topilmasi

**Audio va video allaqachon TO'LIQ ishlardi** (schema `MaterialFile.type`, 206/Range stream — iOS
Telegram seek, `<audio>`/`<video>`, admin base64 upload). YO'Q edi: rasm, kanal-gating, bot-upload.

## Faza 1 — ✅ BAJARILDI (eda047a, jonli)

- **Rasm darslik**: ALLOWED_TYPES/detectType/accept/ext `image`; streamFile image MIME; FileViewer
  `<img>`; MaterialTopic "image" guruh (i18n `image_files`); seed `makePng` (real 8-bit RGB PNG +
  hand-rolled CRC32) + type-aware fayl loop + rasm namunasi.
- **Premium-muddat xatosi**: `user.isPremium` obuna tugagach doimiy `true` qolardi (gate xom flag'ni
  o'qiydi). `PaymentService @Cron(soatlik)+onModuleInit reconcileExpiredPremium` — muddati o'tgan
  active obunani `expired`, boshqa aktiv obunasi yo'q userga `isPremium=false` (admin/super ROL orqali ochiq).

## Faza 2 — ✅ BAJARILDI (232fee8, jonli)

Katta video muammosi (10MB base64 limiti real videolarga yetmaydi) → **gibrid**: kichik media
o'z serverimizda, katta video Telegram file_id (bepul, 2GB, hosting bizda emas).

- schema `MaterialFile.telegramFileId + deliverVia(http|telegram) + gate(tier|channel)`; migratsiya `20260712014526`.
- `TelegramGateService.isChannelMember` — `getChatMember` + Redis 5daq kesh, fail-closed.
- **Gate semantikasi (FAYL darajasida):** `gate="channel"` → admin YOKI premium YOKI kanal a'zosi —
  bepul modulда ham video MAXSUS gated (bepul tier avtomatik OCHMAYDI). `gate="tier"` → mavjud modul tier.
- `deliverToTelegram` — `sendVideo/sendAudio/sendPhoto` file_id → user chatiga (getFile 20MB limitini
  chetlab o'tadi). FileViewer telegram fayl STREAM QILMAYDI → "Telegram'da ochish" tugmasi.
- Admin: `POST /admin/materials/:topicId/register-telegram` + AdminMaterialContent "Telegram media
  qo'shish" UI (file_id+type+gate). Bot: admin media yuborsa → file_id echo (`ROOT_TELEGRAM_IDS` gate).

## ⚠️ ENV PREREQUISITE (kanal-gating jonli ishlashi uchun — user qiladi)

1. Telegram **kanal** oching (masalan @MalakaProDars) + **@MalakaProBot'ni ADMIN** qiling.
2. `.env`: `MATERIALS_CHANNEL_ID=@kanal_yoki_-100id` + `ROOT_TELEGRAM_IDS=<admin_telegram_id>`.
3. Sozlanmasa: `gate="channel"` fayl faqat premium bilan ochiladi; bot echo inert (xavfsiz).

## Holat

`api test` **122/122** (material-telegram-e2e MUTATSIYA-TASDIQLI: gate buzilsa non-premium 403 yiqiladi).
Jonli: rasm stream `image/png` Range; register-telegram 201; non-premium deliver→403; storageKey bo'sh+file_id saqlanadi.

## Keyingi (ixtiyoriy)

- Admin UI'да modul/topic uchun kanal-gate default tanlovi; video preview/duration.
- To'lov gateway (Payme/Click) — hozir qo'lda P2P (chek→admin approve).
