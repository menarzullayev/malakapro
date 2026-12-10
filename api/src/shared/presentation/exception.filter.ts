import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from "@nestjs/common";
import * as Sentry from "@sentry/node";
import { logger } from "../infrastructure/logger";
import { notifyAdmin } from "../infrastructure/notify";
import { INTERNAL_MESSAGE } from "./internal-message";
import { ZodError } from "zod";

interface MinimalRequest {
  url?: string;
  originalUrl?: string;
  method?: string;
  id?: string;
  user?: { sub: string };
}
interface MinimalResponse {
  status(code: number): { json(body: unknown): void };
}

/**
 * Global xato filtri [ADR-0024].
 * - Barcha xatolarni struktura bilan log qiladi.
 * - 500 (server) xatolarda admin(lar)ga Telegram alert yuboradi (best-effort, bloklamaydi).
 * - Javob konverti ResponseInterceptor bilan bir xil: { status_code, data, message }.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    // Faqat HTTP kontekstда ishlaymiz; WS/RPC o'z filtrlari bilan boshqariladi.
    if (host.getType() !== "http") {
      logger.error("non_http_exception", {
        type: host.getType(),
        message: exception instanceof Error ? exception.message : String(exception),
      });
      throw exception;
    }
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<MinimalResponse>();
    const req = ctx.getRequest<MinimalRequest>();

    // A body that does not fit its schema is a client error (400), not an internal one.
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : exception instanceof ZodError
          ? HttpStatus.BAD_REQUEST
          : HttpStatus.INTERNAL_SERVER_ERROR;

    // The real text: logs and the admin alert only. The client gets INTERNAL_MESSAGE for internal errors.
    const message =
      exception instanceof ZodError ? zodMessage(exception) : this.extractMessage(exception);
    const path = req?.originalUrl ?? req?.url ?? "";
    const method = req?.method ?? "";

    // The ids that tie this line to its request and user (request-id.ts, JwtGuard). Never the body.
    const ids = { request_id: req?.id, user_id: req?.user?.sub };
    if (status >= 500) {
      logger.error("unhandled_exception", {
        ...ids,
        status,
        method,
        path,
        message,
        stack: exception instanceof Error ? exception.stack : undefined,
      });
      Sentry.captureException(exception); // no-op unless initSentry() ran (SENTRY_DSN set)
      // Non-blocking: alert javobni kechiktirmaydi.
      void notifyAdmin(
        `🚨 <b>Malaka Pro API 500</b>\nrequest ${escapeHtml(req?.id ?? "-")}\n${method} ${path}\n<code>${escapeHtml(message)}</code>`,
      );
    } else {
      logger.warn("http_exception", { ...ids, status, method, path, message });
    }

    // Internal errors answer a uniform text (a Prisma error text holds its query and arguments). HttpExceptions keep
    // their own message. A 500 also carries the request id, the same id as the X-Request-Id header and the log line.
    const answer =
      exception instanceof HttpException || exception instanceof ZodError
        ? message
        : INTERNAL_MESSAGE;
    res.status(status).json({
      status_code: status,
      data: null,
      message: answer,
      ...(status >= 500 ? { request_id: req?.id } : {}),
    });
  }

  private extractMessage(exception: unknown): string {
    if (exception instanceof HttpException) {
      const r = exception.getResponse();
      if (typeof r === "string") return r;
      if (r && typeof r === "object" && "message" in r) {
        const m = r.message;
        return Array.isArray(m) ? m.join(", ") : String(m);
      }
      return exception.message;
    }
    if (exception instanceof Error) return exception.message;
    return "Internal server error";
  }
}

/** `path: message` for each issue, joined. The received value is never part of it (zod messages name the type). */
function zodMessage(error: ZodError): string {
  return error.issues
    .map(
      (issue) =>
        `${issue.path.length ? issue.path.map(String).join(".") : "body"}: ${issue.message}`,
    )
    .join("; ");
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
