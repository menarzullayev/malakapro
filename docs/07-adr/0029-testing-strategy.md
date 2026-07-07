# ADR-0029: Test strategiyasi

**Status:** Qabul qilindi · **Sana:** 2026-07-07 · **Bosqich:** 09/10

## Qaror
| Qatlam | Vosita |
|---|---|
| Backend unit (scoring, `is_correct` yashirin, biznes mantiq) | **Jest** |
| Backend API (endpoint) | **Supertest** |
| Frontend komponent (UI/UX) | **React Testing Library** |
| End-to-end (login → test → to'lov) | **Playwright** |

Testlar **bloklovchi** (CI-gate [ADR-0028]); **coverage threshold bosqichли** oshiriladi (hozir majburiy % yo'q). "echo no tests" placeholder'lar real testlar bilan almashtiriladi.

## Oqibatlar
- ➕ Xatosiz/professional tizim; regressiya oldi olinadi
- ➖ Test yozish vaqti; coverage bosqichли (erta bosqichда to'liq emas)
- 🛡 Har modul Story'siga test qism (DoD); kritik yo'llar (auth, scoring, to'lov) birinchi.
