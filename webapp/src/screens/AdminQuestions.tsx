import { useState } from "react";
import { Icon } from "../icons";
import { t, type Lang } from "../i18n";
import { softColor } from "../theme";
import { getDraftQuestions, setDraftQuestions, type DraftQuestion } from "./adminDraft";

/**
 * Admin — savol quruvchi. Vizual builder: savol matni, variantlar (2..6),
 * to'g'ri javobni belgilash, qo'shish/o'chirish, izoh.
 * Savollar adminDraft store orqali AdminForm bilan bo'lishiladi va TEST bilan birga
 * REAL saqlanadi (POST /admin/tests `questions`). "Tayyor" → qoralamani saqlab formaga
 * qaytaradi (ma'lumot yo'qolmaydi). Alohida savol CRUD endpoint'i yo'q — shu bois
 * savollar faqat test yaratish paytida saqlanadi (halol cheklov).
 */

type Q = DraftQuestion;

const LETTERS = "ABCDEF";

export function AdminQuestions({ lang, onDone }: { lang: Lang; onDone: () => void }) {
  const [qs, setQs] = useState<Q[]>(() => getDraftQuestions().map((q) => ({ ...q, opts: [...q.opts] })));
  const [open, setOpen] = useState<number | null>(null);

  function done() {
    setDraftQuestions(qs);
    onDone();
  }

  const mut = (fn: (list: Q[]) => Q[]) => setQs((p) => fn(p.map((q) => ({ ...q, opts: [...q.opts] }))));

  function addQuestion() {
    setQs((p) => [...p, { text: "", opts: ["", ""], correct: 0, exp: "" }]);
    setOpen(qs.length);
  }
  const setField = (i: number, k: "text" | "exp", v: string) => mut((l) => (l[i] = { ...l[i], [k]: v }, l));
  const setCorrect = (i: number, oi: number) => mut((l) => (l[i] = { ...l[i], correct: oi }, l));
  const setOpt = (i: number, oi: number, v: string) => mut((l) => (l[i].opts[oi] = v, l));
  const addOpt = (i: number) => mut((l) => (l[i].opts.length < 6 && l[i].opts.push(""), l));
  const delOpt = (i: number, oi: number) =>
    mut((l) => {
      if (l[i].opts.length > 2) {
        l[i].opts.splice(oi, 1);
        if (l[i].correct >= l[i].opts.length) l[i].correct = l[i].opts.length - 1;
      }
      return l;
    });
  const delQuestion = (i: number) => {
    mut((l) => (l.splice(i, 1), l));
    setOpen(null);
  };

  return (
    <div style={{ maxWidth: 560, margin: "0 auto", padding: "8px 16px 96px" }}>
      <div style={{ marginBottom: 13 }}>
        <div style={{ fontSize: 16, fontWeight: 850, color: "var(--text)" }}>{t(lang, "admin_q_title")}</div>
        <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 2 }}>
          {qs.length} {t(lang, "admin_q_count")}
        </div>
      </div>

      {/* info: savollar test bilan birga saqlanadi (alohida endpoint yo'q) */}
      <div style={{ display: "flex", alignItems: "flex-start", gap: 9, background: softColor("#2AABEE", 0.1), border: `1px solid ${softColor("#2AABEE", 0.28)}`, borderRadius: 13, padding: "12px 13px", marginBottom: 14 }}>
        <Icon name="checkCircle" color="#2AABEE" size={17} />
        <span style={{ fontSize: 12, color: "var(--text)", lineHeight: 1.4 }}>{t(lang, "admin_q_saved_with_test")}</span>
      </div>

      {qs.length === 0 && (
        <div style={{ textAlign: "center", padding: "34px 20px", color: "var(--faint)", fontSize: 13, lineHeight: 1.5 }}>{t(lang, "admin_q_empty")}</div>
      )}

      {qs.map((q, i) => {
        const isOpen = open === i;
        const preview = q.text.trim() || t(lang, "admin_q_placeholder");
        return (
          <div key={i} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 15, marginBottom: 10, boxShadow: "var(--shadow)", overflow: "hidden" }}>
            <button
              onClick={() => setOpen(isOpen ? null : i)}
              style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: 13, border: "none", background: "none", cursor: "pointer", textAlign: "left", fontFamily: "inherit" }}
            >
              <span style={{ width: 26, height: 26, flex: "none", borderRadius: 8, background: "var(--surface-2)", display: "grid", placeItems: "center", fontSize: 12, fontWeight: 800, color: "var(--muted)" }}>{i + 1}</span>
              <span style={{ flex: 1, minWidth: 0, fontSize: 13, fontWeight: 650, color: "var(--text)", lineHeight: 1.35, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{preview}</span>
              <span style={{ transform: isOpen ? "rotate(180deg)" : "none", transition: ".2s", display: "inline-flex" }}>
                <Icon name="arrowDown" color="var(--faint)" size={18} />
              </span>
            </button>
            {isOpen && (
              <div style={{ padding: "0 13px 14px" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", margin: "2px 0 6px" }}>{t(lang, "admin_q_text_label")}</div>
                <input value={q.text} onChange={(e) => setField(i, "text", e.target.value)} placeholder={t(lang, "admin_q_text_ph")} style={{ width: "100%", border: "1px solid var(--border)", borderRadius: 10, padding: "12px 11px", fontSize: 13, background: "var(--surface-2)", color: "var(--text)", outline: "none", fontFamily: "inherit", lineHeight: 1.4 }} />

                <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", margin: "12px 0 4px" }}>{t(lang, "admin_q_correct_hint")}</div>
                {q.opts.map((o, oi) => {
                  const correct = oi === q.correct;
                  return (
                    <div key={oi} style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 7 }}>
                      <button
                        onClick={() => setCorrect(i, oi)}
                        style={{ flex: "none", width: 26, height: 26, borderRadius: 8, display: "grid", placeItems: "center", cursor: "pointer", border: `2px solid ${correct ? "#16a34a" : "var(--border)"}`, background: correct ? "#16a34a" : "transparent", color: "#fff", fontWeight: 800, fontSize: 12 }}
                      >
                        {LETTERS[oi]}
                      </button>
                      <input
                        value={o}
                        onChange={(e) => setOpt(i, oi, e.target.value)}
                        placeholder={t(lang, "admin_q_opt_ph")}
                        style={{ flex: 1, minWidth: 0, border: `1px solid ${correct ? softColor("#16a34a", 0.5) : "var(--border)"}`, borderRadius: 9, padding: "9px 10px", fontSize: 13, background: "var(--surface-2)", color: "var(--text)", outline: "none", fontFamily: "inherit" }}
                      />
                      {q.opts.length > 2 && (
                        <button onClick={() => delOpt(i, oi)} style={{ width: 30, height: 30, flex: "none", border: "1px solid var(--border)", borderRadius: 8, background: "var(--surface)", display: "grid", placeItems: "center", cursor: "pointer" }}>
                          <Icon name="ban" color="var(--faint)" size={14} />
                        </button>
                      )}
                    </div>
                  );
                })}
                {q.opts.length < 6 && (
                  <button onClick={() => addOpt(i)} style={{ marginTop: 9, display: "inline-flex", alignItems: "center", gap: 6, border: "1px dashed var(--border)", borderRadius: 9, background: "none", color: "var(--muted)", fontSize: 12, fontWeight: 700, padding: "8px 12px", cursor: "pointer", fontFamily: "inherit" }}>
                    <Icon name="plus" color="var(--muted)" size={14} />
                    {t(lang, "admin_q_add_opt")}
                  </button>
                )}

                <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", margin: "14px 0 6px" }}>{t(lang, "admin_q_exp_label")}</div>
                <input value={q.exp} onChange={(e) => setField(i, "exp", e.target.value)} placeholder={t(lang, "admin_q_exp_ph")} style={{ width: "100%", border: "1px solid var(--border)", borderRadius: 10, padding: 11, fontSize: 12.5, background: "var(--surface-2)", color: "var(--text)", outline: "none", fontFamily: "inherit", lineHeight: 1.4 }} />

                <button onClick={() => delQuestion(i)} style={{ marginTop: 12, width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 7, border: "none", borderRadius: 10, background: "var(--wrong-bg)", color: "#ef4444", fontWeight: 750, fontSize: 12.5, padding: 10, cursor: "pointer", fontFamily: "inherit" }}>
                  <Icon name="trash" color="#ef4444" size={15} />
                  {t(lang, "admin_q_delete")}
                </button>
              </div>
            )}
          </div>
        );
      })}

      <button onClick={addQuestion} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, border: "1px dashed var(--brand)", borderRadius: 13, background: "var(--surface)", color: "var(--brand)", fontWeight: 800, fontSize: 14, padding: 13, cursor: "pointer", margin: "4px 0 12px", fontFamily: "inherit" }}>
        <Icon name="plus" color="var(--brand)" size={18} />
        {t(lang, "admin_q_add")}
      </button>
      <button onClick={done} style={{ width: "100%", border: "none", borderRadius: 14, background: "var(--brand)", color: "#fff", fontWeight: 800, fontSize: 15, padding: 14, cursor: "pointer", boxShadow: "0 8px 22px rgba(42,171,238,.28)", fontFamily: "inherit" }}>
        {t(lang, "admin_q_done")}
      </button>
    </div>
  );
}
