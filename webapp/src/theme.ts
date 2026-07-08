import type { CSSProperties } from "react";

/**
 * Malaka Pro dizayn tizimi — tokenlar + qayta ishlatiladigan inline uslublar.
 * [FIX-2] Telegram tema (dark/light) themeParams'дан o'qiladi.
 * [Redesign] Premium ko'rinish: gradient kartalar, chuqurlik (shadow), palitra,
 * radius shkalasi — .dc.html spec + referens ekranlar asosida.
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

export const isDark = _dark;

export const colors = {
  primary: "#2AABEE", // Telegram brand (temaдан qat'i nazar)
  primaryDark: "#1c8fd6",
  live: "#ef4444",
  danger: "#ef4444",
  gold: "#f59e0b",
  green: "#22c55e",
  greenDark: "#16a34a",
  success: "#10b981",
  purple: "#8b5cf6",
  indigo: "#6366f1",
  orange: "#f97316",
  slate: _dark ? "#a1a1aa" : "#64748b",
  muted: _tp.hint_color || (_dark ? "#8e8e93" : "#94a3b8"),
  border: _dark ? "#2f3336" : "#e6ebf1",
  bg: _tp.bg_color || (_dark ? "#0f1115" : "#f2f5f9"),
  surface: _tp.secondary_bg_color || (_dark ? "#1a1c22" : "#ffffff"),
  surfaceAlt: _tp.section_bg_color || (_dark ? "#23262e" : "#eef2f7"),
  surfaceSoft: _dark ? "#20232b" : "#f8fafc",
  text: _tp.text_color || (_dark ? "#f2f2f7" : "#0f172a"),
  warn: _dark ? "#fbbf24" : "#b45309",
  link: _dark ? "#60a5fa" : "#2563eb",
  onGrad: "#ffffff",
};

/** Gradient juftliklari (68 gradient spec asosida). */
export const gradients: Record<string, [string, string]> = {
  brand: ["#2AABEE", "#3b82f6"],
  live: ["#ef4444", "#f97316"],
  gold: ["#f59e0b", "#f97316"],
  green: ["#22c55e", "#16a34a"],
  purple: ["#8b5cf6", "#6366f1"],
  indigo: ["#6366f1", "#8b5cf6"],
  success: ["#10b981", "#22c55e"],
  slate: _dark ? ["#3a3f4b", "#2a2e37"] : ["#94a3b8", "#64748b"],
};

export function grad(name: keyof typeof gradients | string, angle = 135): string {
  const g = gradients[name as string] ?? [name as string, name as string];
  return `linear-gradient(${angle}deg, ${g[0]}, ${g[1]})`;
}

export const radius = { sm: 10, md: 12, lg: 16, xl: 20, pill: 999 } as const;

export const shadow = {
  card: _dark ? "0 4px 16px rgba(0,0,0,.35)" : "0 4px 14px rgba(15,23,42,.06)",
  raised: _dark ? "0 10px 28px rgba(0,0,0,.45)" : "0 10px 24px rgba(15,23,42,.10)",
  glow: (hex: string) => `0 8px 22px ${softColor(hex, _dark ? 0.5 : 0.35)}`,
} as const;

/** Hex → rgba (shaffoflik bilan) — gradient tugma soyalari uchun. */
export function softColor(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

// [Spec] data-theme'ни root'ga qo'yamiz — styles.css CSS o'zgaruvchilari (dark/light)
// shu orqali ishlaydi. Zichlik (density) standart "comfortable".
if (typeof document !== "undefined") {
  document.documentElement.dataset.theme = _dark ? "dark" : "light";
  document.body.style.color = colors.text;
}

/** Mingliklarni probel bilan formatlash (spec fmt). */
export function fmt(n: number | string): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

/** Soniya → m:ss (spec mm). */
export function mm(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

/**
 * Pseudo-QR naqsh (spec `qrStyle`) — data-URI SVG fon sifatida CSS uslub.
 * Sertifikat diplomasi va tekshiruv ekranida ishlatiladi. `seed` bo'yicha
 * naqsh o'zgaradi (default 7 — spec bilan aynan); kod hash'ini bersangiz
 * har sertifikatga xos naqsh chiqadi.
 */
export function qrStyle(px: number, seed = 7): CSSProperties {
  const n = 25;
  const cell = 100 / n;
  let rects = "";
  const fp = (x: number, y: number) => {
    rects +=
      `<rect x='${x * cell}' y='${y * cell}' width='${7 * cell}' height='${7 * cell}' fill='#0f172a'/>` +
      `<rect x='${(x + 1) * cell}' y='${(y + 1) * cell}' width='${5 * cell}' height='${5 * cell}' fill='#fff'/>` +
      `<rect x='${(x + 2) * cell}' y='${(y + 2) * cell}' width='${3 * cell}' height='${3 * cell}' fill='#0f172a'/>`;
  };
  fp(0, 0);
  fp(n - 7, 0);
  fp(0, n - 7);
  let s = Math.trunc(seed) || 7;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      if ((x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9)) continue;
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      if ((s >> 8) % 100 < 45)
        rects += `<rect x='${x * cell}' y='${y * cell}' width='${cell}' height='${cell}' fill='#0f172a'/>`;
    }
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' fill='#fff'/>${rects}</svg>`;
  return {
    width: px,
    height: px,
    borderRadius: 8,
    background: `#fff url("data:image/svg+xml,${encodeURIComponent(svg)}") center/contain no-repeat`,
  };
}

/** Matn → barqaror musbat seed (qrStyle uchun). */
export function seedFrom(str: string): number {
  let h = 7;
  for (let i = 0; i < str.length; i++) h = (h * 31 + (str.codePointAt(i) ?? 0)) & 0x7fffffff;
  return h || 7;
}

export const page: CSSProperties = {
  fontFamily: "system-ui, -apple-system, 'SF Pro Display', Segoe UI, sans-serif",
  padding: "18px 16px 28px",
  maxWidth: 560,
  margin: "0 auto",
  color: colors.text,
};

export const card: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
  gap: 3,
  width: "100%",
  textAlign: "left",
  padding: "14px 16px",
  margin: "8px 0",
  border: `1px solid ${colors.border}`,
  borderRadius: radius.lg,
  background: colors.surface,
  color: colors.text,
  cursor: "pointer",
  fontSize: 15,
  boxShadow: shadow.card,
  transition: "transform .12s ease, box-shadow .18s ease",
};

export const primary: CSSProperties = {
  padding: "13px 20px",
  border: "none",
  borderRadius: radius.md,
  background: colors.primary,
  color: "#fff",
  fontWeight: 600,
  fontSize: 15,
  cursor: "pointer",
};

export const iconBtn: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  border: `1px solid ${colors.border}`,
  borderRadius: radius.pill,
  background: colors.surface,
  color: colors.text,
  width: 40,
  height: 40,
  fontSize: 18,
  cursor: "pointer",
};

/** Rangli variant primary tugma (mavjud API — saqlangan). */
export function btn(background: string, extra: CSSProperties = {}): CSSProperties {
  return { ...primary, background, ...extra };
}

/** Gradient tugma — glow soya bilan (yangi premium ko'rinish). */
export function gradBtn(name: keyof typeof gradients | string, extra: CSSProperties = {}): CSSProperties {
  const stops = gradients[name as string] ?? [name as string, name as string];
  return {
    ...primary,
    background: grad(name),
    boxShadow: shadow.glow(stops[0]),
    ...extra,
  };
}

/** Katta navigatsiya kartasi (ikonka + label, gradient aksent chap chiziq). */
export function navCard(name: keyof typeof gradients | string): CSSProperties {
  const stops = gradients[name as string] ?? [name as string, name as string];
  return {
    display: "flex",
    alignItems: "center",
    gap: 12,
    width: "100%",
    textAlign: "left",
    padding: "14px 16px",
    margin: "8px 0",
    border: "none",
    borderRadius: radius.lg,
    background: colors.surface,
    color: colors.text,
    fontSize: 15,
    fontWeight: 600,
    cursor: "pointer",
    boxShadow: shadow.card,
    borderLeft: `4px solid ${stops[0]}`,
    transition: "transform .12s ease, box-shadow .18s ease",
  };
}

/** Gradient ikonka-badge (navCard ichida). */
export function iconBadge(name: keyof typeof gradients | string): CSSProperties {
  return {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: 40,
    height: 40,
    borderRadius: radius.md,
    background: grad(name),
    fontSize: 20,
    flexShrink: 0,
  };
}

/** Kichik rangli yorliq (tier / status). */
export function pill(bg: string, color = "#fff"): CSSProperties {
  return {
    display: "inline-flex",
    alignItems: "center",
    gap: 4,
    padding: "3px 9px",
    borderRadius: radius.pill,
    background: bg,
    color,
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: 0.3,
    textTransform: "uppercase",
  };
}

export const sectionTitle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  margin: "18px 2px 8px",
  fontSize: 17,
  fontWeight: 700,
};

/** Yumshoq statistika plitkasi (natija ekranidagi 10/4/6/0 kabi). */
export function statTile(accent: string): CSSProperties {
  return {
    flex: "1 1 0",
    minWidth: 64,
    padding: "12px 8px",
    borderRadius: radius.md,
    background: softColor(accent, _dark ? 0.16 : 0.1),
    border: `1px solid ${softColor(accent, 0.28)}`,
    textAlign: "center",
  };
}

/** Balandroq "hero" karta (natija sarlavhasi, gradient fon). */
export function heroCard(name: keyof typeof gradients | string): CSSProperties {
  return {
    borderRadius: radius.xl,
    padding: 20,
    background: grad(name),
    color: colors.onGrad,
    boxShadow: shadow.raised,
  };
}
