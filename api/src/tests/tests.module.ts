import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { TestsService } from "./application/tests.service";
import { TestsController } from "./presentation/tests.controller";
import { PracticeService } from "./application/practice.service";
import { PracticeController } from "./presentation/practice.controller";
import { JwtGuard } from "../shared/presentation/guards/jwt.guard";

@Module({
  imports: [
    JwtModule.register({ secret: process.env.JWT_SECRET || "dev-insecure-secret-change-me" }),
  ],
  providers: [TestsService, PracticeService, JwtGuard],
  controllers: [TestsController, PracticeController],
})
export class TestsModule {}
