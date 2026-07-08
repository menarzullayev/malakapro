import { useEffect, useState } from "react";
import type { UserDto } from "@malakapro/shared";
import { getUserStats } from "../api";
import type { ProfileStats } from "../types";
import { t, type Lang } from "../i18n";
import { LeaderboardBoard } from "./Reyting";
import { StatsCard } from "./Profile";

/**
 * Natijalar — spec `vals_natijalar` (1880-1983) 1:1: sub-segment tabs (rank / statistics).
 * `rank` → bo'lishiladigan reyting jadvali (LeaderboardBoard, getLeaderboard).
 * `statistics` → foydalanuvchining yig'ma statistikasi (getUserStats) stat kartalari sifatida.
 */

const subOn = {
  flex: 1, border: "none", borderRadius: 10, padding: 9, fontSize: 13, fontWeight: 800,
  cursor: "pointer", background: "var(--brand)", color: "#fff",
} as const;
const subOff = {
  flex: 1, border: "none", borderRadius: 10, padding: 9, fontSize: 13, fontWeight: 700,
  cursor: "pointer", background: "transparent", color: "var(--muted)",
} as const;

export function Natijalar({ lang, user }: { lang: Lang; user: UserDto | null }) {
  const [sub, setSub] = useState<"rank" | "stats">("rank");
  const [stats, setStats] = useState<ProfileStats | null>(null);

  useEffect(() => {
    if (sub === "stats" && !stats) void (async () => setStats(await getUserStats()))();
  }, [sub, stats]);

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
            <StatsCard lang={lang} stats={stats} />
          ) : (
            <p style={{ opacity: 0.6, textAlign: "center", padding: "40px 0", color: "var(--muted)" }}>{t(lang, "loading")}</p>
          )}
        </div>
      )}
    </div>
  );
}
