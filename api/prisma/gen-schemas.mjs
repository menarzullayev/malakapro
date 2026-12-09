// One data model, three databases (0008.43). api/prisma/schema.prisma is the source of truth
// (provider "sqlite"); this script derives schema.postgresql.prisma and schema.mysql.prisma.
//   node api/prisma/gen-schemas.mjs          write the derived schemas
//   node api/prisma/gen-schemas.mjs --check  exit 1 if a committed derived schema is stale
// The MySQL variant maps long text to TEXT: Prisma maps String to VARCHAR(191) on MySQL, which
// truncates or fails for bodies and descriptions. Keys, unique, indexed and relation columns keep
// VARCHAR(191) (MySQL cannot index TEXT), and fields with a @default stay VARCHAR (TEXT has no default).
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const SOURCE = join(here, "schema.prisma");
const TARGETS = { postgresql: "postgresql", mysql: "mysql" };

/** Field names that must not become TEXT on MySQL (keys, uniques, indexes, relation columns). */
function keyedFields(source) {
  const names = new Set();
  for (const m of source.matchAll(/@relation\([^)]*fields:\s*\[([^\]]*)\]/g)) {
    for (const f of m[1].split(",")) names.add(f.trim());
  }
  for (const m of source.matchAll(/@@(?:index|unique|id)\(\s*\[([^\]]*)\]/g)) {
    for (const f of m[1].split(",")) names.add(f.trim());
  }
  return names;
}

/** Adds `@db.Text` to eligible String fields of the MySQL variant. */
function mysqlText(source) {
  const keyed = keyedFields(source);
  return source
    .split("\n")
    .map((line) => {
      const m = /^(\s*)(\w+)(\s+)String(\??)(\s.*)?$/.exec(line);
      if (!m) return line;
      const [, indent, name, gap, opt, rest = ""] = m;
      if (keyed.has(name) || /@id\b|@unique\b|@db\./.test(rest)) return line;
      // A JSON default ("[]", "{}") cannot be TEXT (MySQL forbids defaults there): VARCHAR(4000), default kept.
      if (/@default\("[[{]/.test(rest))
        if (/@default\("[[{]/.test(rest)) {
          // shortcut: a MySQL row is capped at 65535 bytes; archetypes holds ~5.4 KB of seed JSON.
          // Upgrade to a separate table (or a Json column) before a value nears the size.
          const size = name === "archetypes" ? 6000 : 4000;
          return `${indent}${name}${gap}String${opt} @db.VarChar(${size})${rest}`;
        }
      if (/@default\b/.test(rest)) return line;
      return `${indent}${name}${gap}String${opt} @db.Text${rest}`;
    })
    .join("\n");
}

/** Derived schema text for one target provider. */
export function deriveSchema(source, target) {
  const datasource = /datasource db \{[^}]*\}/;
  if (!datasource.test(source)) throw new Error("schema.prisma: datasource db block not found");
  let out = source.replace(datasource, (block) =>
    block.replace(/provider\s*=\s*"sqlite"/, `provider = "${target}"`),
  );
  if (target === "mysql") out = mysqlText(out);
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const source = readFileSync(SOURCE, "utf8");
  const check = process.argv.includes("--check");
  let stale = false;
  for (const target of Object.values(TARGETS)) {
    const file = join(here, `schema.${target}.prisma`);
    const text = deriveSchema(source, target);
    if (check) {
      const committed = readFileSync(file, "utf8");
      if (committed !== text) {
        console.error(`stale: ${file} (run: node api/prisma/gen-schemas.mjs)`);
        stale = true;
      }
    } else {
      writeFileSync(file, text);
      console.log(`wrote ${file}`);
    }
  }
  if (stale) process.exit(1);
}
