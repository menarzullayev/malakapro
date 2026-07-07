import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from "@nestjs/common";
import { JwtGuard } from "../auth/jwt.guard";
import { LiveService } from "./live.service";
import { DuelService } from "./duel.service";

@UseGuards(JwtGuard)
@Controller()
export class LiveController {
  constructor(
    private readonly live: LiveService,
    private readonly duel: DuelService,
  ) {}

  // ─────────────── Live ───────────────
  @Get("live-tests")
  list(@Query("lang") lang = "uz") {
    return this.live.list(lang);
  }

  @Get("live-tests/:id")
  get(@Param("id") id: string, @Query("lang") lang = "uz") {
    return this.live.getLiveTest(id, lang);
  }

  @Post("live-tests/:id/join")
  join(@Req() req: { user: { sub: string } }, @Param("id") id: string) {
    return this.live.join(req.user.sub, id);
  }

  @Get("live-tests/:id/leaderboard")
  leaderboard(@Param("id") id: string) {
    return this.live.leaderboardByTest(id);
  }

  @Get("live-sessions/:id/leaderboard")
  sessionLeaderboard(@Param("id") id: string) {
    return this.live.leaderboard(id);
  }

  // ─────────────── Duel ───────────────
  @Post("duels")
  startDuel(
    @Req() req: { user: { sub: string } },
    @Body() b: { opponentId?: string; liveTestId?: string; lang?: string },
  ) {
    return this.duel.start(req.user.sub, {
      opponentId: b?.opponentId,
      liveTestId: b?.liveTestId,
      lang: b?.lang ?? "uz",
    });
  }

  @Post("duels/:id/answer")
  duelAnswer(
    @Req() req: { user: { sub: string } },
    @Param("id") id: string,
    @Body() b: { questionId: string; optionId: string },
  ) {
    return this.duel.answer(req.user.sub, id, b.questionId, b.optionId);
  }

  @Post("duels/:id/finish")
  duelFinish(@Req() req: { user: { sub: string } }, @Param("id") id: string) {
    return this.duel.finish(req.user.sub, id);
  }

  @Get("duels/:id/result")
  duelResult(@Req() req: { user: { sub: string } }, @Param("id") id: string) {
    return this.duel.result(req.user.sub, id);
  }
}
