# @malakapro/ui — foydalanish misollari

Malaka Pro design-system: Telegram-brand tokenlar + qayta ishlatiladigan React komponentlar.
`/design-sync` shu paketni claude.ai/design'ga import qiladi.

```tsx
import { Screen, AppHeader, Card, Button, OptionButton, Badge, Stat, IconButton } from "@malakapro/ui";
import "@malakapro/ui/tokens.css";

// Test ro'yxati ekrani
<Screen>
  <AppHeader title="Malaka Pro" subtitle="Bahrom" />
  <Card title="Menejerlik testlari 1" subtitle="30 savol · demo" accent="#2AABEE" onClick={start} />
  <Card title="Direktor simulyatori" subtitle="Pro" accent="#8b5cf6" />
</Screen>

// Test savol ekrani
<Screen>
  <p>1 / 30</p>
  <h3>Savol matni?</h3>
  <OptionButton state="default">Variant A</OptionButton>
  <OptionButton state="correct">Variant B ✅</OptionButton>
  <OptionButton state="wrong">Variant C ❌</OptionButton>
  <Button onClick={next} fullWidth>Keyingi</Button>
</Screen>

// Natija ekrani
<Screen center>
  <AppHeader title="Natija" />
  <Stat value="87%" label="24 / 30 to'g'ri" color="#22c55e" />
  <Badge label="Premium" tone="gold" />
  <Button variant="secondary" onClick={back}>Testlarga qaytish</Button>
</Screen>
```

## Komponentlar
| Komponent | Vazifa |
|---|---|
| `Screen` | Ekran konteyner (mobil, markaz) |
| `AppHeader` | Sarlavha + izoh |
| `Card` | Bosiladigan ro'yxat kartasi (accent rang) |
| `Button` | primary / secondary / ghost |
| `OptionButton` | Test varianti (default/correct/wrong) |
| `Badge` | Tarif/holat yorlig'i |
| `Stat` | Katta raqam + izoh |
| `IconButton` | Dumaloq ikonka |

Tokenlar: `import { colors, radius, space, font } from "@malakapro/ui"` yoki `tokens.css` (`--mp-*`).
