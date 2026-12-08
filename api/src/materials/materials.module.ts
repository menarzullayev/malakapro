import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { JwtGuard } from "../shared/presentation/guards/jwt.guard";
import { FileAccessGuard } from "../shared/presentation/guards/file-access.guard";
import { RolesGuard } from "../shared/presentation/guards/roles.guard";
import { STORAGE_PROVIDER } from "../shared/domain/storage/storage.provider";
import { LocalStorageProvider } from "../shared/infrastructure/storage/local-storage.provider";
import { MaterialsService } from "./application/materials.service";
import { MaterialsAdminService } from "./application/materials-admin.service";
import { TelegramGateService } from "./infrastructure/telegram-gate.service";
import { MaterialsController } from "./presentation/materials.controller";
import { MaterialsAdminController } from "./presentation/materials-admin.controller";

@Module({
  imports: [
    JwtModule.register({ secret: process.env.JWT_SECRET || "dev-insecure-secret-change-me" }),
  ],
  providers: [
    MaterialsService,
    MaterialsAdminService,
    TelegramGateService,
    // StorageProvider — hozir Local; keyin R2 shu token ostida almashadi [ADR-0027].
    { provide: STORAGE_PROVIDER, useClass: LocalStorageProvider },
    JwtGuard,
    FileAccessGuard,
    RolesGuard,
  ],
  controllers: [MaterialsController, MaterialsAdminController],
})
export class MaterialsModule {}
