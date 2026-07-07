import type { ApiEnvelope, AuthResponse, UserDto } from "@malakapro/shared";
import type {
  AnswerResult,
  AttemptStart,
  CourseDetail,
  CourseListItem,
  DuelResult,
  DuelStart,
  FileDownload,
  FinishResult,
  Leaderboard,
  LessonAttemptComplete,
  LessonAttemptStart,
  LessonDetail,
  LiveJoinResult,
  LiveTestDetail,
  LiveTestListItem,
  MaterialModuleDetail,
  MaterialModuleListItem,
  MaterialTopicDetail,
  SimulatorChoiceResult,
  SimulatorFinishResult,
  SimulatorListItem,
  SimulatorStart,
  TestListItem,
} from "./types";

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) || "/api/v1";

function authHeader(): Record<string, string> {
  return { Authorization: `Bearer ${localStorage.getItem("access_token") ?? ""}` };
}

async function unwrap<T>(res: Response): Promise<T> {
  const json = (await res.json()) as ApiEnvelope<T> & { message?: string };
  if (!res.ok) throw new Error(json.message ?? "Xato");
  return json.data;
}

export async function login(initData: string): Promise<AuthResponse> {
  return unwrap<AuthResponse>(
    await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ initData }),
    }),
  );
}

export async function getProfile(token: string): Promise<UserDto> {
  return unwrap<UserDto>(
    await fetch(`${API_BASE}/user/profile`, { headers: { Authorization: `Bearer ${token}` } }),
  );
}

export async function getTests(lang: string): Promise<TestListItem[]> {
  return unwrap<TestListItem[]>(await fetch(`${API_BASE}/tests?lang=${lang}`, { headers: authHeader() }));
}

export async function startAttempt(testId: string, lang: string): Promise<AttemptStart> {
  return unwrap<AttemptStart>(
    await fetch(`${API_BASE}/attempts/start`, {
      method: "POST",
      headers: { ...authHeader(), "Content-Type": "application/json" },
      body: JSON.stringify({ testId, lang }),
    }),
  );
}

export async function submitAnswer(
  attemptId: string,
  questionId: string,
  optionId: string,
): Promise<AnswerResult> {
  return unwrap<AnswerResult>(
    await fetch(`${API_BASE}/attempts/${attemptId}/answer`, {
      method: "POST",
      headers: { ...authHeader(), "Content-Type": "application/json" },
      body: JSON.stringify({ questionId, optionId }),
    }),
  );
}

export async function finishAttempt(attemptId: string): Promise<FinishResult> {
  return unwrap<FinishResult>(
    await fetch(`${API_BASE}/attempts/${attemptId}/finish`, { method: "POST", headers: authHeader() }),
  );
}

// ─────────────── Simulyator (M2) ───────────────
export async function getSimulators(lang: string): Promise<SimulatorListItem[]> {
  return unwrap<SimulatorListItem[]>(
    await fetch(`${API_BASE}/simulators?lang=${lang}`, { headers: authHeader() }),
  );
}

export async function startSimulator(simulatorId: string, lang: string): Promise<SimulatorStart> {
  return unwrap<SimulatorStart>(
    await fetch(`${API_BASE}/simulator-attempts/start`, {
      method: "POST",
      headers: { ...authHeader(), "Content-Type": "application/json" },
      body: JSON.stringify({ simulatorId, lang }),
    }),
  );
}

export async function submitChoice(
  attemptId: string,
  situationId: string,
  choiceId: string,
  lang: string,
): Promise<SimulatorChoiceResult> {
  return unwrap<SimulatorChoiceResult>(
    await fetch(`${API_BASE}/simulator-attempts/${attemptId}/choice`, {
      method: "POST",
      headers: { ...authHeader(), "Content-Type": "application/json" },
      body: JSON.stringify({ situationId, choiceId, lang }),
    }),
  );
}

export async function finishSimulator(attemptId: string): Promise<SimulatorFinishResult> {
  return unwrap<SimulatorFinishResult>(
    await fetch(`${API_BASE}/simulator-attempts/${attemptId}/finish`, {
      method: "POST",
      headers: authHeader(),
    }),
  );
}

// ─────────────── Kurs / Dars (M3) ───────────────
export async function getCourses(lang: string): Promise<CourseListItem[]> {
  return unwrap<CourseListItem[]>(
    await fetch(`${API_BASE}/courses?lang=${lang}`, { headers: authHeader() }),
  );
}

export async function getCourse(courseId: string, lang: string): Promise<CourseDetail> {
  return unwrap<CourseDetail>(
    await fetch(`${API_BASE}/courses/${courseId}?lang=${lang}`, { headers: authHeader() }),
  );
}

export async function getLesson(lessonId: string, lang: string): Promise<LessonDetail> {
  return unwrap<LessonDetail>(
    await fetch(`${API_BASE}/lessons/${lessonId}?lang=${lang}`, { headers: authHeader() }),
  );
}

export async function startLesson(lessonId: string): Promise<LessonAttemptStart> {
  return unwrap<LessonAttemptStart>(
    await fetch(`${API_BASE}/lesson-attempts/start`, {
      method: "POST",
      headers: { ...authHeader(), "Content-Type": "application/json" },
      body: JSON.stringify({ lessonId }),
    }),
  );
}

export async function completeLesson(attemptId: string): Promise<LessonAttemptComplete> {
  return unwrap<LessonAttemptComplete>(
    await fetch(`${API_BASE}/lesson-attempts/${attemptId}/complete`, {
      method: "POST",
      headers: authHeader(),
    }),
  );
}

// ─────────────── Live + Duel (M4) ───────────────
export async function getLiveTests(lang: string): Promise<LiveTestListItem[]> {
  return unwrap<LiveTestListItem[]>(
    await fetch(`${API_BASE}/live-tests?lang=${lang}`, { headers: authHeader() }),
  );
}

export async function getLiveTest(id: string, lang: string): Promise<LiveTestDetail> {
  return unwrap<LiveTestDetail>(
    await fetch(`${API_BASE}/live-tests/${id}?lang=${lang}`, { headers: authHeader() }),
  );
}

export async function joinLiveTest(id: string): Promise<LiveJoinResult> {
  return unwrap<LiveJoinResult>(
    await fetch(`${API_BASE}/live-tests/${id}/join`, { method: "POST", headers: authHeader() }),
  );
}

export async function getLiveLeaderboard(id: string): Promise<Leaderboard> {
  return unwrap<Leaderboard>(
    await fetch(`${API_BASE}/live-tests/${id}/leaderboard`, { headers: authHeader() }),
  );
}

export async function startDuel(lang: string, liveTestId?: string): Promise<DuelStart> {
  return unwrap<DuelStart>(
    await fetch(`${API_BASE}/duels`, {
      method: "POST",
      headers: { ...authHeader(), "Content-Type": "application/json" },
      body: JSON.stringify({ lang, liveTestId }),
    }),
  );
}

export async function finishDuel(duelId: string): Promise<DuelResult> {
  return unwrap<DuelResult>(
    await fetch(`${API_BASE}/duels/${duelId}/finish`, { method: "POST", headers: authHeader() }),
  );
}

// ─────────────── Materiallar (M5) ───────────────
export async function getMaterials(lang: string): Promise<MaterialModuleListItem[]> {
  return unwrap<MaterialModuleListItem[]>(
    await fetch(`${API_BASE}/material-modules?lang=${lang}`, { headers: authHeader() }),
  );
}

export async function getMaterialModule(id: string, lang: string): Promise<MaterialModuleDetail> {
  return unwrap<MaterialModuleDetail>(
    await fetch(`${API_BASE}/material-modules/${id}?lang=${lang}`, { headers: authHeader() }),
  );
}

export async function getMaterialTopic(id: string, lang: string): Promise<MaterialTopicDetail> {
  return unwrap<MaterialTopicDetail>(
    await fetch(`${API_BASE}/material-topics/${id}?lang=${lang}`, { headers: authHeader() }),
  );
}

/** Fayl uchun signed URL (JSON) oladi — viewer/link uchun. */
export async function getFileDownload(fileId: string): Promise<FileDownload> {
  return unwrap<FileDownload>(
    await fetch(`${API_BASE}/files/${fileId}/download`, { headers: authHeader() }),
  );
}

/** Signed (nisbiy) URL'ni to'liq stream URL'ga aylantiradi (iframe/audio/video uchun). */
export function fileStreamUrl(signedUrl: string): string {
  // Signed URL `/api/v1/...` bilan boshlanadi; API_BASE bilan bir xil origin.
  if (signedUrl.startsWith("/api/v1")) return signedUrl.replace("/api/v1", API_BASE);
  return signedUrl;
}
