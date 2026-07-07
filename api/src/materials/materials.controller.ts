import { Controller, Get, Param, Query, Req, Res, UseGuards } from "@nestjs/common";
import { JwtGuard } from "../auth/jwt.guard";
import { MaterialsService, HttpResponseLike } from "./materials.service";

@UseGuards(JwtGuard)
@Controller()
export class MaterialsController {
  constructor(private readonly materials: MaterialsService) {}

  @Get("material-modules")
  list(@Req() req: { user: { sub: string } }, @Query("lang") lang = "uz") {
    return this.materials.list(req.user.sub, lang);
  }

  @Get("material-modules/:id")
  getModule(
    @Req() req: { user: { sub: string } },
    @Param("id") id: string,
    @Query("lang") lang = "uz",
  ) {
    return this.materials.getModule(req.user.sub, id, lang);
  }

  @Get("material-topics/:id")
  getTopic(
    @Req() req: { user: { sub: string } },
    @Param("id") id: string,
    @Query("lang") lang = "uz",
  ) {
    return this.materials.getTopic(req.user.sub, id, lang);
  }

  /**
   * Yuklab olish: `?token=` bo'lsa signed token'ni tekshiradi + faylni STREAM qiladi;
   * aks holda signed URL (JSON) qaytaradi. Ikkalasida ham tier/demo serverда gate.
   */
  @Get("files/:id/download")
  async download(
    @Req() req: { user: { sub: string } },
    @Param("id") id: string,
    @Query("token") token: string | undefined,
    @Res({ passthrough: false }) res: HttpResponseLike,
  ) {
    if (token) {
      await this.materials.streamFile(req.user.sub, id, token, res);
      return;
    }
    const payload = await this.materials.getDownloadUrl(req.user.sub, id);
    res.json({ status_code: 200, data: payload, message: "OK" });
  }
}
