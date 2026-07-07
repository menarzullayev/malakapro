import { Module } from "@nestjs/common";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./auth/auth.module";
import { TestsModule } from "./tests/tests.module";
import { HealthController } from "./health/health.controller";

@Module({
  imports: [PrismaModule, AuthModule, TestsModule],
  controllers: [HealthController],
})
export class AppModule {}
