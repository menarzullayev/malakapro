import { telegramFresh } from "./telegram-health";

const DB_TIMEOUT_MS = 2_000;

/** Single source of "ready" for /ready and the heartbeat: DB answers within 2 s and a getMe succeeded in 5 min. */
export async function isApiReady(db: {
  $queryRaw: (q: TemplateStringsArray) => Promise<unknown>;
}): Promise<boolean> {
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
  return telegramFresh();
}
