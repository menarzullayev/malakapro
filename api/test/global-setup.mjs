// Builds the database for the e2e suite (api/test/_harness.mjs SEED_DB / DATABASE_URL).
//   SQLite (default): a fresh, migrated and seeded prisma/e2e-seed.db, copied per test file.
//   PostgreSQL / MySQL (DATABASE_URL set): the database is reset and migrated BEFORE vitest starts
//   (`prisma migrate reset --force`, see the db-matrix step in .github/workflows/ci.yml); this setup
//   only seeds it. The Prisma CLI is not run inside the test process (memory, 0008.50 containers).
// Only prisma/e2e-seed.db, prisma/e2e-storage and the DATABASE_URL database are touched; never the dev DB.
import { execFileSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { providerOf } from "../prisma/client-options.cjs";

const require = createRequire(import.meta.url);
const apiDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const seedDb = join(apiDir, "prisma", "e2e-seed.db");
const storage = join(apiDir, "prisma", "e2e-storage");
const prismaCli = join(dirname(require.resolve("prisma/package.json")), "build", "index.js");

export default function setup() {
  const url = process.env.DATABASE_URL;
  const served = url ? providerOf(url).provider : "sqlite";
  rmSync(storage, { recursive: true, force: true });
  const run = (args, env) =>
    execFileSync(process.execPath, args, { cwd: apiDir, env, stdio: "inherit" });

  if (served === "sqlite") {
    for (const f of [seedDb, `${seedDb}-journal`]) if (existsSync(f)) rmSync(f);
    const env = { ...process.env, DATABASE_URL: "file:./e2e-seed.db", STORAGE_ROOT: storage };
    run([prismaCli, "migrate", "deploy"], env);
    run([join(apiDir, "prisma", "seed.mjs")], env);
    return;
  }
  run([join(apiDir, "prisma", "seed.mjs")], { ...process.env, STORAGE_ROOT: storage });
}
