import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { SimulatorService } from "./simulator.service";
import { SimulatorController } from "./simulator.controller";
import { JwtGuard } from "../auth/jwt.guard";

@Module({
  imports: [
    JwtModule.register({ secret: process.env.JWT_SECRET || "dev-insecure-secret-change-me" }),
  ],
  providers: [SimulatorService, JwtGuard],
  controllers: [SimulatorController],
})
export class SimulatorModule {}
