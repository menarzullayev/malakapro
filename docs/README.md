# Malaka Pro — Hujjatlar (Zero → Production)

Bu `docs/` — g'oyadan ishlab chiqarishgacha (zero-to-production) **10 bosqichli** rejalashtirish hujjatlari. Har bir hujjat **noldan**, qaror-asosida yoziladi.

> 🗂 **Ish tracker:** [`board/board.md`](board/board.md) — Jira uslubidagi Kanban board (agentlar ishни shu yerда kuzatamiz). Qo'llanma: [`board/README.md`](board/README.md).

## Yozish metodi (MUHIM)
Har bir muhim qaror quyidagi formatда qabul qilinadi:
1. **Savol** + **2–4 variant** (har birida trade-off)
2. **CTO tavsiyasi** — eng kuchli variant asoslanadi
3. Foydalanuvchi tanlaydi → qaror **qabul qilinadi**
4. Qaror **`07-adr/`** ga ADR (Architecture Decision Record) sifatida yoziladi
5. Tegishli bosqich hujjati shu qarorlar asosida to'ldiriladi

## 10 bosqich

| # | Bosqich | Mazmuni |
|---|---|---|
| **01** | **Vision** | Mahsulot maqsadi, missiya, north-star, pozitsiya, uzoq muddatli maqsad |
| **02** | **Problem Discovery** | Muammo bayoni, foydalanuvchi og'riqlari, JTBD, personalar, dalillar |
| **03** | **Market Research** | Bozor hajmi, raqobatchilar (@menejerlikbot tahlili), gap-analysis, farqlanish |
| **04** | **PRD** | Mahsulot talablari: funksiyalar, user story, MVP doirasi, muvaffaqiyat metrikalari |
| **05** | **Domain Model** | Entity'lar, bog'lanishlar, glossariy, holat-mashinalari |
| **06** | **Architecture** | Tizim arxitekturasi, komponentlar, stack, diagramma, integratsiya |
| **07** | **ADR** | Har bir qaror yozuvi (kontekst → variantlar → qaror → oqibat) |
| **08** | **Technical Spec** | API kontrakt, DB sxema, auth, modul-modul texnik spetsifikatsiya |
| **09** | **Development Plan** | Yo'l xaritasi, milestone, sprint, task breakdown, baholash |
| **10** | **Operations** | Deploy, infra, monitoring, backup, runbook, xavfsizlik |

## Holat
| Bosqich | Holat |
|---|---|
| 01-vision | ✅ tayyor (v1) — ADR 0001–0004 |
| 02-problem-discovery | ✅ tayyor (v1) — ADR 0005 |
| 03-market-research | ✅ tayyor (v1) — ADR 0006–0008 |
| 04-prd | ✅ tayyor (v1) — ADR 0009–0011 |
| 05-domain-model | ✅ tayyor (v1) — ADR 0012–0014 |
| 06-architecture | ✅ tayyor (v1) — ADR 0015–0017 |
| 07-adr | 🔄 doimiy jurnal (0001–0030) |
| 08-technical-spec | ✅ tayyor (v1) — ADR 0018–0020 |
| 09-development-plan | ✅ tayyor (v1) — ADR 0021–0023 |
| 10-operations | ✅ tayyor (v1) — ADR 0024–0026 |

**🎉 Barcha 10 bosqich + 26 ADR yozildi (v1).** Keyingi: kod — M0 poydevor.

## Konventsiyalar
- Har hujjat: sarlavha + sana + status (draft/approved) + versiya.
- ADR nomi: `07-adr/NNNN-qisqa-nom.md` (masalan `0001-backend-stack.md`).
- Til: O'zbek.
