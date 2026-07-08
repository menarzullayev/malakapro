import { useState } from "react";
import type { UserDto } from "@malakapro/shared";
import { t, type Lang } from "../i18n";
import { softColor } from "../theme";

/**
 * Onboarding — .dc.html `isOnboarding`/`vals_onboarding` 1:1 (3 qadam: auth→lang→welcome×3).
 * Real ilova Telegram initData bilan avtomat autentifikatsiya qiladi, shuning uchun
 * bu ekran faqat BIRINCHI ochilishda ko'rsatiladi (App.tsx `mp_onboarded` localStorage
 * bayrog'i bilan gated); "continue" tugmasi haqiqiy auth'ни bloklamaydi.
 */

const LANG_DATA: { code: Lang; flag: string; native: string; sub: string }[] = [
  { code: "uz", flag: "🇺🇿", native: "O‘zbekcha", sub: "Uzbek" },
  { code: "ru", flag: "🇷🇺", native: "Русский", sub: "Russian" },
  { code: "en", flag: "🇬🇧", native: "English", sub: "English" },
];

const SLIDES = [
  { accent: "#2AABEE", tKey: "ob_w1t", dKey: "ob_w1d" },
  { accent: "#ef4444", tKey: "ob_w2t", dKey: "ob_w2d" },
  { accent: "#f59e0b", tKey: "ob_w3t", dKey: "ob_w3d" },
] as const;

function initialsOf(name?: string): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "🙂";
  return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
}

const fullScreen: React.CSSProperties = {
  position: "fixed",
  inset: 0,
  zIndex: 50,
  display: "flex",
  flexDirection: "column",
  background: "var(--surface-3)",
  color: "var(--text)",
  overflowY: "auto",
};

export default function Onboarding({
  lang,
  user,
  onChangeLang,
  onDone,
}: {
  lang: Lang;
  user: UserDto | null;
  onChangeLang: (l: Lang) => void;
  onDone: () => void;
}) {
  const [step, setStep] = useState<"auth" | "lang" | "welcome">("auth");
  const [slide, setSlide] = useState(0);
  const [authing, setAuthing] = useState(false);

  function doAuth() {
    if (authing) return;
    setAuthing(true);
    setTimeout(() => {
      setAuthing(false);
      setStep("lang");
    }, 1100);
  }
  function topBack() {
    if (step === "welcome") {
      if (slide > 0) setSlide(slide - 1);
      else setStep("lang");
    } else if (step === "lang") {
      setStep("auth");
    }
  }
  function slideNext() {
    if (slide < 2) setSlide(slide + 1);
    else onDone();
  }

  // ── AUTH ──
  if (step === "auth") {
    return (
      <div style={fullScreen}>
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            background: "linear-gradient(165deg,#2AABEE 0%,#2091d4 48%,#1a6ea8 100%)",
            position: "relative",
            overflow: "hidden",
            animation: "mpRise .4s ease both",
          }}
        >
          <Circle top={-70} right={-50} size={220} a={0.12} />
          <Circle top={110} left={-80} size={190} a={0.06} />
          <Circle bottom={200} right={-30} size={130} a={0.05} />
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              padding: "48px 30px 24px",
              position: "relative",
              zIndex: 1,
            }}
          >
            <div
              style={{
                width: 94,
                height: 94,
                borderRadius: 27,
                background: "#fff",
                display: "grid",
                placeItems: "center",
                boxShadow: "0 18px 44px rgba(0,0,0,.3)",
                animation: "mpPop .55s ease both",
              }}
            >
              <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="#2AABEE" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 10 12 5 2 10l10 5 10-5Z" />
                <path d="M6 12v5c0 1 2.5 3 6 3s6-2 6-3v-5" />
                <path d="M22 10v5" />
              </svg>
            </div>
            <div style={{ fontSize: 31, fontWeight: 850, color: "#fff", marginTop: 24, letterSpacing: "-.6px" }}>
              Malaka Pro
            </div>
            <div style={{ fontSize: 14.5, color: "rgba(255,255,255,.92)", marginTop: 9, lineHeight: 1.55, maxWidth: 290 }}>
              {t(lang, "ob_tagline")}
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 24, flexWrap: "wrap", justifyContent: "center" }}>
              {["500+ test", "10 kurs", t(lang, "cert_pdf") === "PDF" ? "Sertifikat" : t(lang, "nav_certificates")].map((c) => (
                <span
                  key={c}
                  style={{ fontSize: 11.5, fontWeight: 700, color: "#fff", background: "rgba(255,255,255,.17)", padding: "6px 14px", borderRadius: 999 }}
                >
                  {c}
                </span>
              ))}
            </div>
          </div>
          <div
            style={{
              background: "var(--surface)",
              borderRadius: "28px 28px 0 0",
              padding: "22px 22px calc(20px + env(safe-area-inset-bottom))",
              boxShadow: "0 -10px 34px rgba(0,0,0,.16)",
              position: "relative",
              zIndex: 1,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 13, background: "var(--surface-2)", borderRadius: 16, padding: "12px 13px" }}>
              <div
                style={{
                  width: 46,
                  height: 46,
                  flex: "none",
                  borderRadius: "50%",
                  background: "linear-gradient(135deg,#2AABEE,#6366f1)",
                  display: "grid",
                  placeItems: "center",
                  color: "#fff",
                  fontWeight: 800,
                  fontSize: 16,
                }}
              >
                {initialsOf(user?.fullName)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 15, fontWeight: 750, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {user?.fullName ?? "Telegram"}
                </div>
                <div style={{ fontSize: 12, color: "var(--muted)", display: "flex", alignItems: "center", gap: 5 }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="#2AABEE">
                    <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4.64 6.8-1.56 7.36c-.12.53-.43.66-.86.41l-2.35-1.73-1.13 1.09c-.13.13-.24.24-.49.24l.18-2.48 4.46-4.03c.19-.17-.04-.27-.3-.1l-5.5 3.47-2.37-.74c-.52-.16-.53-.52.11-.77l9.24-3.56c.43-.16.8.1.66.76Z" />
                  </svg>
                  {t(lang, "ob_signed_as")}
                </div>
              </div>
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 6 9 17l-5-5" />
              </svg>
            </div>
            <button
              onClick={doAuth}
              style={{
                width: "100%",
                marginTop: 15,
                border: "none",
                borderRadius: 15,
                background: "var(--brand)",
                color: "#fff",
                fontWeight: 800,
                fontSize: 16,
                padding: 16,
                cursor: "pointer",
                boxShadow: "0 10px 24px rgba(42,171,238,.4)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 9,
              }}
            >
              {authing && (
                <span
                  style={{
                    width: 18,
                    height: 18,
                    border: "2.5px solid rgba(255,255,255,.4)",
                    borderTopColor: "#fff",
                    borderRadius: "50%",
                    animation: "spin .7s linear infinite",
                  }}
                />
              )}
              {authing ? t(lang, "ob_auth_ing") : t(lang, "ob_continue")}
            </button>
            <div style={{ display: "flex", alignItems: "center", gap: 6, justifyContent: "center", marginTop: 13 }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--faint)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="10" rx="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              <span style={{ fontSize: 11.5, color: "var(--muted)" }}>{t(lang, "ob_secure")}</span>
            </div>
            <div style={{ fontSize: 10.5, color: "var(--faint)", textAlign: "center", marginTop: 11, lineHeight: 1.5 }}>
              {t(lang, "ob_terms")}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── LANGUAGE ──
  if (step === "lang") {
    return (
      <div style={fullScreen}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: "14px 22px calc(20px + env(safe-area-inset-bottom))", animation: "mpRise .35s ease both" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: 10 }}>
            <BackBtn onClick={topBack} />
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 20, height: 6, borderRadius: 999, background: "var(--brand)" }} />
              <span style={{ width: 6, height: 6, borderRadius: 999, background: "var(--surface-2)" }} />
            </div>
            <div style={{ width: 38 }} />
          </div>
          <div style={{ marginTop: 28 }}>
            <div style={{ width: 52, height: 52, borderRadius: 15, background: "var(--surface-2)", display: "grid", placeItems: "center", marginBottom: 16 }}>
              <svg width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="var(--brand)" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M2 12h20" />
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z" />
              </svg>
            </div>
            <div style={{ fontSize: 26, fontWeight: 850, letterSpacing: "-.4px" }}>{t(lang, "ob_lang_title")}</div>
            <div style={{ fontSize: 13.5, color: "var(--muted)", marginTop: 7, lineHeight: 1.5 }}>{t(lang, "ob_lang_sub")}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 11, marginTop: 26 }}>
            {LANG_DATA.map((l) => {
              const sel = lang === l.code;
              return (
                <button
                  key={l.code}
                  onClick={() => onChangeLang(l.code)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 13,
                    width: "100%",
                    textAlign: "left",
                    border: `2px solid ${sel ? "var(--brand)" : "var(--border)"}`,
                    background: sel ? softColor("#2AABEE", 0.09) : "var(--surface)",
                    borderRadius: 16,
                    padding: 14,
                    cursor: "pointer",
                    transition: "all .18s ease",
                    boxShadow: "var(--shadow)",
                  }}
                >
                  <span style={{ fontSize: 29, lineHeight: 1 }}>{l.flag}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 15.5, fontWeight: 750 }}>{l.native}</div>
                    <div style={{ fontSize: 12, color: "var(--muted)" }}>{l.sub}</div>
                  </div>
                  <span
                    style={{
                      width: 24,
                      height: 24,
                      flex: "none",
                      borderRadius: "50%",
                      border: `2px solid ${sel ? "var(--brand)" : "var(--border-2)"}`,
                      display: "grid",
                      placeItems: "center",
                    }}
                  >
                    {sel && <span style={{ width: 12, height: 12, borderRadius: "50%", background: "var(--brand)" }} />}
                  </span>
                </button>
              );
            })}
          </div>
          <div style={{ flex: 1, minHeight: 20 }} />
          <button
            onClick={() => {
              setSlide(0);
              setStep("welcome");
            }}
            style={{ width: "100%", border: "none", borderRadius: 15, background: "var(--brand)", color: "#fff", fontWeight: 800, fontSize: 16, padding: 16, cursor: "pointer", boxShadow: "0 10px 24px rgba(42,171,238,.36)" }}
          >
            {t(lang, "ob_continue")}  →
          </button>
        </div>
      </div>
    );
  }

  // ── WELCOME CAROUSEL ──
  const cur = SLIDES[slide] ?? SLIDES[0];
  const icons = [
    <svg key="0" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke={cur.accent} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
      <rect x="9" y="3" width="6" height="4" rx="1" />
      <path d="m9 14 2 2 4-4" />
    </svg>,
    <svg key="1" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke={cur.accent} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z" />
    </svg>,
    <svg key="2" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke={cur.accent} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </svg>,
  ];
  return (
    <div style={fullScreen}>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: "14px 22px calc(20px + env(safe-area-inset-bottom))" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: 10 }}>
          <BackBtn onClick={topBack} />
          <button onClick={onDone} style={{ border: "none", background: "none", color: "var(--muted)", fontSize: 13.5, fontWeight: 700, cursor: "pointer", padding: "8px 6px" }}>
            {t(lang, "ob_skip")}
          </button>
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: "10px 6px" }}>
          <div style={{ width: 134, height: 134, borderRadius: 42, background: softColor(cur.accent, 0.14), display: "grid", placeItems: "center", animation: "mpPop .5s ease both" }}>
            {icons[slide]}
          </div>
          <div style={{ fontSize: 24, fontWeight: 850, marginTop: 30, letterSpacing: "-.3px" }}>{t(lang, cur.tKey)}</div>
          <div style={{ fontSize: 14.5, color: "var(--muted)", marginTop: 13, lineHeight: 1.62, maxWidth: 300 }}>{t(lang, cur.dKey)}</div>
        </div>
        <div style={{ display: "flex", gap: 7, justifyContent: "center", marginBottom: 22 }}>
          {SLIDES.map((_, n) => (
            <span
              key={n}
              style={{ width: n === slide ? 22 : 7, height: 7, borderRadius: 999, background: n === slide ? cur.accent : "var(--surface-2)", transition: "all .3s ease" }}
            />
          ))}
        </div>
        <button
          onClick={slideNext}
          style={{ width: "100%", border: "none", borderRadius: 15, background: cur.accent, color: "#fff", fontWeight: 800, fontSize: 16, padding: 16, cursor: "pointer", boxShadow: "0 10px 24px rgba(0,0,0,.16)" }}
        >
          {slide < 2 ? t(lang, "ob_next") : t(lang, "ob_start")}
        </button>
      </div>
    </div>
  );
}

function BackBtn({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label="Ortga"
      style={{ width: 38, height: 38, border: "none", borderRadius: 12, background: "var(--surface)", boxShadow: "var(--shadow)", display: "grid", placeItems: "center", cursor: "pointer", color: "var(--text)" }}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M15 18l-6-6 6-6" />
      </svg>
    </button>
  );
}

function Circle({ top, left, right, bottom, size, a }: { top?: number; left?: number; right?: number; bottom?: number; size: number; a: number }) {
  return (
    <div
      style={{
        position: "absolute",
        top,
        left,
        right,
        bottom,
        width: size,
        height: size,
        borderRadius: "50%",
        background: `rgba(255,255,255,${a})`,
      }}
    />
  );
}
