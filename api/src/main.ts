import { config } from "dotenv";
import { resolve } from "path";
// Monorepo ildizidagi .env (api/dist yoki api/src -> ../../.env)
config({ path: resolve(__dirname, "../../.env") });

import "reflect-metadata";
import helmet from "helmet";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module";
import { ResponseInterceptor } from "./shared/presentation/response.interceptor";
import { ReengageService } from "./user/application/reengage.service";
import { AllExceptionsFilter } from "./shared/presentation/exception.filter";
import { logger } from "./shared/infrastructure/logger";
import { PrismaService } from "./shared/infrastructure/prisma/prisma.service";
import { startOpsServer } from "./shared/infrastructure/ops/ops-server";
import { startHealthchecks } from "./shared/infrastructure/healthchecks/healthchecks";
import { isApiReady } from "./shared/infrastructure/readiness";
import { startTelegramProbe } from "./shared/infrastructure/telegram-health";
import { initSentry } from "./shared/infrastructure/sentry/sentry";
import { localeFromAcceptLanguage, withLocale } from "./shared/infrastructure/i18n/request-locale";

async function bootstrap() {
  initSentry(); // no-op unless SENTRY_DSN is set
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Xavfsizlik header'lari [ADR-0030]. Mini App resurslari uchun cross-origin
  // resource policy'ni yumshatamiz (Telegram WebView pdf/audio/video stream).
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
      contentSecurityPolicy: false, // webapp alohida origin; CSP Cloudflare/webapp tarafida.
    }),
  );
  // Request locale for the API messages (0007.16): Accept-Language, else uz.
  app.use(
    (
      req: { headers: Record<string, string | string[] | undefined> },
      _res: unknown,
      next: () => void,
    ) => {
      const header = req.headers["accept-language"];
      withLocale(localeFromAcceptLanguage(Array.isArray(header) ? header[0] : header), () =>
        next(),
      );
    },
  );
  // Material yuklash (base64 JSON body) uchun limitni oshiramiz [M5].
  const bodyLimit = process.env.BODY_LIMIT ?? "16mb";
  app.useBodyParser("json", { limit: bodyLimit });
  app.useBodyParser("urlencoded", { limit: bodyLimit, extended: true });
  const origins = (process.env.CORS_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  app.enableCors({ origin: origins.length ? origins : true, credentials: true });
  app.setGlobalPrefix("api/v1", { exclude: ["health"] });
  app.useGlobalInterceptors(new ResponseInterceptor());
  // Global xato filtri [ADR-0024]: log + 500'da Telegram alert.
  app.useGlobalFilters(new AllExceptionsFilter());
  const port = Number(process.env.PORT ?? 8010);
  await app.listen(port, "0.0.0.0");
  // [№14] Re-engagement soatlik tsikli (REENGAGE_ENABLED=1 bo'lganda)
  app.get(ReengageService).start();
  logger.info("api_started", { port });
  // Telegram getMe probe (0008.22): runs with BOT_TOKEN alone, independent of HC_PING_KEY.
  const botToken = process.env.BOT_TOKEN;
  const telegramOn = Boolean(botToken);
  if (botToken) startTelegramProbe(botToken);
  else logger.warn("bot_token_missing: Telegram is left out of readiness");
  // Ops server (0008.22): /health, /ready, /metrics on 127.0.0.1. Only when OPS_PORT is set:
  // the e2e suite starts many servers on one host, so there is no default port.
  const opsPort = process.env.OPS_PORT;
  if (opsPort) {
    const prisma = app.get(PrismaService);
    await startOpsServer({
      port: Number(opsPort),
      version: process.env.APP_VERSION ?? "dev",
      ready: () => isApiReady(prisma, telegramOn),
    });
    logger.info("ops_started", { port: Number(opsPort) });
  }
  // Healthchecks.io heartbeat (0008.11c): silent unless HC_PING_KEY is set.
  const prismaHc = app.get(PrismaService);
  startHealthchecks({
    key: process.env.HC_PING_KEY,
    slug: "malakapro-api",
    ready: () => isApiReady(prismaHc, telegramOn),
  });
}
void bootstrap();
