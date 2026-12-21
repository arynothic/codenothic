import { z } from "zod";
import { database } from "@/lib/db";
import { redis } from "@/lib/redis";
import { Prisma } from "@/generated/prisma/client";
import { slugSchema } from "@/lib/validation";

export const rankingFilters = z.object({
  scope: z.enum(["global", "weekly", "monthly", "contest"]).default("global"),
  contest: slugSchema.optional(),
  page: z.coerce.number().int().min(1).max(2000).default(1),
}).refine((value) => value.scope !== "contest" || value.contest, { message: "Choose a contest." });
type Filters = z.infer<typeof rankingFilters>;
export type Ranking = { username: string; displayName: string; rating: number; solved: number; rank: number; score: number; penalty: number | null; change: number | null };

const size = 25;
const cacheSize = 500;

async function queryRankings(filters: Filters, offset: number, limit: number) {
  const db = database();
  if (filters.scope === "contest") return db.$queryRaw<Ranking[]>`
    SELECT up.username, up."displayName", us.rating, cs.solved, cs.rank, cs.score, cs.penalty, cs."previousRank" - cs.rank AS change
    FROM "ContestStanding" cs JOIN "ContestParticipant" cp ON cp.id = cs."participantId"
    JOIN "Contest" c ON c.id = cp."contestId" JOIN "User" u ON cp."userId" = u.id
    JOIN "UserProfile" up ON up."userId" = u.id JOIN "UserStatistics" us ON us."userId" = u.id
    WHERE c.slug = ${filters.contest} AND c.published AND c."startsAt" <= now() AND u."disabledAt" IS NULL
      AND up.visibility AND up."onboardedAt" IS NOT NULL
    ORDER BY cs.rank, cp.id LIMIT ${limit} OFFSET ${offset}
  `;
  const since = new Date(Date.now() - (filters.scope === "weekly" ? 7 : 30) * 86_400_000);
  const activity = filters.scope === "global" ? Prisma.empty : Prisma.sql`
    JOIN (SELECT "userId", count(*)::int AS total FROM "UserProblemSolve" WHERE "solvedAt" >= ${since} GROUP BY "userId") a ON a."userId" = u.id
  `;
  const solved = filters.scope === "global" ? Prisma.sql`us.solved` : Prisma.sql`a.total`;
  const order = filters.scope === "global" ? Prisma.sql`us.rating DESC, us.solved DESC, u.id` : Prisma.sql`a.total DESC, us.rating DESC, u.id`;
  return db.$queryRaw<Ranking[]>`
    SELECT up.username, up."displayName", us.rating, ${solved} AS solved,
      row_number() OVER (ORDER BY ${order})::int AS rank,
      ${solved} AS score, NULL::int AS penalty, NULL::int AS change
    FROM "UserStatistics" us JOIN "User" u ON u.id = us."userId" JOIN "UserProfile" up ON up."userId" = u.id
    ${activity}
    WHERE u."disabledAt" IS NULL AND up.visibility AND up."onboardedAt" IS NOT NULL
    ORDER BY ${order} LIMIT ${limit} OFFSET ${offset}
  `;
}

export async function leaderboard(filters: Filters) {
  const offset = (filters.page - 1) * size;
  let rows: Ranking[] | undefined;
  if (offset + size + 1 <= cacheSize) {
    try {
      const connection = redis();
      const version = await connection.get("codenothic:rankings:version");
      const key = `codenothic:rankings:${version ?? 0}:${filters.scope}:${filters.contest ?? ""}`;
      if (await connection.exists(key)) {
        rows = (await connection.zrange(key, offset, offset + size)).map((item) => JSON.parse(item) as Ranking);
      } else {
        const ranking = await queryRankings(filters, 0, cacheSize);
        if (ranking.length) {
          await connection.multi().zadd(key, ...ranking.flatMap((row, index) => [index, JSON.stringify(row)])).expire(key, 45).exec();
        }
        rows = ranking.slice(offset, offset + size + 1);
      }
    } catch (error) { console.error("Ranking cache unavailable", error); }
  }
  rows ??= await queryRankings(filters, offset, size + 1);
  return { items: rows.slice(0, size), page: filters.page, hasMore: rows.length > size };
}
