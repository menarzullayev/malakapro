# Malaka Pro — Audit Fix-Plan (Claude Design review'дан)

**Sana:** 2026-07-08 · Manba: `malakapro-design-review` workflow (26 tasdiqlangan topilma) · Barcha 8 qaror **tavsiya** tanlandi.
**Meta:** "Redizayn" no-op edi (export = mavjud kod) → topilmalar **jonli production koddагi** real defektlar. Yo'l: mavjud kodни to'g'ridan-to'g'ri tuzatish.

## Ustuvorlik tartibi
Deploy blokerlari (High) avval → auth klasteri → qolgan Medium'lar. Har fix **build+test yashil**дан keyin commit + deploy.

---

### 🔴 FIX-1 · Paywall (High #16) — DEPLOY BLOKER
**Qaror:** to'liq — server fail-closed + klient 🔒/disable.
- **Server:** `payment/tiers.ts:canAccessTier` (mavjud, ishlatilmagan) ni `tests/simulator/courses` `startAttempt`/`getLesson`ga **fail-closed** qo'shish (bepul user pro kontentga kira olmaydi → 403).
- **Klient:** `TestList` (App.tsx:533), `SimulatorList` (565), `CourseList` (619) — `MaterialList` naqshi (🔒 + disable + upgrade CTA) `hasAccess` bo'yicha.

### 🔴 FIX-2 · Dark mode / Telegram tema (High #7) — DEPLOY BLOKER
**Qaror:** to'liq — Telegram `themeParams`ga bog'lash.
- Init (`main.tsx`/`telegram.ts`): `tg.themeParams` → `document.documentElement` CSS o'zgaruvchilariga (`--tg-theme-bg-color`, `--tg-theme-text-color`...) + `tg.colorScheme`.
- `theme.ts`: `colors`ни CSS var'larga bog'lash (fallback OCH); `body` fon rangi qo'yish. Loading/error/Center ekranlari ko'rinadigan bo'lsin.

### 🔴 FIX-3 · Auth + error interceptor (High #1 + #17/#18)
**Qaror:** global api interceptor.
- `api.ts`: markaziy `fetch` o'ramи — 401'да saqlangan `refresh_token` bilan `POST /auth/refresh` (backend mavjud) → yangi access; muvaffaqiyatsiz → initData re-login. Har non-2xx'да foydalanuvchiga **toast** (ko'rinadigan xato).
- `refresh_token`ни localStorage xavfини kamaytirish (in-memory yoki qisqa TTL).

### 🟠 FIX-4 · Crash guard (Medium #3/#25/#26)
**Qaror:** loyihaviy — `ErrorBoundary` + `noUncheckedIndexedAccess`.
- Global `ErrorBoundary` (oq-ekran o'rniga xato UI) `App`ni o'raydi.
- `webapp/tsconfig.json`: `noUncheckedIndexedAccess:true` (+ noUnusedLocals/Params) → `TestRunner` (App.tsx:1826) va shunga o'xshash `arr[i]` joylarни majburiy guard. `!q` guard qo'shish.

### 🟠 FIX-5 · Telegram native navigatsiya (Medium #11/#10, #15)
**Qaror:** to'liq — BackButton + MainButton + haptic.
- `telegram.ts`: BackButton/MainButton/HapticFeedback ekspoz. Har ichki ekran: `tg.BackButton.show()+onClick(goBack)`, list'да `hide()`. "Keyingi/Yakunlash" → MainButton. To'g'ri/xato/yakун → `HapticFeedback`.

### 🟠 FIX-6 · Live/Duel javob poygasi (Medium #13/#5, Low #4)
**Qaror:** frontend + backend idempotentlik.
- **Frontend:** `disabled={busy||feedback!==null}`; `busy`ни `answer_result`да tozalash (300ms timer emas); emit/handler'да `questionId` korrelyatsiya (`if(r.questionId!==q.id) return`).
- **Backend:** live/duel answer (sessionId+questionId) **idempotent** (ikki-ballanish yo'q).

### 🟠 FIX-7 · i18n kontent lokalizatsiya (Medium #20/#21)
**Qaror:** to'liq.
- `api.ts`: `getTiers`/`getPaymentInstructions`ga `?lang=`.
- **Backend:** tarif name/features + to'lov ko'rsatmalari lokalizatsiya (yoki i18n kalitlar).
- `SimulatorResult` (App.tsx:1794): statDefs label uzatish (runner naqshi).

### 🟡 Qolgan Low (keyin)
Sertifikat verify link (#2), safe-area (#9), tap-target (#14), o'lik i18n kalitlar (#23), valyuta format (#22).

---

## Verifikatsiya har fix'да
`pnpm -r build && pnpm -r test = 0` · smoke (tegishli oqim) · keyin commit + deploy (`malakapro.bugvector.uz`).
