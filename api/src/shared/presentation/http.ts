/** Payload of a verified access token (JwtService.verify) and of the signed-URL guard. */
export interface AuthUser {
  sub: string;
  role?: string;
  /** "refresh" only on refresh tokens, which access checks refuse (access-token.ts). */
  typ?: string;
}

/** The parts of the HTTP request that the auth guards and the controllers read. */
export interface AuthedRequest {
  headers: { authorization?: string };
  params?: Record<string, string | undefined>;
  query?: Record<string, unknown>;
  user?: AuthUser;
}
