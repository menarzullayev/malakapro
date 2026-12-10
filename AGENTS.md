# Working rules (AGENTS.md)

Read this file before changing the repository. `CLAUDE.md` imports it.

## Commands
- Install: `pnpm install` (pnpm version and Node 26 are pinned in `package.json` and `.nvmrc`).
- Checks that CI runs: `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm build`, `pnpm test`, and
  `pnpm audit --prod --audit-level high`.
- Local database matrix: set `DATABASE_URL` to a PostgreSQL or MySQL URL, run `pnpm --filter @malakapro/api exec prisma migrate reset --force`, then `pnpm test`.

## Layers (enforced by lint: `local/layers`, eslint-rules/layers.mjs)
- `api/src/<feature>/{presentation,application,domain,infrastructure}`; Nest `*.module.ts` at the feature root.
- `bot/src/{domain,application,infrastructure,presentation}`: the same four layers without features; `bot/src/index.ts` and `bot/src/bot.ts` are the composition root.
- domain imports only domain files, Node builtins and `@malakapro/shared`.
- infrastructure does not import application or presentation; application does not import presentation.
- Features talk to each other only through domain files or module files; `shared/` imports no feature.

## Data and secrets
- Never commit `.env`, real tokens, sessions or personal data. `.env.example` lists names only.
- Secrets go in sops-encrypted `*.enc.env` files (`.sops.yaml`); see `docs/ops/secrets.md`.
- Database changes: edit `api/prisma/schema.prisma`, run `node api/prisma/gen-schemas.mjs`, add a migration per provider.

## Messages and i18n
- Bot texts: Fluent keys in `bot/src/i18n/locales/<lang>/bot.ftl`.
- API errors: Fluent keys `err-NNN` in `api/locales/<lang>/api.ftl`; add a key to all three languages at once.

## Delivery
- Work on a branch; `main` changes only through a pull request with green CI.
- Commits and PR titles use Conventional Commits. Do not add AI attribution (no co-author or generated-by lines).
- Verify before pushing: the checks above, with the test count compared to the base branch.
