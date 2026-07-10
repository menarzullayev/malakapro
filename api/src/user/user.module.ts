import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { JwtGuard } from "../auth/jwt.guard";
import { UserService } from "./user.service";
import { EngagementService } from "./engagement.service";
import { ReengageService } from "./reengage.service";
import { UserController } from "./user.controller";

@Module({
  imports: [
    JwtModule.register({ secret: process.env.JWT_SECRET || "dev-insecure-secret-change-me" }),
  ],
  providers: [UserService, JwtGuard, EngagementService, ReengageService],
  controllers: [UserController],
})
export class UserModule {}
