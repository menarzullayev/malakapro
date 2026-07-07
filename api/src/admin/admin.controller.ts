import { Body, Controller, Delete, Get, Param, Post, UseGuards } from "@nestjs/common";
import { JwtGuard } from "../auth/jwt.guard";
import { RolesGuard } from "../auth/roles.guard";
import { Roles } from "../auth/roles.decorator";
import { AdminService } from "./admin.service";

@UseGuards(JwtGuard, RolesGuard)
@Roles("admin", "superadmin")
@Controller("admin")
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Post("tests")
  create(@Body() dto: Parameters<AdminService["createTest"]>[0]) {
    return this.admin.createTest(dto);
  }

  @Get("tests")
  list() {
    return this.admin.listTests();
  }

  @Delete("tests/:id")
  remove(@Param("id") id: string) {
    return this.admin.softDelete(id);
  }
}
