import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Icon } from "../icons";
import { t } from "../i18n";
import type { Lang } from "../i18n";
import { haptic } from "../telegram";
import type { DuelStart } from "../types";

/**
 * Duel — raqib qidirish ekrani — .dc.html spec `vals_duel_search` / `isDuelSearch`
 * (1497-1527) 1:1 restyle. Immersive full-screen.
 *
 * Oqim: `searching` (mpPulse pulsatsiya + duel ikonka) → qisqa timer'дан keyin
 * `matched` (raqib reveal: avatar, nom, region, mpRise) → yana qisqa pauza →
 * `onReady()` (App duel-play'ga o'tadi). Backend startDuel darhol qaytadi (vsBot);
 * bu bosqich faqat spec animatsiyasi uchun (1.8s qidiruv + 1.1s reveal).
 *
 * Raqib `pickFoe(start.duelId)` bilan deterministik tanlanadi — shu tufayli
 * search → play → result davomida bir xil raqib ko'rinadi (server ball/natija
 * esa haqiqiy: DuelPlay socket + finishDuel).
 */

export interface DuelFoe {
  name: string;
  ini: string;
  av: string;
  region: string;
}

/** Dekorativ raqiblar ro'yxati — spec `this.duelFoes` (3088) 1:1. */
export const DUEL_FOES: DuelFoe[] = [
  { name: "Dilnoza Nazarova", ini: "DN", av: "#8b5cf6", region: "Toshkent" },
  { name: "Akmal Rustamov", ini: "AR", av: "#ef4444", region: "Samarqand" },
  { name: "Gulnora Karimova", ini: "GK", av: "#f59e0b", region: "Farg‘ona" },
  { name: "Javlon To‘rayev", ini: "JT", av: "#14b8a6", region: "Andijon" },
  { name: "Sardor Aliyev", ini: "SA", av: "#6366f1", region: "Buxoro" },
  { name: "Malika Yusupova", ini: "MY", av: "#ec4899", region: "Namangan" },
];

/** duelId'дан deterministik raqib tanlash — ekranlararo bir xil raqibni kafolatlaydi. */
export function pickFoe(seed: string): DuelFoe {
  let h = 0;
  for (let k = 0; k < seed.length; k++) h = (h * 31 + seed.charCodeAt(k)) >>> 0;
  return DUEL_FOES[h % DUEL_FOES.length];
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
  start,
  onReady,
  onCancel,
}: {
  lang: Lang;
  start: DuelStart;
  onReady: () => void;
  onCancel: () => void;
}) {
  const [matched, setMatched] = useState(false);
  const foe = useRef<DuelFoe>(pickFoe(start.duelId)).current;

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
                  <div style={{ fontSize: 10.5, color: "var(--faint)" }}>{foe.region}</div>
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
