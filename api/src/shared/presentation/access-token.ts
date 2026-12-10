import type { JwtService } from "@nestjs/jwt";
import type { AuthUser } from "./http";

/**
 * Verifies an ACCESS token. A refresh token is signed with the same secret (auth.service.ts issues it with
 * `typ: "refresh"`), so every access check refuses it here; the caller maps the throw to its 401. Access tokens
 * have no `typ` and stay valid.
 */
export function verifyAccessToken(jwt: JwtService, token: string): AuthUser {
  const payload = jwt.verify<AuthUser>(token);
  if (payload.typ === "refresh") throw new Error("a refresh token is not an access token");
  return payload;
}
