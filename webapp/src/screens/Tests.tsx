import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import type { UserDto } from "@malakapro/shared";
import { Icon } from "../icons";
import { t } from "../i18n";
import type { Lang } from "../i18n";
import { softColor } from "../theme";
import type { TestCollectionListItem, TestListItem } from "../types";
import { getTestCollections } from "../api";

/**
 * Tests tab — .dc.html spec `isTests` (364-427 + vals_tests 3575) uslubida 1:1.
 * Kategoriya chip'lari (segmented) + to'plamlar (real GET /test-collections) +
 * info banner + test kartalari (ikonka + nom + meta + tier/lock badge).
 * Real getTests(lang) ma'lumoti bilan ishlaydi; premium-gating
 * user.isAdmin||isPremium bo'yicha.
 */

function isAdmin(user: UserDto | null): boolean {
  return user?.role === "admin" || user?.role === "superadmin";
}

const TIER_COLOR: Record<string, string> = {
  free: "#64748b",
  standart: "#f59e0b",
  standard: "#f59e0b",
  pro: "#8b5cf6",
  premium: "#8b5cf6",
};

function tierColor(tier: string): string {
  return TIER_COLOR[tier?.toLowerCase()] ?? "#2AABEE";
}

export function Tests({
  lang,
  user,
  tests,
  onStart,
  onOpenCollection,
  onGoPremium,
}: {
  lang: Lang;
  user: UserDto | null;
  tests: TestListItem[];
  onStart: (id: string) => void;
  onOpenCollection: (id: string) => void;
  /** [T31] locked premium karta → paywall (403 kutmasdan) */
  onGoPremium: () => void;
}) {
  const hasPremium = isAdmin(user) || user?.isPremium === true;

  const [collections, setCollections] = useState<TestCollectionListItem[]>([]);
  // [T9] Xato jim yutilmaydi — halol banner + retry
  const [colErr, setColErr] = useState(false);
  const [colTick, setColTick] = useState(0);
  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const rows = await getTestCollections(lang);
        if (alive) {
          setCollections(rows);
          setColErr(false);
        }
      } catch {
        if (alive) {
          setCollections([]);
          setColErr(true);
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [lang, colTick]);

  const kinds = useMemo(() => {
    const set = new Set<string>();
    for (const t2 of tests) if (t2.kind) set.add(t2.kind);
    return [...set];
  }, [tests]);

  const cats = useMemo(() => {
    const list: { key: string; label: string }[] = [{ key: "all", label: t(lang, "all_word") }];
    if (kinds.length > 1) for (const k of kinds) list.push({ key: k, label: k });
    return list;
  }, [kinds, lang]);

  const [cat, setCat] = useState("all");
  const filtered = cat === "all" ? tests : tests.filter((t2) => t2.kind === cat);

  return (
    <div style={{ maxWidth: 640, margin: "0 auto", padding: "4px 16px 24px" }}>
      {/* To'plamlar — faqat REAL ma'lumot bo'lsa (fabrikatsiya yo'q) */}
      {collections.length > 0 && (
        <>
          <div style={{ fontSize: 13, fontWeight: 800, color: "var(--muted)", margin: "6px 2px 8px", textTransform: "uppercase", letterSpacing: ".03em" }}>
            {t(lang, "collections_title")}
          </div>
          <div style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 4, marginBottom: 16 }} className="noscroll">
            {collections.map((c) => (
              <button
                key={c.id}
                onClick={() => onOpenCollection(c.id)}
                style={{
                  flex: "none",
                  width: 200,
                  textAlign: "left",
                  border: "1px solid var(--border)",
                  borderRadius: 15,
                  background: "linear-gradient(135deg, var(--surface), var(--surface-2))",
                  padding: 14,
                  cursor: "pointer",
                  boxShadow: "var(--shadow)",
                }}
              >
                <Icon name="layers" color="var(--brand)" size={22} />
                <div style={{ fontSize: 13.5, fontWeight: 750, color: "var(--text)", marginTop: 8, lineHeight: 1.3 }}>{c.title}</div>
                <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 4 }}>
                  {c.testCount} {t(lang, "savol_count_tests")}
                </div>
              </button>
            ))}
          </div>
        </>
      )}

      {/* [T9] To'plamlar yuklanmadi — halol xato + retry */}
      {colErr && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            background: "var(--wrong-bg)",
            border: "1px solid var(--border)",
            borderRadius: 14,
            padding: "11px 13px",
            marginBottom: 14,
          }}
        >
          <Icon name="xCircle" color="#ef4444" size={18} />
          <span style={{ flex: 1, fontSize: 12.5, color: "var(--live)", fontWeight: 700 }}>{t(lang, "err_load")}</span>
          <button
            onClick={() => setColTick((n) => n + 1)}
            style={{ border: "none", borderRadius: 10, background: "var(--surface)", color: "var(--text)", fontWeight: 800, fontSize: 12, padding: "7px 12px", cursor: "pointer" }}
          >
            {t(lang, "err_retry")}
          </button>
        </div>
      )}

      {/* Kategoriya chip'lari (segmented) */}
      {cats.length > 1 && (
        <div
          style={{
            display: "flex",
            gap: 4,
            background: "var(--surface-2)",
            border: "1px solid var(--border)",
            borderRadius: 15,
            padding: 4,
            marginBottom: 14,
          }}
        >
          {cats.map((c) => {
            const active = c.key === cat;
            const style: CSSProperties = {
              flex: 1,
              textAlign: "center",
              padding: "12px 8px",
              borderRadius: 12,
              fontSize: 14,
              fontWeight: 800,
              cursor: "pointer",
              border: "none",
              background: active ? "var(--surface)" : "transparent",
              color: active ? "var(--text)" : "var(--muted)",
              boxShadow: active ? "var(--shadow)" : "none",
              transition: "all .15s ease",
            };
            return (
              <button key={c.key} onClick={() => setCat(c.key)} style={style}>
                {c.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Info banner */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          background: "var(--surface)",
          border: "1px solid var(--border)",
          borderRadius: 14,
          padding: "12px 13px",
          marginBottom: 14,
          boxShadow: "var(--shadow)",
        }}
      >
        <span
          style={{
            flex: "none",
            width: 28,
            height: 28,
            borderRadius: "50%",
            background: "var(--surface-2)",
            color: "var(--brand)",
            display: "grid",
            placeItems: "center",
            fontWeight: 900,
            fontSize: 14,
            fontStyle: "italic",
          }}
        >
          i
        </span>
        <span style={{ fontSize: 12.5, color: "var(--muted)", fontWeight: 600 }}>{t(lang, "tests_banner")}</span>
      </div>

      {filtered.length === 0 && <p style={{ opacity: 0.6, textAlign: "center", padding: "24px 0" }}>{t(lang, "no_tests")}</p>}

      {/* Test kartalari */}
      {filtered.map((t2) => {
        const locked = t2.tier !== "free" && !t2.isDemo && !hasPremium;
        const tc = tierColor(t2.tier);
        return (
          <button
            key={t2.id}
            onClick={() => (locked ? onGoPremium() : onStart(t2.id))}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              gap: 12,
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: 15,
              padding: 14,
              marginBottom: 10,
              cursor: "pointer",
              textAlign: "left",
              boxShadow: "var(--shadow)",
              animation: "mpRise .3s ease both",
            }}
          >
            <div
              style={{
                flex: "none",
                width: 44,
                height: 44,
                borderRadius: 12,
                background: locked ? "var(--surface-2)" : softColor(tc, 0.14),
                display: "grid",
                placeItems: "center",
              }}
            >
              <Icon name={locked ? "lock" : "tests"} color={locked ? "var(--faint)" : tc} size={22} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: 14.5,
                  fontWeight: 750,
                  color: "var(--text)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {t2.title}
              </div>
              <span style={{ display: "inline-block", marginTop: 6, fontSize: 11, color: "var(--faint)" }}>
                <Icon name="tests" color="var(--faint)" size={12} style={{ verticalAlign: -2, marginRight: 4 }} />
                {t2.questionCount} {t(lang, "savol")}
                {t2.timeLimit ? ` · ${t2.timeLimit} ${t(lang, "minutes_short")}` : ""}
              </span>
            </div>
            {/* Tier / lock badge */}
            <span
              style={{
                flex: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                fontSize: 10,
                fontWeight: 800,
                padding: "3px 9px",
                borderRadius: 999,
                textTransform: "uppercase",
                letterSpacing: ".02em",
                background: locked ? softColor("#8b5cf6", 0.14) : t2.isDemo ? softColor("#22c55e", 0.14) : softColor(tc, 0.14),
                color: locked ? "#8b5cf6" : t2.isDemo ? "#22c55e" : tc,
              }}
            >
              {locked ? `💎 ${t(lang, "premium")}` : t2.isDemo ? t(lang, "demo") : t2.tier}
            </span>
            <Icon name="chevRight" color="var(--faint)" size={18} style={{ flex: "none" }} />
          </button>
        );
      })}
    </div>
  );
}
