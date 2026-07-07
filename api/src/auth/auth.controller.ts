import { Body, Controller, Get, Post, Req, UseGuards } from "@nestjs/common";
import { LoginRequest, RefreshRequest } from "@malakapro/shared";
import { AuthService } from "./auth.service";
import { JwtGuard } from "./jwt.guard";

@Controller()
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("auth/login")
  login(@Body() body: unknown) {
    const { initData } = LoginRequest.parse(body);
    return this.auth.login(initData);
  }

  @Post("auth/refresh")
  refresh(@Body() body: unknown) {
    const { refreshToken } = RefreshRequest.parse(body);
    return this.auth.refresh(refreshToken);
  }

  @UseGuards(JwtGuard)
  @Get("user/profile")
  profile(@Req() req: { user: { sub: string } }) {
    return this.auth.profile(req.user.sub);
  }
}
