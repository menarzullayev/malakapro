/**
 * The derived PostgreSQL and MySQL schemas are generated from schema.prisma (api/prisma/gen-schemas.mjs).
 * A committed file that drifted from its source, or a MySQL long-text field that lost its TEXT
 * mapping (or a key column that gained one), must fail here.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";
import { test } from "vitest";
import { deriveSchema } from "../prisma/gen-schemas.mjs";

const prismaDir = join(dirname(fileURLToPath(import.meta.url)), "..", "prisma");
const source = readFileSync(join(prismaDir, "schema.prisma"), "utf8");

test("derived schemas match the committed files (run node api/prisma/gen-schemas.mjs)", () => {
  for (const target of ["postgresql", "mysql"]) {
    const committed = readFileSync(join(prismaDir, `schema.${target}.prisma`), "utf8");
    assert.strictEqual(committed, deriveSchema(source, target), `${target} schema is stale`);
  }
});

test("MySQL: long text is TEXT; keys, uniques, defaults and relation columns stay VARCHAR", () => {
  const mysql = deriveSchema(source, "mysql");
  assert.match(mysql, /\bdescription\s+String\?\s+@db\.Text/);
  assert.match(mysql, /\bfullName\s+String\s+@db\.Text/);
  assert.match(mysql, /\btelegramId\s+String\s+@unique/); // unique: not TEXT
  assert.doesNotMatch(mysql, /\blanguage\s+String\s+@db\.Text/); // has a @default
  assert.doesNotMatch(mysql, /\bid\s+String\s+@db\.Text/); // primary key
  assert.match(mysql, /\bstats\s+String\s+@db\.VarChar\(4000\)\s+@default\("\[\]"\)/); // JSON default
});

test("PostgreSQL: only the datasource provider changes", () => {
  const pg = deriveSchema(source, "postgresql");
  assert.strictEqual(pg, source.replace('provider = "sqlite"', 'provider = "postgresql"'));
});
