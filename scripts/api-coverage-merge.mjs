#!/usr/bin/env node
// Line coverage of api/src: the in-process tests (vitest JSON, coverage/coverage-final.json) merged with the
// e2e server processes (V8 raw data in api/coverage/v8-e2e, mapped to api/src through the source maps of
// api/dist). A line counts as covered when a statement that starts on it ran in either source.
// Usage: node scripts/api-coverage-merge.mjs [--min=80] [--vitest=<coverage-final.json>] [--v8=<dir>]
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import V8ToIstanbul from "v8-to-istanbul";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const API_SRC = join(ROOT, "api", "src") + sep;
const API_DIST = join(ROOT, "api", "dist") + sep;

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, ...v] = a.replace(/^--/, "").split("=");
    return [k, v.join("=") || "true"];
  }),
);
const vitestJson = args.vitest ?? join(ROOT, "coverage", "coverage-final.json");
const v8Dir = args.v8 ?? join(ROOT, "api", "coverage", "v8-e2e");
const min = args.min === undefined ? undefined : Number(args.min);

/** Per source file: the set of lines and the set of lines that ran. */
const files = new Map();
function entry(path) {
  if (!files.has(path)) files.set(path, { lines: new Set(), hit: new Set() });
  return files.get(path);
}

function addIstanbul(cov) {
  for (const [file, data] of Object.entries(cov)) {
    const path = file.replace(/\\/g, "/");
    if (!path.includes("/api/src/")) continue;
    const e = entry(file.replace(/\//g, sep));
    for (const [id, loc] of Object.entries(data.statementMap)) {
      const line = loc.start.line;
      e.lines.add(line);
      if (data.s[id] > 0) e.hit.add(line);
    }
  }
}

// 1. in-process tests
if (existsSync(vitestJson)) {
  addIstanbul(JSON.parse(readFileSync(vitestJson, "utf8")));
} else {
  console.error(`no in-process coverage at ${vitestJson}`);
}

// 2. e2e server processes: raw V8 data, one file per process
let processes = 0;
if (existsSync(v8Dir)) {
  for (const name of readdirSync(v8Dir).filter((n) => n.endsWith(".json"))) {
    processes += 1;
    const raw = JSON.parse(readFileSync(join(v8Dir, name), "utf8"));
    for (const script of raw.result) {
      if (!script.url.startsWith("file://")) continue;
      const path = fileURLToPath(script.url);
      if (!path.startsWith(API_DIST) || !path.endsWith(".js")) continue;
      const converter = new V8ToIstanbul(path, 0, { source: readFileSync(path, "utf8") });
      await converter.load();
      converter.applyCoverage(script.functions);
      addIstanbul(converter.toIstanbul());
    }
  }
} else {
  console.error(`no e2e V8 data at ${v8Dir}`);
}

// 3. the numbers
const rows = [];
let total = 0;
let covered = 0;
for (const [path, e] of files) {
  if (!path.startsWith(API_SRC)) continue;
  rows.push({
    file: path.slice(ROOT.length + 1).replace(/\\/g, "/"),
    total: e.lines.size,
    covered: e.hit.size,
  });
  total += e.lines.size;
  covered += e.hit.size;
}
const pct = total === 0 ? 0 : (100 * covered) / total;
const worst = rows
  .map((r) => ({ ...r, uncovered: r.total - r.covered }))
  .sort((a, b) => b.uncovered - a.uncovered)
  .slice(0, 10);

console.log(
  `api/src line coverage (in-process + ${processes} e2e process file(s)): ${covered}/${total} = ${pct.toFixed(2)}%`,
);
console.log("ten files with the most uncovered lines:");
for (const r of worst)
  console.log(
    `  ${String(r.uncovered).padStart(5)} uncovered of ${String(r.total).padStart(5)}  ${r.file}`,
  );

if (min !== undefined && pct < min) {
  console.error(`FAILED: api/src line coverage ${pct.toFixed(2)}% is below ${min}%`);
  process.exit(1);
}
