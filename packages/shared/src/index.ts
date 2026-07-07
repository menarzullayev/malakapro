import { z } from "zod";

/** Qo'llab-quvvatlanadigan tillar (uz default, keyin ru/en → 100+) */
export const SUPPORTED_LANGS = ["uz", "ru", "en"] as const;
export type Lang = (typeof SUPPORTED_LANGS)[number];
export const DEFAULT_LANG: Lang = "uz";

/** Rollar (RBAC) */
export const ROLES = ["user", "admin", "superadmin"] as const;
export type Role = (typeof ROLES)[number];

/** Obuna darajalari */
export const TIERS = ["free", "standart", "pro"] as const;
export type Tier = (typeof TIERS)[number];

/** Auth: initData -> login */
export const LoginRequest = z.object({ initData: z.string().min(1) });
export type LoginRequest = z.infer<typeof LoginRequest>;

export const RefreshRequest = z.object({ refreshToken: z.string().min(1) });
export type RefreshRequest = z.infer<typeof RefreshRequest>;

export interface UserDto {
  id: string;
  telegramId: string;
  fullName: string;
  language: Lang;
  isPremium: boolean;
  role: Role;
}

export interface AuthResponse {
  user: UserDto;
  accessToken: string;
  refreshToken: string;
}

/** Standart API konvert: { status_code, data, message } */
export interface ApiEnvelope<T> {
  status_code: number;
  data: T;
  message: string;
}
