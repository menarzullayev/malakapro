import type { ApiEnvelope, AuthResponse, UserDto } from "@malakapro/shared";
import type { AnswerResult, AttemptStart, FinishResult, TestListItem } from "./types";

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
