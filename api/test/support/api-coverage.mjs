// Line coverage of api/src: the in-process tests (cobertura XML written by vitest) merged with the e2e server
// processes (V8 raw data, mapped to api/src through the source maps of api/dist). A line counts as covered
// when a statement that starts on it ran in either source. Used by the coverage floor (api/test/global-setup.mjs).
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import V8ToIstanbul from "v8-to-istanbul";

const norm = (p) => p.replace(/\\/g, "/");

/**
 * @param {{ root: string, coberturaPath?: string, v8Dir?: string }} o
 * @returns {Promise<{ covered: number, total: number, pct: number, worst: object[], processes: number }>}
 */
export async function apiLineCoverage({ root, coberturaPath, v8Dir }) {
  const apiSrc = norm(join(root, "api", "src")) + "/";
  const apiDist = norm(join(root, "api", "dist")) + "/";
  const files = new Map(); // normalized source path -> { lines, hit }
  const entry = (path) => {
    if (!files.has(path)) files.set(path, { lines: new Set(), hit: new Set() });
    return files.get(path);
  };

  // 1. in-process: <class filename="api\src\x.ts"> with <line number hits>, relative to the repository root
  if (coberturaPath && existsSync(coberturaPath)) {
    const xml = readFileSync(coberturaPath, "utf8");
    for (const cls of xml.matchAll(/<class [^>]*filename="([^"]+)"[^>]*>([\s\S]*?)<\/class>/g)) {
      const path = norm(join(root, norm(cls[1])));
      if (!path.startsWith(apiSrc)) continue;
      const e = entry(path);
      for (const line of cls[2].matchAll(/<line number="(\d+)" hits="(\d+)"/g)) {
        e.lines.add(Number(line[1]));
        if (Number(line[2]) > 0) e.hit.add(Number(line[1]));
      }
    }
  }

  // 2. e2e server processes: one raw V8 file per process, mapped through api/dist source maps
  let processes = 0;
  if (v8Dir && existsSync(v8Dir)) {
    for (const name of readdirSync(v8Dir).filter((n) => n.endsWith(".json"))) {
      processes += 1;
      const raw = JSON.parse(readFileSync(join(v8Dir, name), "utf8"));
      for (const script of raw.result) {
        if (!script.url.startsWith("file://")) continue;
        const path = fileURLToPath(script.url);
        if (!norm(path).startsWith(apiDist) || !path.endsWith(".js")) continue;
        const converter = new V8ToIstanbul(path, 0, { source: readFileSync(path, "utf8") });
        await converter.load();
        converter.applyCoverage(script.functions);
        for (const [file, data] of Object.entries(converter.toIstanbul())) {
          const key = norm(file);
          if (!key.startsWith(apiSrc)) continue;
          const e = entry(key);
          for (const [id, loc] of Object.entries(data.statementMap)) {
            e.lines.add(loc.start.line);
            if (data.s[id] > 0) e.hit.add(loc.start.line);
          }
        }
      }
    }
  }

  // 3. the numbers
  let covered = 0;
  let total = 0;
  const rows = [];
  for (const [path, e] of files) {
    if (!path.startsWith(apiSrc)) continue;
    covered += e.hit.size;
    total += e.lines.size;
    rows.push({
      file: path.slice(apiSrc.length - "api/src/".length),
      total: e.lines.size,
      uncovered: e.lines.size - e.hit.size,
    });
  }
  const worst = rows.sort((a, b) => b.uncovered - a.uncovered).slice(0, 10);
  return { covered, total, pct: total === 0 ? 0 : (100 * covered) / total, worst, processes };
}

/** Repository root, from this file's location (api/test/support). */
export const REPO_ROOT = fileURLToPath(new URL("../../..", import.meta.url));
