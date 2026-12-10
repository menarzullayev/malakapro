// Shared call helper of the characterization tests (admin, courses, tests, user, live): one HTTP call through the
// e2e server, its real answer (status and body) recorded in the golden file of the test file.
// Lists keep only the rows this test created (`mine`): PostgreSQL and MySQL share one database between files.
const UNKNOWN_ID = "00000000-0000-4000-8000-000000000000";

/**
 * @param {ReturnType<import("./golden.mjs").goldenFile>} golden
 * @param {string} base the API base URL (".../api/v1")
 */
export function characterize(golden, base) {
  /** Ids of the rows this test created. */
  const mine = new Set();

  /** Keeps the rows of a list answer that this test created; `key` names the id field of the rows. */
  const ownOnly = (data, key = "id") => {
    if (Array.isArray(data)) return data.filter((x) => mine.has(x[key]));
    if (data && Array.isArray(data.rows))
      return { ...data, rows: data.rows.filter((x) => mine.has(x[key])) };
    return data;
  };

  /**
   * One call. `opts`: `list` (the answer is a list: keep only own rows, key `listKey`), `sort` (the order of the
   * rows is not fixed), `normalize(body)` (the caller strips values that are random per request).
   */
  const call = async (name, method, path, headers = {}, body, opts = {}) => {
    const init = { method, headers: { ...headers } };
    if (body !== undefined) {
      init.headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(body);
    }
    const res = await fetch(`${base}${path}`, init);
    const text = await res.text();
    let json;
    try {
      json = JSON.parse(text);
    } catch {
      json = text;
    }
    if (res.status < 300 && json?.data?.id) mine.add(json.data.id);
    const answer = { status: res.status, body: json };
    if (opts.list && res.status === 200)
      answer.body = { ...json, data: ownOnly(json.data, opts.listKey) };
    if (opts.normalize) answer.body = opts.normalize(answer.body);
    golden.record(name, answer, { sort: !!opts.sort });
    return { status: res.status, body: json };
  };

  return { mine, ownOnly, call, UNKNOWN_ID };
}
