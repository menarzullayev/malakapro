import type { SqlDriverAdapterFactory } from "@prisma/client/runtime/client";

export type DbProvider = {
  provider: "sqlite" | "postgresql" | "mysql";
  schema: string;
  migrations: string;
};

export function providerOf(url?: string): DbProvider;
export function sqliteUrl(url?: string): string;
export function prismaOptions(url?: string): { adapter: SqlDriverAdapterFactory };
