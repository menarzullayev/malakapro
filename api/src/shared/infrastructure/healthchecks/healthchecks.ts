// Healthchecks.io heartbeat (0008.11b, 0008.11c). One key in HC_PING_KEY, URL
// https://hc-ping.com/<key>/<repo>-<process>?create=1. /start at startup; every 60 s a success ping while
// ready, /fail when not. Sends nothing without a key. A ping never throws into the process: 5 s timeout,
// errors are dropped without the URL (it contains the key).

const PING_TIMEOUT_MS = 5_000;

export interface HeartbeatOptions {
  key: string | undefined;
  slug: string;
  ready: () => Promise<boolean>;
  intervalMs?: number;
  fetchFn?: (url: string, init: { signal: AbortSignal }) => Promise<unknown>;
}

/** Starts the heartbeat; returns a stop function (timer closed), or undefined when off. */
export function startHealthchecks(opts: HeartbeatOptions): (() => void) | undefined {
  if (!opts.key) return undefined;
  const base = `https://hc-ping.com/${opts.key}/${opts.slug}`;
  const fetchFn = opts.fetchFn ?? ((url, init) => fetch(url, init));
  const send = (path: string): Promise<unknown> =>
    fetchFn(`${base}${path}`, { signal: AbortSignal.timeout(PING_TIMEOUT_MS) }).catch(
      () => undefined,
    );
  void send("/start?create=1");
  const timer = setInterval(() => {
    void opts
      .ready()
      .catch(() => false)
      .then((ok) => send(ok ? "?create=1" : "/fail?create=1"));
  }, opts.intervalMs ?? 60_000);
  timer.unref();
  return () => clearInterval(timer);
}
