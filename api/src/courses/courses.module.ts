import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { CoursesService } from "./application/courses.service";
import { CoursesController } from "./presentation/courses.controller";
import { JwtGuard } from "../shared/presentation/guards/jwt.guard";

@Module({
  imports: [
    JwtModule.register({ secret: process.env.JWT_SECRET || "dev-insecure-secret-change-me" }),
  ],
  providers: [CoursesService, JwtGuard],
  controllers: [CoursesController],
})
export class CoursesModule {}
