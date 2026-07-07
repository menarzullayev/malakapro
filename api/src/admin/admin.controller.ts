import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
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

  // ─────────────── Simulyator (M2) ───────────────
  @Post("simulators")
  createSimulator(@Body() dto: Parameters<AdminService["createSimulator"]>[0]) {
    return this.admin.createSimulator(dto);
  }

  @Get("simulators")
  listSimulators() {
    return this.admin.listSimulators();
  }

  @Patch("simulators/:id")
  updateSimulator(
    @Param("id") id: string,
    @Body() dto: Parameters<AdminService["updateSimulator"]>[1],
  ) {
    return this.admin.updateSimulator(id, dto);
  }

  @Delete("simulators/:id")
  removeSimulator(@Param("id") id: string) {
    return this.admin.softDeleteSimulator(id);
  }

  // ─────────────── Kurs / Dars (M3) ───────────────
  @Post("courses")
  createCourse(@Body() dto: Parameters<AdminService["createCourse"]>[0]) {
    return this.admin.createCourse(dto);
  }

  @Get("courses")
  listCourses() {
    return this.admin.listCourses();
  }

  @Patch("courses/:id")
  updateCourse(
    @Param("id") id: string,
    @Body() dto: Parameters<AdminService["updateCourse"]>[1],
  ) {
    return this.admin.updateCourse(id, dto);
  }

  @Delete("courses/:id")
  removeCourse(@Param("id") id: string) {
    return this.admin.softDeleteCourse(id);
  }
}
