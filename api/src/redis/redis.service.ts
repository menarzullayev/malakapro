import { Injectable, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import Redis from "ioredis";
import { logger } from "../common/logger";

/**
 * Redis xizmati [MP-012].
 *
 * — `REDIS_URL` bo'lsa ulanadi; bo'lmasa yoki ulanish uzilsa **grasiozlik bilan**
 *   ishlamay turadi (log + davom etadi) — build/boot hech qachon buzilmaydi.
 * — Oddiy cache API (`get`/`set`/`del`) + `ping()` (health uchun).
 * — `getClient()` Socket.IO Redis adapter (`@socket.io/redis-adapter`) yoki
 *   bot session store keyin ishlatadi (ko'p-instans deploy).
 *
 * ADR-0030: Redis ixtiyoriy — bitta instans deploy'da Redis bo'lmasa ham
 * super-app to'liq ishlaydi (in-memory throttler + in-memory Socket.IO adapter).
 */
@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private client: Redis | null = null;
  private ready = false;

  onModuleInit(): void {
    const url = process.env.REDIS_URL;
    if (!url) {
      logger.info("redis_disabled", { reason: "REDIS_URL yo'q" });
      return;
    }
    try {
      // lazyConnect + cheklangan retry: Redis o'chiq bo'lsa ilova bloklanmaydi.
      this.client = new Redis(url, {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        enableOfflineQueue: false,
        retryStrategy: (times) => (times > 5 ? null : Math.min(times * 200, 2000)),
      });
      this.client.on("ready", () => {
        this.ready = true;
        logger.info("redis_ready", {});
      });
      this.client.on("end", () => {
        this.ready = false;
      });
      this.client.on("error", (err: Error) => {
        // Grasiozlik: xatoni log qilamiz, ammo ilovani yiqitmaymiz.
        this.ready = false;
        logger.warn("redis_error", { message: err.message });
      });
      // Fon rejimida ulanamiz — boot'ni bloklamaymiz.
      void this.client.connect().catch((err: Error) => {
        logger.warn("redis_connect_failed", { message: err.message });
      });
    } catch (err) {
      logger.warn("redis_init_failed", { message: (err as Error).message });
      this.client = null;
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.client) {
      try {
        await this.client.quit();
      } catch {
        this.client.disconnect();
      }
    }
  }

  isReady(): boolean {
    return this.ready;
  }

  /** Xom klient (Socket.IO adapter / session store uchun). Ulanmagan bo'lsa null. */
  getClient(): Redis | null {
    return this.ready ? this.client : null;
  }

  async ping(): Promise<string | null> {
    if (!this.ready || !this.client) return null;
    try {
      return await this.client.ping();
    } catch {
      return null;
    }
  }

  /** Cache o'qish. Redis yo'q/uzilgan bo'lsa null (miss) qaytaradi — hech qachon throw qilmaydi. */
  async get(key: string): Promise<string | null> {
    if (!this.ready || !this.client) return null;
    try {
      return await this.client.get(key);
    } catch {
      return null;
    }
  }

  /** Cache yozish (ixtiyoriy TTL soniya). Redis yo'q bo'lsa jimgina o'tkazib yuboradi. */
  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (!this.ready || !this.client) return;
    try {
      if (ttlSeconds && ttlSeconds > 0) {
        await this.client.set(key, value, "EX", ttlSeconds);
      } else {
        await this.client.set(key, value);
      }
    } catch {
      /* jimgina — cache miss'ga teng */
    }
  }

  async del(key: string): Promise<void> {
    if (!this.ready || !this.client) return;
    try {
      await this.client.del(key);
    } catch {
      /* jimgina */
    }
  }

  /**
   * JSON cache-aside yordamchisi: cache'da bo'lsa qaytaradi, aks holda `loader`ni
   * chaqirib natijani cache'ga yozadi. Redis yo'q bo'lsa har safar loader ishlaydi.
   */
  async cached<T>(key: string, ttlSeconds: number, loader: () => Promise<T>): Promise<T> {
    const hit = await this.get(key);
    if (hit !== null) {
      try {
        return JSON.parse(hit) as T;
      } catch {
        /* buzuq qiymat — qayta yuklaymiz */
      }
    }
    const value = await loader();
    await this.set(key, JSON.stringify(value), ttlSeconds);
    return value;
  }
}
