import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Icon } from "../icons";
import { t } from "../i18n";
import type { Lang } from "../i18n";
import { haptic } from "../telegram";
import { getSocket } from "../socket";
import { finishDuel } from "../api";
import type { DuelStart, DuelResult } from "../types";
import { opponentFromDuel } from "./DuelSearch";

/**
 * Duel play — .dc.html spec `vals_duel_play` / `isDuelPlay` (1529-1573, 4070-4100)
 * 1:1 restyle. Immersive full-screen. Siz-vs-raqib ball sarlavhasi (2 karta +
 * o'rtada qilich ikonka + har tomon 5 pip), raund/taymer, savol + variantlar,
 * raqib javob holati, ikkalasi javob bergach "Keyingi/Yakunlash" tugmasi.
 *
 * ⚠️ FIX-6 idempotentlik AYNAN saqlanadi (faqat ko'rinish qayta bezaldi):
 *   • options disabled={busy || feedback !== null}
 *   • busy `duel_answer_result` handler ichida tozalanadi (timer emas)
 *   • questionId-korrelatsiya guard'i (eskirgan natijani rad etadi)
 *   • 6s watchdog (natija yo'qolsa qayta urinishga ruxsat)
 *   • haptic to'g'ri/xato
 * MENING ballim server tomonда hisoblanadi (r.score); yakuniy natija
 * finishDuel(duelId) → DuelResult (winner server tomonда).
 *
 * INTEGRITY: BOT duel'да raqibning jonli ball/javobi faqat dekorativ
 * simulyatsiya (haqiqiy shaxs yo'q — zararsiz). REAL (vsBot=false) duel'да
 * esa serverdan real-vaqtda raqib holati kelmaydi (har ikki tomon mustaqil
 * o'z sur'atida o'ynaydi) — shu bois soxta javob/ball KO'RSATILMAYDI;
 * raqib nomi HAQIQIY, progress esa halol "—"/bo'sh holatda qoladi, yakuniy
 * (real) natija faqat finishDuel() orqali ochiladi.
 */

const TOTAL = 5;
const WINDOW = 15000; // vizual taymer oynasi (ms) — faqat ko'rinish, avto-submit yo'q

const fill: CSSProperties = {
  position: "fixed",
  inset: 0,
  display: "flex",
  flexDirection: "column",
  background: "var(--canvas)",
  color: "var(--text)",
  fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
};

type PipState = "win" | "lose" | "neutral" | "empty";
type RoundResult = { you: boolean; foe: boolean | null }; // foe=null → real duel'да noma'lum (halol)

function pipColor(st: PipState): string {
  return st === "win" ? "#22c55e" : st === "lose" ? "#ef4444" : st === "neutral" ? "#94a3b8" : "var(--surface-2)";
}

export function DuelPlay({
  lang,
  start,
  onDone,
}: {
  lang: Lang;
  start: DuelStart;
  onDone: (r: DuelResult) => void;
}) {
  const [i, setI] = useState(0);
  const [feedback, setFeedback] = useState<boolean | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [score, setScore] = useState(0);
  const [gain, setGain] = useState<number>(0);
  const [foeAnswered, setFoeAnswered] = useState(false);
  const [foeCorrect, setFoeCorrect] = useState(false);
  const [foeGain, setFoeGain] = useState(0);
  const [foeScore, setFoeScore] = useState(0);
  const [rounds, setRounds] = useState<RoundResult[]>([]);
  const [elapsed, setElapsed] = useState(0);

  const isReal = !start.vsBot; // real raqib — dekorativ simulyatsiya taqiqlanadi
  const foe = opponentFromDuel(start, lang); // real bo'lsa HAQIQIY ism, aks holda halol bot
  const q = start.questions[i];

  const socketRef = useRef(getSocket());
  const qIdRef = useRef<string | undefined>(q?.id);
  qIdRef.current = q?.id; // [FIX-6] joriy savol id — natija korrelatsiyasi uchun
  const scoreRef = useRef(0);
  const feedbackRef = useRef<boolean | null>(null);
  feedbackRef.current = feedback;
  const foeAnsweredRef = useRef(false);
  foeAnsweredRef.current = foeAnswered;
  const foeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const qStartRef = useRef(Date.now());

  // Raqib javobi (BOT'да dekorativ simulyatsiya) — spec `duelFoeAnswer` (3741-3746).
  // Real duel'да chaqirilmaydi (isReal — pastda tekshiriladi), soxta ball ko'rsatilmaydi.
  function foeAnswer() {
    if (isReal || foeAnsweredRef.current) return;
    const correct = Math.random() < 0.62;
    const frac = Math.max(0, Math.min(1, 1 - (Date.now() - qStartRef.current) / WINDOW));
    const g = correct ? +(10 + 5 * frac).toFixed(1) : 0;
    foeAnsweredRef.current = true;
    setFoeAnswered(true);
    setFoeCorrect(correct);
    setFoeGain(g);
    setFoeScore((s) => +(s + g).toFixed(1));
  }

  // [FIX-6] duel_answer_result — server ballи, busy handler ichida tozalanadi.
  useEffect(() => {
    const socket = socketRef.current;
    const onResult = (r: { isCorrect: boolean; score: number; questionId?: string }) => {
      if (r.questionId && qIdRef.current && r.questionId !== qIdRef.current) return; // [FIX-6]
      setBusy(false);
      setFeedback(r.isCorrect);
      const delta = +(r.score - scoreRef.current).toFixed(1);
      scoreRef.current = r.score;
      setScore(r.score);
      setGain(delta);
      haptic(r.isCorrect ? "success" : "error");
    };
    socket.on("duel_answer_result", onResult);
    return () => {
      socket.off("duel_answer_result", onResult);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Har savolда: taymerni tiklash + raqibni tasodifiy vaqtда javob berishga rejalash.
  useEffect(() => {
    qStartRef.current = Date.now();
    setElapsed(0);
    const tick = setInterval(() => {
      if (feedbackRef.current !== null) return;
      setElapsed(Math.min(WINDOW, Date.now() - qStartRef.current));
    }, 100);
    if (!isReal) {
      const foeTime = 1500 + Math.random() * 3000;
      foeTimerRef.current = setTimeout(foeAnswer, foeTime);
    }
    return () => {
      clearInterval(tick);
      if (foeTimerRef.current) clearTimeout(foeTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);

  function pick(optId: string) {
    if (busy || feedback !== null || !q) return;
    setPicked(optId);
    setBusy(true); // [FIX-6] natija kelguncha bloklangan (300ms timer emas)
    socketRef.current.emit("duel_answer", {
      duelId: start.duelId,
      questionId: q.id,
      optionId: optId,
    });
    // Xavfsizlik: natija yo'qolsa 6s dan keyin qayta urinishga ruxsat.
    setTimeout(() => setBusy(false), 6000);
    // Raqib hali javob bermagan bo'lsa — tezroq javob berishга undash (spec 3755). Faqat BOT'да.
    if (!isReal && !foeAnsweredRef.current) {
      if (foeTimerRef.current) clearTimeout(foeTimerRef.current);
      foeTimerRef.current = setTimeout(foeAnswer, 700 + Math.random() * 900);
    }
  }

  async function next() {
    const round: RoundResult = { you: feedback === true, foe: isReal ? null : foeCorrect };
    setRounds((r) => r.concat([round]));
    setFeedback(null);
    setPicked(null);
    setGain(0);
    setFoeAnswered(false);
    foeAnsweredRef.current = false;
    setFoeCorrect(false);
    setFoeGain(0);
    if (i + 1 < TOTAL && i + 1 < start.questions.length) {
      setI(i + 1);
    } else {
      onDone(await finishDuel(start.duelId));
    }
  }

  if (!q) {
    return (
      <div style={fill}>
        <div style={{ margin: "auto", textAlign: "center", padding: 24 }}>
          <p style={{ opacity: 0.6 }}>{t(lang, "no_question")}</p>
        </div>
      </div>
    );
  }

  const answered = feedback !== null;
  // Real duel'да raqib holati noma'lum — foydalanuvchi o'z sur'atida davom etadi.
  const bothDone = isReal ? answered : answered && foeAnswered;
  const frac = Math.max(0, Math.min(1, 1 - elapsed / WINDOW));
  const tcol = frac > 0.5 ? "#22c55e" : frac > 0.25 ? "#f59e0b" : "#ef4444";

  // Pip qatorlari (5 raund) — spec 4080-4085. Real duel'да raqib pip'lari halol "empty" (noma'lum).
  const youPips: PipState[] = [];
  const foePips: PipState[] = [];
  for (let r = 0; r < TOTAL; r++) {
    if (r < rounds.length) {
      youPips.push(rounds[r].you ? "win" : "lose");
      foePips.push(rounds[r].foe === null ? "empty" : rounds[r].foe ? "win" : "lose");
    } else if (r === i) {
      youPips.push(answered ? (feedback ? "win" : "lose") : "empty");
      foePips.push(!isReal && foeAnswered ? (answered ? (foeCorrect ? "win" : "lose") : "neutral") : "empty");
    } else {
      youPips.push("empty");
      foePips.push("empty");
    }
  }

  const renderPips = (pips: PipState[], align: "flex-start" | "flex-end") => (
    <div style={{ display: "flex", gap: 4, marginTop: 9, alignItems: "center", justifyContent: align }}>
      {pips.map((st, idx) => {
        const cur = idx === i;
        const size = cur ? 11 : 8;
        return (
          <span
            key={idx}
            style={{
              width: size,
              height: size,
              flex: "none",
              borderRadius: 999,
              background: pipColor(st),
              ...(cur && st === "empty"
                ? { boxShadow: `0 0 0 2px rgba(139,92,246,.55)`, animation: "mpPulse 1.2s infinite" }
                : {}),
            }}
          />
        );
      })}
    </div>
  );

  // Real duel'да raqibning shu lahzadagi holati noma'lum — soxta "javob berdi/kutmoqda" ko'rsatilmaydi.
  let foeStatus = "";
  let foeStatusShow = false;
  if (!isReal && !answered && foeAnswered) {
    foeStatus = `✓ ${foe.name.split(" ")[0]} ${t(lang, "duel_answered")}`;
    foeStatusShow = true;
  } else if (!isReal && answered && !foeAnswered) {
    foeStatus = `⏳ ${t(lang, "duel_foe_answering")}`;
    foeStatusShow = true;
  }

  return (
    <div style={fill}>
      <div className="noscroll" style={{ flex: 1, overflowY: "auto", overflowX: "hidden" }}>
        <div style={{ maxWidth: 640, margin: "0 auto", padding: "10px 16px 40px" }}>
          {/* Siz vs Raqib sarlavhasi */}
          <div style={{ display: "flex", alignItems: "stretch", gap: 9, marginBottom: 12 }}>
            {/* Siz */}
            <div
              style={{
                flex: 1,
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: 14,
                padding: "11px 10px",
                boxShadow: "var(--shadow)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div
                  style={{
                    width: 30,
                    height: 30,
                    flex: "none",
                    borderRadius: "50%",
                    background: "#2AABEE",
                    color: "#fff",
                    display: "grid",
                    placeItems: "center",
                    fontSize: 11,
                    fontWeight: 800,
                  }}
                >
                  SIZ
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 10.5, color: "var(--muted)" }}>{t(lang, "duel_siz")}</div>
                  <div style={{ fontSize: 19, fontWeight: 850, color: "var(--brand)", lineHeight: 1 }}>{score}</div>
                </div>
                {answered && gain > 0 && (
                  <span style={{ fontSize: 12, fontWeight: 800, color: "#22c55e", animation: "mpPop .4s ease both" }}>
                    +{gain.toFixed(1)}
                  </span>
                )}
              </div>
              {renderPips(youPips, "flex-start")}
            </div>

            {/* Qilich */}
            <div style={{ display: "grid", placeItems: "center" }}>
              <Icon name="duel" color="var(--muted)" size={16} />
            </div>

            {/* Raqib */}
            <div
              style={{
                flex: 1,
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: 14,
                padding: "11px 10px",
                boxShadow: "var(--shadow)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {bothDone && foeGain > 0 && (
                  <span style={{ fontSize: 12, fontWeight: 800, color: "#22c55e", animation: "mpPop .4s ease both" }}>
                    +{foeGain.toFixed(1)}
                  </span>
                )}
                <div style={{ flex: 1, minWidth: 0, textAlign: "right" }}>
                  <div
                    style={{
                      fontSize: 10.5,
                      color: "var(--muted)",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {foe.name}
                  </div>
                  <div style={{ fontSize: 19, fontWeight: 850, color: "#8b5cf6", lineHeight: 1 }}>
                    {isReal ? "—" : foeScore.toFixed(1)}
                  </div>
                </div>
                <div
                  style={{
                    width: 30,
                    height: 30,
                    flex: "none",
                    borderRadius: "50%",
                    background: foe.av,
                    color: "#fff",
                    display: "grid",
                    placeItems: "center",
                    fontSize: 11,
                    fontWeight: 800,
                  }}
                >
                  {foe.ini}
                </div>
              </div>
              {renderPips(foePips, "flex-end")}
            </div>
          </div>

          {/* Raund + taymer */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 9 }}>
            <span style={{ fontSize: 12, color: "var(--muted)", fontWeight: 700 }}>
              {t(lang, "duel_round")} {i + 1}/{TOTAL}
            </span>
            {!answered && (
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 800,
                  color: tcol,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 3,
                }}
              >
                <Icon name="clock" color={tcol} size={12} />
                {(frac * (WINDOW / 1000)).toFixed(1)}s
              </span>
            )}
          </div>
          {!answered && (
            <div
              style={{
                height: 5,
                borderRadius: 999,
                background: "var(--surface-2)",
                overflow: "hidden",
                marginBottom: 14,
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${Math.round(frac * 100)}%`,
                  background: tcol,
                  borderRadius: 999,
                  transition: "width .12s linear",
                }}
              />
            </div>
          )}

          {/* Savol */}
          <div style={{ fontSize: 17, fontWeight: 750, lineHeight: 1.35, marginBottom: 14 }}>{q.content}</div>

          {/* Variantlar */}
          {q.options.map((o) => {
            let bg = "var(--surface)";
            let bd = "var(--border)";
            let cl = "var(--text)";
            let op = 1;
            let mark = "";
            if (answered) {
              if (feedback === true && o.id === picked) {
                bg = "var(--correct-bg)";
                bd = "var(--green)";
                cl = "var(--green-d)";
                mark = "✓";
              } else if (feedback === false && o.id === picked) {
                bg = "var(--wrong-bg)";
                bd = "var(--live)";
                cl = "var(--live)";
                mark = "✗";
              } else {
                op = 0.55;
              }
            }
            return (
              <button
                key={o.id}
                onClick={() => pick(o.id)}
                disabled={busy || feedback !== null}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  justifyContent: "space-between",
                  background: bg,
                  border: `1.5px solid ${bd}`,
                  color: cl,
                  opacity: op,
                  borderRadius: 13,
                  padding: 13,
                  marginBottom: 8,
                  cursor: answered ? "default" : "pointer",
                  boxShadow: "var(--shadow)",
                  textAlign: "left",
                  fontSize: 14,
                }}
              >
                <span style={{ flex: 1 }}>{o.text}</span>
                <span style={{ fontWeight: 800 }}>{mark}</span>
              </button>
            );
          })}

          {/* Raqib holati */}
          {foeStatusShow && (
            <div style={{ textAlign: "center", fontSize: 12.5, color: "var(--muted)", marginTop: 6 }}>{foeStatus}</div>
          )}

          {/* Keyingi / Yakunlash */}
          {bothDone && (
            <button
              onClick={() => void next()}
              style={{
                width: "100%",
                marginTop: 10,
                border: "none",
                borderRadius: 13,
                background: "linear-gradient(120deg,#ec4899,#8b5cf6)",
                color: "#fff",
                fontWeight: 800,
                fontSize: 15,
                padding: 14,
                cursor: "pointer",
                boxShadow: "0 8px 20px rgba(139,92,246,.32)",
              }}
            >
              {i + 1 < TOTAL && i + 1 < start.questions.length ? t(lang, "next") : t(lang, "finish")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
