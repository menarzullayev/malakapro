"use strict";
// Prisma 7 needs an explicit driver adapter. This is the single place that picks the database from
// DATABASE_URL (0008.43): the schema, the migrations folder and the driver adapter all follow from it.
//   file:                 SQLite, schema.prisma,            migrations/             (better-sqlite3)
//   postgres:// postgresql://  PostgreSQL, schema.postgresql.prisma, migrations-postgresql/ (pg)
//   mysql:// mariadb://   MySQL 8.4 / MariaDB, schema.mysql.prisma, migrations-mysql/ (mariadb connector)
// SQLite behaviours kept from the Prisma 6 engine: a relative "file:" path resolves against this folder,
// and DateTime values are stored as integer milliseconds since the epoch.
const { isAbsolute, resolve } = require("node:path");

const PROVIDERS = [
  {
    provider: "sqlite",
    test: (u) => u.startsWith("file:"),
    schema: "schema.prisma",
    migrations: "migrations",
  },
  {
    provider: "postgresql",
    test: (u) => /^postgres(ql)?:\/\//.test(u),
    schema: "schema.postgresql.prisma",
    migrations: "migrations-postgresql",
  },
  {
    provider: "mysql",
    test: (u) => /^(mysql|mariadb):\/\//.test(u),
    schema: "schema.mysql.prisma",
    migrations: "migrations-mysql",
  },
];

/** {provider, schema, migrations} for a database URL. Never echoes the URL (it holds a password). */
function providerOf(url = process.env.DATABASE_URL) {
  if (!url) throw new Error("DATABASE_URL o'rnatilmagan");
  const p = PROVIDERS.find((x) => x.test(url));
  if (!p) {
    throw new Error("DATABASE_URL: file:, postgresql:// yoki mysql:// bo'lishi kerak");
  }
  return p;
}

/** "file:./x.db" -> "file:<api/prisma>/x.db". Absolute paths are kept; Prisma 6 query parameters are dropped. */
function sqliteUrl(url = process.env.DATABASE_URL) {
  if (!url) throw new Error("DATABASE_URL o'rnatilmagan");
  if (!url.startsWith("file:")) {
    throw new Error("sqliteUrl: DATABASE_URL file: emas");
  }
  const path = url.slice("file:".length).split("?")[0];
  if (!path) throw new Error("DATABASE_URL: fayl yo'li bo'sh");
  return "file:" + (isAbsolute(path) ? path : resolve(__dirname, path));
}

/** Options for `new PrismaClient(...)`: the driver adapter for the database in the URL. */
function prismaOptions(url = process.env.DATABASE_URL) {
  const { provider } = providerOf(url);
  if (provider === "sqlite") {
    const { PrismaBetterSqlite3 } = require("@prisma/adapter-better-sqlite3");
    return {
      adapter: new PrismaBetterSqlite3(
        { url: sqliteUrl(url) },
        { timestampFormat: "unixepoch-ms" },
      ),
    };
  }
  if (provider === "postgresql") {
    const { PrismaPg } = require("@prisma/adapter-pg");
    return { adapter: new PrismaPg(url) };
  }
  const { PrismaMariaDb } = require("@prisma/adapter-mariadb");
  return { adapter: new PrismaMariaDb(url) };
}

module.exports = { providerOf, sqliteUrl, prismaOptions };
