import type { ApiEnvelope, AuthResponse, UserDto } from "@malakapro/shared";
import type {
  AnswerResult,
  AttemptStart,
  FinishResult,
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
