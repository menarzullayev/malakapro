// Healthchecks.io heartbeat (0008.11b, 0008.11c): one project ping key (HC_PING_KEY, from sops) and one
// slug per process. A background ping every 60 s while ready() is true; /fail when it is not; /start at
// startup. Off, with no network calls, when the key is unset.

export interface HeartbeatOptions {
  key: string | undefined;
  slug: string;
  ready: () => Promise<boolean>;
  intervalMs?: number;
  fetchFn?: (url: string) => Promise<unknown>;
}

/** Starts the heartbeat; returns a stop function, or undefined when it is off. */
export function startHealthchecks(opts: HeartbeatOptions): (() => void) | undefined {
  if (!opts.key) return undefined;
  const base = `https://hc-ping.com/${opts.key}/${opts.slug}`;
  const fetchFn = opts.fetchFn ?? ((url: string) => fetch(url));
  const send = (path: string): Promise<unknown> => fetchFn(`${base}${path}`).catch(() => undefined);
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
