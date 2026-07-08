export interface TgUser {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  language_code?: string;
}

// [FIX-5] Native navigatsiya: BackButton / MainButton / HapticFeedback
export interface TgBackButton {
  show: () => void;
  hide: () => void;
  onClick: (cb: () => void) => void;
  offClick: (cb: () => void) => void;
}

export interface TgMainButton {
  setText: (text: string) => void;
  show: () => void;
  hide: () => void;
  enable: () => void;
  disable: () => void;
  showProgress: (leaveActive?: boolean) => void;
  hideProgress: () => void;
  onClick: (cb: () => void) => void;
  offClick: (cb: () => void) => void;
}

export interface TgHaptic {
  impactOccurred: (style: "light" | "medium" | "heavy" | "rigid" | "soft") => void;
  notificationOccurred: (type: "error" | "success" | "warning") => void;
  selectionChanged: () => void;
}

export interface TgInset {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface TgWebApp {
  initData: string;
  initDataUnsafe: { user?: TgUser; start_param?: string };
  colorScheme: "light" | "dark";
  version?: string;
  ready: () => void;
  expand: () => void;
  BackButton?: TgBackButton;
  MainButton?: TgMainButton;
  HapticFeedback?: TgHaptic;
  // [Bot API 8.0] Fullscreen + safe-area
  isVersionAtLeast?: (version: string) => boolean;
  isFullscreen?: boolean;
  requestFullscreen?: () => void;
  exitFullscreen?: () => void;
  disableVerticalSwipes?: () => void;
  enableVerticalSwipes?: () => void;
  onEvent?: (event: string, cb: (payload?: unknown) => void) => void;
  offEvent?: (event: string, cb: (payload?: unknown) => void) => void;
  safeAreaInset?: TgInset;
  contentSafeAreaInset?: TgInset;
}

export function getTelegram(): TgWebApp | undefined {
  return (window as unknown as { Telegram?: { WebApp?: TgWebApp } }).Telegram?.WebApp;
}

/** Fullscreen (Bot API 8.0) qo'llab-quvvatlanadimi — versiya + metod mavjudligi. */
export function supportsFullscreen(): boolean {
  const tg = getTelegram();
  return !!(
    tg &&
    typeof tg.requestFullscreen === "function" &&
    typeof tg.isVersionAtLeast === "function" &&
    tg.isVersionAtLeast("8.0")
  );
}

/** Joriy fullscreen holati. */
export function isFullscreenNow(): boolean {
  return !!getTelegram()?.isFullscreen;
}

/** Fullscreen'ni yoqish/o'chirish — qo'llab-quvvatlanmasa jimgina o'tadi. */
export function setFullscreen(on: boolean): void {
  const tg = getTelegram();
  if (!supportsFullscreen() || !tg) return;
  try {
    if (on) tg.requestFullscreen?.();
    else tg.exitFullscreen?.();
  } catch {
    /* qo'llab-quvvatlanmadi — e'tibor bermaymiz */
  }
}

/** Haptik javob — qurilma qo'llab-quvvatlamasa jimgina o'tadi. */
export function haptic(type: "success" | "error" | "warning" | "light" | "medium" | "heavy"): void {
  const h = getTelegram()?.HapticFeedback;
  if (!h) return;
  try {
    if (type === "success" || type === "error" || type === "warning") {
      h.notificationOccurred(type);
    } else {
      h.impactOccurred(type);
    }
  } catch {
    /* haptik yo'q — e'tibor bermaymiz */
  }
}
