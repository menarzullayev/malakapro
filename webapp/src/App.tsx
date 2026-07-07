import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { UserDto } from "@malakapro/shared";
import { getTelegram } from "./telegram";
import {
  finishAttempt,
  finishSimulator,
  getProfile,
  getSimulators,
  getTests,
  login,
  startAttempt,
  startSimulator,
  submitAnswer,
  submitChoice,
} from "./api";
import type {
  AttemptStart,
  FinishResult,
  SimulatorFinishResult,
  SimulatorListItem,
  SimulatorStart,
  StatMap,
  TestListItem,
} from "./types";
import { t } from "./i18n";

type Phase = "loading" | "no-tg" | "error" | "ready";
type Screen =
  | { name: "list" }
  | { name: "test"; attempt: AttemptStart }
  | { name: "result"; result: FinishResult }
  | { name: "sim-list" }
  | { name: "sim-run"; start: SimulatorStart; simLang: string }
  | { name: "sim-result"; result: SimulatorFinishResult };

function pickLang(code?: string): string {
  return code === "ru" ? "ru" : code === "en" ? "en" : "uz";
}

export default function App() {
  const [lang, setLang] = useState("uz");
  const [user, setUser] = useState<UserDto | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [err, setErr] = useState("");
  const [tests, setTests] = useState<TestListItem[]>([]);
  const [simulators, setSimulators] = useState<SimulatorListItem[]>([]);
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
        const [ts, sims] = await Promise.all([getTests(u.language), getSimulators(u.language)]);
        setTests(ts);
        setSimulators(sims);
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
  if (screen.name === "sim-run") {
    return (
      <SimulatorRunner
        start={screen.start}
        lang={screen.simLang}
        onDone={(r) => setScreen({ name: "sim-result", result: r })}
      />
    );
  }
  if (screen.name === "sim-result") {
    return <SimulatorResult result={screen.result} onBack={() => setScreen({ name: "sim-list" })} />;
  }
  if (screen.name === "sim-list") {
    return (
      <SimulatorList
        user={user}
        simulators={simulators}
        onBack={() => setScreen({ name: "list" })}
        onStart={async (id) => {
          const s = await startSimulator(id, lang);
          setScreen({ name: "sim-run", start: s, simLang: lang });
        }}
      />
    );
  }
  return (
    <TestList
      user={user}
      tests={tests}
      onGoSimulator={() => setScreen({ name: "sim-list" })}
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
  onGoSimulator,
}: {
  user: UserDto | null;
  tests: TestListItem[];
  onStart: (id: string) => void;
  onGoSimulator: () => void;
}) {
  return (
    <div style={page}>
      <div style={{ marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>Malaka Pro</h2>
        <p style={{ margin: 0, opacity: 0.6, fontSize: 13 }}>{user?.fullName}</p>
      </div>
      <button onClick={onGoSimulator} style={{ ...primary, width: "100%", marginBottom: 12 }}>
        🎭 Simulyatorlar
      </button>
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

function SimulatorList({
  user,
  simulators,
  onStart,
  onBack,
}: {
  user: UserDto | null;
  simulators: SimulatorListItem[];
  onStart: (id: string) => void;
  onBack: () => void;
}) {
  return (
    <div style={page}>
      <div style={{ marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>🎭 Simulyatorlar</h2>
        <p style={{ margin: 0, opacity: 0.6, fontSize: 13 }}>{user?.fullName}</p>
      </div>
      {simulators.length === 0 && <p style={{ opacity: 0.6 }}>Hozircha simulyator yo'q</p>}
      {simulators.map((s) => (
        <button
          key={s.id}
          onClick={() => onStart(s.id)}
          style={{ ...card, borderLeft: `4px solid ${s.color ?? "#2AABEE"}` }}
        >
          <b>{s.name}</b>
          {s.description && (
            <span style={{ opacity: 0.7, fontSize: 13 }}>{s.description}</span>
          )}
          <span style={{ opacity: 0.6, fontSize: 12 }}>
            {s.situationCount} vaziyat · {s.isDemo ? "demo" : s.tier}
          </span>
        </button>
      ))}
      <button onClick={onBack} style={{ ...primary, marginTop: 16, background: "#64748b" }}>
        ← Ortga
      </button>
    </div>
  );
}

function StatsBar({ stats, labels }: { stats: StatMap; labels: Record<string, string> }) {
  const entries = Object.entries(stats);
  if (entries.length === 0) return null;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "8px 0 16px" }}>
      {entries.map(([key, val]) => (
        <div
          key={key}
          style={{
            padding: "4px 10px",
            borderRadius: 999,
            background: "#f1f5f9",
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {labels[key] ?? key}: {val}
        </div>
      ))}
    </div>
  );
}

function SimulatorRunner({
  start,
  lang,
  onDone,
}: {
  start: SimulatorStart;
  lang: string;
  onDone: (r: SimulatorFinishResult) => void;
}) {
  const [situation, setSituation] = useState(start.situation);
  const [stats, setStats] = useState<StatMap>(start.stats);
  const [total] = useState(start.total);
  const [busy, setBusy] = useState(false);
  const labels: Record<string, string> = {};
  for (const d of start.statDefs) labels[d.key] = d.label ?? d.key;

  async function pick(choiceId: string) {
    if (busy || !situation) return;
    setBusy(true);
    try {
      const res = await submitChoice(start.attemptId, situation.id, choiceId, lang);
      setStats(res.stats);
      if (res.done || !res.situation) {
        onDone(await finishSimulator(start.attemptId));
      } else {
        setSituation(res.situation);
      }
    } finally {
      setBusy(false);
    }
  }

  if (!situation) {
    return <Center>{t(lang, "loading")}</Center>;
  }

  return (
    <div style={page}>
      <p style={{ opacity: 0.6, margin: 0 }}>
        {situation.index + 1} / {total}
      </p>
      <StatsBar stats={stats} labels={labels} />
      <h3 style={{ marginTop: 4 }}>{situation.content}</h3>
      {situation.choices.map((c) => (
        <button key={c.id} onClick={() => pick(c.id)} disabled={busy} style={card}>
          {c.text}
        </button>
      ))}
    </div>
  );
}

function SimulatorResult({
  result,
  onBack,
}: {
  result: SimulatorFinishResult;
  onBack: () => void;
}) {
  return (
    <Center>
      <h2 style={{ margin: 0 }}>Natija</h2>
      {result.rank ? (
        <>
          <div style={{ fontSize: 56 }}>{result.rank.emoji}</div>
          <div style={{ fontSize: 24, fontWeight: 700 }}>{result.rank.name}</div>
          {result.rank.desc && <p style={{ margin: 0, opacity: 0.7 }}>{result.rank.desc}</p>}
        </>
      ) : (
        <div style={{ fontSize: 48, fontWeight: 700 }}>{result.score}</div>
      )}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center", marginTop: 8 }}>
        {Object.entries(result.stats).map(([key, val]) => (
          <div
            key={key}
            style={{ padding: "4px 10px", borderRadius: 999, background: "#f1f5f9", fontSize: 13, fontWeight: 600 }}
          >
            {key}: {val}
          </div>
        ))}
      </div>
      <p style={{ margin: "8px 0 0", opacity: 0.6 }}>Umumiy ball: {result.score}</p>
      <button onClick={onBack} style={{ ...primary, marginTop: 16 }}>
        Simulyatorlarga qaytish
      </button>
    </Center>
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
