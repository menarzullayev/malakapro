import { telegramFresh } from "./telegram-health";

/** Single source of "ready" for /ready and the Healthchecks heartbeat: DB up and a fresh Telegram call. */
export async function isApiReady(db: {
  $queryRaw: (q: TemplateStringsArray) => Promise<unknown>;
}): Promise<boolean> {
  try {
    await db.$queryRaw`SELECT 1`;
  } catch {
    return false;
  }
  return telegramFresh();
}
