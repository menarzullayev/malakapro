import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { Icon } from "../icons";
import { t } from "../i18n";
import type { Lang } from "../i18n";
import { fmt } from "../theme";
import { getPaymentInstructions, getMyPaymentRequests, submitPaymentRequest } from "../api";
import type { PaymentInstructions, PaymentRequestItem } from "../types";

/**
 * To'lov (P2P) ekrani — .dc.html spec `vals_payment` + `isPayment` template (1680-1707) 1:1.
 * GOLD hero (tarif · summa) → karta ma'lumotlari (real getPaymentInstructions) → izoh →
 * chek yuklash (fayl→base64) → so'rov yuborish (submitPaymentRequest) → "so'rov yuborildi".
 * Pastda mavjud so'rovlar ro'yxati (getMyPaymentRequests) status bilan.
 *
 * Xavfsizlik: hech qanday sir oshkor etilmaydi — faqat base64 chek yuklanadi.
 */

export function Payment({
  lang,
  tier,
  onDone,
}: {
  lang: Lang;
  tier: string;
  onDone?: () => void;
  onBack?: () => void;
}) {
  const [instr, setInstr] = useState<PaymentInstructions | null>(null);
  const [requests, setRequests] = useState<PaymentRequestItem[]>([]);
  const [receipt, setReceipt] = useState<{ base64: string; ext: string; mime: string } | null>(
    null,
  );
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function refresh() {
    const [ins, rq] = await Promise.all([
      getPaymentInstructions(tier, lang),
      getMyPaymentRequests(),
    ]);
    setInstr(ins);
    setRequests(rq);
  }

  useEffect(() => {
    void refresh();
  }, [tier, lang]);

  function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result);
      const base64 = res.includes(",") ? res.split(",")[1] : res;
      const ext = file.name.split(".").pop() || "jpg";
      setReceipt({ base64, ext, mime: file.type || "image/jpeg" });
    };
    reader.readAsDataURL(file);
  }

  async function submit() {
    if (busy || sent) return;
    setBusy(true);
    setErr("");
    try {
      await submitPaymentRequest({ tier, ...(receipt ?? {}) });
      setSent(true);
      await refresh();
      onDone?.();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const tierName = instr?.tierName ?? tier;
  const amount = instr?.instructions.amount ?? 0;
  const card = instr?.instructions.cardNumber ?? "—";
  const holder = instr?.instructions.cardHolder ?? "—";

  return (
    <div style={{ maxWidth: 640, margin: "0 auto", padding: "6px 16px 88px" }}>
      {/* GOLD HERO (tarif · summa) */}
      <div
        style={{
          background: "linear-gradient(120deg,#f59e0b,#f97316)",
          borderRadius: 18,
          padding: 18,
          color: "#fff",
          boxShadow: "0 10px 26px rgba(245,158,11,.3)",
        }}
      >
        <div style={{ fontSize: 12, opacity: 0.9 }}>
          {tierName} · {t(lang, "pay_amount")}
        </div>
        <div style={{ fontSize: 28, fontWeight: 850, marginTop: 2 }}>
          {fmt(amount)} {t(lang, "sum_currency")}
        </div>
      </div>

      {/* KARTA MA'LUMOTLARI */}
      <div
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
          borderRadius: 16,
          padding: 15,
          marginTop: 14,
          boxShadow: "var(--shadow)",
        }}
      >
        <div style={{ fontSize: 12, color: "var(--muted)" }}>{t(lang, "pay_card")}</div>
        <div style={{ fontSize: 19, fontWeight: 800, letterSpacing: 1, marginTop: 2 }}>{card}</div>
        <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 10 }}>
          {t(lang, "pay_holder")}
        </div>
        <div style={{ fontSize: 14, fontWeight: 700 }}>{holder}</div>
      </div>

      <p style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.5, margin: "14px 2px" }}>
        {t(lang, "pay_note")}
      </p>

      {/* CHEK YUKLASH */}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        onChange={onFile}
        style={{ display: "none" }}
      />
      {receipt ? (
        <div
          style={{
            border: "1px solid var(--green)",
            background: "var(--correct-bg)",
            borderRadius: 14,
            padding: 13,
            display: "flex",
            alignItems: "center",
            gap: 10,
            color: "var(--green-d)",
            fontWeight: 700,
            fontSize: 13,
          }}
        >
          ✅ {t(lang, "receipt_ok")}
        </div>
      ) : (
        <button
          onClick={() => fileRef.current?.click()}
          style={{
            width: "100%",
            border: "2px dashed var(--border)",
            background: "var(--surface-3)",
            borderRadius: 14,
            padding: 20,
            cursor: "pointer",
            color: "var(--muted)",
            fontWeight: 700,
            fontSize: 13,
            fontFamily: "inherit",
          }}
        >
          📷 {t(lang, "upload_receipt")}
        </button>
      )}

      {/* YUBORISH / YUBORILDI */}
      {sent ? (
        <div
          style={{
            marginTop: 12,
            padding: 13,
            borderRadius: 14,
            background: "var(--correct-bg)",
            color: "var(--green-d)",
            fontWeight: 700,
            fontSize: 13,
            textAlign: "center",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
          }}
        >
          <Icon name="checkCircle" color="var(--green-d)" size={15} />
          {t(lang, "req_sent")}
        </div>
      ) : (
        <button
          onClick={() => void submit()}
          disabled={busy}
          style={{
            width: "100%",
            marginTop: 12,
            border: "none",
            borderRadius: 14,
            background: "var(--green)",
            color: "#fff",
            fontWeight: 800,
            fontSize: 15,
            padding: 14,
            cursor: "pointer",
            opacity: busy ? 0.7 : 1,
            boxShadow: "0 8px 20px rgba(34,197,94,.3)",
            fontFamily: "inherit",
          }}
        >
          {busy ? t(lang, "loading") : t(lang, "send_request")}
        </button>
      )}

      {err && (
        <p style={{ marginTop: 10, fontSize: 13, color: "var(--live)", textAlign: "center" }}>
          ⚠️ {err}
        </p>
      )}

      {/* MENING SO'ROVLARIM */}
      {requests.length > 0 && (
        <>
          <div style={{ fontSize: 14, fontWeight: 800, margin: "22px 2px 12px" }}>
            {t(lang, "my_requests")}
          </div>
          {requests.map((r) => {
            const ok = r.status === "approved";
            const bad = r.status === "rejected";
            const col = ok ? "var(--green-d)" : bad ? "var(--live)" : "var(--muted)";
            const label = ok
              ? t(lang, "req_approved")
              : bad
                ? t(lang, "req_rejected")
                : t(lang, "req_pending");
            return (
              <div
                key={r.id}
                style={{
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: 14,
                  padding: "12px 14px",
                  marginBottom: 9,
                  boxShadow: "var(--shadow)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 750 }}>
                    {r.tier} · {fmt(r.amount)} {t(lang, "sum_currency")}
                  </div>
                  {r.note && (
                    <div style={{ fontSize: 11.5, color: "var(--faint)", marginTop: 2 }}>
                      {r.note}
                    </div>
                  )}
                </div>
                <span style={{ fontSize: 12, fontWeight: 800, color: col, flex: "none" }}>
                  {ok ? "✅" : bad ? "❌" : "⏳"} {label}
                </span>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
