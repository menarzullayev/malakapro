import { defineConfig } from "vitest/config";

// PostgreSQL / MySQL runs share one database (api/test/global-setup.mjs): files run one at a time.
const sharedDb = /^(postgres(ql)?|mysql|mariadb):\/\//.test(process.env.DATABASE_URL ?? "");

export default defineConfig({
  test: {
    // The API E2E tests start a real server and seed a database: give them room.
    fileParallelism: !sharedDb,
    testTimeout: 60_000,
    hookTimeout: 60_000,
    include: [
      "api/test/**/*.test.mjs",
      "packages/shared/test/**/*.test.mjs",
      "bot/test/**/*.test.mjs",
    ],
    // Seeds prisma/e2e-seed.db for the e2e tests (they skip without it).
    globalSetup: ["./api/test/global-setup.mjs"],
    coverage: {
      include: ["api/src/**/*.ts", "packages/shared/src/**/*.ts"],
    },
  },
});
