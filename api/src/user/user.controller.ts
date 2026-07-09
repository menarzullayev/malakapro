import { Body, Controller, Get, Post, Query, Req, UseGuards } from "@nestjs/common";
import { JwtGuard } from "../auth/jwt.guard";
import { UserService } from "./user.service";

@UseGuards(JwtGuard)
@Controller()
export class UserController {
  constructor(private readonly users: UserService) {}

  @Get("user/referral")
  referral(@Req() req: { user: { sub: string } }) {
    return this.users.referral(req.user.sub);
  }

  @Get("user/stats")
  stats(@Req() req: { user: { sub: string } }) {
    return this.users.stats(req.user.sub);
  }

  @Get("user/daily-challenge")
  dailyChallenge(@Req() req: { user: { sub: string } }) {
    return this.users.dailyChallenge(req.user.sub);
  }

  @Get("user/count")
  async userCount() {
    return { count: await this.users.userCount() };
  }

  /**
   * Referral qayd etish — bot `/start ref_<id>` deep-link'дан kelgan `code` (startParam).
   * Eslatma: bot start-param'ni webapp'ga `startapp`/`start` orqali uzatadi;
   * webapp bu endpoint'ni chaqiradi (JWT bilan). Minimal: `{ code }`.
   */
  @Post("referral/claim")
  claim(
    @Req() req: { user: { sub: string } },
    @Body() body: { code?: string },
  ) {
    return this.users.claim(req.user.sub, body?.code ?? "");
  }

  @Get("leaderboard")
  leaderboard(@Query("period") period?: string) {
    const p = period === "week" ? "week" : "all";
    return this.users.leaderboard(p);
  }

  /** Joriy foydalanuvchining aniq o'rni — top-N kesishidan mustaqil. */
  @Get("user/rank")
  async myRank(@Req() req: { user: { sub: string } }, @Query("period") period?: string) {
    const p = period === "week" ? "week" : "all";
    return { rank: await this.users.myRank(req.user.sub, p) };
  }
}
