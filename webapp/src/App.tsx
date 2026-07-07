import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { UserDto } from "@malakapro/shared";
import { getTelegram } from "./telegram";
import {
  finishAttempt,
  getProfile,
  getTests,
  login,
  startAttempt,
  submitAnswer,
} from "./api";
import type { AttemptStart, FinishResult, TestListItem } from "./types";
import { t } from "./i18n";

type Phase = "loading" | "no-tg" | "error" | "ready";
type Screen =
  | { name: "list" }
  | { name: "test"; attempt: AttemptStart }
  | { name: "result"; result: FinishResult };

function pickLang(code?: string): string {
  return code === "ru" ? "ru" : code === "en" ? "en" : "uz";
}

export default function App() {
  const [lang, setLang] = useState("uz");
  const [user, setUser] = useState<UserDto | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [err, setErr] = useState("");
  const [tests, setTests] = useState<TestListItem[]>([]);
  const [screen, setScreen] = useState<Screen>({ name: "list" });

  useEffect(() => {
    const tg = getTelegram();
    tg?.ready();
    tg?.expand();
    const l = pickLang(tg?.initDataUnsafe?.user?.language_code);
    setLang(l);
    if (!tg || !tg.initData) {
      setPhase("no-tg");
      return;
    }
    void (async () => {
      try {
        const auth = await login(tg.initData);
        localStorage.setItem("access_token", auth.accessToken);
        localStorage.setItem("refresh_token", auth.refreshToken);
        const u = await getProfile(auth.accessToken);
        setUser(u);
        setLang(u.language);
        setTests(await getTests(u.language));
        setPhase("ready");
      } catch (e) {
        setErr((e as Error).message);
        setPhase("error");
      }
    })();
  }, []);

  if (phase === "loading") return <Center>{t(lang, "loading")}</Center>;
  if (phase === "no-tg") return <Center>📱 {t(lang, "open_in_tg")}</Center>;
  if (phase === "error") return <Center>⚠️ {err}</Center>;

  if (screen.name === "test") {
    return <TestRunner attempt={screen.attempt} onDone={(r) => setScreen({ name: "result", result: r })} />;
  }
  if (screen.name === "result") {
    return <Result result={screen.result} onBack={() => setScreen({ name: "list" })} />;
  }
  return (
    <TestList
      user={user}
      tests={tests}
      onStart={async (id) => {
        const a = await startAttempt(id, lang);
        setScreen({ name: "test", attempt: a });
      }}
    />
  );
}

function TestList({
  user,
  tests,
  onStart,
}: {
  user: UserDto | null;
  tests: TestListItem[];
  onStart: (id: string) => void;
}) {
  return (
    <div style={page}>
      <div style={{ marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>Malaka Pro</h2>
        <p style={{ margin: 0, opacity: 0.6, fontSize: 13 }}>{user?.fullName}</p>
      </div>
      <h3 style={{ margin: "0 0 8px" }}>Testlar</h3>
      {tests.length === 0 && <p style={{ opacity: 0.6 }}>Hozircha test yo'q</p>}
      {tests.map((t2) => (
        <button key={t2.id} onClick={() => onStart(t2.id)} style={card}>
          <b>{t2.title}</b>
          <span style={{ opacity: 0.6, fontSize: 12 }}>
            {t2.questionCount} savol · {t2.isDemo ? "demo" : t2.tier}
          </span>
        </button>
      ))}
    </div>
  );
}

function TestRunner({
  attempt,
  onDone,
}: {
  attempt: AttemptStart;
  onDone: (r: FinishResult) => void;
}) {
  const [i, setI] = useState(0);
  const [feedback, setFeedback] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const q = attempt.questions[i];

  async function pick(optId: string) {
    if (busy || feedback !== null) return;
    setBusy(true);
    try {
      const res = await submitAnswer(attempt.attemptId, q.id, optId);
      setFeedback(res.isCorrect);
    } finally {
      setBusy(false);
    }
  }

  async function next() {
    setFeedback(null);
    if (i + 1 < attempt.questions.length) {
      setI(i + 1);
    } else {
      onDone(await finishAttempt(attempt.attemptId));
    }
  }

  return (
    <div style={page}>
      <p style={{ opacity: 0.6, margin: 0 }}>
        {i + 1} / {attempt.questions.length}
      </p>
      <h3 style={{ marginTop: 8 }}>{q.content}</h3>
      {q.options.map((o) => (
        <button key={o.id} onClick={() => pick(o.id)} disabled={feedback !== null} style={card}>
          {o.text}
        </button>
      ))}
      {feedback !== null && (
        <div style={{ marginTop: 14 }}>
          <p style={{ fontWeight: 600 }}>{feedback ? "✅ To'g'ri" : "❌ Xato"}</p>
          <button onClick={next} style={primary}>
            {i + 1 < attempt.questions.length ? "Keyingi" : "Yakunlash"}
          </button>
        </div>
      )}
    </div>
  );
}

function Result({ result, onBack }: { result: FinishResult; onBack: () => void }) {
  return (
    <Center>
      <h2 style={{ margin: 0 }}>Natija</h2>
      <div style={{ fontSize: 48, fontWeight: 700 }}>{result.percentage}%</div>
      <p style={{ margin: 0 }}>
        {result.score} / {result.total} to'g'ri
      </p>
      <button onClick={onBack} style={{ ...primary, marginTop: 16 }}>
        Testlarga qaytish
      </button>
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

const page: CSSProperties = {
  fontFamily: "system-ui, -apple-system, sans-serif",
  padding: 20,
  maxWidth: 520,
  margin: "0 auto",
};

const card: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
  gap: 2,
  width: "100%",
  textAlign: "left",
  padding: "12px 14px",
  margin: "6px 0",
  border: "1px solid #e2e8f0",
  borderRadius: 12,
  background: "#fff",
  cursor: "pointer",
  fontSize: 15,
};

const primary: CSSProperties = {
  padding: "12px 20px",
  border: "none",
  borderRadius: 12,
  background: "#2AABEE",
  color: "#fff",
  fontWeight: 600,
  fontSize: 15,
  cursor: "pointer",
};
