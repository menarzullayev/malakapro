import { closeSync, openSync, utimesSync } from "fs";

/**
 * Heartbeat — jarayon PID-namespace tufayli jaildan `ps` bilan ko'rinmaydi.
 * Shu fayl mtime'i "bot tirik" signalidir (watchdog shuni o'qiydi).
 */
export const HEARTBEAT = "/home/hsm/logs/malakapro/bot.heartbeat";

export function beat(path: string = HEARTBEAT): void {
  try {
    utimesSync(path, new Date(), new Date());
  } catch {
    try {
      closeSync(openSync(path, "w"));
    } catch {
      /* log papkasi yo'q — e'tibor bermaymiz */
    }
  }
}
