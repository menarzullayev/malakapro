// Last successful Telegram call, kept in memory (0008.22). The bot's heartbeat calls getMe at startup and then
// every 60 s and saves the success time; readiness only reads the saved time. A quiet webhook bot makes no
// calls by itself, so this loop is what keeps readiness true.
const FRESH_MS = 5 * 60_000;
let lastOkAt = 0;

export function markTelegramOk(now: number = Date.now()): void {
  lastOkAt = now;
}

export function telegramFresh(now: number = Date.now()): boolean {
  return lastOkAt > 0 && now - lastOkAt < FRESH_MS;
}

/** Test helper: forget the last successful call. */
export function resetTelegramHealth(): void {
  lastOkAt = 0;
}
