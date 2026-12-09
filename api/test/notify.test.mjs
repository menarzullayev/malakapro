/** notifyAdmin success marks Telegram as fresh for /ready; a failed send does not. No network: fetch is stubbed. */
import { afterEach, expect, test, vi } from "vitest";
import { notifyAdmin } from "../src/shared/infrastructure/notify.ts";
import { telegramFresh } from "../src/shared/infrastructure/telegram-health.ts";

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.BOT_TOKEN;
  delete process.env.ROOT_TELEGRAM_IDS;
});

test("notifyAdmin success marks Telegram fresh; a rejected send does not", async () => {
  process.env.BOT_TOKEN = "TOK";
  process.env.ROOT_TELEGRAM_IDS = "1";
  expect(telegramFresh()).toBe(false);
  vi.stubGlobal("fetch", async () => ({ ok: false, status: 500 }));
  await notifyAdmin("x");
  expect(telegramFresh()).toBe(false);
  vi.stubGlobal("fetch", async () => ({ ok: true, status: 200 }));
  await notifyAdmin("x");
  expect(telegramFresh()).toBe(true);
});
