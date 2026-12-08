import { Body, Controller, Get, Param, Patch, Query, Req, UseGuards } from "@nestjs/common";
import { JwtGuard } from "../../shared/presentation/guards/jwt.guard";
import { RolesGuard } from "../../shared/presentation/guards/roles.guard";
import { Roles } from "../../shared/presentation/decorators/roles.decorator";
import { PaymentAdminService } from "../application/payment-admin.service";

@UseGuards(JwtGuard, RolesGuard)
@Roles("admin", "superadmin")
@Controller("admin")
export class PaymentAdminController {
  constructor(private readonly admin: PaymentAdminService) {}

  @Get("payment-requests")
  listRequests(@Query("status") status?: string) {
    return this.admin.listRequests(status);
  }

  @Patch("payment-requests/:id")
  review(
    @Req() req: { user: { sub: string } },
    @Param("id") id: string,
    @Body() dto: Parameters<PaymentAdminService["review"]>[2],
  ) {
    return this.admin.review(id, req.user.sub, dto);
  }

  @Get("payment-settings")
  getSettings() {
    return this.admin.getSettings();
  }

  @Patch("payment-settings")
  updateSettings(@Body() dto: Parameters<PaymentAdminService["updateSettings"]>[0]) {
    return this.admin.updateSettings(dto);
  }
}
