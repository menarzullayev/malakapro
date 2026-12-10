import { Body, Controller, Get, Param, Patch, Query, Req, Res, UseGuards } from "@nestjs/common";
import { JwtGuard } from "../../shared/presentation/guards/jwt.guard";
import { RolesGuard } from "../../shared/presentation/guards/roles.guard";
import { Roles } from "../../shared/presentation/decorators/roles.decorator";
import { PaymentAdminService } from "../application/payment-admin.service";

interface FileResponse {
  setHeader(name: string, value: string): void;
  end(data: Buffer): void;
}

@UseGuards(JwtGuard, RolesGuard)
@Roles("admin", "superadmin")
@Controller("admin")
export class PaymentAdminController {
  constructor(private readonly admin: PaymentAdminService) {}

  @Get("payment-requests")
  listRequests(@Query("status") status?: string) {
    return this.admin.listRequests(status);
  }

  /** Uploaded bytes are untrusted: they are never shown as a page, only downloaded or drawn in an <img>. */
  @Get("payment-requests/:id/receipt")
  async receipt(@Param("id") id: string, @Res() res: FileResponse) {
    const receipt = await this.admin.receipt(id);
    res.setHeader("Content-Type", receipt.mime);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Disposition", `attachment; filename="receipt-${receipt.id}"`);
    res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");
    res.setHeader("Cache-Control", "private, no-store");
    res.end(receipt.data);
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
