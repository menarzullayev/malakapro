import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { JwtGuard } from "../shared/presentation/guards/jwt.guard";
import { RolesGuard } from "../shared/presentation/guards/roles.guard";
import { STORAGE_PROVIDER } from "../shared/domain/storage/storage.provider";
import { LocalStorageProvider } from "../shared/infrastructure/storage/local-storage.provider";
import { PAYMENT_PROVIDER, ManualProvider } from "./infrastructure/payment.provider";
import { PaymentService } from "./application/payment.service";
import { PaymentAdminService } from "./application/payment-admin.service";
import { PaymentController } from "./presentation/payment.controller";
import { PaymentAdminController } from "./presentation/payment-admin.controller";

@Module({
  imports: [
    JwtModule.register({ secret: process.env.JWT_SECRET || "dev-insecure-secret-change-me" }),
  ],
  providers: [
    PaymentService,
    PaymentAdminService,
    // StorageProvider — chek rasmlari (M5 bilan bir xil token) [ADR-0027].
    { provide: STORAGE_PROVIDER, useClass: LocalStorageProvider },
    // PaymentProvider — hozir P2P Manual; gateway keyin shu token ostida almashadi [ADR-0020].
    { provide: PAYMENT_PROVIDER, useClass: ManualProvider },
    JwtGuard,
    RolesGuard,
  ],
  controllers: [PaymentController, PaymentAdminController],
})
export class PaymentModule {}
