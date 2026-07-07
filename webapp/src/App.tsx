import { useEffect, useRef, useState, type CSSProperties, type ChangeEvent, type ReactNode } from "react";
import type { UserDto } from "@malakapro/shared";
import { getTelegram } from "./telegram";
import {
  completeLesson,
  finishAttempt,
  finishDuel,
  finishSimulator,
  getCourse,
  getCourses,
  getLesson,
  getLiveTest,
  getLiveTests,
  joinLiveTest,
  getMaterials,
  getMaterialModule,
  getMaterialTopic,
  getFileDownload,
  fileStreamUrl,
  getProfile,
  getSimulators,
  getTests,
  login,
  startAttempt,
  startDuel,
  startLesson,
  startSimulator,
  submitAnswer,
  submitChoice,
  getTiers,
  getPaymentInstructions,
  getSubscriptionStatus,
  submitPaymentRequest,
  getMyPaymentRequests,
  getMyCertificates,
  getReferral,
  getLeaderboard,
  getUserStats,
  apiUrl,
} from "./api";
import type {
  AttemptStart,
  CourseDetail,
  CourseListItem,
  DuelResult,
  DuelStart,
  FinishResult,
  Leaderboard,
  LessonDetail,
  LiveAnswerResult,
  LiveJoinResult,
  LiveTestDetail,
  LiveTestListItem,
  MaterialFileRef,
  MaterialModuleDetail,
  MaterialModuleListItem,
  MaterialTopicDetail,
  SimulatorFinishResult,
  SimulatorListItem,
  SimulatorStart,
  StatMap,
  TestListItem,
  TierInfo,
  PaymentInstructions,
  PaymentRequestItem,
  SubscriptionStatus,
  CertificateItem,
  ReferralInfo,
  ProfileStats,
  UserLeaderboard,
} from "./types";
import { getSocket } from "./socket";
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
  | { name: "lesson"; lesson: LessonDetail }
  | { name: "material-list" }
  | { name: "material-detail"; module: MaterialModuleDetail }
  | { name: "material-topic"; topic: MaterialTopicDetail }
  | { name: "live-list" }
  | { name: "live-play"; test: LiveTestDetail; join: LiveJoinResult }
  | { name: "duel-play"; start: DuelStart }
  | { name: "duel-result"; result: DuelResult }
  | { name: "premium" }
  | { name: "leaderboard" }
  | { name: "certificates" }
  | { name: "profile" };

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
  const [materials, setMaterials] = useState<MaterialModuleListItem[]>([]);
  const [liveTests, setLiveTests] = useState<LiveTestListItem[]>([]);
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
        const [ts, sims, crs, mats, lts] = await Promise.all([
          getTests(u.language),
          getSimulators(u.language),
          getCourses(u.language),
          getMaterials(u.language),
          getLiveTests(u.language),
        ]);
        setTests(ts);
        setSimulators(sims);
        setCourses(crs);
        setMaterials(mats);
        setLiveTests(lts);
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
  if (screen.name === "material-list") {
    return (
      <MaterialList
        user={user}
        materials={materials}
        onBack={() => setScreen({ name: "list" })}
        onOpen={async (id) => {
          const m = await getMaterialModule(id, lang);
          setScreen({ name: "material-detail", module: m });
        }}
      />
    );
  }
  if (screen.name === "material-detail") {
    return (
      <MaterialDetailView
        module={screen.module}
        onBack={() => setScreen({ name: "material-list" })}
        onOpenTopic={async (id) => {
          const tp = await getMaterialTopic(id, lang);
          setScreen({ name: "material-topic", topic: tp });
        }}
      />
    );
  }
  if (screen.name === "material-topic") {
    return (
      <MaterialTopicView
        topic={screen.topic}
        onBack={async (moduleId) => {
          const m = await getMaterialModule(moduleId, lang);
          setScreen({ name: "material-detail", module: m });
        }}
      />
    );
  }
  if (screen.name === "live-list") {
    return (
      <LiveList
        user={user}
        liveTests={liveTests}
        onBack={() => setScreen({ name: "list" })}
        onJoin={async (id) => {
          const [test, join] = await Promise.all([getLiveTest(id, lang), joinLiveTest(id)]);
          setScreen({ name: "live-play", test, join });
        }}
        onDuel={async () => {
          const start = await startDuel(lang);
          setScreen({ name: "duel-play", start });
        }}
      />
    );
  }
  if (screen.name === "live-play") {
    return (
      <LivePlay
        test={screen.test}
        join={screen.join}
        onBack={() => setScreen({ name: "live-list" })}
      />
    );
  }
  if (screen.name === "duel-play") {
    return (
      <DuelPlay
        start={screen.start}
        onDone={(r) => setScreen({ name: "duel-result", result: r })}
      />
    );
  }
  if (screen.name === "duel-result") {
    return <DuelResultView result={screen.result} onBack={() => setScreen({ name: "live-list" })} />;
  }
  if (screen.name === "premium") {
    return <PremiumScreen user={user} onBack={() => setScreen({ name: "list" })} />;
  }
  if (screen.name === "leaderboard") {
    return <LeaderboardScreen onBack={() => setScreen({ name: "list" })} />;
  }
  if (screen.name === "certificates") {
    return <CertificatesScreen onBack={() => setScreen({ name: "list" })} />;
  }
  if (screen.name === "profile") {
    return <ProfileScreen user={user} onBack={() => setScreen({ name: "list" })} />;
  }
  return (
    <TestList
      user={user}
      tests={tests}
      onGoSimulator={() => setScreen({ name: "sim-list" })}
      onGoCourses={() => setScreen({ name: "course-list" })}
      onGoMaterials={() => setScreen({ name: "material-list" })}
      onGoLive={() => setScreen({ name: "live-list" })}
      onGoPremium={() => setScreen({ name: "premium" })}
      onGoLeaderboard={() => setScreen({ name: "leaderboard" })}
      onGoCertificates={() => setScreen({ name: "certificates" })}
      onGoProfile={() => setScreen({ name: "profile" })}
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
  onGoMaterials,
  onGoLive,
  onGoPremium,
  onGoLeaderboard,
  onGoCertificates,
  onGoProfile,
}: {
  user: UserDto | null;
  tests: TestListItem[];
  onStart: (id: string) => void;
  onGoSimulator: () => void;
  onGoCourses: () => void;
  onGoMaterials: () => void;
  onGoLive: () => void;
  onGoPremium: () => void;
  onGoLeaderboard: () => void;
  onGoCertificates: () => void;
  onGoProfile: () => void;
}) {
  return (
    <div style={page}>
      <div style={{ marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h2 style={{ margin: 0 }}>Malaka Pro {user?.isPremium ? "💎" : ""}</h2>
          <p style={{ margin: 0, opacity: 0.6, fontSize: 13 }}>{user?.fullName}</p>
        </div>
        <button onClick={onGoProfile} style={{ ...iconBtn }} title="Profil">
          👤
        </button>
      </div>
      <button onClick={onGoSimulator} style={{ ...primary, width: "100%", marginBottom: 8 }}>
        🎭 Simulyatorlar
      </button>
      <button onClick={onGoCourses} style={{ ...primary, width: "100%", marginBottom: 8 }}>
        📚 Kurslar
      </button>
      <button onClick={onGoMaterials} style={{ ...primary, width: "100%", marginBottom: 8 }}>
        📁 Materiallar
      </button>
      <button onClick={onGoLive} style={{ ...primary, width: "100%", marginBottom: 8, background: "#ef4444" }}>
        ⚡ Live + Duel
      </button>
      <button onClick={onGoLeaderboard} style={{ ...primary, width: "100%", marginBottom: 8, background: "#f59e0b" }}>
        🏆 Reyting
      </button>
      <button onClick={onGoCertificates} style={{ ...primary, width: "100%", marginBottom: 8, background: "#10b981" }}>
        🎓 Sertifikatlar
      </button>
      <button onClick={onGoPremium} style={{ ...primary, width: "100%", marginBottom: 12, background: "#8b5cf6" }}>
        💎 Premium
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

// ─────────────── Materiallar (M5) ───────────────
function fmtSize(bytes: number): string {
  if (bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function fileIcon(type: string): string {
  return type === "pdf" ? "📄" : type === "audio" ? "🎧" : type === "video" ? "🎬" : "📎";
}

function MaterialList({
  user,
  materials,
  onOpen,
  onBack,
}: {
  user: UserDto | null;
  materials: MaterialModuleListItem[];
  onOpen: (id: string) => void;
  onBack: () => void;
}) {
  return (
    <div style={page}>
      <div style={{ marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>📁 Materiallar</h2>
        <p style={{ margin: 0, opacity: 0.6, fontSize: 13 }}>{user?.fullName}</p>
      </div>
      {materials.length === 0 && <p style={{ opacity: 0.6 }}>Hozircha material yo'q</p>}
      {materials.map((m) => (
        <button key={m.id} onClick={() => onOpen(m.id)} style={card}>
          <b>
            {m.hasAccess ? "" : "🔒 "}
            {m.name}
          </b>
          {m.description && <span style={{ opacity: 0.7, fontSize: 13 }}>{m.description}</span>}
          <span style={{ opacity: 0.6, fontSize: 12 }}>
            {m.topicsCount} mavzu · {m.filesCount} fayl · {m.isDemo ? "demo" : m.tier}
          </span>
        </button>
      ))}
      <button onClick={onBack} style={{ ...primary, marginTop: 16, background: "#64748b" }}>
        ← Ortga
      </button>
    </div>
  );
}

function MaterialDetailView({
  module,
  onOpenTopic,
  onBack,
}: {
  module: MaterialModuleDetail;
  onOpenTopic: (id: string) => void;
  onBack: () => void;
}) {
  return (
    <div style={page}>
      <h2 style={{ margin: 0 }}>{module.name}</h2>
      {module.description && <p style={{ opacity: 0.7, margin: "6px 0" }}>{module.description}</p>}
      {!module.hasAccess && (
        <p style={{ color: "#b45309", fontSize: 13, margin: "6px 0 0" }}>
          🔒 Bu material premium — kirish uchun obuna kerak.
        </p>
      )}
      <h3 style={{ margin: "16px 0 8px" }}>Mavzular</h3>
      {module.topics.length === 0 && <p style={{ opacity: 0.6 }}>Hozircha mavzu yo'q</p>}
      {module.topics.map((tp) => (
        <button key={tp.id} onClick={() => onOpenTopic(tp.id)} style={card}>
          <b>
            {tp.order}. {tp.name}
          </b>
          <span style={{ opacity: 0.6, fontSize: 12 }}>{tp.filesCount} fayl</span>
        </button>
      ))}
      <button onClick={onBack} style={{ ...primary, marginTop: 16, background: "#64748b" }}>
        ← Materiallar
      </button>
    </div>
  );
}

function MaterialTopicView({
  topic,
  onBack,
}: {
  topic: MaterialTopicDetail;
  onBack: (moduleId: string) => void;
}) {
  const [active, setActive] = useState<MaterialFileRef | null>(null);

  async function openFile(f: MaterialFileRef) {
    // downloadUrl signed (nisbiy) URL — viewer uchun to'liq URL'ga aylantiramiz.
    // Agar mavjud bo'lmasa (server bermagan), yangi signed URL so'raymiz.
    let signed = f.downloadUrl;
    if (!signed) {
      const dl = await getFileDownload(f.id);
      signed = dl.url;
    }
    setActive({ ...f, downloadUrl: fileStreamUrl(signed) });
  }

  return (
    <div style={page}>
      <h2 style={{ margin: 0 }}>{topic.name}</h2>
      {!topic.hasAccess && (
        <p style={{ color: "#b45309", fontSize: 13, margin: "6px 0 0" }}>
          🔒 Bu material premium — kirish uchun obuna kerak.
        </p>
      )}
      <h3 style={{ margin: "16px 0 8px" }}>Fayllar</h3>
      {topic.files.length === 0 && <p style={{ opacity: 0.6 }}>Hozircha fayl yo'q</p>}
      {topic.files.map((f) => (
        <button
          key={f.id}
          onClick={() => topic.hasAccess && void openFile(f)}
          disabled={!topic.hasAccess}
          style={{ ...card, opacity: topic.hasAccess ? 1 : 0.5 }}
        >
          <b>
            {fileIcon(f.type)} {f.name}
          </b>
          <span style={{ opacity: 0.6, fontSize: 12 }}>
            {f.type}
            {fmtSize(f.sizeBytes) ? ` · ${fmtSize(f.sizeBytes)}` : ""}
          </span>
        </button>
      ))}

      {active && active.downloadUrl && (
        <div style={{ marginTop: 16 }}>
          <h3 style={{ margin: "0 0 8px" }}>{active.name}</h3>
          {active.type === "audio" && <audio controls src={active.downloadUrl} style={{ width: "100%" }} />}
          {active.type === "video" && (
            <video controls src={active.downloadUrl} style={{ width: "100%", borderRadius: 8 }} />
          )}
          {active.type === "pdf" && (
            <>
              <iframe
                title={active.name}
                src={active.downloadUrl}
                style={{ width: "100%", height: 420, border: "1px solid #e2e8f0", borderRadius: 8 }}
              />
              <a
                href={active.downloadUrl}
                target="_blank"
                rel="noreferrer"
                style={{ display: "inline-block", marginTop: 8, color: "#2563eb" }}
              >
                Yangi oynada ochish ↗
              </a>
            </>
          )}
          {active.type !== "audio" && active.type !== "video" && active.type !== "pdf" && (
            <a href={active.downloadUrl} target="_blank" rel="noreferrer" style={{ color: "#2563eb" }}>
              Yuklab olish ↗
            </a>
          )}
        </div>
      )}

      <button
        onClick={() => onBack(topic.moduleId)}
        style={{ ...primary, width: "100%", marginTop: 16, background: "#64748b" }}
      >
        ← Mavzular
      </button>
    </div>
  );
}

// ─────────────── Live + Duel (M4) ───────────────
function LiveList({
  user,
  liveTests,
  onJoin,
  onDuel,
  onBack,
}: {
  user: UserDto | null;
  liveTests: LiveTestListItem[];
  onJoin: (id: string) => void;
  onDuel: () => void;
  onBack: () => void;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <div style={page}>
      <div style={{ marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>⚡ Live + Duel</h2>
        <p style={{ margin: 0, opacity: 0.6, fontSize: 13 }}>{user?.fullName}</p>
      </div>
      <button
        onClick={async () => {
          if (busy) return;
          setBusy(true);
          try {
            await onDuel();
          } finally {
            setBusy(false);
          }
        }}
        disabled={busy}
        style={{ ...primary, width: "100%", marginBottom: 16, background: "#8b5cf6" }}
      >
        ⚔️ Duel (bot bilan)
      </button>
      <h3 style={{ margin: "0 0 8px" }}>Jonli testlar</h3>
      {liveTests.length === 0 && <p style={{ opacity: 0.6 }}>Hozircha jonli test yo'q</p>}
      {liveTests.map((lt) => (
        <button
          key={lt.id}
          onClick={() => onJoin(lt.id)}
          style={{ ...card, borderLeft: "4px solid #ef4444" }}
        >
          <b>{lt.name}</b>
          {lt.description && <span style={{ opacity: 0.7, fontSize: 13 }}>{lt.description}</span>}
          <span style={{ opacity: 0.6, fontSize: 12 }}>
            {lt.questionCount} savol · {lt.basePoints} ball · {lt.isPremium ? "premium" : lt.tier}
          </span>
        </button>
      ))}
      <button onClick={onBack} style={{ ...primary, marginTop: 16, background: "#64748b" }}>
        ← Ortga
      </button>
    </div>
  );
}

function Leaderboard({ board }: { board: Leaderboard | null }) {
  if (!board || board.leaderboard.length === 0) {
    return <p style={{ opacity: 0.6, fontSize: 13 }}>Reyting hali bo'sh</p>;
  }
  return (
    <div style={{ margin: "8px 0 16px" }}>
      {board.leaderboard.slice(0, 10).map((r) => (
        <div
          key={r.userId}
          style={{
            display: "flex",
            justifyContent: "space-between",
            padding: "6px 10px",
            borderRadius: 8,
            background: r.rank === 1 ? "#fef3c7" : "#f1f5f9",
            marginBottom: 4,
            fontSize: 14,
          }}
        >
          <span>
            {r.rank}. {r.fullName ?? r.userId.slice(0, 6)} {r.isCompleted ? "✅" : ""}
          </span>
          <b>{r.score}</b>
        </div>
      ))}
    </div>
  );
}

function LivePlay({
  test,
  join,
  onBack,
}: {
  test: LiveTestDetail;
  join: LiveJoinResult;
  onBack: () => void;
}) {
  const [i, setI] = useState(0);
  const [feedback, setFeedback] = useState<boolean | null>(null);
  const [score, setScore] = useState(join.score);
  const [board, setBoard] = useState<Leaderboard | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const q = test.questions[i];
  const socketRef = useRef(getSocket());

  useEffect(() => {
    const socket = socketRef.current;
    const onLeaderboard = (b: Leaderboard) => setBoard(b);
    const onAnswerResult = (r: LiveAnswerResult) => {
      setFeedback(r.isCorrect);
      setScore(r.score);
    };
    socket.on("leaderboard_update", onLeaderboard);
    socket.on("answer_result", onAnswerResult);
    socket.emit("join_session", { liveTestId: test.id });
    return () => {
      socket.off("leaderboard_update", onLeaderboard);
      socket.off("answer_result", onAnswerResult);
    };
  }, [test.id]);

  function pick(optId: string) {
    if (busy || feedback !== null || !q) return;
    setBusy(true);
    socketRef.current.emit("answer", {
      sessionId: join.sessionId,
      questionId: q.id,
      optionId: optId,
    });
    // answer_result event feedback'ni o'rnatadi; busy'ni qisqa vaqtdan keyin ozod qilamiz.
    setTimeout(() => setBusy(false), 300);
  }

  function next() {
    setFeedback(null);
    if (i + 1 < test.questions.length) {
      setI(i + 1);
    } else {
      socketRef.current.emit("complete", { sessionId: join.sessionId });
      setDone(true);
    }
  }

  if (done) {
    return (
      <div style={page}>
        <h2 style={{ margin: 0 }}>⚡ {test.name}</h2>
        <p style={{ fontSize: 32, fontWeight: 700, margin: "12px 0" }}>{score} ball</p>
        <h3 style={{ margin: "8px 0" }}>Reyting</h3>
        <Leaderboard board={board} />
        <button onClick={onBack} style={{ ...primary, width: "100%", background: "#64748b" }}>
          ← Ortga
        </button>
      </div>
    );
  }

  if (!q) {
    return (
      <div style={page}>
        <p style={{ opacity: 0.6 }}>Bu jonli testda savol yo'q</p>
        <button onClick={onBack} style={{ ...primary, background: "#64748b" }}>
          ← Ortga
        </button>
      </div>
    );
  }

  return (
    <div style={page}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <p style={{ opacity: 0.6, margin: 0 }}>
          {i + 1} / {test.questions.length}
        </p>
        <b style={{ color: "#ef4444" }}>⚡ {score}</b>
      </div>
      <Leaderboard board={board} />
      <h3 style={{ marginTop: 4 }}>{q.content}</h3>
      {q.options.map((o) => (
        <button key={o.id} onClick={() => pick(o.id)} disabled={feedback !== null} style={card}>
          {o.text}
        </button>
      ))}
      {feedback !== null && (
        <div style={{ marginTop: 14 }}>
          <p style={{ fontWeight: 600 }}>{feedback ? "✅ To'g'ri" : "❌ Xato"}</p>
          <button onClick={next} style={primary}>
            {i + 1 < test.questions.length ? "Keyingi" : "Yakunlash"}
          </button>
        </div>
      )}
    </div>
  );
}

function DuelPlay({ start, onDone }: { start: DuelStart; onDone: (r: DuelResult) => void }) {
  const [i, setI] = useState(0);
  const [feedback, setFeedback] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [busy, setBusy] = useState(false);
  const q = start.questions[i];
  const socketRef = useRef(getSocket());

  useEffect(() => {
    const socket = socketRef.current;
    const onResult = (r: { isCorrect: boolean; score: number }) => {
      setFeedback(r.isCorrect);
      setScore(r.score);
    };
    socket.on("duel_answer_result", onResult);
    return () => {
      socket.off("duel_answer_result", onResult);
    };
  }, []);

  function pick(optId: string) {
    if (busy || feedback !== null || !q) return;
    setBusy(true);
    socketRef.current.emit("duel_answer", {
      duelId: start.duelId,
      questionId: q.id,
      optionId: optId,
    });
    setTimeout(() => setBusy(false), 300);
  }

  async function next() {
    setFeedback(null);
    if (i + 1 < start.questions.length) {
      setI(i + 1);
    } else {
      onDone(await finishDuel(start.duelId));
    }
  }

  if (!q) {
    return (
      <div style={page}>
        <p style={{ opacity: 0.6 }}>Duelda savol yo'q</p>
      </div>
    );
  }

  return (
    <div style={page}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <p style={{ opacity: 0.6, margin: 0 }}>
          ⚔️ {i + 1} / {start.questions.length} {start.vsBot ? "· 🤖 bot bilan" : ""}
        </p>
        <b style={{ color: "#8b5cf6" }}>{score}</b>
      </div>
      <h3 style={{ marginTop: 8 }}>{q.content}</h3>
      {q.options.map((o) => (
        <button key={o.id} onClick={() => pick(o.id)} disabled={feedback !== null} style={card}>
          {o.text}
        </button>
      ))}
      {feedback !== null && (
        <div style={{ marginTop: 14 }}>
          <p style={{ fontWeight: 600 }}>{feedback ? "✅ To'g'ri" : "❌ Xato"}</p>
          <button onClick={next} style={{ ...primary, background: "#8b5cf6" }}>
            {i + 1 < start.questions.length ? "Keyingi" : "Yakunlash"}
          </button>
        </div>
      )}
    </div>
  );
}

function DuelResultView({ result, onBack }: { result: DuelResult; onBack: () => void }) {
  const youWon = result.winner === "user1";
  const draw = result.winner === "draw";
  return (
    <Center>
      <h2 style={{ margin: 0 }}>⚔️ Duel natijasi</h2>
      <div style={{ fontSize: 56 }}>{draw ? "🤝" : youWon ? "🏆" : "😔"}</div>
      <div style={{ fontSize: 22, fontWeight: 700 }}>
        {draw ? "Durrang" : youWon ? "G'alaba!" : "Mag'lubiyat"}
      </div>
      <div style={{ display: "flex", gap: 24, marginTop: 12 }}>
        <div>
          <div style={{ opacity: 0.6, fontSize: 13 }}>{result.user1.fullName}</div>
          <div style={{ fontSize: 28, fontWeight: 700 }}>{result.score1}</div>
        </div>
        <div style={{ fontSize: 24, alignSelf: "center" }}>vs</div>
        <div>
          <div style={{ opacity: 0.6, fontSize: 13 }}>{result.user2.fullName}</div>
          <div style={{ fontSize: 28, fontWeight: 700 }}>{result.score2}</div>
        </div>
      </div>
      <button onClick={onBack} style={{ ...primary, marginTop: 16 }}>
        ← Ortga
      </button>
    </Center>
  );
}

// ─────────────── Premium / To'lov / Sertifikat / Profil (M6) ───────────────
function fmtSum(amount: number): string {
  if (!amount) return "—";
  return `${amount.toLocaleString("ru-RU")} so'm`;
}

function PremiumScreen({ user, onBack }: { user: UserDto | null; onBack: () => void }) {
  const [tiers, setTiers] = useState<TierInfo[]>([]);
  const [status, setStatus] = useState<SubscriptionStatus | null>(null);
  const [requests, setRequests] = useState<PaymentRequestItem[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [instr, setInstr] = useState<PaymentInstructions | null>(null);
  const [receipt, setReceipt] = useState<{ base64: string; ext: string; mime: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function refresh() {
    const [t2, st, rq] = await Promise.all([getTiers(), getSubscriptionStatus(), getMyPaymentRequests()]);
    setTiers(t2);
    setStatus(st);
    setRequests(rq);
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function choose(tier: string) {
    setSelected(tier);
    setMsg("");
    setReceipt(null);
    setInstr(await getPaymentInstructions(tier));
  }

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
    if (!selected || busy) return;
    setBusy(true);
    setMsg("");
    try {
      await submitPaymentRequest({ tier: selected, ...(receipt ?? {}) });
      setMsg("✅ So'rovingiz yuborildi. Admin tasdiqlagach premium faollashadi.");
      setSelected(null);
      setInstr(null);
      setReceipt(null);
      await refresh();
    } catch (e) {
      setMsg("⚠️ " + (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={page}>
      <h2 style={{ margin: 0 }}>💎 Premium</h2>
      {status && (
        <p style={{ opacity: 0.7, fontSize: 13, margin: "6px 0" }}>
          Joriy: <b>{status.tier}</b>
          {status.expiresAt ? ` · ${new Date(status.expiresAt).toISOString().slice(0, 10)} gacha` : ""}
          {user?.isPremium ? " 💎" : ""}
        </p>
      )}

      {tiers.map((t2) => (
        <div key={t2.tier} style={{ ...card, cursor: "default" }}>
          <b>
            {t2.tier === "pro" ? "🏆 " : t2.tier === "standart" ? "⭐ " : ""}
            {t2.name} — {t2.price ? fmtSum(t2.price) : "Bepul"}
          </b>
          <ul style={{ margin: "6px 0", paddingLeft: 18, opacity: 0.75, fontSize: 13 }}>
            {t2.features.map((f, i) => (
              <li key={i}>{f}</li>
            ))}
          </ul>
          {t2.tier !== "free" && (
            <button
              onClick={() => void choose(t2.tier)}
              style={{ ...primary, marginTop: 4, background: "#8b5cf6" }}
            >
              To'lash
            </button>
          )}
        </div>
      ))}

      {instr && selected && (
        <div style={{ ...card, cursor: "default", background: "#f8fafc" }}>
          <b>To'lov ko'rsatmalari ({selected})</b>
          <p style={{ margin: "6px 0", fontSize: 14 }}>
            Summa: <b>{fmtSum(instr.instructions.amount)}</b>
          </p>
          {instr.instructions.cardNumber && (
            <p style={{ margin: "2px 0", fontSize: 14 }}>
              Karta: <b>{instr.instructions.cardNumber}</b>
            </p>
          )}
          {instr.instructions.cardHolder && (
            <p style={{ margin: "2px 0", fontSize: 14 }}>Egasi: {instr.instructions.cardHolder}</p>
          )}
          {instr.instructions.instructions && (
            <p style={{ margin: "6px 0", fontSize: 13, opacity: 0.75 }}>
              {instr.instructions.instructions}
            </p>
          )}
          <label style={{ fontSize: 13, opacity: 0.75, marginTop: 6 }}>Chek rasmini yuklang:</label>
          <input type="file" accept="image/*" onChange={onFile} style={{ margin: "6px 0" }} />
          {receipt && <p style={{ fontSize: 12, color: "#16a34a" }}>✅ Chek tanlandi</p>}
          <button
            onClick={submit}
            disabled={busy}
            style={{ ...primary, marginTop: 6, width: "100%", background: "#22c55e" }}
          >
            So'rov yuborish
          </button>
        </div>
      )}

      {msg && <p style={{ fontSize: 14, margin: "8px 0" }}>{msg}</p>}

      {requests.length > 0 && (
        <>
          <h3 style={{ margin: "16px 0 8px" }}>Mening so'rovlarim</h3>
          {requests.map((r) => (
            <div key={r.id} style={{ ...card, cursor: "default" }}>
              <b>
                {r.tier} · {fmtSum(r.amount)}
              </b>
              <span style={{ fontSize: 13, opacity: 0.7 }}>
                {r.status === "approved"
                  ? "✅ tasdiqlangan"
                  : r.status === "rejected"
                    ? "❌ rad etilgan"
                    : "⏳ ko'rib chiqilmoqda"}
                {r.note ? ` · ${r.note}` : ""}
              </span>
            </div>
          ))}
        </>
      )}

      <button onClick={onBack} style={{ ...primary, marginTop: 16, background: "#64748b" }}>
        ← Ortga
      </button>
    </div>
  );
}

function LeaderboardScreen({ onBack }: { onBack: () => void }) {
  const [period, setPeriod] = useState<"week" | "all">("all");
  const [board, setBoard] = useState<UserLeaderboard | null>(null);

  useEffect(() => {
    void (async () => setBoard(await getLeaderboard(period)))();
  }, [period]);

  return (
    <div style={page}>
      <h2 style={{ margin: 0 }}>🏆 Reyting</h2>
      <div style={{ display: "flex", gap: 8, margin: "12px 0" }}>
        <button
          onClick={() => setPeriod("week")}
          style={{ ...primary, flex: 1, background: period === "week" ? "#f59e0b" : "#94a3b8" }}
        >
          Hafta
        </button>
        <button
          onClick={() => setPeriod("all")}
          style={{ ...primary, flex: 1, background: period === "all" ? "#f59e0b" : "#94a3b8" }}
        >
          Umumiy
        </button>
      </div>
      {!board || board.leaderboard.length === 0 ? (
        <p style={{ opacity: 0.6 }}>Reyting hali bo'sh</p>
      ) : (
        board.leaderboard.map((r) => (
          <div
            key={r.userId}
            style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "8px 12px",
              borderRadius: 8,
              background: r.rank === 1 ? "#fef3c7" : r.rank <= 3 ? "#fef9c3" : "#f1f5f9",
              marginBottom: 4,
              fontSize: 14,
            }}
          >
            <span>
              {r.rank === 1 ? "🥇" : r.rank === 2 ? "🥈" : r.rank === 3 ? "🥉" : `${r.rank}.`}{" "}
              {r.fullName ?? r.userId.slice(0, 6)}
            </span>
            <b>{r.totalScore}</b>
          </div>
        ))
      )}
      <button onClick={onBack} style={{ ...primary, marginTop: 16, background: "#64748b" }}>
        ← Ortga
      </button>
    </div>
  );
}

function CertificatesScreen({ onBack }: { onBack: () => void }) {
  const [certs, setCerts] = useState<CertificateItem[]>([]);

  useEffect(() => {
    void (async () => setCerts(await getMyCertificates()))();
  }, []);

  return (
    <div style={page}>
      <h2 style={{ margin: 0 }}>🎓 Sertifikatlar</h2>
      {certs.length === 0 && (
        <p style={{ opacity: 0.6, marginTop: 12 }}>
          Hozircha sertifikat yo'q. Testni yuqori ball bilan yakunlang.
        </p>
      )}
      {certs.map((c) => (
        <div key={c.id} style={{ ...card, cursor: "default" }}>
          <b>{c.title}</b>
          <span style={{ fontSize: 12, opacity: 0.6 }}>
            {c.code} · {new Date(c.issuedAt).toISOString().slice(0, 10)}
          </span>
          <div style={{ display: "flex", gap: 12, marginTop: 6 }}>
            {c.pdfUrl && (
              <a href={apiUrl(c.pdfUrl)} target="_blank" rel="noreferrer" style={{ color: "#2563eb", fontSize: 14 }}>
                PDF ↗
              </a>
            )}
            <a href={c.verifyPath} target="_blank" rel="noreferrer" style={{ color: "#10b981", fontSize: 14 }}>
              Tekshirish ↗
            </a>
          </div>
        </div>
      ))}
      <button onClick={onBack} style={{ ...primary, marginTop: 16, background: "#64748b" }}>
        ← Ortga
      </button>
    </div>
  );
}

function ProfileScreen({ user, onBack }: { user: UserDto | null; onBack: () => void }) {
  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [ref, setRef] = useState<ReferralInfo | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    void (async () => {
      const [s, r] = await Promise.all([getUserStats(), getReferral()]);
      setStats(s);
      setRef(r);
    })();
  }, []);

  function copyLink() {
    if (!ref) return;
    void navigator.clipboard?.writeText(ref.link).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }

  return (
    <div style={page}>
      <h2 style={{ margin: 0 }}>👤 Profil</h2>
      <p style={{ opacity: 0.6, fontSize: 13, margin: "4px 0 12px" }}>
        {user?.fullName} {user?.isPremium ? "· 💎 Premium" : ""}
      </p>

      {stats && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
          <StatBox label="Testlar" value={stats.testsCompleted} />
          <StatBox label="O'rtacha" value={`${stats.avgPercent}%`} />
          <StatBox label="Eng yaxshi" value={`${stats.bestPercent}%`} />
          <StatBox label="Simulyator" value={stats.simulatorsCompleted} />
          <StatBox label="Darslar" value={stats.lessonsCompleted} />
          <StatBox label="Sertifikat" value={stats.certificates} />
        </div>
      )}

      {ref && (
        <div style={{ ...card, cursor: "default" }}>
          <b>🎁 Referral</b>
          <span style={{ fontSize: 13, opacity: 0.7 }}>
            {ref.count} do'st taklif qilingan · {ref.rewardDays} premium-kun
          </span>
          <div
            style={{
              marginTop: 6,
              fontSize: 12,
              wordBreak: "break-all",
              padding: "6px 8px",
              background: "#f1f5f9",
              borderRadius: 8,
            }}
          >
            {ref.link}
          </div>
          <button onClick={copyLink} style={{ ...primary, marginTop: 8, background: "#8b5cf6" }}>
            {copied ? "✅ Nusxalandi" : "Havolani nusxalash"}
          </button>
        </div>
      )}

      <button onClick={onBack} style={{ ...primary, marginTop: 16, background: "#64748b" }}>
        ← Ortga
      </button>
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: number | string }) {
  return (
    <div
      style={{
        flex: "1 1 30%",
        minWidth: 90,
        padding: "10px 8px",
        borderRadius: 12,
        background: "#f1f5f9",
        textAlign: "center",
      }}
    >
      <div style={{ fontSize: 22, fontWeight: 700 }}>{value}</div>
      <div style={{ fontSize: 12, opacity: 0.6 }}>{label}</div>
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

const iconBtn: CSSProperties = {
  border: "1px solid #e2e8f0",
  borderRadius: 999,
  background: "#fff",
  width: 40,
  height: 40,
  fontSize: 18,
  cursor: "pointer",
};
