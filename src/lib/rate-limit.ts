import { redis } from "@/lib/redis";
import { ApiError } from "@/lib/api";

const count = `local n = redis.call('INCR', KEYS[1]); if n == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end; return n`;

export async function rateLimit(scope: string, userId: string, limit: number, windowMs: number) {
  let total: number;
  try { total = Number(await redis().eval(count, 1, `codenothic:limit:${scope}:${userId}`, windowMs)); }
  catch { throw new ApiError(503, "RATE_LIMIT_UNAVAILABLE", "This action is temporarily unavailable. Try again shortly."); }
  if (total > limit) throw new ApiError(429, "RATE_LIMIT", "Too many requests. Wait before trying again.");
}
