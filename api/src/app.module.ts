import { Module } from "@nestjs/common";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./auth/auth.module";
import { TestsModule } from "./tests/tests.module";
import { SimulatorModule } from "./simulator/simulator.module";
import { CoursesModule } from "./courses/courses.module";
import { LiveModule } from "./live/live.module";
import { AdminModule } from "./admin/admin.module";
import { HealthController } from "./health/health.controller";

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    TestsModule,
    SimulatorModule,
    CoursesModule,
    LiveModule,
    AdminModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
