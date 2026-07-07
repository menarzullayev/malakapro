# ADR-0023: Ishlab chiqish yondashuvi — AI-agent-driven

**Status:** Qabul qilindi · **Sana:** 2026-07-07 · **Bosqich:** 09-development-plan

## Kontekst
Jamoa/yondashuv tezlik, xarajat va sifat nazoratини belgilaydi. Foydalanuvchida Claude Max (Opus 4.8) mavjud.

## Ko'rilgan variantlar
1. Solo + AI-yordam — *CTO tavsiyasi*
2. Kichik jamoa yollash
3. Autsorsing
→ Tanlandi: **AI-agent-driven** (variant 1 ning kuchaytirilgan shakli)

## Qaror
Claude Code **agentlar/workflow'lar** kodni quradi (har milestone bir workflow); **foydalanuvchi — reviewer/tester** (kuzatadi, sinaydi, tasdiqlaydi).

## Oqibatlar
- ➕ Juda tez kod skeleti; arzon; to'liq nazorat; hujjatlar bilan izchil
- ➖ **Kontent, QA, to'lov/admin iteratsiyasi** — inson vaqti (kod emas); agentlar chiqaraveради, lekin sifat review'ga bog'liq
- 🛡 Yumshatish: har milestone'да review-gate; test/verifikatsiya majburiy; kontent parallel track (inson tasdiqi); adversarial review workflow'lar.
