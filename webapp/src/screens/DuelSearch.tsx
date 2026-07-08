import { useEffect, useState, type CSSProperties } from "react";
import { Icon } from "../icons";
import { t } from "../i18n";
import type { Lang } from "../i18n";
import { haptic } from "../telegram";
import type { DuelStart } from "../types";

/**
 * Duel — raqib qidirish ekrani. Immersive full-screen.
 *
 * Oqim: `searching` (mpPulse) → qisqa timer'дан keyin `matched` (raqib reveal) →
 * qisqa pauza → `onReady()` (App duel-play'ga o'tadi).
 *
 * INTEGRITY: real duel BOT bilan (backend startDuel → vsBot). Shu bois raqib
 * SOXTA ism/shahar bilan emas, halol umumiy "bot/challenger" sifatida ko'rsatiladi.
 * Yakuniy natija (DuelResult) esa serverning user2 (bot) ma'lumotidan.
 */

export interface DuelOpponent {
  name: string;
  ini: string;
  av: string;
}

/** Halol umumiy raqib (bot) — soxta shaxs/shahar yo'q. */
export function botOpponent(lang: Lang): DuelOpponent {
  return { name: t(lang, "duel_bot_name"), ini: "🤖", av: "#8b5cf6" };
}

const fill: CSSProperties = {
  position: "fixed",
  inset: 0,
  display: "flex",
  flexDirection: "column",
  background: "var(--canvas)",
  color: "var(--text)",
  fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
};

export function DuelSearch({
  lang,
  onReady,
  onCancel,
}: {
  lang: Lang;
  start?: DuelStart;
  onReady: () => void;
  onCancel: () => void;
}) {
  const [matched, setMatched] = useState(false);
  const foe = botOpponent(lang);

  useEffect(() => {
    const toMatched = setTimeout(() => {
      setMatched(true);
      haptic("success");
    }, 1800);
    const toReady = setTimeout(() => onReady(), 2900);
    return () => {
      clearTimeout(toMatched);
      clearTimeout(toReady);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div style={fill}>
      <div className="noscroll" style={{ flex: 1, overflowY: "auto", overflowX: "hidden" }}>
        <div style={{ maxWidth: 640, margin: "0 auto", padding: "58px 16px 40px", textAlign: "center" }}>
          {!matched ? (
            <>
              {/* Qidiruv pulsatsiyasi */}
              <div style={{ position: "relative", width: 132, height: 132, margin: "0 auto" }}>
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    borderRadius: "50%",
                    background: "linear-gradient(135deg,#ec4899,#8b5cf6)",
                    opacity: 0.16,
                    animation: "mpPulse 1.6s infinite",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    inset: 18,
                    borderRadius: "50%",
                    background: "linear-gradient(135deg,#ec4899,#8b5cf6)",
                    display: "grid",
                    placeItems: "center",
                    boxShadow: "0 14px 30px rgba(139,92,246,.42)",
                  }}
                >
                  <Icon name="duel" color="#fff" size={40} />
                </div>
              </div>
              <div style={{ fontSize: 20, fontWeight: 800, marginTop: 26 }}>{t(lang, "duel_searching")}</div>
              <div style={{ fontSize: 13.5, color: "var(--muted)", marginTop: 6 }}>{t(lang, "duel_search_sub")}</div>
            </>
          ) : (
            <>
              {/* Raqib topildi */}
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 800,
                  color: "#8b5cf6",
                  letterSpacing: 0.4,
                  animation: "mpPop .4s ease both",
                }}
              >
                ✨ {t(lang, "duel_matched")}
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 18, marginTop: 22 }}>
                <div style={{ textAlign: "center", animation: "mpRise .4s ease both" }}>
                  <div
                    style={{
                      width: 66,
                      height: 66,
                      borderRadius: "50%",
                      background: "#2AABEE",
                      color: "#fff",
                      display: "grid",
                      placeItems: "center",
                      fontSize: 19,
                      fontWeight: 800,
                      margin: "0 auto",
                      boxShadow: "0 8px 18px rgba(42,171,238,.4)",
                    }}
                  >
                    SIZ
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 700, marginTop: 8 }}>{t(lang, "duel_siz")}</div>
                </div>
                <div style={{ fontSize: 21, fontWeight: 850, color: "var(--faint)" }}>{t(lang, "duel_vs")}</div>
                <div style={{ textAlign: "center", animation: "mpRise .55s ease both" }}>
                  <div
                    style={{
                      width: 66,
                      height: 66,
                      borderRadius: "50%",
                      background: foe.av,
                      color: "#fff",
                      display: "grid",
                      placeItems: "center",
                      fontSize: 19,
                      fontWeight: 800,
                      margin: "0 auto",
                      boxShadow: "0 8px 18px rgba(0,0,0,.2)",
                    }}
                  >
                    {foe.ini}
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 700, marginTop: 8 }}>{foe.name}</div>
                </div>
              </div>
            </>
          )}

          <button
            onClick={onCancel}
            style={{
              marginTop: 30,
              border: "1px solid var(--border)",
              borderRadius: 999,
              background: "var(--surface)",
              color: "var(--muted)",
              fontWeight: 700,
              fontSize: 13.5,
              padding: "10px 28px",
              cursor: "pointer",
            }}
          >
            {t(lang, "duel_cancel")}
          </button>
        </div>
      </div>
    </div>
  );
}
