import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { JwtGuard } from "../shared/presentation/guards/jwt.guard";
import { STORAGE_PROVIDER } from "../shared/domain/storage/storage.provider";
import { LocalStorageProvider } from "../shared/infrastructure/storage/local-storage.provider";
import { CertificatesService } from "./application/certificates.service";
import { CertificatesController } from "./presentation/certificates.controller";

@Module({
  imports: [
    JwtModule.register({ secret: process.env.JWT_SECRET || "dev-insecure-secret-change-me" }),
  ],
  providers: [
    CertificatesService,
    // StorageProvider — sertifikat PDF (M5 bilan bir xil token) [ADR-0027].
    { provide: STORAGE_PROVIDER, useClass: LocalStorageProvider },
    JwtGuard,
  ],
  controllers: [CertificatesController],
})
export class CertificatesModule {}
