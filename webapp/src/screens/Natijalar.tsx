import { useEffect, useState } from "react";
import type { UserDto } from "@malakapro/shared";
import { getUserStats, getMyAttempts, getMySimulatorAttempts } from "../api";
import type { ProfileStats, AttemptHistoryItem, SimulatorAttemptHistoryItem } from "../types";
import { t, type Lang } from "../i18n";
import { LeaderboardBoard } from "./Reyting";
import { StatsCard } from "./Profile";

/**
 * Natijalar — sub-segment tabs (rank / statistics).
 * `rank` → bo'lishiladigan reyting jadvali (LeaderboardBoard, getLeaderboard).
 * `statistics` → foydalanuvchi yig'ma statistikasi (getUserStats) + REAL urinishlar
 * tarixi (getMyAttempts + getMySimulatorAttempts, backend GET /attempts & /simulator-attempts).
 */

const subOn = {
  flex: 1, border: "none", borderRadius: 10, padding: 9, fontSize: 13, fontWeight: 800,
  cursor: "pointer", background: "var(--brand)", color: "#fff",
} as const;
const subOff = {
  flex: 1, border: "none", borderRadius: 10, padding: 9, fontSize: 13, fontWeight: 700,
  cursor: "pointer", background: "transparent", color: "var(--muted)",
} as const;

interface AttemptRow {
  id: string;
  title: string;
  right: string;
  when: string;
}

function fmtWhen(iso: string, lang: Lang): string {
  try {
    return new Date(iso).toLocaleDateString(lang === "ru" ? "ru-RU" : lang === "en" ? "en-US" : "uz-UZ", {
      day: "numeric",
      month: "short",
    });
  } catch {
    return "";
  }
}

function AttemptsCard({ lang, rows }: { readonly lang: Lang; readonly rows: AttemptRow[] }) {
  return (
    <div style={{ marginTop: 12, background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 16, padding: 15, boxShadow: "var(--shadow)" }}>
      <div style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: 0.6, color: "var(--muted)", marginBottom: 12 }}>
        {t(lang, "attempts_recent_title")}
      </div>
      {rows.length === 0 ? (
        <div style={{ textAlign: "center", padding: "18px 0", color: "var(--faint)", fontSize: 12.5 }}>{t(lang, "attempts_empty")}</div>
      ) : (
        rows.map((r, i) => (
          <div key={r.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderBottom: i === rows.length - 1 ? "none" : "1px solid var(--border-2)" }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 650, color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.title}</div>
              <div style={{ fontSize: 10.5, color: "var(--faint)", marginTop: 1 }}>{r.when}</div>
            </div>
            <span style={{ flex: "none", fontSize: 13, fontWeight: 800, color: "var(--brand)" }}>{r.right}</span>
          </div>
        ))
      )}
    </div>
  );
}

export function Natijalar({ lang, user }: { readonly lang: Lang; readonly user: UserDto | null }) {
  const [sub, setSub] = useState<"rank" | "stats">("rank");
  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [attempts, setAttempts] = useState<AttemptRow[] | null>(null);

  useEffect(() => {
    if (sub !== "stats") return;
    if (!stats) void (async () => setStats(await getUserStats()))();
    if (attempts === null) {
      void (async () => {
        try {
          const [ta, sa] = await Promise.all([
            getMyAttempts().catch(() => [] as AttemptHistoryItem[]),
            getMySimulatorAttempts().catch(() => [] as SimulatorAttemptHistoryItem[]),
          ]);
          const merged: (AttemptRow & { ts: number })[] = [
            ...ta.map((a) => ({
              id: a.attemptId,
              title: a.testTitle,
              right: `${Math.round(a.percentage)}%`,
              when: fmtWhen(a.finishedAt || a.startedAt, lang),
              ts: new Date(a.finishedAt || a.startedAt).getTime() || 0,
            })),
            ...sa.map((a) => ({
              id: a.attemptId,
              title: a.simulatorName,
              right: `${a.score}`,
              when: fmtWhen(a.finishedAt || a.startedAt, lang),
              ts: new Date(a.finishedAt || a.startedAt).getTime() || 0,
            })),
          ];
          merged.sort((x, y) => y.ts - x.ts);
          setAttempts(merged.slice(0, 8).map(({ ts: _ts, ...r }) => r));
        } catch {
          setAttempts([]);
        }
      })();
    }
  }, [sub, stats, attempts, lang]);

  return (
    <div style={{ padding: "2px 16px 96px", maxWidth: 560, margin: "0 auto" }}>
      <div style={{ display: "flex", gap: 6, background: "var(--surface-2)", borderRadius: 13, padding: 5, marginTop: 8, marginBottom: 4 }}>
        <button onClick={() => setSub("rank")} style={sub === "rank" ? subOn : subOff}>{t(lang, "sub_rank")}</button>
        <button onClick={() => setSub("stats")} style={sub === "stats" ? subOn : subOff}>{t(lang, "sub_stats")}</button>
      </div>

      {sub === "rank" ? (
        <LeaderboardBoard lang={lang} user={user} />
      ) : (
        <div style={{ paddingTop: 12 }}>
          {stats ? (
            <>
              <StatsCard lang={lang} stats={stats} />
              {attempts !== null && <AttemptsCard lang={lang} rows={attempts} />}
            </>
          ) : (
            <p style={{ opacity: 0.6, textAlign: "center", padding: "40px 0", color: "var(--muted)" }}>{t(lang, "loading")}</p>
          )}
        </div>
      )}
    </div>
  );
}
