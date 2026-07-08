# /goal — Malaka Pro: dizaynni 1:1 React'da qayta qurish

> **Bu promptni Claude Code'ga to'liq yopishtiring.** Maqsad: `Malaka Pro Mini App.dc.html` dizayn prototipidagi HAR bir ekranni mavjud React + TypeScript kodbazada (`webapp/`) **piksel-aniq (1:1)** qayta qurish.

---

## 0. Rol va yagona haqiqat manbai

Sen mavjud React + TypeScript kodbazasida (`webapp/src/`) Telegram Mini App UI'sini quryapsan.

**Vizual haqiqatning yagona manbai — `Malaka Pro Mini App.dc.html`.** Bu fayl butun ilovani o'z ichiga oladi: hamma ekran, logika, ma'lumot (seed), uslub (inline). U maxsus komponent-runtime'da yozilgan, shuning uchun uni **spetsifikatsiya sifatida** ishlat — copy-paste emas. Brauzerda ochib ko'rish uchun yonida `support.js` bo'lishi kerak.

**Muqaddas qoida (murosasiz): 1:1.** Hech narsani o'ylab topma, soddalashtirma yoki "yaxshilama" — token yetishmasa bundan mustasno. Layout, oraliq (spacing), radius, ranglar, tipografika, matn (copy), bo'sh/yuklanish/hover/active holatlar va animatsiyalar — hammasi prototipdagidek bo'lsin.

---

## 1. Har bir ekranni qurishdan OLDIN — 3 joyni o'qi

`Malaka Pro Mini App.dc.html` ichida:

1. **Template bloki** — `<sc-if value="{{ isXXX }}">` (markup + inline uslublar).
2. **Logika metodi** — `vals_xxx(i, s)` klass ichida (ma'lumot + hisoblangan uslub + handlerlar).
3. **Seed ma'lumot** — konstruktorda (`this.tests`, `this.simulators`, `this.courseModules`, ...).

Shu 3 joyni o'qib, ekranни aynan takrorlab qur. `{{ }}` teshiklar `vals_xxx` qaytargan qiymatlardan keladi — mos handler/uslubni topib React'ga ko'chir.

---

## 2. Manba va nishon fayllar

| Rol | Fayl |
|-----|------|
| Spec (haqiqat manbai) | `Malaka Pro Mini App.dc.html` (+ `support.js`) |
| Nishon repo | `webapp/src/App.tsx`, `i18n.ts`, `theme.ts`, `ui.tsx` |
| Referens skrinshotlar | `uploads/` (raqobatchi + mo'ljallangan holatlar) |

Allaqachon qurilган dizayn tizimini (**`theme.ts` + `ui.tsx`**: `ProgressRing`, `StatTiles`, `Badge`, `HeroHeader`, gradientlar, soya/radius shkalasi) **qayta ishlat va kengaytir** — takrorlama.

---

## 3. Dizayn tokenlari (`theme.ts` bilan aynan mos bo'lsin)

**Yorug' (`:root`):**
```
--canvas: #e8edf3;
--text: #0f172a;  --muted: #64748b;  --faint: #94a3b8;
--surface: #ffffff;  --surface-2: #f1f5f9;  --surface-3: #f8fafc;
--border: #e7ecf2;  --border-2: #eef2f6;
--brand: #2AABEE;  --brand-d: #1f8fca;
--test: #2AABEE;  --sim: #8b5cf6;  --live: #ef4444;  --premium: #f59e0b;
--course: #22c55e;  --material: #14b8a6;  --cert: #10b981;  --gold: #f59e0b;  --duel: #6366f1;
--green: #22c55e;  --green-d: #15a34a;  --correct-bg: #effdf4;  --wrong-bg: #fef2f2;
--shadow: 0 1px 2px rgba(15,23,42,.05), 0 8px 24px rgba(15,23,42,.06);
--shadow-lg: 0 10px 40px rgba(15,23,42,.14);
--header-bg: rgba(255,255,255,.82);  --nav-bg: rgba(255,255,255,.9);
--pad: 16px;  --gap: 12px;  --cardpad: 14px;  --radius: 18px;
```

**Qorong'i (`[data-theme="dark"]`):**
```
--canvas: #0b1016;
--text: #eef3f8;  --muted: #94a3b3;  --faint: #6b7a8a;
--surface: #1a2431;  --surface-2: #222f3e;  --surface-3: #151d27;
--border: #28323f;  --border-2: #222d39;
--brand: #4bb8f0;  --brand-d: #7ccbf5;
--correct-bg: rgba(34,197,94,.14);  --wrong-bg: rgba(239,68,68,.15);  --green-d: #4ade80;
--shadow: 0 1px 2px rgba(0,0,0,.4), 0 10px 30px rgba(0,0,0,.4);
--shadow-lg: 0 14px 48px rgba(0,0,0,.55);
--header-bg: rgba(20,28,38,.82);  --nav-bg: rgba(20,28,38,.92);
```

**Ixcham (`[data-density="compact"]`):**
```
--pad: 12px;  --gap: 9px;  --cardpad: 11px;  --radius: 15px;
```

> Qorong'i rejim va ixcham zichlik — **ikkalasi ham** ishlashi shart.

---

## 4. Tipografika

- **Font:** `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`
- **Vazn shkalasi:** 700 (semibold), 800 (bold sarlavha), 850 (hero title). Muted matn 500–600.
- **O'lcham:** hero title ~20–22px, kartа sarlavha 15–17px, meta/chip 11–13px, izoh 12.5px. Aynan qiymatlar uchun har bir blokning inline `font-size`'ига qara.

---

## 5. Animatsiyalar (keyframes — `.dc.html` `<helmet>`'дан ayni ko'chir)

`mpPop` (scale-in), `mpRise` (translateY+fade), `mpFlame` (streak alangasi), `mpConf` (konfetti), `mpSpin`, `mpShimmer` (skeleton), `mpRing` (progress ring `stroke-dashoffset: 339` → 0).

Progress ring'lar: `stroke-dasharray: 339` (r≈54), `mpRing` bilan animatsiya.

---

## 6. Tuzilma va navigatsiya (logika klassidan aynan o'qi)

- **Root ekranlar (pastki nav ko'rinadi, 7 ta):** `home`, `tests`, `materials`, `interaktiv`, `live-list`, `natijalar`, `profile`.
- **Immersiv ekranlar (nav yo'q, header'da orqaga):** `immersive` massivini o'qi (`run`, `result`, `attempt`, `test-intro`, `coll-detail`, `coll-topic`, ...).
- **Header sarlavha + orqaga nishoni:** klassdagi `titleMap` va `backMap` — aynan takrorla.
- **Full-screen TMA reflow** (`.phone-full`, `.fs-wrap`, `.cardgrid`, `.pgrid`): kontent maksimal eni **880px**, markazda; desktopda kartalar `repeat(auto-fill, minmax(300px, 1fr))` gridда.

---

## 7. Ekranlar ro'yxati (~41 — hammasi)

Format: `screen-id` → `isXXX` flag / `vals_xxx` → maqsad.

**✅ Allaqachon qilingan (moslikni tekshir):** `home`, `result` (test natijasi), `sim-result`.

**Qolganlar — tavsiya etilган tartibda:**

**A. Test oqimi**
- `tests` → `isTests` / `vals_tests` — test ro'yxati + kategoriya chiplar + to'plamlar (collections).
- `test-intro` → `isTestIntro` / `vals_test_intro` — test kirish (tavsif, ogohlantirish, savol/vaqt).
- `coll-detail` → `isCollDetail` / `vals_coll_detail` — to'plam: modullar + progress ring.
- `coll-topic` → `isCollTopic` / `vals_coll_topic` — to'plam mavzusi → testlar.
- `run` → `isRun` — test yechish (savol, variantlar, javob reveal, timer).
- `attempt` → `isAttempt` / (att) — urinishни ko'rib chiqish (to'g'ri/xato).

**B. Simulyator**
- `sim-list` → `vals_sim_list` — simulyator ro'yxati (modul, tier badge, lock).
- `sim-intro` → `vals_sim_intro` — kirish (stat plitkalar, kategoriyalar, maslahat).
- `sim-run` → `vals_sim_run` — vaziyat, 4 KPI, qaror → deltalar + reveal.

**C. Kurslar / Darslar**
- `course-list` → `vals_course_list` — kurs modullari.
- `course-detail` → `vals_course_detail` — modul mavzulari (resume/done badge).
- `lesson` → `vals_lesson` — interaktiv dars: **4 qadam turi** — `learn` (matn bloklari), `choice` (tanlov→check→reveal→feedback), `match` (tap-to-assign), `order` (tartiblash).
- `lesson-result` → `vals_lesson_result` — dars natijasi (to'g'ri/jami, qatorlar).

**D. Materiallar**
- `materials` → `vals_materials` — kategoriya tab + qidiruv + modul akkordeonlar.
- `material-topic` → `vals_material_topic` — mavzu: fayllar (type bo'yicha guruh).
- `file-viewer` → `vals_file_viewer` — pdf/video/audio ko'ruvchi (zoom, sahifa).

**E. Live**
- `live-list` → `vals_live_list` — kunlik jadval (status, chiplar, top-3) + Duel banner.
- `live-detail` → `vals_live_detail` — holatga moslashuvchi (done/live/soon), countdown, join.
- `live-play` → `vals_live_play` — jonli o'yin (tezlik-bonus timer, decimal ball).

**F. Duel**
- `interaktiv` → `vals_interaktiv` — hub (kurs/sim/duel kartalar).
- `duel-intro` → `vals_duel_intro` — duel kirish.
- `duel-search` → `vals_duel_search` — raqib qidirish → matched.
- `duel-play` → `vals_duel_play` — duel o'yini (siz vs raqib).
- `duel-result` → `vals_duel_result` — g'alaba/mag'lubiyat/durrang.

**G. Monetizatsiya**
- `premium` → `vals_premium` — tarif hero + taqqoslash matritsasi + FAQ.
- `payment` → `vals_payment` — to'lov (karta, chek yuklash).

**H. Sertifikatlar**
- `certificates` → `vals_certificates` — sertifikat ro'yxati.
- `certificate-view` → `vals_certificate_view` — diplom (muhr, QR, yuklash). `data-om-raster`.
- `verify` → `vals_verify` — tekshirish (QR, loading→verified).

**I. Reyting / Profil**
- `reyting` → `vals_reyting` — reyting (davr segmenti, medallar).
- `natijalar` → `vals_natijalar` — natijalar tab (rank/statistika).
- `profile` → `vals_profile` — profil (til, referral, stat, tahrirlash).

**J. Admin (to'liq boshqaruv konsoli)**
- `admin` → `vals_admin` — dashboard (KPI, 6 boshqaruv plitka, faollik, to'lov navbati).
- `admin-list` → `vals_admin_list` — kontent ro'yxati (qidiruv, publish toggle, delete).
- `admin-form` → `vals_admin_form` — qo'shish/tahrirlash formasi.
- `admin-questions` → `vals_admin_questions` — savol quruvchi (variant, to'g'ri belgi).
- `admin-payments` → `vals_admin_payments` — to'lov navbati (filter, approve/reject, jonli daromad).

---

## 8. Har bir ekran uchun ish tartibi

1. `.dc.html` blok + `vals_xxx` metodi + seed ma'lumotini o'qi.
2. `ui.tsx`'da primitivlarni qur/kengaytir (generic sakla).
3. Ma'lumot shakllarini seed'дан tiplashtir (`types.ts` — interfeys nomlari seed maydonlariga aynan mos bo'lsin, logika toza ko'chsin).
4. Matnni aynan ko'chir yoki `i18n.ts` uz kalitlari orqali o'tkaz.
5. Barcha interaktiv holat + animatsiyani amalga oshir.
6. Ekran-guruhi bo'yicha commit qil; build/tsc/test yashil qolsin.

---

## 9. Muhim tafsilotlar

- **`icon(key, color, size)`** — monoline SVG, CSS `mask` orqali ranglaydi. `ICONS` massivini (SVG path stringlari) va mask texnikasini ko'chir; **emoji'га almashtirма** (profil nishonlari, nav ikonкалар — hammasi SVG). Emoji faqat prototipda ataylab qolган joylarda (masalan 🎭/💎/🔥 kabi aksentlar) — ularни sakla.
- **`soft(color, alpha)`** — shaffof tint yordamchisi (yumshoq fon uchun).
- **`fmt(n)`** — mingliklar probel bilan, "so'm" qo'shiladi.
- **Certificate view** — `data-om-raster` (skrinshot-xavfsiz); React'da oddiy styled karta bo'lsa yetarli.
- **Til:** uz/ru/en — `i18n.ts` allaqachon bor; barcha matnni shu orqali o'tkaz (prototip `this.L.uz`'ни asos qiladi).

---

## 10. Qabul mezoni (Definition of Done — har ekran uchun)

- [ ] Prototip bilan yonma-yon (`.dc.html`'ni brauzerda och): **bir xil** layout, spacing, rang, tipografika, matn, holatlar, animatsiya.
- [ ] Qorong'i + ixcham + full-screen variantlari to'g'ri.
- [ ] `npm run build` ✅ · `tsc` toza ✅ · testlar ✅.
- [ ] Allaqachon qurilган ekranларга regressiya yo'q.
- [ ] Har ekran-guruhidan keyin commit + push.

---

## 11. Ma'lumot shakllari (seed'дан tiplashtir)

`.dc.html` konstruktoridagi obyektlardan TypeScript interfeys chiqar (maydon nomlari **aynan** saqlangansin):

`this.tests`, `this.questions`, `this.testCats`, `this.simulators`, `this.SC`, `this.KPI`, `this.courseModules`, `this.courseTopics`, `this.courseProgress`, `this.liveTests`, `this.tiers`, `this.certificates`, `this.admMeta`, `this.adminPending`, `this.profile`, `this.pstats`, `this.referral`, `this.ICONS`.

---

### Boshlash buyrug'i
Avval `tests` guruhidan boshla (A blok). Har bir ekranни §1 tartibida qur, §10 mezonini o'tkaz, keyin keyingisiga o't. Har guruh oxirida qisqacha hisobot ber (nima qilinди, build holati).
