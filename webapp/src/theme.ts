import type { CSSProperties } from "react";

/**
 * Umumiy dizayn tokenlari + qayta ishlatiladigan inline uslublar.
 * [FIX-2, audit #7] Telegram tema (dark/light) themeParams'дан o'qiladi —
 * ilgari faqat OCH hardcode edi (dark WebView'да matnlar ko'rinmasdi).
 */
type TgTheme = {
  bg_color?: string;
  text_color?: string;
  hint_color?: string;
  secondary_bg_color?: string;
  section_bg_color?: string;
};
const _tg =
  typeof window !== "undefined"
    ? (window as unknown as { Telegram?: { WebApp?: { colorScheme?: string; themeParams?: TgTheme } } })
        .Telegram?.WebApp
    : undefined;
const _dark = _tg?.colorScheme === "dark";
const _tp: TgTheme = _tg?.themeParams ?? {};

export const colors = {
  primary: "#2AABEE", // Telegram brand (temaдан qat'i nazar)
  live: "#ef4444",
  gold: "#f59e0b",
  green: "#22c55e",
  greenDark: "#16a34a",
  success: "#10b981",
  purple: "#8b5cf6",
  slate: _dark ? "#a1a1aa" : "#64748b",
  muted: _tp.hint_color || (_dark ? "#8e8e93" : "#94a3b8"),
  border: _dark ? "#2f3336" : "#e2e8f0",
  surface: _tp.secondary_bg_color || (_dark ? "#1c1c1e" : "#ffffff"),
  surfaceAlt: _tp.section_bg_color || (_dark ? "#2c2c2e" : "#f1f5f9"),
  surfaceSoft: _dark ? "#242426" : "#f8fafc",
  text: _tp.text_color || (_dark ? "#f2f2f7" : "#0f172a"),
  warn: _dark ? "#fbbf24" : "#b45309",
  link: _dark ? "#60a5fa" : "#2563eb",
};

// Body fonini tema'ga moslash — loading/error/Center ekranlari ko'rinadigan bo'lsin.
if (typeof document !== "undefined") {
  document.body.style.background = _tp.bg_color || (_dark ? "#17181a" : "#ffffff");
  document.body.style.color = colors.text;
}

export const page: CSSProperties = {
  fontFamily: "system-ui, -apple-system, sans-serif",
  padding: 20,
  maxWidth: 520,
  margin: "0 auto",
  color: colors.text,
};

export const card: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
  gap: 2,
  width: "100%",
  textAlign: "left",
  padding: "12px 14px",
  margin: "6px 0",
  border: `1px solid ${colors.border}`,
  borderRadius: 12,
  background: colors.surface,
  color: colors.text,
  cursor: "pointer",
  fontSize: 15,
  transition: "transform 0.08s ease, box-shadow 0.15s ease",
};

export const primary: CSSProperties = {
  padding: "12px 20px",
  border: "none",
  borderRadius: 12,
  background: colors.primary,
  color: "#fff",
  fontWeight: 600,
  fontSize: 15,
  cursor: "pointer",
};

export const iconBtn: CSSProperties = {
  border: `1px solid ${colors.border}`,
  borderRadius: 999,
  background: colors.surface,
  color: colors.text,
  width: 40,
  height: 40,
  fontSize: 18,
  cursor: "pointer",
};

/** Rangli varian primary tugma. */
export function btn(background: string, extra: CSSProperties = {}): CSSProperties {
  return { ...primary, background, ...extra };
}
