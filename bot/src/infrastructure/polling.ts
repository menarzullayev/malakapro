/** The part of grammY's Bot that polling needs. */
export interface Poller {
  start(options: { onStart: () => void }): Promise<void>;
}

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

/**
 * Deploy paytida eski nusxa o'ldirilsa ham Telegram uning long-poll ulanishini
 * ~30 soniyagacha ushlab turadi va yangi nusxa `409 Conflict` oladi. Ilgari bu
 * jarayonni butunlay o'ldirar edi (supervisor yo'q — bot o'lik qolardi).
 * Endi 409/tarmoq xatosida qayta urinamiz.
 */
export async function startWithRetry(bot: Poller): Promise<void> {
  const MAX_TRIES = 24; // ~2 daqiqa
  for (let i = 1; i <= MAX_TRIES; i++) {
    try {
      await bot.start({
        onStart: () => {
          console.log("[malakapro-bot] polling ishga tushdi");
        },
      });
      return; // bot.stop() chaqirilganda normal chiqish
    } catch (e) {
      const code = (e as { error_code?: number }).error_code;
      const fatal = code != null && code !== 409;
      if (fatal || i === MAX_TRIES) throw e;

      console.warn(
        `[malakapro-bot] ${code ?? "tarmoq"} — 5s dan keyin qayta urinish (${i}/${MAX_TRIES})`,
      );
      await sleep(5000);
    }
  }
}
