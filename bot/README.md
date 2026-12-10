# bot/

grammY (TypeScript) Telegram bot, polling or webhook mode.

## Layout

- `src/index.ts`: process entry (env, signals, heartbeat, polling start). Composition root.
- `src/bot.ts`: `createBot()`, the composition of the layers below. No network call.
- `src/domain/`: pure rules (deep links, upload classification). No framework imports.
- `src/application/`: reply planning (which messages and which URL).
- `src/infrastructure/`: i18n, heartbeat file, polling retry, Sentry, Telegram freshness, Healthchecks, ops server, operations wiring.
- `src/presentation/`: grammY handlers and the bot context type.

The import rule is enforced by `eslint-rules/layers.mjs` (`bot/src` is one module with four layers).

## Operations

- `BOT_OPS_PORT`: `/health`, `/ready`, `/metrics` on 127.0.0.1. A busy port is logged, the bot keeps running.
- `HC_PING_KEY`: Healthchecks pings (`malakapro-bot`). Without a key nothing is sent.
- Readiness: a `getMe` answered within the last 5 minutes (a loop calls `getMe` every 60 s).
- `BOT_MODE`: `polling` (default) long-polls here. Any other value is webhook mode: the API process receives updates, this process does not poll, and readiness is the same `getMe` check.
- `SENTRY_DSN`: Sentry on when set. A failure is sent as its error type only (no message, stack text, names or token).

## Tests

`pnpm exec vitest run bot/test` (coverage floor 80 on `bot/src`, excluding `src/index.ts`).
