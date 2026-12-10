import { HttpException } from "@nestjs/common";
import { logger } from "../infrastructure/logger";
import { INTERNAL_MESSAGE } from "./internal-message";

export interface SocketErrorContext {
  event: string;
  userId?: string;
  sessionId?: string;
  duelId?: string;
}

/**
 * The text of a socket error event. An HttpException keeps its own text (as before); any other error gets the
 * uniform text, and its real text goes to the log with the event name and the session and user ids.
 */
export function socketErrorText(e: unknown, ctx: SocketErrorContext): string {
  if (e instanceof HttpException) return e.message;
  logger.error("socket_exception", {
    event: ctx.event,
    user_id: ctx.userId,
    session_id: ctx.sessionId,
    duel_id: ctx.duelId,
    message: e instanceof Error ? e.message : String(e),
  });
  return INTERNAL_MESSAGE;
}
