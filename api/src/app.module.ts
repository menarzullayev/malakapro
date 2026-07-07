import { Module } from "@nestjs/common";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./auth/auth.module";
import { TestsModule } from "./tests/tests.module";
import { SimulatorModule } from "./simulator/simulator.module";
import { CoursesModule } from "./courses/courses.module";
import { LiveModule } from "./live/live.module";
import { MaterialsModule } from "./materials/materials.module";
import { PaymentModule } from "./payment/payment.module";
import { CertificatesModule } from "./certificates/certificates.module";
import { UserModule } from "./user/user.module";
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
    MaterialsModule,
    PaymentModule,
    CertificatesModule,
    UserModule,
    AdminModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
