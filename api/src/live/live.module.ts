import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { ScheduleModule } from "@nestjs/schedule";
import { JwtGuard } from "../shared/presentation/guards/jwt.guard";
import { RolesGuard } from "../shared/presentation/guards/roles.guard";
import { LiveService } from "./application/live.service";
import { DuelService } from "./application/duel.service";
import { LiveController } from "./presentation/live.controller";
import { LiveGateway } from "./presentation/live.gateway";
import { LiveAdminService } from "./application/live-admin.service";
import { LiveAdminController } from "./presentation/live-admin.controller";
import { LiveSchedulerService } from "./application/live-scheduler.service";

@Module({
  imports: [
    JwtModule.register({ secret: process.env.JWT_SECRET || "dev-insecure-secret-change-me" }),
    // Jadvalli live sessiya cron [MP-056]. Bitta instans uchun yetarli;
    // ko'p-instans deploy'da leader-lock kerak bo'ladi.
    ScheduleModule.forRoot(),
  ],
  providers: [
    LiveService,
    DuelService,
    LiveGateway,
    LiveAdminService,
    LiveSchedulerService,
    JwtGuard,
    RolesGuard,
  ],
  controllers: [LiveController, LiveAdminController],
})
export class LiveModule {}
