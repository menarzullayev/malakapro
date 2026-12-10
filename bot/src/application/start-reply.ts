import { appUrlWith, appUrlWithRef, START_TARGETS, startKind } from "../domain/deep-link";

/** Which Fluent messages to send and which URL the button opens. */
export interface StartReply {
  /** Fluent key of the text. */
  text: string;
  /** Fluent key of the button label. */
  button: string;
  url: string;
}

export function planStartReply(payload: string, webAppUrl: string): StartReply {
  const kind = startKind(payload);
  if (kind.kind === "referral") {
    return { text: "referral-invite", button: "open-app", url: appUrlWithRef(webAppUrl, payload) };
  }
  const target = kind.kind === "target" ? kind.target : "";
  return {
    text: target ? "start-continue" : "start-default",
    button: target ? START_TARGETS[target] : "open-app",
    url: appUrlWith(webAppUrl, target),
  };
}
