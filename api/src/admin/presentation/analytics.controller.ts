import { Controller, Get, UseGuards } from "@nestjs/common";
import { JwtGuard } from "../../shared/presentation/guards/jwt.guard";
import { RolesGuard } from "../../shared/presentation/guards/roles.guard";
import { Roles } from "../../shared/presentation/decorators/roles.decorator";
import { AnalyticsService } from "../application/analytics.service";

@UseGuards(JwtGuard, RolesGuard)
@Roles("admin", "superadmin")
@Controller("admin")
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  /** KPI dashboard (read-only): foydalanuvchi/premium/urinish/to'lov/daromad/modul-usage. */
  @Get("analytics")
  overview() {
    return this.analytics.overview();
  }
}
