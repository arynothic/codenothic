import { Redis } from "ioredis";

let client: Redis | undefined;

export function redisConnection(worker = false) {
  const url = process.env.REDIS_URL;
  if (!url) throw new Error("REDIS_URL is required");
  const connection = new Redis(url, {
    maxRetriesPerRequest: worker ? null : 1,
    enableOfflineQueue: worker,
    connectTimeout: 3000,
  });
  connection.on("error", (error) => console.error("Redis connection", error.message));
  return connection;
}

export function redis() {
  return client ??= redisConnection();
}
