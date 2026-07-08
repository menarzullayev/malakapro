import { Component, useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import type { UserDto } from "@malakapro/shared";
import { getTelegram, haptic } from "./telegram";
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
  getAdminAnalytics,
  getAdminPaymentRequests,
  reviewAdminPaymentRequest,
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
  AdminAnalytics,
  AdminPaymentRequest,
} from "./types";
import { getSocket } from "./socket";
import { t, normLang, LANGS, LANG_LABEL, type Lang } from "./i18n";
import { colors, page, card, primary, iconBtn, btn, navCard, iconBadge, pill, sectionTitle, gradBtn, heroCard, radius } from "./theme";
import { ProgressRing, StatTiles, Badge, HeroHeader } from "./ui";
import { Shell, Header, BottomNav } from "./shell/Chrome";
import type { TabId } from "./shell/Chrome";
import { Home } from "./screens/Home";

const LANG_KEY = "malakapro_lang";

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
  | { name: "profile" }
  | { name: "admin" };

/** Foydalanuvchi admin/superadmin ekanini tekshiradi (role-gate). */
function isAdmin(user: UserDto | null): boolean {
  return user?.role === "admin" || user?.role === "superadmin";
}

/** [FIX-3] Global xato toast + sessiya tugaganda qayta-login (api.ts eventlarini tinglaydi). */
function GlobalErrorToast() {
  const [toast, setToast] = useState("");
  useEffect(() => {
    const onErr = (e: Event) => setToast((e as CustomEvent<string>).detail || "Xato");
    const onReauth = () => window.location.reload();
    window.addEventListener("mp:api-error", onErr);
    window.addEventListener("mp:reauth", onReauth);
    return () => {
      window.removeEventListener("mp:api-error", onErr);
      window.removeEventListener("mp:reauth", onReauth);
    };
  }, []);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), 4000);
    return () => clearTimeout(id);
  }, [toast]);
  if (!toast) return null;
  return (
    <div
      onClick={() => setToast("")}
      style={{
        position: "fixed",
        left: 16,
        right: 16,
        bottom: 20,
        zIndex: 9999,
        background: colors.text,
        color: colors.surface,
        padding: "12px 16px",
        borderRadius: 12,
        fontSize: 14,
        textAlign: "center",
        cursor: "pointer",
        boxShadow: "0 4px 20px rgba(0,0,0,0.25)",
      }}
    >
      {toast}
    </div>
  );
}

/** [FIX-4] Global ErrorBoundary — oq-ekran o'rniga tiklanadigan xato UI. */
class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            minHeight: "100vh",
            gap: 12,
            padding: 24,
            textAlign: "center",
            fontFamily: "system-ui, sans-serif",
            color: colors.text,
          }}
        >
          <p style={{ fontSize: 15, margin: 0 }}>⚠️ Xatolik yuz berdi</p>
          <button style={primary} onClick={() => location.reload()}>
            Qayta yuklash
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <GlobalErrorToast />
      <AppInner />
    </ErrorBoundary>
  );
}

function AppInner() {
  const [lang, setLangState] = useState<Lang>("uz");
  const [user, setUser] = useState<UserDto | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [err, setErr] = useState("");
  const [tests, setTests] = useState<TestListItem[]>([]);
  const [simulators, setSimulators] = useState<SimulatorListItem[]>([]);
  const [courses, setCourses] = useState<CourseListItem[]>([]);
  const [materials, setMaterials] = useState<MaterialModuleListItem[]>([]);
  const [liveTests, setLiveTests] = useState<LiveTestListItem[]>([]);
  const [screen, setScreen] = useState<Screen>({ name: "list" });
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [fullscreen, setFullscreen] = useState(false);

  // [Spec] Tema/zichlikni root data-atributiga o'rnatamiz (styles.css CSS var'lari shu orqali).
  useEffect(() => {
    const root = document.documentElement;
    let initial: "light" | "dark" = "light";
    try {
      const saved = localStorage.getItem("mp_theme");
      if (saved === "dark" || saved === "light") initial = saved;
      else if (root.dataset.theme === "dark") initial = "dark";
    } catch {
      /* localStorage yo'q */
    }
    setTheme(initial);
    root.dataset.theme = initial;
    root.dataset.density = "comfortable";
  }, []);

  function toggleTheme() {
    setTheme((prev) => {
      const nextTheme = prev === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = nextTheme;
      try {
        localStorage.setItem("mp_theme", nextTheme);
      } catch {
        /* localStorage yo'q */
      }
      return nextTheme;
    });
  }

  function toggleFull() {
    setFullscreen((v) => !v);
  }

  function setLang(l: Lang) {
    setLangState(l);
    try {
      localStorage.setItem(LANG_KEY, l);
    } catch {
      /* localStorage yo'q — e'tibor bermaymiz */
    }
  }

  // Til almashganda joriy tilга mos kontentni qayta yuklaymiz.
  async function changeLang(l: Lang) {
    if (l === lang) return;
    setLang(l);
    try {
      const [ts, sims, crs, mats, lts] = await Promise.all([
        getTests(l),
        getSimulators(l),
        getCourses(l),
        getMaterials(l),
        getLiveTests(l),
      ]);
      setTests(ts);
      setSimulators(sims);
      setCourses(crs);
      setMaterials(mats);
      setLiveTests(lts);
    } catch {
      /* qayta yuklash muvaffaqiyatsiz — joriy ro'yxat qoladi */
    }
  }

  useEffect(() => {
    const tg = getTelegram();
    tg?.ready();
    tg?.expand();
    const stored = (() => {
      try {
        return localStorage.getItem(LANG_KEY);
      } catch {
        return null;
      }
    })();
    const initial = normLang(stored ?? tg?.initDataUnsafe?.user?.language_code);
    setLangState(initial);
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
        // Foydalanuvchi ilgari til tanlagan bo'lsa — o'shani, aks holda profil tilini.
        const effective = normLang(stored ?? u.language);
        setLangState(effective);
        const [ts, sims, crs, mats, lts] = await Promise.all([
          getTests(effective),
          getSimulators(effective),
          getCourses(effective),
          getMaterials(effective),
          getLiveTests(effective),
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

  // [FIX-5] Joriy ekranning "ortga" nishoni — inline onBack'lar bilan bir xil.
  async function goBack() {
    switch (screen.name) {
      case "sim-run":
      case "sim-result":
        setScreen({ name: "sim-list" });
        break;
      case "course-detail":
        setCourses(await getCourses(lang));
        setScreen({ name: "course-list" });
        break;
      case "lesson": {
        const c = await getCourse(screen.lesson.courseId, lang);
        setScreen({ name: "course-detail", course: c });
        break;
      }
      case "material-detail":
        setScreen({ name: "material-list" });
        break;
      case "material-topic": {
        const m = await getMaterialModule(screen.topic.moduleId, lang);
        setScreen({ name: "material-detail", module: m });
        break;
      }
      case "live-play":
      case "duel-play":
      case "duel-result":
        setScreen({ name: "live-list" });
        break;
      default:
        setScreen({ name: "list" });
    }
  }

  // [FIX-5] Telegram native BackButton — "list"dan tashqari barcha ekranlarda.
  useEffect(() => {
    const bb = getTelegram()?.BackButton;
    if (!bb) return;
    if (screen.name === "list") {
      bb.hide();
      return;
    }
    const handler = () => void goBack();
    bb.onClick(handler);
    bb.show();
    return () => {
      bb.offClick(handler);
      bb.hide();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, lang]);

  if (phase === "loading") return <Center>{t(lang, "loading")}</Center>;
  if (phase === "no-tg") return <Center>📱 {t(lang, "open_in_tg")}</Center>;
  if (phase === "error")
    return (
      <Center>
        <div style={{ fontSize: 40 }}>⚠️</div>
        <b>{t(lang, "error")}</b>
        <p style={{ opacity: 0.6, fontSize: 13 }}>{err}</p>
      </Center>
    );

  // [Spec] Har ekran uchun chrome meta: immersive (header/nav yashirin), brand/back, tab, sarlavha.
  function chromeMeta(name: Screen["name"]): {
    immersive: boolean;
    brand: boolean;
    back: boolean;
    tab: TabId;
    title: string;
    sub?: string;
  } {
    switch (name) {
      case "list":
        return { immersive: false, brand: true, back: false, tab: "home", title: "Malaka Pro", sub: t(lang, "h_home_sub") };
      case "sim-list":
        return { immersive: false, brand: false, back: true, tab: "interaktiv", title: t(lang, "simulators_title") };
      case "course-list":
        return { immersive: false, brand: false, back: true, tab: "interaktiv", title: t(lang, "courses_title") };
      case "material-list":
        return { immersive: false, brand: true, back: false, tab: "materials", title: t(lang, "materials_title") };
      case "live-list":
        return { immersive: false, brand: true, back: false, tab: "live", title: t(lang, "live_title") };
      case "leaderboard":
        return { immersive: false, brand: true, back: false, tab: "natijalar", title: t(lang, "nav_leaderboard") };
      case "certificates":
        return { immersive: false, brand: false, back: true, tab: "profile", title: t(lang, "certificates_title") };
      case "profile":
        return { immersive: false, brand: true, back: false, tab: "profile", title: t(lang, "profile_title") };
      case "premium":
        return { immersive: false, brand: false, back: true, tab: "home", title: t(lang, "premium_title") };
      default:
        return { immersive: true, brand: false, back: true, tab: "home", title: "" };
    }
  }

  // Pastki nav tab bosilganda mavjud setScreen o'tishlariga bog'laymiz.
  function onTab(id: TabId) {
    switch (id) {
      case "home":
      case "tests":
        setScreen({ name: "list" });
        break;
      case "materials":
        setScreen({ name: "material-list" });
        break;
      case "interaktiv":
        setScreen({ name: "sim-list" }); // TODO: kelgusi run — interaktiv hub (duel/kurs/sim)
        break;
      case "live":
        setScreen({ name: "live-list" });
        break;
      case "natijalar":
        setScreen({ name: "leaderboard" });
        break;
      case "profile":
        setScreen({ name: "profile" });
        break;
    }
  }

  const meta = chromeMeta(screen.name);
  const body: ReactNode = ((): ReactNode => {
  if (screen.name === "test") {
    return (
      <TestRunner lang={lang} attempt={screen.attempt} onDone={(r) => setScreen({ name: "result", result: r })} />
    );
  }
  if (screen.name === "result") {
    return <Result lang={lang} result={screen.result} onBack={() => setScreen({ name: "list" })} />;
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
    return <SimulatorResult lang={lang} result={screen.result} onBack={() => setScreen({ name: "sim-list" })} />;
  }
  if (screen.name === "sim-list") {
    return (
      <SimulatorList
        lang={lang}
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
        lang={lang}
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
        lang={lang}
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
        lang={lang}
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
        lang={lang}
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
        lang={lang}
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
        lang={lang}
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
        lang={lang}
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
        lang={lang}
        test={screen.test}
        join={screen.join}
        onBack={() => setScreen({ name: "live-list" })}
      />
    );
  }
  if (screen.name === "duel-play") {
    return (
      <DuelPlay
        lang={lang}
        start={screen.start}
        onDone={(r) => setScreen({ name: "duel-result", result: r })}
      />
    );
  }
  if (screen.name === "duel-result") {
    return <DuelResultView lang={lang} result={screen.result} onBack={() => setScreen({ name: "live-list" })} />;
  }
  if (screen.name === "premium") {
    return <PremiumScreen lang={lang} user={user} onBack={() => setScreen({ name: "list" })} />;
  }
  if (screen.name === "leaderboard") {
    return <LeaderboardScreen lang={lang} onBack={() => setScreen({ name: "list" })} />;
  }
  if (screen.name === "certificates") {
    return <CertificatesScreen lang={lang} onBack={() => setScreen({ name: "list" })} />;
  }
  if (screen.name === "profile") {
    return (
      <ProfileScreen
        lang={lang}
        user={user}
        onChangeLang={changeLang}
        onBack={() => setScreen({ name: "list" })}
      />
    );
  }
  if (screen.name === "admin" && isAdmin(user)) {
    return <AdminScreen lang={lang} onBack={() => setScreen({ name: "list" })} />;
  }
  // Bosh ekran — spec Home dashboard (eski tugmalar ro'yxati o'rniga).
  return (
    <Home
      lang={lang}
      user={user}
      tests={tests}
      liveTests={liveTests}
      onStartTest={async (id) => {
        const a = await startAttempt(id, lang);
        setScreen({ name: "test", attempt: a });
      }}
      onGoTests={async () => {
        if (tests[0]) {
          const a = await startAttempt(tests[0].id, lang);
          setScreen({ name: "test", attempt: a });
        }
      }}
      onGoSim={() => setScreen({ name: "sim-list" })}
      onGoCourses={() => setScreen({ name: "course-list" })}
      onGoMaterials={() => setScreen({ name: "material-list" })}
      onGoLive={() => setScreen({ name: "live-list" })}
      onGoDuel={() => setScreen({ name: "live-list" })}
      onGoReyting={() => setScreen({ name: "leaderboard" })}
      onGoPremium={() => setScreen({ name: "premium" })}
    />
  );
  })();

  if (meta.immersive) return body;
  return (
    <Shell
      header={
        <Header
          showBack={meta.back}
          showBrand={meta.brand}
          title={meta.title}
          sub={meta.sub}
          lang={lang}
          onLang={changeLang}
          fullscreen={fullscreen}
          onToggleFull={toggleFull}
          theme={theme}
          onToggleTheme={toggleTheme}
          onBack={() => void goBack()}
        />
      }
      nav={<BottomNav active={meta.tab} onSelect={onTab} lang={lang} />}
    >
      {body}
    </Shell>
  );
}

// ─────────────── Umumiy kichik komponentlar ───────────────
function BackButton({ lang, onClick, label }: { lang: string; onClick: () => void; label?: string }) {
  return (
    <button onClick={onClick} style={btn(colors.slate, { marginTop: 16 })}>
      ← {label ?? t(lang, "back")}
    </button>
  );
}

function LangSwitcher({
  lang,
  onChange,
  compact = false,
}: {
  lang: Lang;
  onChange: (l: Lang) => void;
  compact?: boolean;
}) {
  return (
    <div style={{ display: "flex", gap: 4 }}>
      {LANGS.map((l) => {
        const active = l === lang;
        return (
          <button
            key={l}
            onClick={() => onChange(l)}
            title={LANG_LABEL[l]}
            style={{
              border: `1px solid ${active ? colors.primary : colors.border}`,
              background: active ? colors.primary : colors.surface,
              color: active ? "#fff" : colors.text,
              borderRadius: 999,
              padding: compact ? "4px 8px" : "6px 12px",
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
              textTransform: "uppercase",
            }}
          >
            {l}
          </button>
        );
      })}
    </div>
  );
}

function TestList({
  lang,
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
  onGoAdmin,
  onChangeLang,
}: {
  lang: Lang;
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
  onGoAdmin: () => void;
  onChangeLang: (l: Lang) => void;
}) {
  const hasPremium = isAdmin(user) || user?.isPremium === true;
  const nav: { icon: string; label: string; tone: string; on: () => void }[] = [
    { icon: "🎭", label: t(lang, "nav_simulators"), tone: "purple", on: onGoSimulator },
    { icon: "📚", label: t(lang, "nav_courses"), tone: "brand", on: onGoCourses },
    { icon: "📁", label: t(lang, "nav_materials"), tone: "indigo", on: onGoMaterials },
    { icon: "⚡", label: t(lang, "nav_live"), tone: "live", on: onGoLive },
    { icon: "🏆", label: t(lang, "nav_leaderboard"), tone: "gold", on: onGoLeaderboard },
    { icon: "🎓", label: t(lang, "nav_certificates"), tone: "green", on: onGoCertificates },
    { icon: "💎", label: t(lang, "nav_premium"), tone: "purple", on: onGoPremium },
  ];
  if (isAdmin(user)) nav.push({ icon: "⚙️", label: t(lang, "nav_admin"), tone: "slate", on: onGoAdmin });

  return (
    <div style={page}>
      <HeroHeader
        title={<>Malaka Pro{user?.isPremium ? " 💎" : ""}</>}
        subtitle={user?.fullName}
        right={
          <>
            <LangSwitcher lang={lang} onChange={onChangeLang} compact />
            <button
              onClick={onGoProfile}
              style={{ ...iconBtn, background: "rgba(255,255,255,.18)", border: "none", color: "#fff" }}
              title={t(lang, "nav_profile")}
            >
              👤
            </button>
          </>
        }
      />

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 12 }}>
        {nav.map((n) => (
          <button key={n.label} onClick={n.on} style={{ ...navCard(n.tone), margin: 0 }}>
            <span style={iconBadge(n.tone)}>{n.icon}</span>
            <span style={{ lineHeight: 1.15 }}>{n.label}</span>
          </button>
        ))}
      </div>

      <div style={sectionTitle}>
        📝 {t(lang, "tab_tests")}
        {tests.length > 0 && <span style={pill(colors.surfaceAlt, colors.muted)}>{tests.length}</span>}
      </div>
      {tests.length === 0 && <p style={{ opacity: 0.6 }}>{t(lang, "no_tests")}</p>}
      {tests.map((t2) => {
        const locked = t2.tier !== "free" && !t2.isDemo && !hasPremium;
        return (
          <button key={t2.id} onClick={() => onStart(t2.id)} style={locked ? { ...card, opacity: 0.9 } : card}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", gap: 8 }}>
              <b style={{ fontSize: 15 }}>
                {locked ? "🔒 " : ""}
                {t2.title}
              </b>
              {locked ? (
                <Badge text={`💎 ${t(lang, "premium_locked")}`} tone="locked" />
              ) : t2.isDemo ? (
                <Badge text={t(lang, "demo")} tone="success" />
              ) : (
                <Badge text={t2.tier} tone={t2.tier} />
              )}
            </div>
            <span style={{ opacity: 0.6, fontSize: 12, marginTop: 2 }}>
              📋 {t2.questionCount} {t(lang, "questions_count")}
              {t2.timeLimit ? ` · ⏱ ${t2.timeLimit} ${t(lang, "minutes_short")}` : ""}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function SimulatorList({
  lang,
  user,
  simulators,
  onStart,
  onBack,
}: {
  lang: Lang;
  user: UserDto | null;
  simulators: SimulatorListItem[];
  onStart: (id: string) => void;
  onBack: () => void;
}) {
  const hasPremium = isAdmin(user) || user?.isPremium === true;
  return (
    <div style={page}>
      <div style={{ marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>🎭 {t(lang, "simulators_title")}</h2>
        <p style={{ margin: 0, opacity: 0.6, fontSize: 13 }}>{user?.fullName}</p>
      </div>
      {simulators.length === 0 && <p style={{ opacity: 0.6 }}>{t(lang, "no_simulators")}</p>}
      {simulators.map((s) => {
        const locked = s.tier !== "free" && !s.isDemo && !hasPremium;
        return (
          <button
            key={s.id}
            onClick={() => onStart(s.id)}
            style={{ ...card, borderLeft: `4px solid ${s.color ?? colors.primary}`, ...(locked ? { opacity: 0.85 } : {}) }}
          >
            <b>
              {locked ? "🔒 " : ""}
              {s.name}
            </b>
            {s.description && <span style={{ opacity: 0.7, fontSize: 13 }}>{s.description}</span>}
            <span style={{ opacity: 0.6, fontSize: 12 }}>
              {s.situationCount} {t(lang, "situations_count")} ·{" "}
              {locked ? `💎 ${t(lang, "premium_locked")}` : s.isDemo ? t(lang, "demo") : s.tier}
            </span>
          </button>
        );
      })}
      <BackButton lang={lang} onClick={onBack} />
    </div>
  );
}

// ─────────────── Kurs / Dars (M3) ───────────────
function ProgressBar({ percent }: { percent: number }) {
  return (
    <div style={{ height: 6, borderRadius: 999, background: colors.border, width: "100%", marginTop: 6 }}>
      <div
        style={{
          height: 6,
          borderRadius: 999,
          width: `${Math.max(0, Math.min(100, percent))}%`,
          background: colors.green,
        }}
      />
    </div>
  );
}

function CourseList({
  lang,
  user,
  courses,
  onOpen,
  onBack,
}: {
  lang: Lang;
  user: UserDto | null;
  courses: CourseListItem[];
  onOpen: (id: string) => void;
  onBack: () => void;
}) {
  const hasPremium = isAdmin(user) || user?.isPremium === true;
  return (
    <div style={page}>
      <div style={{ marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>📚 {t(lang, "courses_title")}</h2>
        <p style={{ margin: 0, opacity: 0.6, fontSize: 13 }}>{user?.fullName}</p>
      </div>
      {courses.length === 0 && <p style={{ opacity: 0.6 }}>{t(lang, "no_courses")}</p>}
      {courses.map((c) => {
        const locked = c.tier !== "free" && !c.isDemo && !hasPremium;
        return (
          <button key={c.id} onClick={() => onOpen(c.id)} style={locked ? { ...card, opacity: 0.85 } : card}>
            <b>
              {locked ? "🔒 " : ""}
              {c.title}
            </b>
            {c.description && <span style={{ opacity: 0.7, fontSize: 13 }}>{c.description}</span>}
            <span style={{ opacity: 0.6, fontSize: 12 }}>
              {c.completedCount}/{c.lessonsCount} {t(lang, "lessons_word")} ·{" "}
              {locked ? `💎 ${t(lang, "premium_locked")}` : c.isDemo ? t(lang, "demo") : c.tier}
            </span>
            <ProgressBar percent={c.percentage} />
          </button>
        );
      })}
      <BackButton lang={lang} onClick={onBack} />
    </div>
  );
}

function CourseDetailView({
  lang,
  course,
  onOpenLesson,
  onBack,
}: {
  lang: Lang;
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
        {completed}/{course.lessonsCount} {t(lang, "lessons_completed")}
      </p>
      <ProgressBar percent={percent} />
      <h3 style={{ margin: "16px 0 8px" }}>{t(lang, "lessons_title")}</h3>
      {course.lessons.length === 0 && <p style={{ opacity: 0.6 }}>{t(lang, "no_lessons")}</p>}
      {course.lessons.map((l) => (
        <button key={l.id} onClick={() => onOpenLesson(l.id)} style={card}>
          <b>
            {l.completed ? "✅ " : ""}
            {l.order}. {l.title}
          </b>
          <span style={{ opacity: 0.6, fontSize: 12 }}>
            {l.completed ? t(lang, "completed_state") : t(lang, "not_started_state")}
          </span>
        </button>
      ))}
      <BackButton lang={lang} onClick={onBack} label={t(lang, "back_to_courses")} />
    </div>
  );
}

function LessonView({
  lang,
  lesson,
  onBack,
}: {
  lang: Lang;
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
        <p style={{ fontWeight: 600, color: colors.greenDark, marginTop: 16 }}>✅ {t(lang, "lesson_done")}</p>
      ) : (
        <button onClick={finish} disabled={busy} style={btn(colors.green, { width: "100%", marginTop: 16 })}>
          {busy ? t(lang, "loading") : t(lang, "mark_done")}
        </button>
      )}
      <button
        onClick={() => onBack(lesson.courseId)}
        style={btn(colors.slate, { width: "100%", marginTop: 8 })}
      >
        ← {t(lang, "back_to_course")}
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
  lang,
  user,
  materials,
  onOpen,
  onBack,
}: {
  lang: Lang;
  user: UserDto | null;
  materials: MaterialModuleListItem[];
  onOpen: (id: string) => void;
  onBack: () => void;
}) {
  return (
    <div style={page}>
      <div style={{ marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>📁 {t(lang, "materials_title")}</h2>
        <p style={{ margin: 0, opacity: 0.6, fontSize: 13 }}>{user?.fullName}</p>
      </div>
      {materials.length === 0 && <p style={{ opacity: 0.6 }}>{t(lang, "no_materials")}</p>}
      {materials.map((m) => (
        <button key={m.id} onClick={() => onOpen(m.id)} style={card}>
          <b>
            {m.hasAccess ? "" : "🔒 "}
            {m.name}
          </b>
          {m.description && <span style={{ opacity: 0.7, fontSize: 13 }}>{m.description}</span>}
          <span style={{ opacity: 0.6, fontSize: 12 }}>
            {m.topicsCount} {t(lang, "topics_count")} · {m.filesCount} {t(lang, "files_count")} ·{" "}
            {m.isDemo ? t(lang, "demo") : m.tier}
          </span>
        </button>
      ))}
      <BackButton lang={lang} onClick={onBack} />
    </div>
  );
}

function MaterialDetailView({
  lang,
  module,
  onOpenTopic,
  onBack,
}: {
  lang: Lang;
  module: MaterialModuleDetail;
  onOpenTopic: (id: string) => void;
  onBack: () => void;
}) {
  return (
    <div style={page}>
      <h2 style={{ margin: 0 }}>{module.name}</h2>
      {module.description && <p style={{ opacity: 0.7, margin: "6px 0" }}>{module.description}</p>}
      {!module.hasAccess && (
        <p style={{ color: colors.warn, fontSize: 13, margin: "6px 0 0" }}>🔒 {t(lang, "premium_locked")}</p>
      )}
      <h3 style={{ margin: "16px 0 8px" }}>{t(lang, "topics_title")}</h3>
      {module.topics.length === 0 && <p style={{ opacity: 0.6 }}>{t(lang, "no_topics")}</p>}
      {module.topics.map((tp) => (
        <button key={tp.id} onClick={() => onOpenTopic(tp.id)} style={card}>
          <b>
            {tp.order}. {tp.name}
          </b>
          <span style={{ opacity: 0.6, fontSize: 12 }}>
            {tp.filesCount} {t(lang, "files_count")}
          </span>
        </button>
      ))}
      <BackButton lang={lang} onClick={onBack} label={t(lang, "back_to_materials")} />
    </div>
  );
}

function MaterialTopicView({
  lang,
  topic,
  onBack,
}: {
  lang: Lang;
  topic: MaterialTopicDetail;
  onBack: (moduleId: string) => void;
}) {
  const [active, setActive] = useState<MaterialFileRef | null>(null);

  async function openFile(f: MaterialFileRef) {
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
        <p style={{ color: colors.warn, fontSize: 13, margin: "6px 0 0" }}>🔒 {t(lang, "premium_locked")}</p>
      )}
      <h3 style={{ margin: "16px 0 8px" }}>{t(lang, "files_title")}</h3>
      {topic.files.length === 0 && <p style={{ opacity: 0.6 }}>{t(lang, "no_files")}</p>}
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
                style={{ width: "100%", height: 420, border: `1px solid ${colors.border}`, borderRadius: 8 }}
              />
              <a
                href={active.downloadUrl}
                target="_blank"
                rel="noreferrer"
                style={{ display: "inline-block", marginTop: 8, color: colors.link }}
              >
                {t(lang, "open_new_tab")} ↗
              </a>
            </>
          )}
          {active.type !== "audio" && active.type !== "video" && active.type !== "pdf" && (
            <a href={active.downloadUrl} target="_blank" rel="noreferrer" style={{ color: colors.link }}>
              {t(lang, "download")} ↗
            </a>
          )}
        </div>
      )}

      <button
        onClick={() => onBack(topic.moduleId)}
        style={btn(colors.slate, { width: "100%", marginTop: 16 })}
      >
        ← {t(lang, "back_to_topics")}
      </button>
    </div>
  );
}

// ─────────────── Live + Duel (M4) ───────────────
function LiveList({
  lang,
  user,
  liveTests,
  onJoin,
  onDuel,
  onBack,
}: {
  lang: Lang;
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
        <h2 style={{ margin: 0 }}>⚡ {t(lang, "live_title")}</h2>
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
        style={btn(colors.purple, { width: "100%", marginBottom: 16 })}
      >
        ⚔️ {t(lang, "duel_with_bot")}
      </button>
      <h3 style={{ margin: "0 0 8px" }}>{t(lang, "live_tests_title")}</h3>
      {liveTests.length === 0 && <p style={{ opacity: 0.6 }}>{t(lang, "no_live_tests")}</p>}
      {liveTests.map((lt) => (
        <button key={lt.id} onClick={() => onJoin(lt.id)} style={{ ...card, borderLeft: `4px solid ${colors.live}` }}>
          <b>{lt.name}</b>
          {lt.description && <span style={{ opacity: 0.7, fontSize: 13 }}>{lt.description}</span>}
          <span style={{ opacity: 0.6, fontSize: 12 }}>
            {lt.questionCount} {t(lang, "questions_count")} · {lt.basePoints} {t(lang, "points_word")} ·{" "}
            {lt.isPremium ? t(lang, "premium").toLowerCase() : lt.tier}
          </span>
        </button>
      ))}
      <BackButton lang={lang} onClick={onBack} />
    </div>
  );
}

function LeaderboardInline({ lang, board }: { lang: Lang; board: Leaderboard | null }) {
  if (!board || board.leaderboard.length === 0) {
    return <p style={{ opacity: 0.6, fontSize: 13 }}>{t(lang, "leaderboard_empty")}</p>;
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
            background: r.rank === 1 ? "#fef3c7" : colors.surfaceAlt,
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
  lang,
  test,
  join,
  onBack,
}: {
  lang: Lang;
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
  const qIdRef = useRef<string | undefined>(q?.id);
  qIdRef.current = q?.id; // [FIX-6] joriy savol id — natija korrelatsiyasi uchun

  useEffect(() => {
    const socket = socketRef.current;
    const onLeaderboard = (b: Leaderboard) => setBoard(b);
    const onAnswerResult = (r: LiveAnswerResult) => {
      // [FIX-6] boshqa (eskirgan) savolning natijasini rad etamiz
      if (r.questionId && qIdRef.current && r.questionId !== qIdRef.current) return;
      setBusy(false);
      setFeedback(r.isCorrect);
      setScore(r.score);
      haptic(r.isCorrect ? "success" : "error");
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
    setBusy(true); // [FIX-6] natija kelguncha bloklangan (300ms timer emas)
    socketRef.current.emit("answer", {
      sessionId: join.sessionId,
      questionId: q.id,
      optionId: optId,
    });
    // Xavfsizlik: natija yo'qolsa 6s dan keyin qayta urinishga ruxsat.
    setTimeout(() => setBusy(false), 6000);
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
        <p style={{ fontSize: 32, fontWeight: 700, margin: "12px 0" }}>
          {score} {t(lang, "points_word")}
        </p>
        <h3 style={{ margin: "8px 0" }}>{t(lang, "leaderboard_word")}</h3>
        <LeaderboardInline lang={lang} board={board} />
        <BackButton lang={lang} onClick={onBack} />
      </div>
    );
  }

  if (!q) {
    return (
      <div style={page}>
        <p style={{ opacity: 0.6 }}>{t(lang, "no_question")}</p>
        <BackButton lang={lang} onClick={onBack} />
      </div>
    );
  }

  return (
    <div style={page}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <p style={{ opacity: 0.6, margin: 0 }}>
          {i + 1} / {test.questions.length}
        </p>
        <b style={{ color: colors.live }}>⚡ {score}</b>
      </div>
      <LeaderboardInline lang={lang} board={board} />
      <h3 style={{ marginTop: 4 }}>{q.content}</h3>
      {q.options.map((o) => (
        <button key={o.id} onClick={() => pick(o.id)} disabled={busy || feedback !== null} style={card}>
          {o.text}
        </button>
      ))}
      {feedback !== null && (
        <div style={{ marginTop: 14 }}>
          <p style={{ fontWeight: 600 }}>{feedback ? `✅ ${t(lang, "correct")}` : `❌ ${t(lang, "wrong")}`}</p>
          <button onClick={next} style={primary}>
            {i + 1 < test.questions.length ? t(lang, "next") : t(lang, "finish")}
          </button>
        </div>
      )}
    </div>
  );
}

function DuelPlay({
  lang,
  start,
  onDone,
}: {
  lang: Lang;
  start: DuelStart;
  onDone: (r: DuelResult) => void;
}) {
  const [i, setI] = useState(0);
  const [feedback, setFeedback] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [busy, setBusy] = useState(false);
  const q = start.questions[i];
  const socketRef = useRef(getSocket());
  const qIdRef = useRef<string | undefined>(q?.id);
  qIdRef.current = q?.id; // [FIX-6] joriy savol id

  useEffect(() => {
    const socket = socketRef.current;
    const onResult = (r: { isCorrect: boolean; score: number; questionId?: string }) => {
      if (r.questionId && qIdRef.current && r.questionId !== qIdRef.current) return; // [FIX-6]
      setBusy(false);
      setFeedback(r.isCorrect);
      setScore(r.score);
      haptic(r.isCorrect ? "success" : "error");
    };
    socket.on("duel_answer_result", onResult);
    return () => {
      socket.off("duel_answer_result", onResult);
    };
  }, []);

  function pick(optId: string) {
    if (busy || feedback !== null || !q) return;
    setBusy(true); // [FIX-6] natija kelguncha bloklangan
    socketRef.current.emit("duel_answer", {
      duelId: start.duelId,
      questionId: q.id,
      optionId: optId,
    });
    setTimeout(() => setBusy(false), 6000); // xavfsizlik watchdog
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
        <p style={{ opacity: 0.6 }}>{t(lang, "no_question")}</p>
      </div>
    );
  }

  return (
    <div style={page}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <p style={{ opacity: 0.6, margin: 0 }}>
          ⚔️ {i + 1} / {start.questions.length} {start.vsBot ? "· 🤖" : ""}
        </p>
        <b style={{ color: colors.purple }}>{score}</b>
      </div>
      <h3 style={{ marginTop: 8 }}>{q.content}</h3>
      {q.options.map((o) => (
        <button key={o.id} onClick={() => pick(o.id)} disabled={busy || feedback !== null} style={card}>
          {o.text}
        </button>
      ))}
      {feedback !== null && (
        <div style={{ marginTop: 14 }}>
          <p style={{ fontWeight: 600 }}>{feedback ? `✅ ${t(lang, "correct")}` : `❌ ${t(lang, "wrong")}`}</p>
          <button onClick={next} style={btn(colors.purple)}>
            {i + 1 < start.questions.length ? t(lang, "next") : t(lang, "finish")}
          </button>
        </div>
      )}
    </div>
  );
}

function DuelResultView({
  lang,
  result,
  onBack,
}: {
  lang: Lang;
  result: DuelResult;
  onBack: () => void;
}) {
  const youWon = result.winner === "user1";
  const draw = result.winner === "draw";
  return (
    <Center>
      <h2 style={{ margin: 0 }}>⚔️ {t(lang, "duel_result")}</h2>
      <div style={{ fontSize: 56 }}>{draw ? "🤝" : youWon ? "🏆" : "😔"}</div>
      <div style={{ fontSize: 22, fontWeight: 700 }}>
        {draw ? t(lang, "duel_draw") : youWon ? t(lang, "duel_win") : t(lang, "duel_lose")}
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
      <button onClick={onBack} style={btn(colors.primary, { marginTop: 16 })}>
        ← {t(lang, "back")}
      </button>
    </Center>
  );
}

// ─────────────── Premium / To'lov / Sertifikat / Profil (M6) ───────────────
function fmtSum(lang: string, amount: number): string {
  if (!amount) return "—";
  return `${amount.toLocaleString("ru-RU")} ${t(lang, "sum_currency")}`;
}

function PremiumScreen({ lang, user, onBack }: { lang: Lang; user: UserDto | null; onBack: () => void }) {
  const [tiers, setTiers] = useState<TierInfo[]>([]);
  const [status, setStatus] = useState<SubscriptionStatus | null>(null);
  const [requests, setRequests] = useState<PaymentRequestItem[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [instr, setInstr] = useState<PaymentInstructions | null>(null);
  const [receipt, setReceipt] = useState<{ base64: string; ext: string; mime: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function refresh() {
    const [t2, st, rq] = await Promise.all([getTiers(lang), getSubscriptionStatus(), getMyPaymentRequests()]);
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
    setInstr(await getPaymentInstructions(tier, lang));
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
      setMsg(`✅ ${t(lang, "request_sent")}`);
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
      <h2 style={{ margin: 0 }}>💎 {t(lang, "premium_title")}</h2>
      {status && (
        <p style={{ opacity: 0.7, fontSize: 13, margin: "6px 0" }}>
          {t(lang, "current_plan")}: <b>{status.tier}</b>
          {status.expiresAt
            ? ` · ${new Date(status.expiresAt).toISOString().slice(0, 10)} ${t(lang, "until_date")}`
            : ""}
          {user?.isPremium ? " 💎" : ""}
        </p>
      )}

      {tiers.map((t2) => (
        <div key={t2.tier} style={{ ...card, cursor: "default" }}>
          <b>
            {t2.tier === "pro" ? "🏆 " : t2.tier === "standart" ? "⭐ " : ""}
            {t2.name} — {t2.price ? fmtSum(lang, t2.price) : t(lang, "free")}
          </b>
          <ul style={{ margin: "6px 0", paddingLeft: 18, opacity: 0.75, fontSize: 13 }}>
            {t2.features.map((f, i) => (
              <li key={i}>{f}</li>
            ))}
          </ul>
          {t2.tier !== "free" && (
            <button onClick={() => void choose(t2.tier)} style={btn(colors.purple, { marginTop: 4 })}>
              {t(lang, "pay")}
            </button>
          )}
        </div>
      ))}

      {instr && selected && (
        <div style={{ ...card, cursor: "default", background: colors.surfaceSoft }}>
          <b>
            {t(lang, "pay_instructions")} ({selected})
          </b>
          <p style={{ margin: "6px 0", fontSize: 14 }}>
            {t(lang, "amount")}: <b>{fmtSum(lang, instr.instructions.amount)}</b>
          </p>
          {instr.instructions.cardNumber && (
            <p style={{ margin: "2px 0", fontSize: 14 }}>
              {t(lang, "card")}: <b>{instr.instructions.cardNumber}</b>
            </p>
          )}
          {instr.instructions.cardHolder && (
            <p style={{ margin: "2px 0", fontSize: 14 }}>
              {t(lang, "card_holder")}: {instr.instructions.cardHolder}
            </p>
          )}
          {instr.instructions.instructions && (
            <p style={{ margin: "6px 0", fontSize: 13, opacity: 0.75 }}>{instr.instructions.instructions}</p>
          )}
          <label style={{ fontSize: 13, opacity: 0.75, marginTop: 6 }}>{t(lang, "upload_receipt")}</label>
          <input type="file" accept="image/*" onChange={onFile} style={{ margin: "6px 0" }} />
          {receipt && <p style={{ fontSize: 12, color: colors.greenDark }}>✅ {t(lang, "receipt_selected")}</p>}
          <button onClick={submit} disabled={busy} style={btn(colors.green, { marginTop: 6, width: "100%" })}>
            {t(lang, "send_request")}
          </button>
        </div>
      )}

      {msg && <p style={{ fontSize: 14, margin: "8px 0" }}>{msg}</p>}

      {requests.length > 0 && (
        <>
          <h3 style={{ margin: "16px 0 8px" }}>{t(lang, "my_requests")}</h3>
          {requests.map((r) => (
            <div key={r.id} style={{ ...card, cursor: "default" }}>
              <b>
                {r.tier} · {fmtSum(lang, r.amount)}
              </b>
              <span style={{ fontSize: 13, opacity: 0.7 }}>
                {r.status === "approved"
                  ? `✅ ${t(lang, "req_approved")}`
                  : r.status === "rejected"
                    ? `❌ ${t(lang, "req_rejected")}`
                    : `⏳ ${t(lang, "req_pending")}`}
                {r.note ? ` · ${r.note}` : ""}
              </span>
            </div>
          ))}
        </>
      )}

      <BackButton lang={lang} onClick={onBack} />
    </div>
  );
}

// ─────────────── Admin panel (M7 · MP-081) ───────────────
function StatTile({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div
      style={{
        flex: "1 1 30%",
        minWidth: 90,
        background: colors.surfaceAlt,
        borderRadius: 10,
        padding: "10px 12px",
      }}
    >
      <div style={{ fontSize: 20, fontWeight: 700 }}>{value}</div>
      <div style={{ fontSize: 11, opacity: 0.65 }}>{label}</div>
      {hint && <div style={{ fontSize: 11, color: colors.primary }}>{hint}</div>}
    </div>
  );
}

function AdminScreen({ lang, onBack }: { lang: Lang; onBack: () => void }) {
  const [stats, setStats] = useState<AdminAnalytics | null>(null);
  const [pending, setPending] = useState<AdminPaymentRequest[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [loadErr, setLoadErr] = useState("");

  async function load() {
    try {
      const [a, reqs] = await Promise.all([
        getAdminAnalytics(),
        getAdminPaymentRequests("pending"),
      ]);
      setStats(a);
      setPending(reqs);
      setLoadErr("");
    } catch (e) {
      setLoadErr((e as Error).message);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function review(id: string, status: "approved" | "rejected") {
    setBusy(id);
    try {
      await reviewAdminPaymentRequest(id, status);
      setToast(t(lang, status === "approved" ? "admin_approved_ok" : "admin_rejected_ok"));
      setTimeout(() => setToast(""), 1500);
      await load();
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(""), 2500);
    } finally {
      setBusy(null);
    }
  }

  const mu = stats?.moduleUsage;

  return (
    <div style={page}>
      <h2 style={{ margin: 0 }}>⚙️ {t(lang, "admin_title")}</h2>
      {loadErr && <p style={{ color: colors.live, fontSize: 13 }}>{loadErr}</p>}
      {toast && (
        <p style={{ color: colors.success, fontSize: 13, fontWeight: 600 }}>{toast}</p>
      )}

      {/* ── Analitika KPI ── */}
      <h3 style={{ margin: "16px 0 8px" }}>{t(lang, "admin_analytics")}</h3>
      {stats ? (
        <>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <StatTile
              label={t(lang, "admin_users")}
              value={stats.users.total}
              hint={`${stats.users.premium} ${t(lang, "admin_premium")}`}
            />
            <StatTile
              label={t(lang, "admin_conversion")}
              value={`${stats.users.conversionPercent}%`}
            />
            <StatTile
              label={t(lang, "admin_revenue")}
              value={stats.payments.revenue.toLocaleString()}
            />
            <StatTile
              label={t(lang, "admin_attempts")}
              value={stats.attempts.total}
              hint={`${stats.attempts.completionPercent}% ${t(lang, "admin_completed")}`}
            />
            <StatTile label={t(lang, "admin_certificates")} value={stats.certificates} />
            <StatTile label={t(lang, "admin_pending")} value={stats.payments.pending} />
          </div>

          {/* ── Kontent overview (counts) ── */}
          <h3 style={{ margin: "16px 0 8px" }}>{t(lang, "admin_content")}</h3>
          {mu && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <StatTile label={t(lang, "admin_tests_count")} value={mu.tests.started} />
              <StatTile label={t(lang, "admin_simulators_count")} value={mu.simulators.started} />
              <StatTile label={t(lang, "admin_lessons_count")} value={mu.lessons.started} />
              <StatTile label={t(lang, "admin_live_count")} value={mu.live} />
              <StatTile label={t(lang, "admin_duels_count")} value={mu.duels} />
            </div>
          )}
        </>
      ) : (
        !loadErr && <p style={{ opacity: 0.6 }}>{t(lang, "loading")}</p>
      )}

      {/* ── Kutilayotgan to'lov so'rovlari ── */}
      <h3 style={{ margin: "16px 0 8px" }}>{t(lang, "admin_payments")}</h3>
      {pending.length === 0 ? (
        <p style={{ opacity: 0.6 }}>{t(lang, "admin_no_pending")}</p>
      ) : (
        pending.map((r) => (
          <div key={r.id} style={{ ...card, cursor: "default" }}>
            <div style={{ display: "flex", justifyContent: "space-between", width: "100%" }}>
              <b>{r.userName}</b>
              <span style={{ fontSize: 13 }}>
                {r.tier} · {r.amount.toLocaleString()}
              </span>
            </div>
            <span style={{ fontSize: 11, opacity: 0.6 }}>
              {new Date(r.createdAt).toISOString().slice(0, 10)}
              {r.hasReceipt ? ` · ${t(lang, "admin_receipt")}` : ""}
              {r.username ? ` · @${r.username}` : ""}
            </span>
            <div style={{ display: "flex", gap: 8, marginTop: 8, width: "100%" }}>
              <button
                onClick={() => review(r.id, "approved")}
                disabled={busy === r.id}
                style={btn(colors.green, { flex: 1, opacity: busy === r.id ? 0.6 : 1 })}
              >
                ✓ {t(lang, "admin_approve")}
              </button>
              <button
                onClick={() => review(r.id, "rejected")}
                disabled={busy === r.id}
                style={btn(colors.live, { flex: 1, opacity: busy === r.id ? 0.6 : 1 })}
              >
                ✕ {t(lang, "admin_reject")}
              </button>
            </div>
          </div>
        ))
      )}

      <BackButton lang={lang} onClick={onBack} />
    </div>
  );
}

function LeaderboardScreen({ lang, onBack }: { lang: Lang; onBack: () => void }) {
  const [period, setPeriod] = useState<"week" | "all">("all");
  const [board, setBoard] = useState<UserLeaderboard | null>(null);

  useEffect(() => {
    void (async () => setBoard(await getLeaderboard(period)))();
  }, [period]);

  return (
    <div style={page}>
      <h2 style={{ margin: 0 }}>🏆 {t(lang, "nav_leaderboard")}</h2>
      <div style={{ display: "flex", gap: 8, margin: "12px 0" }}>
        <button
          onClick={() => setPeriod("week")}
          style={btn(period === "week" ? colors.gold : colors.muted, { flex: 1 })}
        >
          {t(lang, "period_week")}
        </button>
        <button
          onClick={() => setPeriod("all")}
          style={btn(period === "all" ? colors.gold : colors.muted, { flex: 1 })}
        >
          {t(lang, "period_all")}
        </button>
      </div>
      {!board || board.leaderboard.length === 0 ? (
        <p style={{ opacity: 0.6 }}>{t(lang, "leaderboard_empty")}</p>
      ) : (
        board.leaderboard.map((r) => (
          <div
            key={r.userId}
            style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "8px 12px",
              borderRadius: 8,
              background: r.rank === 1 ? "#fef3c7" : r.rank <= 3 ? "#fef9c3" : colors.surfaceAlt,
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
      <BackButton lang={lang} onClick={onBack} />
    </div>
  );
}

function CertificatesScreen({ lang, onBack }: { lang: Lang; onBack: () => void }) {
  const [certs, setCerts] = useState<CertificateItem[]>([]);

  useEffect(() => {
    void (async () => setCerts(await getMyCertificates()))();
  }, []);

  return (
    <div style={page}>
      <h2 style={{ margin: 0 }}>🎓 {t(lang, "certificates_title")}</h2>
      {certs.length === 0 && <p style={{ opacity: 0.6, marginTop: 12 }}>{t(lang, "no_certificates")}</p>}
      {certs.map((c) => (
        <div key={c.id} style={{ ...card, cursor: "default" }}>
          <b>{c.title}</b>
          <span style={{ fontSize: 12, opacity: 0.6 }}>
            {c.code} · {new Date(c.issuedAt).toISOString().slice(0, 10)}
          </span>
          <div style={{ display: "flex", gap: 12, marginTop: 6 }}>
            {c.pdfUrl && (
              <a href={apiUrl(c.pdfUrl)} target="_blank" rel="noreferrer" style={{ color: colors.link, fontSize: 14 }}>
                {t(lang, "cert_pdf")} ↗
              </a>
            )}
            <a href={c.verifyPath} target="_blank" rel="noreferrer" style={{ color: colors.success, fontSize: 14 }}>
              {t(lang, "cert_verify")} ↗
            </a>
          </div>
        </div>
      ))}
      <BackButton lang={lang} onClick={onBack} />
    </div>
  );
}

function ProfileScreen({
  lang,
  user,
  onChangeLang,
  onBack,
}: {
  lang: Lang;
  user: UserDto | null;
  onChangeLang: (l: Lang) => void;
  onBack: () => void;
}) {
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
      <h2 style={{ margin: 0 }}>👤 {t(lang, "profile_title")}</h2>
      <p style={{ opacity: 0.6, fontSize: 13, margin: "4px 0 12px" }}>
        {user?.fullName} {user?.isPremium ? `· 💎 ${t(lang, "premium")}` : ""}
      </p>

      <div style={{ ...card, cursor: "default", flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <b>🌐 {t(lang, "language")}</b>
        <LangSwitcher lang={lang} onChange={onChangeLang} />
      </div>

      {stats && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "12px 0 16px" }}>
          <StatBox label={t(lang, "stat_tests")} value={stats.testsCompleted} />
          <StatBox label={t(lang, "stat_avg")} value={`${stats.avgPercent}%`} />
          <StatBox label={t(lang, "stat_best")} value={`${stats.bestPercent}%`} />
          <StatBox label={t(lang, "stat_simulators")} value={stats.simulatorsCompleted} />
          <StatBox label={t(lang, "stat_lessons")} value={stats.lessonsCompleted} />
          <StatBox label={t(lang, "stat_certificates")} value={stats.certificates} />
        </div>
      )}

      {ref && (
        <div style={{ ...card, cursor: "default" }}>
          <b>🎁 {t(lang, "referral_title")}</b>
          <span style={{ fontSize: 13, opacity: 0.7 }}>
            {ref.count} {t(lang, "referral_invited")} · {ref.rewardDays} {t(lang, "referral_days")}
          </span>
          <div
            style={{
              marginTop: 6,
              fontSize: 12,
              wordBreak: "break-all",
              padding: "6px 8px",
              background: colors.surfaceAlt,
              borderRadius: 8,
            }}
          >
            {ref.link}
          </div>
          <button onClick={copyLink} style={btn(colors.purple, { marginTop: 8 })}>
            {copied ? `✅ ${t(lang, "copied")}` : t(lang, "copy_link")}
          </button>
        </div>
      )}

      <BackButton lang={lang} onClick={onBack} />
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
        background: colors.surfaceAlt,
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
            background: colors.surfaceAlt,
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
  lang,
  result,
  onBack,
}: {
  lang: Lang;
  result: SimulatorFinishResult;
  onBack: () => void;
}) {
  const statLabels: Record<string, string> = {};
  for (const d of result.statDefs ?? []) statLabels[d.key] = d.label ?? d.key;
  const statAccents = [colors.primary, colors.purple, colors.gold, colors.green, colors.indigo, colors.orange];
  const statItems = Object.entries(result.stats).map(([key, val], idx) => ({
    label: statLabels[key] ?? key,
    value: val,
    accent: statAccents[idx % statAccents.length],
  }));
  return (
    <div style={page}>
      <div style={{ ...heroCard("purple"), textAlign: "center" }}>
        <div style={{ fontSize: 56, lineHeight: 1 }}>{result.rank?.emoji ?? "🏁"}</div>
        <div style={{ fontSize: 24, fontWeight: 800, marginTop: 6 }}>
          {result.rank?.name ?? `${result.score} ${t(lang, "total_score").toLowerCase()}`}
        </div>
        {result.rank?.desc && <p style={{ margin: "6px 0 0", opacity: 0.92, fontSize: 14 }}>{result.rank.desc}</p>}
        <div
          style={{
            display: "inline-block",
            marginTop: 12,
            padding: "6px 14px",
            borderRadius: radius.pill,
            background: "rgba(255,255,255,.18)",
            fontWeight: 700,
          }}
        >
          {t(lang, "total_score")}: {result.score}
        </div>
      </div>

      {statItems.length > 0 && (
        <div style={{ marginTop: 16, display: "flex", flexWrap: "wrap", gap: 8 }}>
          <StatTiles items={statItems} />
        </div>
      )}

      <button onClick={onBack} style={gradBtn("brand", { width: "100%", marginTop: 20 })}>
        {t(lang, "back_to_simulators")}
      </button>
    </div>
  );
}

function TestRunner({
  lang,
  attempt,
  onDone,
}: {
  lang: Lang;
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
      haptic(res.isCorrect ? "success" : "error");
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
        <button key={o.id} onClick={() => pick(o.id)} disabled={busy || feedback !== null} style={card}>
          {o.text}
        </button>
      ))}
      {feedback !== null && (
        <div style={{ marginTop: 14 }}>
          <p style={{ fontWeight: 600 }}>{feedback ? `✅ ${t(lang, "correct")}` : `❌ ${t(lang, "wrong")}`}</p>
          <button onClick={next} style={primary}>
            {i + 1 < attempt.questions.length ? t(lang, "next") : t(lang, "finish")}
          </button>
        </div>
      )}
    </div>
  );
}

function Result({ lang, result, onBack }: { lang: Lang; result: FinishResult; onBack: () => void }) {
  const wrong = Math.max(0, result.total - result.score);
  const pass = result.percentage >= 60;
  return (
    <div style={page}>
      <div
        style={{
          ...heroCard(pass ? "green" : result.percentage >= 40 ? "gold" : "live"),
          display: "flex",
          alignItems: "center",
          gap: 18,
        }}
      >
        <ProgressRing percent={result.percentage} size={112} accent="#fff" />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 22, fontWeight: 800 }}>
            {pass ? `🎉 ${t(lang, "result")}` : t(lang, "result")}
          </div>
          <div style={{ fontSize: 14, opacity: 0.92, marginTop: 4 }}>
            {result.score} / {result.total} {t(lang, "correct_of")}
          </div>
        </div>
      </div>

      <div style={{ marginTop: 16 }}>
        <StatTiles
          items={[
            { label: t(lang, "jami"), value: result.total, accent: colors.primary },
            { label: t(lang, "correct"), value: result.score, accent: colors.green },
            { label: t(lang, "wrong"), value: wrong, accent: colors.live },
          ]}
        />
      </div>

      <button onClick={onBack} style={gradBtn("brand", { width: "100%", marginTop: 20 })}>
        {t(lang, "back_to_tests")}
      </button>
    </div>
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
        color: colors.text,
      }}
    >
      {children}
    </div>
  );
}
