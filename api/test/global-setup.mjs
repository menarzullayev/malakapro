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
import { readFileSync } from "node:fs";
import { providerOf } from "../prisma/client-options.cjs";
import { apiLineCoverage, REPO_ROOT } from "./support/api-coverage.mjs";
import { E2E_V8_DIR } from "./_harness.mjs";

const require = createRequire(import.meta.url);
const apiDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const seedDb = join(apiDir, "prisma", "e2e-seed.db");
const storage = join(apiDir, "prisma", "e2e-storage");
const prismaCli = join(dirname(require.resolve("prisma/package.json")), "build", "index.js");

export default function setup(project) {
  // The e2e server's V8 data of earlier runs must not count in this one.
  rmSync(E2E_V8_DIR, { recursive: true, force: true });
  seed();
  return coverageFloor(project);
}

/**
 * The api/src line floor (api/test/coverage-floor.json), checked after the run when coverage is on. It reads the
 * in-process cobertura report and the e2e server data, so CI (which runs `vitest run --coverage.enabled`) fails
 * when the number falls below the floor.
 */
function coverageFloor(project) {
  return async () => {
    const coverage = project?.config?.coverage;
    if (!coverage?.enabled) return;
    const floor = JSON.parse(
      readFileSync(join(apiDir, "test", "coverage-floor.json"), "utf8"),
    ).apiLines;
    const reportDir = coverage.reportsDirectory ?? join(REPO_ROOT, "coverage");
    const result = await apiLineCoverage({
      root: REPO_ROOT,
      coberturaPath: join(reportDir, "cobertura-coverage.xml"),
      v8Dir: E2E_V8_DIR,
    });
    console.log(
      `api/src line coverage: ${result.covered}/${result.total} = ${result.pct.toFixed(2)}% (floor ${floor}%, ${result.processes} e2e process files)`,
    );
    if (result.pct < floor) {
      throw new Error(
        `api/src line coverage ${result.pct.toFixed(2)}% is below the floor ${floor}%`,
      );
    }
  };
}

function seed() {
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
