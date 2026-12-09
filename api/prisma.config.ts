import { config } from "dotenv";
import { resolve } from "node:path";
import { defineConfig } from "prisma/config";
import { providerOf, sqliteUrl } from "./prisma/client-options.cjs";

// Prisma 7 no longer reads .env files by itself. Already exported variables win, then api/.env,
// then the monorepo root .env that main.ts loads.
config({ path: [resolve(__dirname, ".env"), resolve(__dirname, "../.env")], quiet: true });

const url = process.env.DATABASE_URL;
// The URL picks the schema and the migrations folder (prisma/client-options.cjs). No URL: SQLite, as before.
const target = providerOf(url ?? "file:./unset.db");

export default defineConfig({
  schema: `prisma/${target.schema}`,
  migrations: { path: `prisma/${target.migrations}` },
  datasource: url ? { url: url.startsWith("file:") ? sqliteUrl(url) : url } : undefined,
});
