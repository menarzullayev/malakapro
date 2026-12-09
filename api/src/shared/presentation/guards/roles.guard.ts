import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { AuthedRequest } from "../http";
import { ROLES_KEY } from "../decorators/roles.decorator";
import { msg } from "../../infrastructure/i18n/request-locale";

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (!roles || roles.length === 0) return true;
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    if (!roles.includes(req.user?.role ?? "")) {
      throw new ForbiddenException(msg("err-064"));
    }
    return true;
  }
}
