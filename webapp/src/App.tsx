import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { UserDto } from "@malakapro/shared";
import { getTelegram } from "./telegram";
import {
  completeLesson,
  finishAttempt,
  finishSimulator,
  getCourse,
  getCourses,
  getLesson,
  getProfile,
  getSimulators,
  getTests,
  login,
  startAttempt,
  startLesson,
  startSimulator,
  submitAnswer,
  submitChoice,
} from "./api";
import type {
  AttemptStart,
  CourseDetail,
  CourseListItem,
  FinishResult,
  LessonDetail,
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
  | { name: "sim-result"; result: SimulatorFinishResult }
  | { name: "course-list" }
  | { name: "course-detail"; course: CourseDetail }
  | { name: "lesson"; lesson: LessonDetail };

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
  const [courses, setCourses] = useState<CourseListItem[]>([]);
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
        const [ts, sims, crs] = await Promise.all([
          getTests(u.language),
          getSimulators(u.language),
          getCourses(u.language),
        ]);
        setTests(ts);
        setSimulators(sims);
        setCourses(crs);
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
  if (screen.name === "course-list") {
    return (
      <CourseList
        user={user}
        courses={courses}
        onBack={() => setScreen({ name: "list" })}
        onOpen={async (id) => {
          const c = await getCourse(id, lang);
          setScreen({ name: "course-detail", course: c });
        }}
      />
    );
  }
  if (screen.name === "course-detail") {
    return (
      <CourseDetailView
        course={screen.course}
        onBack={async () => {
          setCourses(await getCourses(lang));
          setScreen({ name: "course-list" });
        }}
        onOpenLesson={async (id) => {
          const l = await getLesson(id, lang);
          setScreen({ name: "lesson", lesson: l });
        }}
      />
    );
  }
  if (screen.name === "lesson") {
    return (
      <LessonView
        lesson={screen.lesson}
        onBack={async (courseId) => {
          const c = await getCourse(courseId, lang);
          setScreen({ name: "course-detail", course: c });
        }}
      />
    );
  }
  return (
    <TestList
      user={user}
      tests={tests}
      onGoSimulator={() => setScreen({ name: "sim-list" })}
      onGoCourses={() => setScreen({ name: "course-list" })}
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
  onGoCourses,
}: {
  user: UserDto | null;
  tests: TestListItem[];
  onStart: (id: string) => void;
  onGoSimulator: () => void;
  onGoCourses: () => void;
}) {
  return (
    <div style={page}>
      <div style={{ marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>Malaka Pro</h2>
        <p style={{ margin: 0, opacity: 0.6, fontSize: 13 }}>{user?.fullName}</p>
      </div>
      <button onClick={onGoSimulator} style={{ ...primary, width: "100%", marginBottom: 8 }}>
        🎭 Simulyatorlar
      </button>
      <button onClick={onGoCourses} style={{ ...primary, width: "100%", marginBottom: 12 }}>
        📚 Kurslar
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

// ─────────────── Kurs / Dars (M3) ───────────────
function ProgressBar({ percent }: { percent: number }) {
  return (
    <div style={{ height: 6, borderRadius: 999, background: "#e2e8f0", width: "100%", marginTop: 6 }}>
      <div
        style={{
          height: 6,
          borderRadius: 999,
          width: `${Math.max(0, Math.min(100, percent))}%`,
          background: "#22c55e",
        }}
      />
    </div>
  );
}

function CourseList({
  user,
  courses,
  onOpen,
  onBack,
}: {
  user: UserDto | null;
  courses: CourseListItem[];
  onOpen: (id: string) => void;
  onBack: () => void;
}) {
  return (
    <div style={page}>
      <div style={{ marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>📚 Kurslar</h2>
        <p style={{ margin: 0, opacity: 0.6, fontSize: 13 }}>{user?.fullName}</p>
      </div>
      {courses.length === 0 && <p style={{ opacity: 0.6 }}>Hozircha kurs yo'q</p>}
      {courses.map((c) => (
        <button key={c.id} onClick={() => onOpen(c.id)} style={card}>
          <b>{c.title}</b>
          {c.description && <span style={{ opacity: 0.7, fontSize: 13 }}>{c.description}</span>}
          <span style={{ opacity: 0.6, fontSize: 12 }}>
            {c.completedCount}/{c.lessonsCount} dars · {c.isDemo ? "demo" : c.tier}
          </span>
          <ProgressBar percent={c.percentage} />
        </button>
      ))}
      <button onClick={onBack} style={{ ...primary, marginTop: 16, background: "#64748b" }}>
        ← Ortga
      </button>
    </div>
  );
}

function CourseDetailView({
  course,
  onOpenLesson,
  onBack,
}: {
  course: CourseDetail;
  onOpenLesson: (id: string) => void;
  onBack: () => void;
}) {
  const completed = course.lessons.filter((l) => l.completed).length;
  const percent = course.lessonsCount > 0 ? Math.round((completed / course.lessonsCount) * 100) : 0;
  return (
    <div style={page}>
      <h2 style={{ margin: 0 }}>{course.title}</h2>
      {course.description && <p style={{ opacity: 0.7, margin: "6px 0" }}>{course.description}</p>}
      <p style={{ opacity: 0.6, fontSize: 13, margin: "6px 0 0" }}>
        {completed}/{course.lessonsCount} dars tugatildi
      </p>
      <ProgressBar percent={percent} />
      <h3 style={{ margin: "16px 0 8px" }}>Darslar</h3>
      {course.lessons.length === 0 && <p style={{ opacity: 0.6 }}>Hozircha dars yo'q</p>}
      {course.lessons.map((l) => (
        <button key={l.id} onClick={() => onOpenLesson(l.id)} style={card}>
          <b>
            {l.completed ? "✅ " : ""}
            {l.order}. {l.title}
          </b>
          <span style={{ opacity: 0.6, fontSize: 12 }}>{l.completed ? "tugatildi" : "boshlanmagan"}</span>
        </button>
      ))}
      <button onClick={onBack} style={{ ...primary, marginTop: 16, background: "#64748b" }}>
        ← Kurslar
      </button>
    </div>
  );
}

function LessonView({
  lesson,
  onBack,
}: {
  lesson: LessonDetail;
  onBack: (courseId: string) => void;
}) {
  const [done, setDone] = useState(lesson.status === "completed");
  const [busy, setBusy] = useState(false);

  async function finish() {
    if (busy || done) return;
    setBusy(true);
    try {
      const attempt = await startLesson(lesson.id);
      await completeLesson(attempt.attemptId);
      setDone(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={page}>
      <h2 style={{ margin: 0 }}>{lesson.title}</h2>
      <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.6, marginTop: 12 }}>{lesson.body}</p>
      {done ? (
        <p style={{ fontWeight: 600, color: "#16a34a", marginTop: 16 }}>✅ Dars tugatildi</p>
      ) : (
        <button
          onClick={finish}
          disabled={busy}
          style={{ ...primary, width: "100%", marginTop: 16, background: "#22c55e" }}
        >
          Tugatdim
        </button>
      )}
      <button
        onClick={() => onBack(lesson.courseId)}
        style={{ ...primary, width: "100%", marginTop: 8, background: "#64748b" }}
      >
        ← Kursga qaytish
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
