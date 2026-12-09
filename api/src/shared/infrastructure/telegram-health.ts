// Last successful Telegram call time, kept in memory (0008.22). Ready needs it fresh (< 5 min); no extra
// request is ever sent for a health check, the timestamp of a call that already happened is used.
const FRESH_MS = 5 * 60_000;
let lastOkAt = 0;

export function markTelegramOk(now: number = Date.now()): void {
  lastOkAt = now;
}

export function telegramFresh(now: number = Date.now()): boolean {
  return lastOkAt > 0 && now - lastOkAt < FRESH_MS;
}
