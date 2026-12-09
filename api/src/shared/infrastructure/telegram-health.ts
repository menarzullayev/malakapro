// Last successful Telegram call, kept in memory (0008.22). The probe runs with BOT_TOKEN alone, independent of
// HC_PING_KEY: one getMe at startup and then every 60 s, saving the success time. /ready and the ping only read
// the saved time and never call Telegram themselves.
const FRESH_MS = 5 * 60_000;
const GETME_TIMEOUT_MS = 5_000;
let lastOkAt = 0;

export type TelegramFetch = (
  url: string,
  init: { signal: AbortSignal },
) => Promise<{ ok: boolean }>;

export function markTelegramOk(now: number = Date.now()): void {
  lastOkAt = now;
}

export function telegramFresh(now: number = Date.now()): boolean {
  return lastOkAt > 0 && now - lastOkAt < FRESH_MS;
}

/** Telegram Bot API base; TELEGRAM_API_BASE lets the e2e harness point it at a closed local port. */
export function telegramApiBase(): string {
  return process.env.TELEGRAM_API_BASE || "https://api.telegram.org";
}

/** One getMe; on success saves the time. Never throws; the token is not logged (it is in the URL). */
export async function probeGetMe(
  token: string,
  fetchFn: TelegramFetch = (u, i) => fetch(u, i),
): Promise<boolean> {
  try {
    const res = await fetchFn(`${telegramApiBase()}/bot${token}/getMe`, {
      signal: AbortSignal.timeout(GETME_TIMEOUT_MS),
    });
    if (!res.ok) return false;
    markTelegramOk();
    return true;
  } catch {
    return false;
  }
}

/** Starts the probe at once, then every 60 s; returns a stop function. */
export function startTelegramProbe(
  token: string,
  opts: { intervalMs?: number; fetchFn?: TelegramFetch } = {},
): () => void {
  const run = (): void => void probeGetMe(token, opts.fetchFn);
  run();
  const timer = setInterval(run, opts.intervalMs ?? 60_000);
  timer.unref();
  return () => clearInterval(timer);
}
