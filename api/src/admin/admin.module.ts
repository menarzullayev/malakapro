import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { AdminService } from "./application/admin.service";
import { AdminController } from "./presentation/admin.controller";
import { AnalyticsService } from "./application/analytics.service";
import { AnalyticsController } from "./presentation/analytics.controller";
import { JwtGuard } from "../shared/presentation/guards/jwt.guard";
import { RolesGuard } from "../shared/presentation/guards/roles.guard";

@Module({
  imports: [
    JwtModule.register({ secret: process.env.JWT_SECRET || "dev-insecure-secret-change-me" }),
  ],
  providers: [AdminService, AnalyticsService, JwtGuard, RolesGuard],
  controllers: [AdminController, AnalyticsController],
})
export class AdminModule {}
