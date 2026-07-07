# Malaka Pro — Problem Discovery

**Sana:** 2026-07-07 · **Status:** Draft v1 · **Doira:** keng qamrov (barcha ta'lim menejerlari) · **Strategiya:** production-first [ADR-0005]

## 1. Personalar (barcha ta'lim menejerlari)

| # | Persona | Konteksт | Asosiy maqsad | Asosiy og'riq |
|---|---|---|---|---|
| P1 | **Maktab direktori** | Maktabni boshqaradi, attestatsiya oldida | Attestatsiyadan o'tish, maktab natijasi | Tayyorgarlik tarqoq, vaqt yo'q, amaliy vaziyatlar |
| P2 | **Direktor o'rinbosari** | Ta'lim-tarbiya bo'yicha, o'smoqda | Malaka + karyera o'sishi | Rahbarlik ko'nikmasi, sertifikat kerak |
| P3 | **MTT mudirasi** | Bog'cha rahbari | MTT boshqaruvi, standartlar | MTT'ga xos kontent kam |
| P4 | **Metodist** | Metodik ishlar | Yangilangan, standartga mos material | Ishonchli, dolzarb manba yo'q |
| P5 | **Rahbarlikка intilayotgan o'qituvchi** | Kelajakda rahbar | Qayerdan boshlashni bilish | Arzon kirish, yo'l-yo'riq yo'q |

## 2. Muammolar xaritasi (barchasi qamraladi)

- **P-1 · Tayyorgarlik fragmentatsiyasi:** attestatsiya/malaka imtihoniga tayyorgarlik tarqoq, tizimsiz, sifati noaniq. *(yetakchi wedge)*
- **P-2 · Amaliyot bo'shlig'i:** nazariya ko'p, real rahbarlik vaziyatlarini mashq qilish imkoni yo'q. *(simulyator bilan yechiladi)*
- **P-3 · Kontent ishonchsizligi:** yangilangan, standartga mos, ishonchli material topish qiyin.
- **P-4 · Motivatsiya/muntazamlik:** yolg'iz o'rganish, progress o'lchovsiz, davomiylik yo'q. *(gamifikatsiya/reyting)*
- **P-5 · Platforma tarqoqligi:** test bir joyda, material boshqa joyda, kurs yana boshqada. *(super-app yechimi)*

## 3. Jobs-To-Be-Done (JTBD)
1. "Attestatsiyadan **ishonch bilan o'tishim** uchun tizimli tayyorlanmoqchiman."
2. "Real rahbarlik vaziyatlarini **xavfsiz muhitда mashq** qilmoqchiman."
3. "Bilimimni **muntazam va o'lchanadigan** tarzda oshirmoqchiman."
4. "Hamma narsani **bir joydan** (test + kurs + material + simulyator) olmoqchiman."

## 4. Dalil bazasi (validatsiya — mavjud talab) [ADR-0003 val.]
- **@menejerlik_sertifikat** kanali: **8046 a'zo** → talab hajmi isboti.
- **@menejerlikbot**: ishlaydigan **pullik (premium)** bot → to'lovga tayyor bozor isboti.
- **Raqobat tahlili** (qo'lда): 202 test, 247 material, 70 simulyator vaziyati → kontent-og'ir, ammo **sifat/UX bo'sh joylar** (to'g'ri javob client'ga sizadi, simulyator sodda).
- **Xulosa:** talab **isbotlangan**; g'alaba **sifat + kenglik + UX** orqali, kontent poygasi orqali emas.

## 5. Muammo → yechim yo'nalishi (04-PRD uchun kirish)
| Muammo | Malaka Pro yechimi |
|---|---|
| P-1 Fragmentatsiya | Yagona tizimli attestatsiya tayyorgarlik oqimi |
| P-2 Amaliyot bo'shlig'i | Chuqur, realistik **simulyatorlar** |
| P-3 Kontent | O'z original, yangilanadigan, standartga mos baza |
| P-4 Motivatsiya | Reyting, duel, live musobaqa, progress/sertifikat |
| P-5 Tarqoqlik | **Super-app** (bir Mini App'да hammasi) |

## 6. Qarorlar
| ADR | Qaror |
|---|---|
| [0005](../07-adr/0005-scope-production-first.md) | Keng qamrov + production-first (MVP-minimalizm yo'q) |
| [0003](../07-adr/0003-business-model.md) val. | Validatsiya: mavjud talab (referens + kanal) |
