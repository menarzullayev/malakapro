# Malaka Pro — Board qo'llanmasi

Bu — loyihaning **Jira uslubidagi Kanban board**i. Agentlar ishни shu yerда kuzatamiz.
**Yagona haqiqat manbai:** [`board.md`](board.md) dagi task jadvallari (`Status` ustuni).

## Workflow (status oqimi)
```
📋 Backlog → 🔜 To Do → 🏗 In Progress → 👀 In Review → ✅ Done
                                   ↘ 🚫 Blocked ↗
```

| Status | Ma'no |
|---|---|
| 📋 Backlog | Rejalashtirilgan, hali navbatда emas |
| 🔜 To Do | Joriy sprintга olingan, boshlashga tayyor |
| 🏗 In Progress | Agent ishlayapti |
| 👀 In Review | Foydalanuvchi (reviewer/tester) tekshiruvида |
| ✅ Done | DoD bajarildi, merge/release qilindi |
| 🚫 Blocked | To'silgan (sabab + bog'liqlik ko'rsatiladi) |

## Prioritet
🔴 **P0** (kritik/blokerlovchi) · 🟠 **P1** (yuqori) · 🟡 **P2** (o'rta) · ⚪ **P3** (past)

## Turlar
`Epic` · `Story` · `Task` · `Chore` · `Bug`

## Estimate
Story Points (SP): **1** (trivial) · **2** · **3** · **5** · **8** (katta, bo'lish kerak)

## Task Key
`MP-NNN` — barqaror, o'zgarmas. Har epic o'z diapazoni (E0=001–019, E1=020–029, ...).

## Definition of Done (DoD)
Task `✅ Done` bo'lishi uchun:
1. Kod yozilgan + tiplar (TS) toza
2. Lint + test o'tadi (CI yashil)
3. Tegishли **acceptance criteria** bajarilgan
4. Reviewer (foydalanuvchi) tasdiqi (`👀 In Review` → `✅`)
5. Hujjat/spec bilan mos (ADR/08-technical-spec)
6. Xavfsizlik: `is_correct` sizmaydi, initData/JWT to'g'ri (tegishли bo'lса)

## Agent qanday yangilaydi
1. Task olganда: `Status` → 🏗 In Progress, `Assignee` → agent nomi
2. Tugatganда: `Status` → 👀 In Review + qisqa izoh (nima qilindi)
3. To'silса: `Status` → 🚫 Blocked + sabab
4. Har release milestone (M0..M7) — alohida Story bilan yopiladi

## Bog'liqlik
`Depends` ustuni — task boshlashдан oldin tugashi kerak bo'lganlar.
