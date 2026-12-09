// Last successful Telegram call, kept in memory (0008.22). The heartbeat tick makes one getMe per minute and
// saves its success time; /ready and the ping read that saved time and never call Telegram themselves.
const FRESH_MS = 5 * 60_000;
const GETME_TIMEOUT_MS = 5_000;
let lastOkAt = 0;

export function markTelegramOk(now: number = Date.now()): void {
  lastOkAt = now;
}

export function telegramFresh(now: number = Date.now()): boolean {
  return lastOkAt > 0 && now - lastOkAt < FRESH_MS;
}

type GetFn = (url: string, init: { signal: AbortSignal }) => Promise<{ ok: boolean }>;

/** One getMe; on success saves the time. Never throws; the token is not logged (it is in the URL). */
export async function probeGetMe(
  token: string | undefined,
  fetchFn: GetFn = (u, i) => fetch(u, i),
): Promise<boolean> {
  if (!token) return false;
  try {
    const res = await fetchFn(`https://api.telegram.org/bot${token}/getMe`, {
      signal: AbortSignal.timeout(GETME_TIMEOUT_MS),
    });
    if (!res.ok) return false;
    markTelegramOk();
    return true;
  } catch {
    return false;
  }
}
