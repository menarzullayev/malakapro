import { useEffect, useState, type ReactNode } from "react";
import type { UserDto } from "@malakapro/shared";
import { getTelegram } from "./telegram";
import { getProfile, login } from "./api";
import { t } from "./i18n";

type State =
  | { status: "loading"; lang: string }
  | { status: "no-tg"; lang: string }
  | { status: "error"; lang: string; error: string }
  | { status: "ok"; lang: string; user: UserDto };

function pickLang(code?: string): string {
  return code === "ru" ? "ru" : code === "en" ? "en" : "uz";
}

export default function App() {
  const [s, setS] = useState<State>({ status: "loading", lang: "uz" });

  useEffect(() => {
    const tg = getTelegram();
    tg?.ready();
    tg?.expand();
    const lang = pickLang(tg?.initDataUnsafe?.user?.language_code);
    if (!tg || !tg.initData) {
      setS({ status: "no-tg", lang });
      return;
    }
    void (async () => {
      try {
        const auth = await login(tg.initData);
        localStorage.setItem("access_token", auth.accessToken);
        localStorage.setItem("refresh_token", auth.refreshToken);
        const user = await getProfile(auth.accessToken);
        setS({ status: "ok", lang: user.language, user });
      } catch (e) {
        setS({ status: "error", lang, error: (e as Error).message });
      }
    })();
  }, []);

  if (s.status === "loading") return <Center>{t(s.lang, "loading")}</Center>;
  if (s.status === "no-tg") return <Center>📱 {t(s.lang, "open_in_tg")}</Center>;
  if (s.status === "error") return <Center>⚠️ {s.error}</Center>;

  return (
    <Center>
      <h2 style={{ margin: 0 }}>Malaka Pro</h2>
      <p style={{ margin: 0 }}>{t(s.lang, "login_ok")} ✅</p>
      <p style={{ fontWeight: 600, margin: "8px 0 0" }}>{s.user.fullName}</p>
      <p style={{ opacity: 0.6, fontSize: 13, margin: 0 }}>
        {s.user.role} · {s.user.language} ·{" "}
        {s.user.isPremium ? t(s.lang, "premium") : t(s.lang, "free")}
      </p>
    </Center>
  );
}

function Center({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100vh",
        fontFamily: "system-ui, -apple-system, sans-serif",
        gap: 6,
        padding: 24,
        textAlign: "center",
      }}
    >
      {children}
    </div>
  );
}
