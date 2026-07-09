import { Body, Controller, Get, Param, Patch, Post, Query, Req, Res, UseGuards } from "@nestjs/common";
import { JwtGuard } from "../auth/jwt.guard";
import { UserService } from "./user.service";

/** Express Response'ning bizga kerak minimal qismi (rasm binary uzatish). */
interface ImgResponseLike {
  statusCode: number;
  setHeader(name: string, value: string): void;
  end(data?: Buffer): void;
}

@UseGuards(JwtGuard)
@Controller()
export class UserController {
  constructor(private readonly users: UserService) {}

  /**
   * Profil surati proxy — leaderboard'дагi BOSHQA foydalanuvchilar avatarlari uchun.
   * 200 + rasm baytlari yoki 404 (surat yo'q/maxfiy — frontend initials fallback).
   */
  @Get("users/:id/avatar")
  async avatar(@Param("id") id: string, @Res({ passthrough: false }) res: ImgResponseLike) {
    const img = await this.users.avatar(id);
    if (!img) {
      res.statusCode = 404;
      res.setHeader("Cache-Control", "private, max-age=3600");
      res.end();
      return;
    }
    res.setHeader("Content-Type", img.mime);
    res.setHeader("Cache-Control", "private, max-age=21600");
    res.end(img.data);
  }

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

  @Get("user/readiness")
  readiness(@Req() req: { user: { sub: string } }) {
    return this.users.readiness(req.user.sub);
  }

  @Get("user/weak-topics")
  weakTopics(@Req() req: { user: { sub: string } }, @Query("lang") lang = "uz") {
    return this.users.weakTopics(req.user.sub, lang);
  }

  @Get("user/exam-date")
  examDate(@Req() req: { user: { sub: string } }) {
    return this.users.examDate(req.user.sub);
  }

  @Patch("user/exam-date")
  setExamDate(@Req() req: { user: { sub: string } }, @Body() body: { date?: string | null }) {
    return this.users.setExamDate(req.user.sub, body?.date ?? null);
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
