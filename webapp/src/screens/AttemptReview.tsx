import { Icon } from "../icons";
import { t } from "../i18n";
import type { Lang } from "../i18n";
import type { FinishResult } from "../types";

/**
 * Attempt review — .dc.html spec `isAttempt` (639-702) uslubida.
 * Xulosa hero-kartasi (halqa + verdict + 4 stat + ball chizig'i) 1:1.
 *
 * ⚠️ Backend hozircha savol-bazasidagi to'liq tahlilni (per-question review:
 * to'g'ri variant, foydalanuvchi tanlovi, izoh) qaytarmaydi — shu bois
 * savollar kartalari o'rniga xulosa + izoh ko'rsatiladi. Ma'lumot ulanishi
 * paydo bo'lганда `review` massivini shu uslubda render qilish yetarli.
 */

const RING_CIRC = 339; // r=54

export function AttemptReview({
  lang,
  result,
  onBack,
}: {
  lang: Lang;
  result: FinishResult;
  onBack: () => void;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(result.percentage)));
  const pass = /pass|o.?t/i.test(result.status || "") || pct >= 60;
  const color = pct >= 80 ? "#22c55e" : pct >= 60 ? "#f59e0b" : "#ef4444";
  const wrong = Math.max(0, result.total - result.score);

  const stats = [
    { n: result.total, l: t(lang, "st_total"), c: "var(--text)" },
    { n: result.score, l: t(lang, "st_correct"), c: "#22c55e" },
    { n: wrong, l: t(lang, "st_wrong"), c: "#ef4444" },
    { n: 0, l: t(lang, "st_skip"), c: "var(--muted)" },
  ];

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        overflowY: "auto",
        overflowX: "hidden",
        background: "var(--canvas)",
        color: "var(--text)",
        fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
      }}
      className="noscroll"
    >
      <div style={{ maxWidth: 560, margin: "0 auto", padding: "10px 16px 40px" }}>
        {/* Xulosa hero */}
        <div
          style={{
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: 20,
            padding: 18,
            boxShadow: "var(--shadow)",
            marginTop: 10,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ position: "relative", flex: "none", display: "grid", placeItems: "center" }}>
              <svg width="86" height="86" viewBox="0 0 128 128" style={{ transform: "rotate(-90deg)" }}>
                <circle cx="64" cy="64" r="54" fill="none" stroke="var(--surface-2)" strokeWidth="12" />
                <circle
                  cx="64"
                  cy="64"
                  r="54"
                  fill="none"
                  stroke={color}
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={RING_CIRC}
                  style={{
                    strokeDashoffset: Math.round(RING_CIRC * (1 - pct / 100)),
                    transition: "stroke-dashoffset .9s ease .1s",
                  }}
                />
              </svg>
              <div style={{ position: "absolute", fontSize: 20, fontWeight: 850, color }}>{pct}%</div>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 18, fontWeight: 800 }}>
                <Icon name={pass ? "award" : "target"} color={color} size={24} />
                {pass ? t(lang, "passed_word") : t(lang, "failed_word")}
              </div>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 9, marginTop: 16 }}>
            {stats.map((st) => (
              <div key={st.l} style={{ background: "var(--surface-2)", borderRadius: 14, padding: "11px 4px", textAlign: "center" }}>
                <div style={{ fontSize: 20, fontWeight: 850, color: st.c, lineHeight: 1 }}>{st.n}</div>
                <div style={{ fontSize: 9, color: "var(--muted)", letterSpacing: ".04em", marginTop: 4 }}>{st.l}</div>
              </div>
            ))}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
              marginTop: 15,
              paddingTop: 14,
              borderTop: "1px solid var(--border)",
              fontSize: 12.5,
              color: "var(--muted)",
            }}
          >
            <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Icon name="target" color="var(--muted)" size={15} /> {t(lang, "ball_word")}: {result.score} / {result.total}
            </span>
          </div>
        </div>

        {/* Tahlil sarlavhasi */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "22px 2px 12px" }}>
          <span style={{ fontSize: 18, fontWeight: 800 }}>{t(lang, "analysis_hdr")}</span>
        </div>

        {/* Per-question ma'lumot yo'q — izoh */}
        <div
          style={{
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: 16,
            padding: "18px 16px",
            boxShadow: "var(--shadow)",
            display: "flex",
            gap: 12,
            alignItems: "flex-start",
          }}
        >
          <Icon name="help" color="var(--brand)" size={22} />
          <div style={{ fontSize: 13, color: "var(--muted)", lineHeight: 1.55 }}>{t(lang, "review_unavailable")}</div>
        </div>

        {/* Ortga */}
        <button
          onClick={onBack}
          style={{
            width: "100%",
            marginTop: 18,
            border: "none",
            borderRadius: 14,
            background: "var(--brand)",
            color: "#fff",
            fontWeight: 800,
            fontSize: 14.5,
            padding: 15,
            cursor: "pointer",
            boxShadow: "0 8px 20px rgba(42,171,238,.32)",
          }}
        >
          {t(lang, "back_results")}
        </button>
      </div>
    </div>
  );
}
