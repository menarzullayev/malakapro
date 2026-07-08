import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import type { UserDto } from "@malakapro/shared";
import { Icon } from "../icons";
import { fmt } from "../theme";
import { t } from "../i18n";
import type { Lang } from "../i18n";
import { getUserStats, getLeaderboard, getDailyChallenge } from "../api";
import type { ProfileStats, TestListItem, LiveTestListItem, UserLeaderboardRow, DailyChallenge } from "../types";

/**
 * Bosh ekran dashboard.
 * Profil hero + stat strip + hero CTA + module grid + live banner +
 * haftalik top-3 + premium banner.
 * INTEGRITY: barcha ko'rsatkichlar REAL server ma'lumotidan; yo'q bo'lsa halol
 * bo'sh-holat ("—" yoki widget yashiriladi) — soxta fallback YO'Q.
 */

const AVATAR_COLORS = ["#8b5cf6", "#2AABEE", "#ef4444", "#22c55e", "#f59e0b", "#6366f1"];

const MEDALS = ["🥇", "🥈", "🥉"];

/** Ism → bosh harflar (2 tagacha). */
function initialsOf(name?: string): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "🙂";
  const two = parts.slice(0, 2).map((p) => p[0]);
  return two.join("").toUpperCase();
}

export interface HomeProps {
  lang: Lang;
  user: UserDto | null;
  tests: TestListItem[];
  liveTests: LiveTestListItem[];
  onStartTest: (id: string) => void;
  onGoTests: () => void;
  onGoSim: () => void;
  onGoCourses: () => void;
  onGoMaterials: () => void;
  onGoLive: () => void;
  onGoDuel: () => void;
  onGoReyting: () => void;
  onGoPremium: () => void;
}

export function Home(props: HomeProps) {
  const { lang, user, tests, liveTests } = props;
  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [weekly, setWeekly] = useState<UserLeaderboardRow[]>([]);
  const [me, setMe] = useState<UserLeaderboardRow | null>(null);
  const [daily, setDaily] = useState<DailyChallenge | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const [st, wk, all, dc] = await Promise.all([
          getUserStats(),
          getLeaderboard("week"),
          getLeaderboard("all"),
          getDailyChallenge(),
        ]);
        setStats(st);
        setWeekly(wk.leaderboard);
        setMe(all.leaderboard.find((r) => r.userId === user?.id) ?? null);
        setDaily(dc);
      } catch {
        /* real ma'lumot yuklanmadi — halol bo'sh-holat qoladi */
      }
    })();
  }, [user?.id]);

  // ── profile hero ma'lumotlari (REAL yoki halol "—") ──
  const name = user?.fullName || "Malaka Pro";
  const initials = initialsOf(user?.fullName);
  const role =
    user?.role === "admin"
      ? t(lang, "role_admin")
      : user?.role === "superadmin"
        ? t(lang, "role_superadmin")
        : t(lang, "role_user");
  const score = me?.totalScore ?? 0; // daraja halqasi uchun real ball (yo'q bo'lsa 0)
  const pointsLabel = me ? fmt(me.totalScore) : "—";
  const rankLabel = me ? `#${me.rank}` : "—";
  const avgLabel = stats ? `${stats.avgPercent}%` : "—";
  const streak = stats?.streak ?? 0; // real ketma-ket faoliyat kunlari (server derived)
  const level = Math.max(1, Math.floor(score / 500) + 1);
  const levelPct = Math.min(100, Math.round(((score % 500) / 500) * 100));
  const levelRing = Math.round(163 * (1 - levelPct / 100));

  // ── hero (test yoki premium) ──
  const firstTest = tests[0];
  const heroIsTest = !!firstTest;
  const hero = heroIsTest
    ? {
        accent: "#2AABEE",
        badge: t(lang, "h_daily").toUpperCase(),
        title: firstTest.title,
        sub: `${firstTest.questionCount} ${t(lang, "questions_count")}${firstTest.timeLimit ? ` · ${firstTest.timeLimit} ${t(lang, "minutes_short")}` : ""}`,
        cta: t(lang, "h_start_cta"),
        onCta: () => props.onStartTest(firstTest.id),
        style: {
          background: "linear-gradient(120deg,#2AABEE,#1f8fca)",
          boxShadow: "0 12px 28px rgba(42,171,238,.34)",
        } as CSSProperties,
      }
    : {
        accent: "#f59e0b",
        badge: "PRO",
        title: t(lang, "h_gopro"),
        sub: t(lang, "h_pro_benefit"),
        cta: t(lang, "h_pro_cta"),
        onCta: props.onGoPremium,
        style: {
          background: "linear-gradient(120deg,#f59e0b,#f97316)",
          boxShadow: "0 12px 28px rgba(245,158,11,.34)",
        } as CSSProperties,
      };

  // ── module grid (spec 3391-3405) ──
  const modules: { key: string; label: string; color: string; onOpen: () => void }[] = [
    { key: "tests", label: t(lang, "m_tests"), color: "#2AABEE", onOpen: props.onGoTests },
    { key: "sim", label: t(lang, "m_sim"), color: "#8b5cf6", onOpen: props.onGoSim },
    { key: "live", label: t(lang, "m_live"), color: "#ef4444", onOpen: props.onGoLive },
    { key: "duel", label: t(lang, "m_duel"), color: "#6366f1", onOpen: props.onGoDuel },
    { key: "courses", label: t(lang, "m_courses"), color: "#22c55e", onOpen: props.onGoCourses },
    { key: "materials", label: t(lang, "m_materials"), color: "#14b8a6", onOpen: props.onGoMaterials },
    { key: "reyting", label: t(lang, "m_reyting"), color: "#f59e0b", onOpen: props.onGoReyting },
    { key: "premium", label: t(lang, "m_premium"), color: "#f59e0b", onOpen: props.onGoPremium },
  ];

  // ── weekly top-3 (REAL reyting; bo'sh bo'lsa halol bo'sh-holat) ──
  const topRows = weekly.slice(0, 3).map((r, idx) => ({
    rank: r.rank,
    ini: initialsOf(r.fullName ?? r.userId),
    name: r.fullName ?? r.userId.slice(0, 8),
    score: r.totalScore,
    av: AVATAR_COLORS[idx % AVATAR_COLORS.length],
  }));

  // ── live banner (faqat REAL jonli test mavjud bo'lsa ko'rsatiladi) ──
  const liveItem = liveTests[0];
  const liveWhen = liveItem?.scheduledTime
    ? new Date(liveItem.scheduledTime).toLocaleString(lang === "ru" ? "ru-RU" : lang === "en" ? "en-US" : "uz-UZ", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  const statCell: CSSProperties = {
    background: "var(--surface)",
    border: "1px solid var(--border)",
    borderRadius: 14,
    padding: 10,
    textAlign: "center",
    boxShadow: "var(--shadow)",
  };

  return (
    <div style={{ padding: "2px 16px 96px", maxWidth: 560, margin: "0 auto" }}>
      {/* ── profile hero ── */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "4px 0 14px", animation: "mpRise .4s ease both" }}>
        <div style={{ position: "relative", flex: "none" }}>
          <svg width="58" height="58" viewBox="0 0 58 58" style={{ transform: "rotate(-90deg)" }}>
            <circle cx="29" cy="29" r="26" fill="none" stroke="var(--surface-2)" strokeWidth="4" />
            <circle
              cx="29"
              cy="29"
              r="26"
              fill="none"
              stroke="var(--brand)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray="163"
              strokeDashoffset={levelRing}
            />
          </svg>
          <div
            style={{
              position: "absolute",
              inset: 5,
              borderRadius: "50%",
              background: "linear-gradient(135deg,#2AABEE,#6366f1)",
              display: "grid",
              placeItems: "center",
              color: "#fff",
              fontWeight: 800,
              fontSize: 19,
            }}
          >
            {initials}
          </div>
          <div
            style={{
              position: "absolute",
              bottom: -2,
              right: -2,
              background: "var(--gold)",
              color: "#3d2a00",
              fontSize: 10,
              fontWeight: 800,
              padding: "1px 6px",
              borderRadius: 999,
              border: "2px solid var(--surface-3)",
            }}
          >
            LV{level}
          </div>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 12.5, color: "var(--muted)" }}>{t(lang, "h_greet")}</div>
          <div style={{ fontSize: 18, fontWeight: 750, lineHeight: 1.15, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {name}
          </div>
          <div style={{ fontSize: 11.5, color: "var(--muted)" }}>{role}</div>
        </div>
        <div
          style={{
            flex: "none",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 1,
            background: "linear-gradient(135deg,#fff4e0,#ffe6c2)",
            border: "1px solid #ffd699",
            borderRadius: 14,
            padding: "7px 11px",
          }}
        >
          <div style={{ animation: "mpFlame 1.6s ease-in-out infinite", height: 20, display: "grid", placeItems: "center" }}>
            <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="#b45309" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3c3 4 5 6 5 9a5 5 0 0 1-10 0c0-1.6.6-3 1.6-4 .3 1.2 1 2 2 2.3C10.4 8 10.8 5.6 12 3z" />
            </svg>
          </div>
          <div style={{ fontSize: 15, fontWeight: 800, color: "#b45309", lineHeight: 1 }}>{streak}</div>
          <div style={{ fontSize: 9, fontWeight: 700, color: "#b45309", textTransform: "uppercase", letterSpacing: ".3px" }}>
            {t(lang, "h_days")}
          </div>
        </div>
      </div>

      {/* ── stat strip ── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 14 }}>
        <div style={statCell}>
          <div style={{ fontSize: 19, fontWeight: 800, color: "var(--brand)" }}>{pointsLabel}</div>
          <div style={{ fontSize: 10.5, color: "var(--muted)", marginTop: 1 }}>{t(lang, "h_points")}</div>
        </div>
        <div style={statCell}>
          <div style={{ fontSize: 19, fontWeight: 800, color: "var(--gold)" }}>{rankLabel}</div>
          <div style={{ fontSize: 10.5, color: "var(--muted)", marginTop: 1 }}>{t(lang, "h_rank")}</div>
        </div>
        <div style={statCell}>
          <div style={{ fontSize: 19, fontWeight: 800, color: "var(--sim)" }}>{avgLabel}</div>
          <div style={{ fontSize: 10.5, color: "var(--muted)", marginTop: 1 }}>{t(lang, "h_avg")}</div>
        </div>
      </div>

      {/* ── hero CTA ── */}
      <div style={{ borderRadius: 20, padding: 16, cursor: "pointer", ...hero.style }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7 }}>
          <span
            style={{
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: ".4px",
              textTransform: "uppercase",
              background: "rgba(255,255,255,.22)",
              color: "#fff",
              padding: "3px 9px",
              borderRadius: 999,
            }}
          >
            {hero.badge}
          </span>
        </div>
        <div style={{ fontSize: 20, fontWeight: 800, color: "#fff", lineHeight: 1.15 }}>{hero.title}</div>
        <div style={{ fontSize: 12.5, color: "rgba(255,255,255,.85)", marginTop: 3 }}>{hero.sub}</div>
        <button
          onClick={hero.onCta}
          style={{
            marginTop: 13,
            width: "100%",
            border: "none",
            borderRadius: 13,
            background: "#fff",
            color: hero.accent,
            fontWeight: 800,
            fontSize: 14.5,
            padding: 12,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 7,
            boxShadow: "0 6px 16px rgba(0,0,0,.14)",
          }}
        >
          {hero.cta}
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>
      </div>

      {/* ── quick access grid ── */}
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", margin: "20px 2px 11px" }}>
        <div style={{ fontSize: 15, fontWeight: 750 }}>{t(lang, "h_quick")}</div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 9 }}>
        {modules.map((m) => (
          <button
            key={m.key}
            onClick={m.onOpen}
            style={{
              border: "1px solid var(--border)",
              background: "var(--surface)",
              borderRadius: 16,
              padding: "11px 5px 9px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 6,
              cursor: "pointer",
              boxShadow: "var(--shadow)",
              animation: "mpRise .4s ease both",
            }}
          >
            <Icon name={m.key} color={m.color} size={26} />
            <span style={{ fontSize: 10.5, fontWeight: 600, color: "var(--text)", lineHeight: 1.05, textAlign: "center" }}>{m.label}</span>
          </button>
        ))}
      </div>

      {/* ── kunlik vazifa (REAL: bugun yakunlangan test soni, GET /user/daily-challenge) ── */}
      {daily && (
        <button
          onClick={props.onGoTests}
          style={{
            marginTop: 16,
            width: "100%",
            textAlign: "left",
            border: daily.done ? "none" : "1px solid var(--border)",
            background: daily.done ? "linear-gradient(120deg,#22c55e,#16a34a)" : "var(--surface)",
            borderRadius: 16,
            padding: 14,
            display: "flex",
            alignItems: "center",
            gap: 12,
            cursor: "pointer",
            boxShadow: daily.done ? "0 8px 20px rgba(34,197,94,.28)" : "var(--shadow)",
          }}
        >
          <div
            style={{
              width: 44,
              height: 44,
              flex: "none",
              borderRadius: 13,
              background: daily.done ? "rgba(255,255,255,.2)" : "var(--surface-2)",
              display: "grid",
              placeItems: "center",
            }}
          >
            <Icon name={daily.done ? "checkCircle" : "target"} color={daily.done ? "#fff" : "var(--brand)"} size={22} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 14, fontWeight: 750, color: daily.done ? "#fff" : "var(--text)" }}>{t(lang, "h_daily")}</div>
            <div style={{ fontSize: 11.5, color: daily.done ? "rgba(255,255,255,.9)" : "var(--muted)", marginTop: 2 }}>
              {daily.done
                ? t(lang, "h_daily_done")
                : `${daily.completedToday}/${daily.target} ${t(lang, "h_daily_test").toLowerCase()}`}
            </div>
          </div>
        </button>
      )}

      {/* ── upcoming live (faqat REAL jonli test bo'lsa) ── */}
      {liveItem && (
        <button
          onClick={props.onGoLive}
          style={{
            marginTop: 16,
            width: "100%",
            textAlign: "left",
            background: "linear-gradient(120deg,#ef4444,#f97316)",
            border: "none",
            borderRadius: 16,
            padding: 14,
            display: "flex",
            alignItems: "center",
            gap: 12,
            cursor: "pointer",
            boxShadow: "0 8px 22px rgba(239,68,68,.3)",
          }}
        >
          <div
            style={{
              width: 44,
              height: 44,
              flex: "none",
              borderRadius: 13,
              background: "rgba(255,255,255,.2)",
              display: "grid",
              placeItems: "center",
              animation: "mpPulse 2s infinite",
            }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="#fff">
              <path d="M13 2 4 14h7l-1 8 9-12h-7z" />
            </svg>
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: 9, fontWeight: 800, background: "#fff", color: "#ef4444", padding: "1px 6px", borderRadius: 999, letterSpacing: ".4px" }}>
                LIVE
              </span>
              <span style={{ fontSize: 14, fontWeight: 750, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {liveItem.name}
              </span>
            </div>
            {/* ishtirokchilar soni server ro'yxatida yo'q — soxta son ko'rsatmaymiz */}
            {liveWhen && (
              <div style={{ fontSize: 11.5, color: "rgba(255,255,255,.9)", marginTop: 2 }}>{liveWhen}</div>
            )}
          </div>
          <span style={{ flex: "none", background: "#fff", color: "#ef4444", fontWeight: 800, fontSize: 12.5, padding: "8px 13px", borderRadius: 11 }}>
            {t(lang, "h_join")}
          </span>
        </button>
      )}

      {/* ── weekly rank ── */}
      <div style={{ marginTop: 16, display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 9, padding: "0 2px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 15, fontWeight: 750 }}>
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="var(--gold)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" />
            <path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" />
          </svg>
          {t(lang, "h_weekly")}
        </div>
        <button onClick={props.onGoReyting} style={{ border: "none", background: "none", color: "var(--brand)", fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>
          {t(lang, "h_seeall")}
        </button>
      </div>
      <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 16, padding: 6, boxShadow: "var(--shadow)" }}>
        {topRows.length === 0 && (
          <div style={{ textAlign: "center", padding: "22px 12px", color: "var(--faint)", fontSize: 12.5 }}>{t(lang, "h_weekly_empty")}</div>
        )}
        {topRows.map((r) => (
          <div
            key={r.rank}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 9,
              padding: "8px 8px",
              borderRadius: 11,
              background: r.rank === 1 ? "rgba(245,158,11,.1)" : "transparent",
            }}
          >
            <span style={{ width: 26, flex: "none", textAlign: "center", fontSize: 15 }}>{MEDALS[r.rank - 1] ?? r.rank}</span>
            <div
              style={{
                width: 30,
                height: 30,
                flex: "none",
                borderRadius: "50%",
                background: r.av,
                display: "grid",
                placeItems: "center",
                color: "#fff",
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              {r.ini}
            </div>
            <span style={{ flex: 1, fontSize: 13, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.name}</span>
            <span style={{ flex: "none", fontSize: 13, fontWeight: 800, color: "var(--gold)" }}>{fmt(r.score)}</span>
          </div>
        ))}
      </div>

      {/* ── premium banner ── */}
      {!user?.isPremium && (
        <button
          onClick={props.onGoPremium}
          style={{
            marginTop: 14,
            width: "100%",
            textAlign: "left",
            background: "linear-gradient(120deg,#f59e0b,#f97316)",
            border: "none",
            borderRadius: 16,
            padding: 15,
            display: "flex",
            alignItems: "center",
            gap: 12,
            cursor: "pointer",
            boxShadow: "0 8px 22px rgba(245,158,11,.32)",
            overflow: "hidden",
            position: "relative",
          }}
        >
          <div style={{ position: "absolute", right: -6, top: -8, opacity: 0.2 }}>
            <svg viewBox="0 0 24 24" width="72" height="72" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 18h16M4 18l-1.4-9 5.4 4L12 5l4 8 5.4-4L20 18" />
            </svg>
          </div>
          <div style={{ width: 46, height: 46, flex: "none", borderRadius: 14, background: "rgba(255,255,255,.22)", display: "grid", placeItems: "center" }}>
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 3h12l3 6-9 12L3 9z" />
              <path d="M3 9h18M8.5 3 6 9l6 12 6-12-2.5-6" />
            </svg>
          </div>
          <div style={{ flex: 1, position: "relative" }}>
            <div style={{ fontSize: 15, fontWeight: 800, color: "#fff" }}>{t(lang, "h_gopro")}</div>
            <div style={{ fontSize: 11.5, color: "rgba(255,255,255,.92)", marginTop: 2 }}>{t(lang, "h_pro_benefit")}</div>
          </div>
          <svg style={{ flex: "none", position: "relative" }} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </button>
      )}
    </div>
  );
}
