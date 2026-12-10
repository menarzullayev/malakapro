# Malaka Pro — @MalakaProBot

Sertifikat test platformasi (Telegram bot + Mini App) for school and kindergarten managers: tests, simulators,
lessons, live duels, certificates. Languages: uz (default), ru, en.

## Structure
```
bot/              grammY bot (TypeScript); messages from Fluent locales (bot/src/i18n/locales/<lang>/bot.ftl)
api/              NestJS API (TypeScript); L3 layout per feature: presentation / application / domain / infrastructure
api/locales/      API messages (Fluent, err-NNN keys in uz, ru, en)
api/prisma/       Prisma schema (SQLite source; PostgreSQL and MySQL schemas generated) and migrations per provider
webapp/           React + Vite Mini App (its own i18n)
packages/shared/  types and constants shared by bot, api and webapp
docs/             planning docs and ADRs (docs/README.md)
```

## Run locally
```bash
pnpm install
pnpm --filter @malakapro/api prisma:generate   # Prisma client for the DATABASE_URL provider
pnpm test                                      # unit and e2e (SQLite by default)
pnpm lint && pnpm typecheck && pnpm format:check
```

## Database
`DATABASE_URL` selects the database (0008.43): `file:` for SQLite, `postgresql://` for PostgreSQL 18,
`mysql://` for MySQL 8.4 (MariaDB adapter). The schema and migrations follow the URL. After changing
`api/prisma/schema.prisma`, run `node api/prisma/gen-schemas.mjs` (the derived schemas are checked in CI).

## Configuration
Variable names are in `.env.example`; values are never committed. Secrets are stored as sops-encrypted
`*.enc.env` files (see `docs/ops/secrets.md`). Optional:
- `OPS_PORT` (API) and `BOT_OPS_PORT` (bot): `/health`, `/ready`, `/metrics` on 127.0.0.1; use two different ports (off when unset).
- `HC_PING_KEY`: Healthchecks pings per process (`malakapro-api`, `malakapro-bot`); nothing is sent when unset.
- `BOT_MODE`: `polling` (default) or `webhook`; in webhook mode the bot process does not poll, updates reach the API.
- `TELEGRAM_API_BASE`: Telegram API root for the bot and the API (default `https://api.telegram.org`).
- `SENTRY_DSN`: error reporting with scrubbed events (off when unset).

## Documentation
Planning and architecture: [`docs/`](docs/README.md). Working rules for agents and contributors: [`AGENTS.md`](AGENTS.md).
Security reports: [`SECURITY.md`](SECURITY.md).

## Principles
- Our own content only: no third-party question bank is copied.
- Fairness: `is_correct` is never sent to the client before the answer is final (server-side scoring).
- i18n-first: uz default, ru and en through Fluent.

## Status
Rollout to the 0007 engineering standard: tooling, layers, database matrix, observability, i18n and docs.
