// Builds a fresh, migrated and seeded SQLite DB for the e2e suite (api/test/_harness.mjs SEED_DB).
// Runs once per vitest invocation, so the 7 e2e tests run in CI instead of skipping.
// Only prisma/e2e-seed.db and prisma/e2e-storage are touched, never the dev prisma/malakapro.db.
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { existsSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const apiDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const seedDb = join(apiDir, "prisma", "e2e-seed.db");
const storage = join(apiDir, "prisma", "e2e-storage");
const prismaCli = join(dirname(require.resolve("prisma/package.json")), "build", "index.js");

export default function setup() {
  for (const f of [seedDb, `${seedDb}-journal`]) if (existsSync(f)) rmSync(f);
  rmSync(storage, { recursive: true, force: true });
  const env = { ...process.env, DATABASE_URL: "file:./e2e-seed.db", STORAGE_ROOT: storage };
  const run = (args) =>
    execFileSync(process.execPath, args, { cwd: apiDir, env, stdio: "inherit" });
  run([prismaCli, "migrate", "deploy"]);
  run([join(apiDir, "prisma", "seed.mjs")]);
}
