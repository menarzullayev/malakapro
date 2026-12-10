import * as Sentry from "@sentry/node";

// Sentry (0008.11e, 0008.22): on only when SENTRY_DSN is set (from the sops-encrypted env). No PII, no message
// text, no update bodies, no cookies; every event is scrubbed before it leaves the process. In @sentry/node 11
// `sendDefaultPii` is gone; `dataCollection` below is the restrictive equivalent (its default collects more).
const SENSITIVE_HEADERS = new Set([
  "authorization",
  "cookie",
  "set-cookie",
  "x-telegram-bot-api-secret-token",
]);
const SECRET_PATTERNS: RegExp[] = [
  /\d{6,}:[A-Za-z0-9_-]{30,}/g, // Telegram bot token
  /\b(initData|auth_date|hash|query_id)=[^&\s"']+/g, // Mini App initData fields
  /eyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}/g, // JWT
];

export function redact(text: string): string {
  return SECRET_PATTERNS.reduce((t, re) => t.replace(re, "[redacted]"), text);
}

/** Drops user data, request bodies, cookies and locals; redacts secrets in messages, values and the URL. */
export function scrubEvent(event: Sentry.ErrorEvent): Sentry.ErrorEvent {
  delete event.user;
  delete event.extra;
  delete event.breadcrumbs;
  if (event.request) {
    delete event.request.data;
    delete event.request.cookies;
    for (const key of Object.keys(event.request.headers ?? {})) {
      if (SENSITIVE_HEADERS.has(key.toLowerCase())) delete event.request.headers?.[key];
    }
    if (event.request.url) event.request.url = redact(event.request.url);
    if (typeof event.request.query_string === "string") {
      event.request.query_string = redact(event.request.query_string);
    }
  }
  if (event.message) event.message = redact(event.message);
  for (const ex of event.exception?.values ?? []) {
    if (ex.value) ex.value = redact(ex.value);
  }
  return event;
}

/**
 * Starts Sentry when SENTRY_DSN is set. Returns whether it started; never throws on a missing DSN.
 * `transport` is for tests only (a fake transport keeps the envelope in memory).
 */
export function initSentry(
  env: NodeJS.ProcessEnv = process.env,
  transport?: NonNullable<Sentry.NodeOptions["transport"]>,
): boolean {
  const dsn = env.SENTRY_DSN;
  if (!dsn) return false;
  Sentry.init({
    dsn,
    environment: env.NODE_ENV ?? "production",
    release: env.APP_VERSION,
    sampleRate: Number(env.SENTRY_SAMPLE_RATE ?? 1),
    tracesSampleRate: 0,
    // Only the explicit integrations below: no automatic console, HTTP or local-variable capture.
    defaultIntegrations: false,
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: {
        request: { deny: ["forwarded", "-ip", "remote-", "via", "-user"] },
        response: { deny: ["forwarded", "-ip", "remote-", "via", "-user"] },
      },
      httpBodies: [],
      urlQueryParams: { deny: ["forwarded", "-ip", "remote-", "via", "-user"] },
      genAI: { inputs: false, outputs: false },
      databaseQueryData: false,
      queues: false,
    },
    beforeSend: (event) => scrubEvent(event),
    ...(transport ? { transport } : {}),
  });
  return true;
}

/**
 * Sends one failure to Sentry: its error type only. The message, the stack text and the names are dropped,
 * because grammY can put the bot token into an error URL. Logging keeps the full error (logs stay on the host).
 */
export function captureError(err: unknown): void {
  const type = err instanceof Error ? err.name : "NonError";
  const safe = new Error(type);
  safe.name = type;
  safe.stack = undefined;
  Sentry.captureException(safe);
}
