/** Malaka Pro dizayn tokenlari (Telegram-brand). Manba: webapp/theme.ts */
export const colors = {
  primary: "#2AABEE",
  live: "#ef4444",
  gold: "#f59e0b",
  green: "#22c55e",
  greenDark: "#16a34a",
  success: "#10b981",
  purple: "#8b5cf6",
  slate: "#64748b",
  muted: "#94a3b8",
  border: "#e2e8f0",
  surface: "#ffffff",
  surfaceAlt: "#f1f5f9",
  surfaceSoft: "#f8fafc",
  text: "#0f172a",
  warn: "#b45309",
  link: "#2563eb",
} as const;

export const radius = { sm: 8, md: 12, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 } as const;
export const font = {
  family: "system-ui, -apple-system, sans-serif",
  sm: 12,
  base: 15,
  lg: 18,
  xl: 24,
} as const;

export const tokens = { colors, radius, space, font };
export type Colors = typeof colors;
