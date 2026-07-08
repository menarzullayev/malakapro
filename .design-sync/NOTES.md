# design-sync NOTES — @malakapro/ui

Repo-specific gotchas for future syncs. Append a bullet whenever something is learned.

## Shape & build
- Shape: `package` (no Storybook, no `*.stories.*`).
- Built entry: `packages/ui/dist/index.js` (re-exports `./tokens` + `./components`). Build = `tsc -p tsconfig.json`; re-sync build cmd `pnpm -F @malakapro/ui build`.
- pnpm monorepo. `--node-modules` must point at `packages/ui/node_modules` (react is symlinked there via `.pnpm/react@18.3.1`; repo-root node_modules has NO react).
- `@malakapro/ui` has no internal workspace deps (only peer `react`), so a bare `pnpm -F @malakapro/ui build` is enough — no `...` needed.

## Styling model (important)
- Components are **self-styling via React inline styles** — they read the JS token objects (`colors`/`radius`/`space`/`font` from `src/tokens.ts`) directly. There is **no component stylesheet**; expect `[CSS_RUNTIME]` (self-styling bundle) — informational, non-blocking.
- Brand tokens as CSS custom properties live in `src/tokens.css` (`--mp-*` on `:root`), pulled in via `cfg.tokensGlob`. The design agent uses these `--mp-*` vars for its own layout glue.
- Font: `system-ui, -apple-system, sans-serif` — nothing to ship, no `[FONT_MISSING]` expected.

## Components (8)
Screen, AppHeader, Card, Button, OptionButton, Badge, Stat, IconButton — all exported from `src/components.tsx` with JSDoc (Uzbek). Composition examples live in `packages/ui/USAGE.md` (canonical hero flows: test list / question / result screens).
