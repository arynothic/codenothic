import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const shared = globalThis as typeof globalThis & { codenothicDb?: PrismaClient };

export function database() {
  if (!shared.codenothicDb) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is required");
    const max = Number(process.env.DATABASE_POOL_SIZE ?? 12);
    if (!Number.isInteger(max) || max < 1) throw new Error("Invalid database pool size");
    shared.codenothicDb = new PrismaClient({
      adapter: new PrismaPg({ connectionString, max, connectionTimeoutMillis: 3000 }),
    });
  }
  return shared.codenothicDb;
}
