import type { CSSProperties } from "react";

/**
 * Umumiy dizayn tokenlari + qayta ishlatiladigan inline uslublar.
 * Og'ir UI kutubxona yo'q — bir joyda ranglar/uslublar, ekranlar shu yerdan oladi.
 */
export const colors = {
  primary: "#2AABEE", // Telegram brand
  live: "#ef4444",
  gold: "#f59e0b",
  green: "#22c55e",
  greenDark: "#16a34a",
  success: "#10b981",
  purple: "#8b5cf6",
  slate: "#64748b",
  muted: "#94a3b8",
  border: "#e2e8f0",
  surface: "#fff",
  surfaceAlt: "#f1f5f9",
  surfaceSoft: "#f8fafc",
  text: "#0f172a",
  warn: "#b45309",
  link: "#2563eb",
};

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
  width: 40,
  height: 40,
  fontSize: 18,
  cursor: "pointer",
};

/** Rangli varian primary tugma. */
export function btn(background: string, extra: CSSProperties = {}): CSSProperties {
  return { ...primary, background, ...extra };
}
