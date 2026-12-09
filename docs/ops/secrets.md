# Secrets (sops + age)

- Plaintext `.env` (and `.env.local`) is gitignored and never committed.
- Committed secrets are encrypted files named `*.enc.env`, encrypted with the age recipient in `.sops.yaml`.
- Encrypt (owner): `sops --encrypt --input-type dotenv --output-type dotenv <plain>.env > <name>.enc.env`
- Decrypt for a run (owner): `sops --decrypt --input-type dotenv --output-type dotenv <name>.enc.env > .env`
- `.env.example` lists the variable names with no values.
- Sentry DSN (`SENTRY_DSN`), `JWT_SECRET`, `BOT_TOKEN`, `WEBHOOK_SECRET` belong in the encrypted file only.
