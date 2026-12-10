// Operations wiring for the bot process (0008.11c, 0008.22), in one place: the Telegram getMe loop, the ops
// server (BOT_OPS_PORT) and the Healthchecks ping (HC_PING_KEY). The getMe loop always runs, so readiness is
// true whenever Telegram answers, with or without HC_PING_KEY. A busy ops port is logged and the bot goes on.
import { startHealthchecks } from "./healthchecks";
import { startOpsServer } from "./ops-server";
import { markTelegramOk, telegramFresh } from "./telegram-health";

export interface OperationsDeps {
  env: Record<string, string | undefined>;
  /** One getMe through the bot's API; resolves when Telegram answered. */
  getMe: () => Promise<unknown>;
  fetchFn?: (url: string, init: { signal: AbortSignal }) => Promise<unknown>;
  intervalMs?: number;
}

export interface Operations {
  ready: () => boolean;
  stop: () => void;
}

export function startOperations({
  env,
  getMe,
  fetchFn,
  intervalMs = 60_000,
}: OperationsDeps): Operations {
  const stops: (() => void)[] = [];
  const ready = (): boolean => telegramFresh();

  // The first call at once, then every 60 s. Only the error name is logged: no token, no URL.
  const probe = (): void => {
    getMe().then(
      () => markTelegramOk(),
      (e: unknown) => {
        console.warn("[malakapro-bot] telegram_getme_failed", {
          err: e instanceof Error ? e.name : "unknown",
        });
      },
    );
  };
  probe();
  // Not unref'd: in webhook mode this timer is what keeps the process alive.
  const timer = setInterval(probe, intervalMs);
  stops.push(() => clearInterval(timer));

  if (env.BOT_OPS_PORT) {
    startOpsServer({
      port: Number(env.BOT_OPS_PORT),
      version: env.APP_VERSION ?? "dev",
      ready,
    }).then(
      (server) => {
        console.log(`[malakapro-bot] ops_started port=${env.BOT_OPS_PORT}`);
        stops.push(() => server.close());
      },
      (e: NodeJS.ErrnoException) => {
        // A busy port must not stop the bot.
        console.error("[malakapro-bot] ops_failed", { code: e.code ?? "unknown" });
      },
    );
  }

  const stopHc = startHealthchecks({
    key: env.HC_PING_KEY,
    slug: "malakapro-bot",
    ready,
    fetchFn,
  });
  if (stopHc) stops.push(stopHc);

  return {
    ready,
    stop: () => stops.forEach((stop) => stop()),
  };
}
