import { telegramFresh } from "./telegram-health";

const DB_TIMEOUT_MS = 2_000;

/**
 * Single source of "ready" for /ready and the Healthchecks ping. The DB must answer within 2 s. When the bot
 * token is configured (telegramOn), a getMe must also have succeeded in the last 5 min; without a token,
 * Telegram is left out of readiness.
 */
export async function isApiReady(
  db: { $queryRaw: (q: TemplateStringsArray) => Promise<unknown> },
  telegramOn: boolean,
): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      db.$queryRaw`SELECT 1`,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("db timeout")), DB_TIMEOUT_MS);
      }),
    ]);
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
  return telegramOn ? telegramFresh() : true;
}
