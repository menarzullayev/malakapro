import { Global, Module } from "@nestjs/common";
import { RedisService } from "./redis.service";

/**
 * Global Redis modul [MP-012] — PrismaModule namunasi kabi.
 * `RedisService` hamma joyda inyeksiyalanadi (throttler storage / cache /
 * Socket.IO adapter). Redis ixtiyoriy: ulanmasa ilova ishlashda davom etadi.
 */
@Global()
@Module({
  providers: [RedisService],
  exports: [RedisService],
})
export class RedisModule {}
