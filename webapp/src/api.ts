import type { ApiEnvelope, AuthResponse, UserDto } from "@malakapro/shared";

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) || "/api/v1";

export async function login(initData: string): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ initData }),
  });
  const json = (await res.json()) as ApiEnvelope<AuthResponse> & { message?: string };
  if (!res.ok) throw new Error(json.message ?? "Login xatosi");
  return json.data;
}

export async function getProfile(token: string): Promise<UserDto> {
  const res = await fetch(`${API_BASE}/user/profile`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const json = (await res.json()) as ApiEnvelope<UserDto>;
  if (!res.ok) throw new Error("Profil xatosi");
  return json.data;
}
