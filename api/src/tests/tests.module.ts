import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { TestsService } from "./tests.service";
import { TestsController } from "./tests.controller";
import { PracticeService } from "./practice.service";
import { PracticeController } from "./practice.controller";
import { JwtGuard } from "../auth/jwt.guard";

@Module({
  imports: [
    JwtModule.register({ secret: process.env.JWT_SECRET || "dev-insecure-secret-change-me" }),
  ],
  providers: [TestsService, PracticeService, JwtGuard],
  controllers: [TestsController, PracticeController],
})
export class TestsModule {}
