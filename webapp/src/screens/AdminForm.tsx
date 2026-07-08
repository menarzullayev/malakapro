import { useState } from "react";
import type { CSSProperties } from "react";
import { Icon } from "../icons";
import { t, type Lang } from "../i18n";
import { softColor } from "../theme";
import { ADMIN_META, type AdminEntity } from "./Admin";

/**
 * Admin — qo'shish/tahrirlash formasi. Spec `vals_admin_form` + template (2219-2292) 1:1.
 * Har entity uchun mos maydonlar. Backend content-CRUD endpoint'i yo'q — forma
 * VISUAL 1:1, lekin saqlash/o'chirish gate qilingan (halol "backend kerak" toast +
 * ko'rinadigan ogohlantirish). Test uchun "Savollarni boshqarish" → admin-questions.
 */

interface Draft {
  title?: string;
  name?: string;
  desc?: string;
  username?: string;
  cat?: string;
  tier?: string;
  role?: string;
  time?: string;
  lessons?: string;
  files?: string;
  savol?: string;
  ball?: string;
  livetime?: string;
  pub?: boolean;
}

const label: CSSProperties = { fontSize: 12, fontWeight: 700, color: "var(--muted)", marginBottom: 6 };
const field: CSSProperties = { width: "100%", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 13px", fontSize: 14, background: "var(--surface)", color: "var(--text)", outline: "none", fontFamily: "inherit" };

export function AdminForm({
  lang,
  entity,
  id,
  onQuestions,
  onCancel,
}: {
  lang: Lang;
  entity: AdminEntity;
  id?: string;
  onQuestions: () => void;
  onCancel: () => void;
}) {
  const m = ADMIN_META[entity];
  const editing = !!id;
  const [f, setF] = useState<Draft>({ pub: true });
  const [toast, setToast] = useState("");

  const set = (k: keyof Draft, v: string | boolean) => setF((p) => ({ ...p, [k]: v }));
  const num = (k: keyof Draft, v: string) => set(k, v.replace(/[^0-9]/g, ""));

  function gated() {
    setToast(t(lang, "admin_gate_notice"));
    setTimeout(() => setToast(""), 2200);
  }

  const catOpts = [
    { k: "maktab", l: t(lang, "admin_cat_school") },
    { k: "bogcha", l: t(lang, "admin_cat_kindergarten") },
  ];
  const tierOpts =
    entity === "live"
      ? [{ k: "free", l: "Bepul" }, { k: "premium", l: "Premium" }]
      : entity === "users"
        ? [{ k: "free", l: "Bepul" }, { k: "standart", l: "Standart" }, { k: "pro", l: "Pro" }]
        : [{ k: "demo", l: "Demo" }, { k: "standart", l: "Standart" }, { k: "pro", l: "Pro" }];
  const roleOpts = [
    { k: "user", l: t(lang, "admin_role_user") },
    { k: "moderator", l: t(lang, "admin_role_mod") },
    { k: "admin", l: t(lang, "admin_role_admin") },
  ];

  const Seg = ({ opts, cur, onPick }: { opts: { k: string; l: string }[]; cur?: string; onPick: (k: string) => void }) => (
    <div style={{ display: "flex", gap: 7 }}>
      {opts.map((o) => {
        const active = cur === o.k;
        return (
          <button
            key={o.k}
            onClick={() => onPick(o.k)}
            style={{
              flex: 1,
              border: "none",
              borderRadius: 10,
              padding: "10px 6px",
              fontSize: 12.5,
              fontWeight: 750,
              cursor: "pointer",
              fontFamily: "inherit",
              transition: ".15s",
              background: active ? m.color : "var(--surface-2)",
              color: active ? "#fff" : "var(--muted)",
              boxShadow: active ? `0 4px 12px ${softColor(m.color, 0.34)}` : "none",
            }}
          >
            {o.l}
          </button>
        );
      })}
    </div>
  );

  const showCat = entity === "tests" || entity === "materials";
  const showPub = entity !== "users";

  return (
    <div style={{ maxWidth: 560, margin: "0 auto", padding: "8px 16px 96px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 15 }}>
        <span style={{ width: 38, height: 38, flex: "none", borderRadius: 11, background: softColor(m.color, 0.13), display: "grid", placeItems: "center" }}>
          <Icon name={m.icon} color={m.color} size={20} />
        </span>
        <div style={{ fontSize: 17, fontWeight: 850, color: "var(--text)" }}>
          {editing ? t(lang, "admin_form_edit") : `${t(lang, "admin_form_new")} ${t(lang, m.singularKey)}`}
        </div>
      </div>

      {/* not-yet-wired notice */}
      <div style={{ display: "flex", alignItems: "flex-start", gap: 9, background: softColor("#f59e0b", 0.12), border: `1px solid ${softColor("#f59e0b", 0.3)}`, borderRadius: 13, padding: "12px 13px", marginBottom: 14 }}>
        <Icon name="alert" color="#f59e0b" size={17} />
        <span style={{ fontSize: 12, color: "var(--text)", lineHeight: 1.4 }}>{t(lang, "admin_form_gap")}</span>
      </div>

      {/* entity fields */}
      {entity === "users" && (
        <>
          <div style={{ marginBottom: 13 }}>
            <div style={label}>{t(lang, "admin_f_title")}</div>
            <input value={f.name || ""} onChange={(e) => set("name", e.target.value)} placeholder={t(lang, "admin_ph_fullname")} style={field} />
          </div>
          <div style={{ marginBottom: 13 }}>
            <div style={label}>{t(lang, "admin_f_username")}</div>
            <input value={f.username || ""} onChange={(e) => set("username", e.target.value)} placeholder="username" style={field} />
          </div>
          <div style={{ marginBottom: 13 }}>
            <div style={label}>{t(lang, "admin_f_role")}</div>
            <Seg opts={roleOpts} cur={f.role} onPick={(k) => set("role", k)} />
          </div>
        </>
      )}
      {entity === "tests" && (
        <div style={{ marginBottom: 13 }}>
          <div style={label}>{t(lang, "admin_f_title")}</div>
          <input value={f.title || ""} onChange={(e) => set("title", e.target.value)} placeholder={t(lang, "admin_ph_test")} style={field} />
        </div>
      )}
      {entity === "sims" && (
        <>
          <div style={{ marginBottom: 13 }}>
            <div style={label}>{t(lang, "admin_f_title")}</div>
            <input value={f.name || ""} onChange={(e) => set("name", e.target.value)} placeholder={t(lang, "admin_ph_sim")} style={field} />
          </div>
          <div style={{ marginBottom: 13 }}>
            <div style={label}>{t(lang, "admin_f_desc")}</div>
            <input value={f.desc || ""} onChange={(e) => set("desc", e.target.value)} placeholder={t(lang, "admin_ph_desc")} style={field} />
          </div>
        </>
      )}
      {entity === "courses" && (
        <>
          <div style={{ marginBottom: 13 }}>
            <div style={label}>{t(lang, "admin_f_title")}</div>
            <input value={f.title || ""} onChange={(e) => set("title", e.target.value)} placeholder={t(lang, "admin_ph_module")} style={field} />
          </div>
          <div style={{ marginBottom: 13 }}>
            <div style={label}>{t(lang, "admin_f_desc")}</div>
            <input value={f.desc || ""} onChange={(e) => set("desc", e.target.value)} placeholder={t(lang, "admin_ph_desc")} style={field} />
          </div>
          <div style={{ marginBottom: 13 }}>
            <div style={label}>{t(lang, "admin_f_lessons")}</div>
            <input value={f.lessons || ""} onChange={(e) => num("lessons", e.target.value)} inputMode="numeric" style={field} />
          </div>
        </>
      )}
      {entity === "materials" && (
        <>
          <div style={{ marginBottom: 13 }}>
            <div style={label}>{t(lang, "admin_f_title")}</div>
            <input value={f.name || ""} onChange={(e) => set("name", e.target.value)} placeholder={t(lang, "admin_ph_material")} style={field} />
          </div>
          <div style={{ marginBottom: 13 }}>
            <div style={label}>{t(lang, "admin_f_files")}</div>
            <input value={f.files || ""} onChange={(e) => num("files", e.target.value)} inputMode="numeric" style={field} />
          </div>
        </>
      )}
      {entity === "live" && (
        <>
          <div style={{ marginBottom: 13 }}>
            <div style={label}>{t(lang, "admin_f_title")}</div>
            <input value={f.name || ""} onChange={(e) => set("name", e.target.value)} placeholder={t(lang, "admin_ph_live")} style={field} />
          </div>
          <div style={{ display: "flex", gap: 10, marginBottom: 13 }}>
            <div style={{ flex: 1 }}>
              <div style={label}>{t(lang, "admin_f_livetime")}</div>
              <input value={f.livetime || ""} onChange={(e) => set("livetime", e.target.value)} placeholder="12:00" style={field} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={label}>{t(lang, "admin_f_savol")}</div>
              <input value={f.savol || ""} onChange={(e) => num("savol", e.target.value)} inputMode="numeric" style={field} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={label}>{t(lang, "admin_f_ball")}</div>
              <input value={f.ball || ""} onChange={(e) => num("ball", e.target.value)} inputMode="numeric" style={field} />
            </div>
          </div>
        </>
      )}

      {showCat && (
        <div style={{ marginBottom: 13 }}>
          <div style={label}>{t(lang, "admin_f_cat")}</div>
          <Seg opts={catOpts} cur={f.cat} onPick={(k) => set("cat", k)} />
        </div>
      )}

      {entity === "tests" && (
        <div style={{ marginBottom: 13 }}>
          <div style={label}>{t(lang, "admin_f_time")}</div>
          <input value={f.time || ""} onChange={(e) => num("time", e.target.value)} inputMode="numeric" style={field} />
        </div>
      )}

      {/* tier */}
      <div style={{ marginBottom: 13 }}>
        <div style={label}>{t(lang, "admin_f_tier")}</div>
        <Seg opts={tierOpts} cur={f.tier} onPick={(k) => set("tier", k)} />
      </div>

      {/* questions (tests) */}
      {entity === "tests" && (
        <button
          onClick={onQuestions}
          style={{ width: "100%", display: "flex", alignItems: "center", gap: 12, border: "1px solid var(--border)", borderRadius: 14, background: "var(--surface)", padding: 14, cursor: "pointer", boxShadow: "var(--shadow)", marginBottom: 13, fontFamily: "inherit", textAlign: "left" }}
        >
          <span style={{ width: 36, height: 36, flex: "none", borderRadius: 10, background: softColor(m.color, 0.13), display: "grid", placeItems: "center" }}>
            <Icon name="tests" color={m.color} size={19} />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13.5, fontWeight: 750, color: "var(--text)" }}>{t(lang, "admin_q_manage")}</div>
            <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 2 }}>{t(lang, "admin_q_builder_hint")}</div>
          </div>
          <span style={{ color: "var(--faint)", fontSize: 20 }}>›</span>
        </button>
      )}

      {/* publish */}
      {showPub && (
        <div style={{ display: "flex", alignItems: "center", gap: 12, border: "1px solid var(--border)", borderRadius: 14, background: "var(--surface)", padding: 14, boxShadow: "var(--shadow)", marginBottom: 16 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13.5, fontWeight: 750, color: "var(--text)" }}>{t(lang, "admin_pub_title")}</div>
            <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 2 }}>{t(lang, "admin_pub_sub")}</div>
          </div>
          <button
            onClick={() => set("pub", !f.pub)}
            style={{ width: 46, height: 27, borderRadius: 999, flex: "none", position: "relative", transition: ".2s", cursor: "pointer", background: f.pub ? m.color : "var(--surface-2)", border: `1px solid ${f.pub ? m.color : "var(--border)"}` }}
          >
            <span style={{ position: "absolute", top: 2, left: f.pub ? 21 : 2, width: 21, height: 21, borderRadius: "50%", background: "#fff", transition: ".2s", boxShadow: "0 2px 5px rgba(0,0,0,.25)" }} />
          </button>
        </div>
      )}

      {/* actions */}
      <button
        onClick={gated}
        style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, border: "none", borderRadius: 14, background: "var(--brand)", color: "#fff", fontWeight: 800, fontSize: 15, padding: 15, cursor: "pointer", boxShadow: "0 8px 22px rgba(42,171,238,.3)", fontFamily: "inherit" }}
      >
        <Icon name="save" color="#fff" size={18} />
        {t(lang, "admin_save")}
      </button>
      <button onClick={onCancel} style={{ width: "100%", marginTop: 9, border: "none", borderRadius: 14, background: "var(--surface-2)", color: "var(--text)", fontWeight: 700, fontSize: 14, padding: 13, cursor: "pointer", fontFamily: "inherit" }}>
        {t(lang, "admin_cancel")}
      </button>
      {editing && (
        <button onClick={gated} style={{ width: "100%", marginTop: 9, border: "none", borderRadius: 14, background: "none", color: "#ef4444", fontWeight: 750, fontSize: 13.5, padding: 12, cursor: "pointer", fontFamily: "inherit" }}>
          {t(lang, "admin_delete")}
        </button>
      )}

      {toast && (
        <div style={{ position: "fixed", left: "50%", bottom: 96, transform: "translateX(-50%)", zIndex: 30, background: "var(--text)", color: "var(--surface)", fontSize: 12.5, fontWeight: 700, padding: "10px 18px", borderRadius: 999, boxShadow: "0 10px 30px rgba(0,0,0,.28)", maxWidth: "82%", textAlign: "center" }}>
          {toast}
        </div>
      )}
    </div>
  );
}
