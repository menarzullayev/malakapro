import { useEffect, useState } from "react";
import { Icon } from "../icons";
import { getFileDownload, fileStreamUrl } from "../api";
import { openLink } from "../telegram";
import { t } from "../i18n";
import type { Lang } from "../i18n";
import type { MaterialFileRef } from "../types";

/**
 * Fayl ko'ruvchi — .dc.html spec `isFileViewer` / `vals_file_viewer`
 * (1150-1207) 1:1. Immersive. Yuqorida fayl nomi + yopish/ortga.
 *
 * • PDF: <iframe src={streamUrl}> ramkalangan konteynerda + sahifa pager
 *   (vizual/best-effort — haqiqiy pdf sahifalash pdf.js talab qiladi, scope'dan
 *   tashqarida) + zoom % (iframe'ni transform:scale bilan kattalashtiradi).
 * • Video: <video controls src>.
 * • Audio: <audio controls> spec player ko'rinishi (katta ikonka kartasi).
 * • Yuklab olish tugmasi getFileDownload/fileStreamUrl signed url'iga.
 */

function typeOf(type: string): "pdf" | "video" | "audio" | "other" {
  const tp = (type || "").toLowerCase();
  if (tp === "pdf") return "pdf";
  if (tp === "video" || tp === "mp4") return "video";
  if (tp === "audio" || tp === "mp3") return "audio";
  return "other";
}

export function FileViewer({
  lang,
  file,
  onBack,
}: {
  lang: Lang;
  file: MaterialFileRef;
  onBack: () => void;
}) {
  const kind = typeOf(file.type);
  const [url, setUrl] = useState<string | null>(file.downloadUrl ? fileStreamUrl(file.downloadUrl) : null);
  const [err, setErr] = useState(false);
  // PDF boshqaruvi
  const [zoom, setZoom] = useState(100);
  const [page, setPage] = useState(1); // vizual pager (iframe'ni boshqarmaydi)

  useEffect(() => {
    let alive = true;
    if (!url) {
      getFileDownload(file.id)
        .then((dl) => {
          if (alive) setUrl(fileStreamUrl(dl.url));
        })
        .catch(() => {
          if (alive) setErr(true);
        });
    }
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file.id]);

  const zoomBy = (d: number) => setZoom((z) => Math.max(50, Math.min(200, z + d)));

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
      {/* Header: ortga + fayl nomi */}
      <div
        style={{
          flex: "none",
          display: "flex",
          alignItems: "center",
          gap: 11,
          padding: "12px 16px",
          background: "var(--surface)",
          borderBottom: "1px solid var(--border)",
        }}
      >
        <button
          onClick={onBack}
          aria-label={t(lang, "back")}
          style={{
            width: 36,
            height: 36,
            flex: "none",
            border: "none",
            borderRadius: 11,
            background: "var(--surface-2)",
            color: "var(--text)",
            display: "grid",
            placeItems: "center",
            cursor: "pointer",
          }}
        >
          <Icon name="chevLeft" color="var(--text)" size={20} />
        </button>
        <div
          style={{
            flex: 1,
            minWidth: 0,
            fontSize: 14.5,
            fontWeight: 750,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {file.name}
        </div>
      </div>

      <div className="noscroll" style={{ flex: 1, overflowY: "auto", overflowX: "hidden" }}>
        <div style={{ maxWidth: 640, margin: "0 auto", padding: "14px 16px 28px" }}>
          {err && (
            <p style={{ textAlign: "center", color: "var(--live)", padding: "24px 0", fontSize: 13 }}>
              {t(lang, "error")}
            </p>
          )}

          {/* ── PDF ── */}
          {!err && kind === "pdf" && (
            <>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  marginBottom: 12,
                }}
              >
                <div style={{ fontSize: 12, color: "var(--muted)", fontWeight: 650 }}>
                  {page} {t(lang, "pages_word")}
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 2,
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: 11,
                    padding: 4,
                    boxShadow: "var(--shadow)",
                  }}
                >
                  <button onClick={() => zoomBy(-25)} style={zoomBtn}>
                    −
                  </button>
                  <span style={{ fontSize: 11.5, fontWeight: 750, minWidth: 44, textAlign: "center" }}>{zoom}%</span>
                  <button onClick={() => zoomBy(25)} style={zoomBtn}>
                    +
                  </button>
                  <button onClick={() => setZoom(100)} aria-label={t(lang, "zoom_reset")} style={zoomBtn}>
                    <Icon name="refresh" color="var(--text)" size={15} />
                  </button>
                </div>
              </div>

              <div
                style={{
                  background: "var(--surface-2)",
                  borderRadius: 14,
                  padding: "12px 10px",
                  overflow: "auto",
                  minHeight: 460,
                }}
              >
                {url ? (
                  <div
                    style={{
                      transform: `scale(${zoom / 100})`,
                      transformOrigin: "top center",
                      width: "100%",
                      margin: "0 auto",
                    }}
                  >
                    <iframe
                      title={file.name}
                      src={url}
                      style={{
                        width: "100%",
                        height: 620,
                        border: "none",
                        borderRadius: 6,
                        background: "#fff",
                        boxShadow: "0 8px 30px rgba(0,0,0,.18)",
                      }}
                    />
                  </div>
                ) : (
                  <div style={{ display: "grid", placeItems: "center", minHeight: 440, color: "var(--faint)" }}>
                    {t(lang, "loading")}
                  </div>
                )}
              </div>

              {/* Sahifa pager (vizual) */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 16, marginTop: 14 }}>
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} style={pagerBtn(page <= 1)}>
                  <Icon name="chevLeft" color="var(--text)" size={19} />
                </button>
                <div style={{ fontSize: 13, fontWeight: 750, minWidth: 80, textAlign: "center" }}>
                  {page} {t(lang, "pages_word")}
                </div>
                <button onClick={() => setPage((p) => p + 1)} style={pagerBtn(false)}>
                  <Icon name="chevRight" color="var(--text)" size={19} />
                </button>
              </div>
              <p style={{ textAlign: "center", fontSize: 10.5, color: "var(--faint)", marginTop: 8 }}>
                {t(lang, "open_new_tab")}
              </p>
            </>
          )}

          {/* ── Video ── */}
          {!err && kind === "video" &&
            (url ? (
              <video
                controls
                src={url}
                style={{
                  width: "100%",
                  borderRadius: 16,
                  background: "#0b0f14",
                  boxShadow: "var(--shadow)",
                  maxHeight: "70vh",
                }}
              />
            ) : (
              <div
                style={{
                  height: 230,
                  borderRadius: 16,
                  background: "linear-gradient(135deg,#1e293b,#0b0f14)",
                  display: "grid",
                  placeItems: "center",
                  color: "#fff",
                }}
              >
                {t(lang, "loading")}
              </div>
            ))}

          {/* ── Audio ── */}
          {!err && kind === "audio" && (
            <div
              style={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: 16,
                padding: "26px 20px",
                boxShadow: "var(--shadow)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 18,
              }}
            >
              <div
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: 24,
                  background: "var(--material)",
                  display: "grid",
                  placeItems: "center",
                }}
              >
                <Icon name="headphones" color="#fff" size={42} />
              </div>
              <div style={{ width: "100%", textAlign: "center", fontSize: 13.5, fontWeight: 700 }}>{file.name}</div>
              {url ? (
                <audio controls src={url} style={{ width: "100%" }} />
              ) : (
                <div style={{ color: "var(--faint)", fontSize: 12 }}>{t(lang, "loading")}</div>
              )}
            </div>
          )}

          {/* ── Boshqa turlar ── */}
          {!err && kind === "other" && (
            <div
              style={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: 16,
                padding: 26,
                boxShadow: "var(--shadow)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 14,
              }}
            >
              <div
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: 18,
                  background: "var(--surface-2)",
                  display: "grid",
                  placeItems: "center",
                }}
              >
                <Icon name="doc" color="var(--muted)" size={32} />
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 700, textAlign: "center" }}>{file.name}</div>
            </div>
          )}

          {/* Yuklab olish — [B5/O6] TMA'da <a> no-op, Telegram.WebApp.openLink() */}
          {!err && (
            <button
              onClick={() => url && openLink(url)}
              disabled={!url}
              aria-disabled={!url}
              style={{
                width: "100%",
                marginTop: 14,
                border: "1px solid var(--border)",
                borderRadius: 12,
                background: "var(--surface)",
                color: "var(--brand)",
                fontWeight: 750,
                fontSize: 13.5,
                padding: 12,
                cursor: url ? "pointer" : "default",
                opacity: url ? 1 : 0.5,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                boxShadow: "var(--shadow)",
                boxSizing: "border-box",
                fontFamily: "inherit",
              }}
            >
              <Icon name="download" color="var(--brand)" size={17} />
              {t(lang, "download")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

const zoomBtn = {
  width: 30,
  height: 30,
  border: "none",
  background: "transparent",
  borderRadius: 8,
  cursor: "pointer",
  color: "var(--text)",
  fontSize: 17,
  display: "grid",
  placeItems: "center",
  fontFamily: "inherit",
} as const;

function pagerBtn(disabled: boolean) {
  return {
    width: 44,
    height: 44,
    borderRadius: 12,
    border: "1px solid var(--border)",
    background: "var(--surface)",
    cursor: disabled ? "default" : "pointer",
    opacity: disabled ? 0.45 : 1,
    display: "grid",
    placeItems: "center",
    boxShadow: "var(--shadow)",
  } as const;
}
