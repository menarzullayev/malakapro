# ADR-0017: Real-time transport — Socket.IO

**Status:** Qabul qilindi · **Sana:** 2026-07-07 · **Bosqich:** 06-architecture

## Kontekst
Live testlar va duel real-time ikki tomonlama aloqa talab qiladi.

## Ko'rilgan variantlar
1. **Socket.IO** ← tanlandi (*CTO tavsiyasi*)
2. Raw WebSocket
3. SSE + polling

## Qaror
**Socket.IO** (NestJS gateway) — live test/duel uchun.

## Oqibatlar
- ➕ Xonalar (rooms), avto-reconnect, fallback, yetuk ekotizim, Node-native, NestJS gateway qo'llaydi; referens ham shu
- ➖ Xom WS'dан og'irroq protokol; Redis adapter masshtab uchun kerak
- 🛡 Yumshatish: Redis adapter (ko'p instans); har live sessiya = room; event sxemasi `08`da.
