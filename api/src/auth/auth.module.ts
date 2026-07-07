import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { AuthService } from "./auth.service";
import { AuthController } from "./auth.controller";
import { JwtGuard } from "./jwt.guard";

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET || "dev-insecure-secret-change-me",
    }),
  ],
  providers: [AuthService, JwtGuard],
  controllers: [AuthController],
})
export class AuthModule {}
