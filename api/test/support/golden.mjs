// Golden answers for characterization tests: the real answer of a route is stored (status and body), with ids and
// timestamps replaced, and the next run must give the same answers. GOLDEN_RECORD=1 writes the file; without it the
// test fails on any difference (and on a case that has no golden yet). Lists whose order is by creation time are
// compared sorted, because two rows made in the same millisecond have no fixed order.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";

const GOLDEN_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "golden");
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;
const ISO = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z/g;

function normalize(value, sort) {
  const text = JSON.stringify(value ?? null)
    .replace(UUID, "<uuid>")
    .replace(ISO, "<date>");
  const parsed = JSON.parse(text);
  return sort ? sortLists(parsed) : parsed;
}

/** Recursively sorts arrays by their JSON text (only for lists whose order is by creation time). */
function sortLists(v) {
  if (Array.isArray(v))
    return v.map(sortLists).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  if (v && typeof v === "object")
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, sortLists(x)]));
  return v;
}

/**
 * Collects the answers of one test file. `record(name, answer, { sort })` stores the normalized answer;
 * `finish()` writes (record mode) or compares (replay) them against golden/<file>.json.
 */
export function goldenFile(file) {
  const path = join(GOLDEN_DIR, `${file}.json`);
  const recording = process.env.GOLDEN_RECORD === "1";
  const got = {};
  return {
    record(name, answer, { sort = false } = {}) {
      got[name] = normalize(answer, sort);
      return answer;
    },
    finish() {
      if (recording) {
        mkdirSync(GOLDEN_DIR, { recursive: true });
        writeFileSync(path, JSON.stringify(got, null, 2) + "\n", "utf8");
        return;
      }
      assert.ok(existsSync(path), `no golden file ${path}; run with GOLDEN_RECORD=1 first`);
      const want = JSON.parse(readFileSync(path, "utf8"));
      assert.deepStrictEqual(Object.keys(got), Object.keys(want), "the set of cases changed");
      for (const name of Object.keys(want)) {
        try {
          assert.deepStrictEqual(got[name], want[name]);
        } catch (err) {
          // Keep the evidence: the expected and the actual answer of this case, as JSON files.
          const dir = process.env.GOLDEN_FAIL_DIR || tmpdir();
          mkdirSync(dir, { recursive: true });
          const out = join(dir, `${file}-${name}.json`);
          writeFileSync(
            out,
            JSON.stringify({ expected: want[name], actual: got[name] }, null, 2),
            "utf8",
          );
          throw new Error(`answer changed: ${name} (expected and actual written to ${out})`, {
            cause: err,
          });
        }
      }
    },
  };
}
