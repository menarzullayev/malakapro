import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { JwtGuard } from "../auth/jwt.guard";
import { RolesGuard } from "../auth/roles.guard";
import { LiveService } from "./live.service";
import { DuelService } from "./duel.service";
import { LiveController } from "./live.controller";
import { LiveGateway } from "./live.gateway";
import { LiveAdminService } from "./live-admin.service";
import { LiveAdminController } from "./live-admin.controller";

@Module({
  imports: [
    JwtModule.register({ secret: process.env.JWT_SECRET || "dev-insecure-secret-change-me" }),
  ],
  providers: [LiveService, DuelService, LiveGateway, LiveAdminService, JwtGuard, RolesGuard],
  controllers: [LiveController, LiveAdminController],
})
export class LiveModule {}
