import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { JwtGuard } from "../shared/presentation/guards/jwt.guard";
import { RolesGuard } from "../shared/presentation/guards/roles.guard";
import { UserService } from "./application/user.service";
import { EngagementService } from "./application/engagement.service";
import { ReengageService } from "./application/reengage.service";
import { PathService } from "./application/path.service";
import { GroupService } from "./application/group.service";
import { PrizeService } from "./application/prize.service";
import { UserController } from "./presentation/user.controller";
import { PrizeController } from "./presentation/prize.controller";

@Module({
  imports: [
    JwtModule.register({ secret: process.env.JWT_SECRET || "dev-insecure-secret-change-me" }),
  ],
  providers: [
    UserService,
    JwtGuard,
    RolesGuard,
    EngagementService,
    ReengageService,
    PathService,
    GroupService,
    PrizeService,
  ],
  controllers: [UserController, PrizeController],
})
export class UserModule {}
