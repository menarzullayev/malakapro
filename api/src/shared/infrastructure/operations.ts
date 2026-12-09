// Operations wiring for the API process (0008.11c, 0008.22), in one place: the Telegram getMe probe (BOT_TOKEN),
// the ops server (OPS_PORT) and the Healthchecks ping (HC_PING_KEY). Each part is off when its variable is unset,
// and stop() closes all of them.
import { logger } from "./logger";
import { startHealthchecks } from "./healthchecks/healthchecks";
import { startOpsServer } from "./ops/ops-server";
import { isApiReady } from "./readiness";
import { startTelegramProbe, type TelegramFetch } from "./telegram-health";

export interface OperationsDeps {
  env: Record<string, string | undefined>;
  db: { $queryRaw: (q: TemplateStringsArray) => Promise<unknown> };
  fetchFn?: TelegramFetch;
  startOps?: (o: {
    port: number;
    version: string;
    ready: () => Promise<boolean>;
  }) => Promise<{ close: () => void }>;
}

export interface Operations {
  ready: () => Promise<boolean>;
  stop: () => void;
}

export async function startOperations({
  env,
  db,
  fetchFn,
  startOps = startOpsServer,
}: OperationsDeps): Promise<Operations> {
  const stops: Array<() => void> = [];
  const token = env.BOT_TOKEN;
  const telegramOn = Boolean(token);
  if (token) stops.push(startTelegramProbe(token, { fetchFn }));
  else logger.warn("bot_token_missing: Telegram is left out of readiness");

  const ready = (): Promise<boolean> => isApiReady(db, telegramOn);

  if (env.OPS_PORT) {
    const server = await startOps({
      port: Number(env.OPS_PORT),
      version: env.APP_VERSION ?? "dev",
      ready,
    });
    logger.info("ops_started", { port: Number(env.OPS_PORT) });
    stops.push(() => server.close());
  }

  const stopHc = startHealthchecks({
    key: env.HC_PING_KEY,
    slug: "malakapro-api",
    ready,
    fetchFn,
  });
  if (stopHc) stops.push(stopHc);

  return {
    ready,
    stop: () => stops.forEach((stop) => stop()),
  };
}
