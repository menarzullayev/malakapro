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
import { startOperations } from "./shared/infrastructure/operations";
import { initSentry } from "./shared/infrastructure/sentry/sentry";
import { localeFromAcceptLanguage, withLocale } from "./shared/infrastructure/i18n/request-locale";
import { requestId } from "./shared/presentation/request-id";

async function bootstrap() {
  initSentry(); // no-op unless SENTRY_DSN is set
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.use(requestId); // request_id for the logs and the X-Request-Id header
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
  // Telegram probe, ops server (OPS_PORT) and Healthchecks (HC_PING_KEY) in one place: operations.ts.
  await startOperations({ env: process.env, db: app.get(PrismaService) });
}
void bootstrap();
