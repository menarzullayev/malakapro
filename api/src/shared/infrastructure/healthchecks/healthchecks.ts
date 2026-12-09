// Healthchecks.io heartbeat (0008.11b, 0008.11c). One key in HC_PING_KEY, URL
// https://hc-ping.com/<key>/<repo>-<process>?create=1. /start at startup. Every 60 s: probe (one getMe),
// then ready (DB + saved getMe time), then a success ping only if both pass, otherwise /fail.
// Sends nothing without a key. A ping never throws into the process: 5 s timeout, errors dropped
// (the URL holds the key, so it is never logged).

const PING_TIMEOUT_MS = 5_000;

export interface HeartbeatOptions {
  key: string | undefined;
  slug: string;
  /** One Telegram getMe per tick; true when it succeeded (and saved its time). */
  probe: () => Promise<boolean>;
  /** DB check and saved getMe time, see readiness.ts. */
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
  const tick = async (): Promise<void> => {
    const probed = await opts.probe().catch(() => false);
    const ready = probed && (await opts.ready().catch(() => false));
    await send(ready ? "?create=1" : "/fail?create=1");
  };
  void send("/start?create=1");
  const timer = setInterval(() => void tick(), opts.intervalMs ?? 60_000);
  timer.unref();
  return () => clearInterval(timer);
}
