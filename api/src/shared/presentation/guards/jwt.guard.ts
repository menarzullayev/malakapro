import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type { AuthedRequest, AuthUser } from "../http";
import { msg } from "../../infrastructure/i18n/request-locale";

@Injectable()
export class JwtGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    const auth = req.headers.authorization;
    if (!auth?.startsWith("Bearer ")) {
      throw new UnauthorizedException(msg("err-063"));
    }
    try {
      req.user = this.jwt.verify<AuthUser>(auth.slice(7));
    } catch {
      throw new UnauthorizedException(msg("err-052"));
    }
    return true;
  }
}
