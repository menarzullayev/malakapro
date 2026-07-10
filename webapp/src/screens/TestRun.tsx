import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Icon } from "../icons";
import { t } from "../i18n";
import type { Lang } from "../i18n";
import { mm, softColor } from "../theme";
import { haptic, setClosingConfirmation } from "../telegram";
import { submitAnswer, finishAttempt } from "../api";
import type { AttemptStart, FinishResult, Option } from "../types";

/**
 * Test runner (exam) — .dc.html spec `isRun` (553-584 + footer 2384-2413) 1:1.
 * ABCD lettered options, immediate reveal (server-scored submitAnswer),
 * progress bar (#2AABEE→#6366f1), timer (mm(), mpFlame < 60s), question nav grid,
 * prev/next/finish + finish-confirm modal, feedback banner (mpRise) + haptic.
 *
 * Drop-in almashtiruv: App.tsx eski inline `TestRunner` bilan bir xil props.
 * Server-side halollik: is_correct faqat submitAnswer javobidan olinadi —
 * mijoz to'g'ri javobni oldindan bilmaydi (shu bois xato tanlovda faqat
 * tanlangan variant qizil bo'yaladi, to'g'ri variant oshkor qilinmaydi).
 */

interface Answer {
  picked: string;
  ok: boolean;
  /** [T10] mashq rejimida server qaytargan izoh */
  expl?: string | null;
}

const LETTERS = "ABCDEFGH";

function sortedOptions(opts: Option[]): Option[] {
  return [...opts].sort((a, b) => a.order - b.order);
}

export function TestRun({
  lang,
  attempt,
  onDone,
}: {
  lang: Lang;
  attempt: AttemptStart;
  onDone: (r: FinishResult) => void;
}) {
  const questions = attempt.questions;
  const total = questions.length;
  // [T2] Resume: oldin berilgan javoblar tiklanadi, kursor birinchi javobsiz savolda
  const initialAnswers = useMemo(() => {
    const arr: (Answer | undefined)[] = new Array(total).fill(undefined);
    for (const a of attempt.answers ?? []) {
      const idx = questions.findIndex((qq) => qq.id === a.questionId);
      if (idx >= 0) arr[idx] = { picked: a.optionId, ok: a.isCorrect };
    }
    return arr;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt.attemptId]);
  const [i, setI] = useState(() => {
    const first = initialAnswers.findIndex((a) => a == null);
    return first >= 0 ? first : 0;
  });
  const [answers, setAnswers] = useState<(Answer | undefined)[]>(initialAnswers);
  const [busy, setBusy] = useState(false);
  const [finishModal, setFinishModal] = useState(false);
  const [finishing, setFinishing] = useState(false);
  // [T5] Tarmoq xatosi banneri: "submit" — javob ketmadi, "finish" — yakunlab bo'lmadi
  const [netErr, setNetErr] = useState<null | "submit" | "finish">(null);
  // [T3] Taymer server deadline'idan hisoblanadi (dekrement emas — background'da
  // setTimeout throttle drift bermasin). serverNow bilan client soati korreksiyalanadi.
  const deadlineMs = useMemo(() => {
    if (attempt.deadlineAt) return Date.parse(attempt.deadlineAt);
    return attempt.timeLimit > 0 ? Date.parse(attempt.startedAt) + attempt.timeLimit * 60_000 : null;
  }, [attempt]);
  const skewRef = useRef(attempt.serverNow ? Date.parse(attempt.serverNow) - Date.now() : 0);
  const remaining = () =>
    deadlineMs == null ? 0 : Math.max(0, Math.floor((deadlineMs - (Date.now() + skewRef.current)) / 1000));
  const hasTimer = deadlineMs != null;
  const [timeLeft, setTimeLeft] = useState(hasTimer ? remaining() : 0);

  const q = questions[i];
  const options = useMemo(() => (q ? sortedOptions(q.options) : []), [q]);
  const rec = answers[i];
  const revealed = !!rec;
  const isLast = i + 1 >= total;
  const answeredCount = answers.filter((a) => a != null).length;

  const finishRef = useRef(onDone);
  finishRef.current = onDone;

  // [T4] Aktiv urinish paytida: yopishdan oldin tasdiq + Telegram Back → finish modal
  useEffect(() => {
    setClosingConfirmation(true);
    const onBack = () => {
      haptic("light");
      setFinishModal((open) => !open);
    };
    window.addEventListener("mp:test-back", onBack);
    return () => {
      setClosingConfirmation(false);
      window.removeEventListener("mp:test-back", onBack);
    };
  }, []);

  // [T3] Countdown — har soniya va visibility qaytganda deadline'dan QAYTA hisoblanadi;
  // 0 ga yetganda avto-yakunlash.
  useEffect(() => {
    if (!hasTimer) return;
    if (timeLeft <= 0) {
      void doFinish();
      return;
    }
    const id = setInterval(() => setTimeLeft(remaining()), 1000);
    const onVisible = () => {
      if (document.visibilityState === "visible") setTimeLeft(remaining());
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft <= 0, hasTimer]);

  async function pick(optId: string) {
    if (busy || revealed) return;
    setBusy(true);
    setNetErr(null);
    try {
      const res = await submitAnswer(attempt.attemptId, q.id, optId, lang);
      // [T1] Server deadline'i o'tgan — javob qabul qilinmadi, natijaga o'tamiz
      if (res.expired) {
        void doFinish();
        return;
      }
      setAnswers((prev) => {
        const next = [...prev];
        next[i] = { picked: optId, ok: res.isCorrect, expl: res.explanation ?? null };
        return next;
      });
      haptic(res.isCorrect ? "success" : "error");
    } catch {
      // [T5] Javob YOZILMADI — foydalanuvchi qayta bosishi mumkin (holat o'zgarmadi)
      setNetErr("submit");
      haptic("warning");
    } finally {
      setBusy(false);
    }
  }

  async function doFinish() {
    if (finishing) return;
    setFinishing(true);
    setNetErr(null);
    try {
      const r = await finishAttempt(attempt.attemptId);
      setFinishModal(false);
      finishRef.current(r);
    } catch {
      // [T5] Yakunlab bo'lmadi — urinish serverda ochiq qoladi, retry taklif qilamiz
      setNetErr("finish");
      haptic("warning");
    } finally {
      setFinishing(false);
    }
  }

  function onPrimary() {
    if (isLast) setFinishModal(true);
    else setI((n) => Math.min(total - 1, n + 1));
  }

  const low = hasTimer && timeLeft < 60;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        background: "var(--canvas)",
        color: "var(--text)",
        fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      <div className="noscroll" style={{ flex: 1, overflowY: "auto", overflowX: "hidden" }}>
        <div style={{ maxWidth: 640, margin: "0 auto", padding: "10px 16px 160px" }}>
          {/* Sarlavha + taymer */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              margin: "4px 0 8px",
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 800,
                  color: "var(--text)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {attempt.title}
              </div>
              <div style={{ fontSize: 11.5, color: "var(--muted)", fontWeight: 600, marginTop: 1 }}>
                {i + 1} / {total} {t(lang, "savol")}
              </div>
            </div>
            {hasTimer && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                  fontSize: 12.5,
                  fontWeight: 800,
                  padding: "5px 11px",
                  borderRadius: 999,
                  background: low ? "var(--wrong-bg)" : "var(--surface-2)",
                  color: low ? "var(--live)" : "var(--muted)",
                  animation: low ? "mpFlame 1s infinite" : undefined,
                }}
              >
                <Icon name="clock" color={low ? "var(--live)" : "var(--muted)"} size={13} />
                {mm(timeLeft)}
              </div>
            )}
          </div>

          {/* Progress bar */}
          <div
            style={{
              height: 8,
              borderRadius: 999,
              background: "var(--surface-2)",
              overflow: "hidden",
              marginBottom: 18,
            }}
          >
            <div
              style={{
                height: "100%",
                // [T24] Progress = javob berilganlar (pozitsiya emas — 10-savolga sakrash "to'ldi" degani emas)
                width: `${total > 0 ? Math.round((answeredCount / total) * 100) : 0}%`,
                borderRadius: 999,
                background: "linear-gradient(90deg,#2AABEE,#6366f1)",
                transition: "width .3s ease",
              }}
            />
          </div>

          {/* Savol */}
          <div
            key={i}
            style={{ fontSize: 19, fontWeight: 750, lineHeight: 1.4, marginBottom: 18, animation: "mpRise .3s ease both" }}
          >
            {q?.content}
          </div>

          {/* Variantlar */}
          {options.map((o, idx) => {
            const picked = rec?.picked === o.id;
            let bg = "var(--surface)";
            let bd = "var(--border)";
            let cl = "var(--text)";
            let op = 1;
            let lb = "var(--surface-2)";
            let lc = "var(--muted)";
            let mark = "";
            if (revealed) {
              if (picked) {
                if (rec!.ok) {
                  bg = "var(--correct-bg)";
                  bd = "var(--green)";
                  cl = "var(--green-d)";
                  lb = "var(--green)";
                  lc = "#fff";
                  mark = "✓";
                } else {
                  bg = "var(--wrong-bg)";
                  bd = "var(--live)";
                  cl = "var(--live)";
                  lb = "var(--live)";
                  lc = "#fff";
                  mark = "✗";
                }
              } else {
                op = 0.5;
              }
            } else if (picked) {
              bg = softColor("#2AABEE", 0.1);
              bd = "var(--brand)";
              lb = "var(--brand)";
              lc = "#fff";
            }
            const style: CSSProperties = {
              width: "100%",
              display: "flex",
              alignItems: "center",
              gap: 11,
              background: bg,
              border: `1.5px solid ${bd}`,
              color: cl,
              opacity: op,
              borderRadius: 14,
              padding: 13,
              marginBottom: 9,
              cursor: revealed ? "default" : "pointer",
              boxShadow: "var(--shadow)",
              transition: "all .15s ease",
            };
            return (
              <button key={o.id} onClick={() => pick(o.id)} disabled={busy || revealed} style={style}>
                <span
                  style={{
                    width: 26,
                    height: 26,
                    flex: "none",
                    borderRadius: 8,
                    background: lb,
                    color: lc,
                    display: "grid",
                    placeItems: "center",
                    fontWeight: 800,
                    fontSize: 13,
                  }}
                >
                  {LETTERS[idx] ?? idx + 1}
                </span>
                <span style={{ flex: 1, textAlign: "left", fontSize: 14.5, lineHeight: 1.4 }}>{o.text}</span>
                <span style={{ fontSize: 17, flex: "none", fontWeight: 800 }}>{mark}</span>
              </button>
            );
          })}

          {/* [T5] Tarmoq xatosi banneri — javob yo'qolgani halol aytiladi */}
          {netErr && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                marginTop: 6,
                padding: 12,
                borderRadius: 14,
                background: "var(--wrong-bg)",
                color: "var(--live)",
                animation: "mpRise .25s ease both",
              }}
            >
              <Icon name="xCircle" color="#ef4444" size={20} />
              <div style={{ flex: 1, fontSize: 12.5, fontWeight: 700, lineHeight: 1.4 }}>
                {t(lang, netErr === "submit" ? "run_submit_err" : "run_finish_err")}
              </div>
              {netErr === "finish" && (
                <button
                  onClick={() => void doFinish()}
                  disabled={finishing}
                  style={{
                    flex: "none",
                    border: "none",
                    borderRadius: 10,
                    background: "var(--live)",
                    color: "#fff",
                    fontWeight: 800,
                    fontSize: 12,
                    padding: "8px 12px",
                    cursor: "pointer",
                  }}
                >
                  {t(lang, "err_retry")}
                </button>
              )}
            </div>
          )}

          {/* Fikr-mulohaza banneri */}
          {revealed && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 11,
                marginTop: 6,
                padding: 13,
                borderRadius: 14,
                background: rec!.ok ? "var(--correct-bg)" : "var(--wrong-bg)",
                color: rec!.ok ? "var(--green-d)" : "var(--live)",
                animation: "mpRise .25s ease both",
              }}
            >
              <Icon name={rec!.ok ? "checkCircle" : "xCircle"} color={rec!.ok ? "#16a34a" : "#ef4444"} size={22} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 800, fontSize: 14.5 }}>{rec!.ok ? t(lang, "correct") : t(lang, "wrong")}</div>
              </div>
            </div>
          )}

          {/* [T10] Izoh — mashq rejimida server darhol qaytaradi (bo'lsa) */}
          {revealed && rec!.expl && (
            <div
              style={{
                marginTop: 8,
                padding: 13,
                borderRadius: 14,
                background: "var(--surface-2)",
                border: "1px solid var(--border)",
                animation: "mpRise .3s ease both",
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 800, color: "var(--brand)", textTransform: "uppercase", letterSpacing: ".04em" }}>
                💡 {t(lang, "expl_hdr")}
              </div>
              <div style={{ fontSize: 13, color: "var(--text)", lineHeight: 1.55, marginTop: 6 }}>{rec!.expl}</div>
            </div>
          )}
        </div>
      </div>

      {/* Pastki panel: savol navigatsiyasi + prev/next/finish */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 5,
          background: "linear-gradient(to top,var(--surface) 72%,transparent)",
          padding: "8px 16px calc(10px + env(safe-area-inset-bottom))",
        }}
      >
        <div style={{ maxWidth: 640, margin: "0 auto" }}>
          <div className="noscroll" style={{ display: "flex", gap: 7, overflowX: "auto", padding: "4px 0 11px" }}>
            {questions.map((_, n) => {
              const a = answers[n];
              const cur = n === i;
              let bg = "var(--surface-2)";
              let c = "var(--muted)";
              let bd = "transparent";
              if (a) {
                bg = a.ok ? "var(--green)" : "var(--live)";
                c = "#fff";
              }
              if (cur) {
                bd = "var(--brand)";
                if (!a) {
                  bg = "var(--surface)";
                  c = "var(--brand)";
                }
              }
              return (
                <button
                  key={n}
                  onClick={() => setI(n)}
                  style={{
                    flex: "none",
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    background: bg,
                    color: c,
                    border: `2px solid ${bd}`,
                    fontWeight: 800,
                    fontSize: 13,
                    cursor: "pointer",
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  {n + 1}
                </button>
              );
            })}
          </div>
          <div style={{ display: "flex", gap: 9 }}>
            {i > 0 && (
              <button
                onClick={() => setI((n) => Math.max(0, n - 1))}
                style={{
                  flex: "none",
                  minWidth: 108,
                  border: "1.5px solid var(--border)",
                  borderRadius: 14,
                  background: "var(--surface)",
                  color: "var(--text)",
                  fontWeight: 700,
                  fontSize: 14.5,
                  padding: 14,
                  cursor: "pointer",
                }}
              >
                {t(lang, "prev_q")}
              </button>
            )}
            <button
              onClick={onPrimary}
              style={{
                flex: 1,
                border: "none",
                borderRadius: 14,
                background: isLast ? "#10b981" : "var(--brand)",
                color: "#fff",
                fontWeight: 800,
                fontSize: 15,
                padding: 14,
                cursor: "pointer",
                boxShadow: "0 8px 22px rgba(42,171,238,.26)",
              }}
            >
              {isLast ? t(lang, "do_finish") : t(lang, "next_q")}
            </button>
          </div>
        </div>
      </div>

      {/* Yakunlash tasdig'i modali */}
      {finishModal && (
        <div
          onClick={() => setFinishModal(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 20,
            background: "rgba(0,0,0,.5)",
            display: "grid",
            placeItems: "center",
            padding: 24,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: 340,
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: 22,
              padding: 22,
              boxShadow: "0 24px 60px rgba(0,0,0,.35)",
              animation: "mpPop .3s ease both",
            }}
          >
            <div style={{ fontSize: 19, fontWeight: 850, color: "var(--text)", textAlign: "center" }}>
              {t(lang, "fin_title")}
            </div>
            <div style={{ fontSize: 13, color: "var(--muted)", textAlign: "center", marginTop: 5 }}>
              {t(lang, "fin_sub")}
            </div>
            <div style={{ display: "flex", gap: 11, margin: "18px 0 4px" }}>
              <div style={{ flex: 1, textAlign: "center", background: "var(--surface-2)", borderRadius: 14, padding: 13 }}>
                <div style={{ fontSize: 24, fontWeight: 850, color: "var(--green)", lineHeight: 1 }}>{answeredCount}</div>
                <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 4 }}>{t(lang, "fin_answered")}</div>
              </div>
              <div style={{ flex: 1, textAlign: "center", background: "var(--surface-2)", borderRadius: 14, padding: 13 }}>
                <div style={{ fontSize: 24, fontWeight: 850, color: "var(--live)", lineHeight: 1 }}>
                  {total - answeredCount}
                </div>
                <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 4 }}>{t(lang, "fin_unanswered")}</div>
              </div>
            </div>
            {/* [T22] Javobsiz savolga bir tap'da sakrash */}
            {total - answeredCount > 0 && (
              <button
                onClick={() => {
                  const idx = answers.findIndex((a) => a == null);
                  if (idx >= 0) {
                    setI(idx);
                    setFinishModal(false);
                    haptic("light");
                  }
                }}
                style={{
                  width: "100%",
                  marginTop: 12,
                  border: "1.5px dashed var(--border)",
                  borderRadius: 12,
                  background: "transparent",
                  color: "var(--brand)",
                  fontWeight: 800,
                  fontSize: 13,
                  padding: 11,
                  cursor: "pointer",
                }}
              >
                → {t(lang, "fin_jump")}
              </button>
            )}
            {netErr === "finish" && (
              <div style={{ marginTop: 12, fontSize: 12, fontWeight: 700, color: "var(--live)", textAlign: "center" }}>
                {t(lang, "run_finish_err")}
              </div>
            )}
            <button
              onClick={() => void doFinish()}
              disabled={finishing}
              style={{
                width: "100%",
                marginTop: 14,
                border: "none",
                borderRadius: 14,
                background: "var(--brand)",
                color: "#fff",
                fontWeight: 800,
                fontSize: 15,
                padding: 14,
                cursor: "pointer",
                opacity: finishing ? 0.7 : 1,
              }}
            >
              {t(lang, "fin_do")}
            </button>
            <button
              onClick={() => setFinishModal(false)}
              style={{
                width: "100%",
                marginTop: 9,
                border: "none",
                borderRadius: 14,
                background: "var(--surface-2)",
                color: "var(--text)",
                fontWeight: 700,
                fontSize: 14,
                padding: 13,
                cursor: "pointer",
              }}
            >
              {t(lang, "fin_cancel")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
