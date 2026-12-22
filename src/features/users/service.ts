import { z } from "zod";
import { addEvent } from "@/lib/events";
import { database } from "@/lib/db";

const webUrl = z.url({ protocol: /^https?$/ }).max(320).or(z.literal(""));
export const usernameSchema = z.string().trim().toLowerCase().regex(/^[a-z][a-z0-9_]{2,31}$/, "Use 3–32 letters, digits, or underscores.");
export const profileInput = z.object({
  username: usernameSchema, displayName: z.string().trim().min(2).max(80),
  bio: z.string().trim().max(320).default(""), website: webUrl.default(""), github: webUrl.default(""),
  visibility: z.boolean().default(true),
});

export async function updateProfile(userId: string, data: z.infer<typeof profileInput>) {
  return database().$transaction(async (tx) => {
    const current = await tx.userProfile.findUniqueOrThrow({ where: { userId }, select: { onboardedAt: true } });
    const profile = await tx.userProfile.update({
      where: { userId },
      data: { ...data, website: data.website || null, github: data.github || null, onboardedAt: current.onboardedAt ?? new Date() },
    });
    await addEvent(tx, "leaderboard:updated", null, { scope: "global" });
    return profile;
  });
}

export async function profileByHandle(username: string, viewerId?: string) {
  const db = database();
  const profile = await db.userProfile.findFirst({
    where: { username, user: { disabledAt: null }, OR: [{ visibility: true, onboardedAt: { not: null } }, ...(viewerId ? [{ userId: viewerId }] : [])] },
    include: { user: { select: { createdAt: true, statistics: true } } },
  });
  if (!profile) return null;
  const [activity, recent, contests, achievements, topics, rank] = await Promise.all([
    db.userActivity.findMany({ where: { userId: profile.userId, day: { gte: new Date(Date.now() - 365 * 86_400_000) } }, orderBy: { day: "asc" } }),
    db.submission.findMany({ where: { userId: profile.userId, mode: "SUBMIT", contest: { is: null }, problem: { state: "PUBLISHED" } }, take: 8, orderBy: { createdAt: "desc" }, select: { id: true, language: true, verdict: true, timeMs: true, memoryKb: true, createdAt: true, problem: { select: { slug: true, title: true } } } }),
    db.contestParticipant.findMany({ where: { userId: profile.userId, contest: { published: true, endsAt: { lte: new Date() } } }, orderBy: { joinedAt: "desc" }, take: 10, select: { contest: { select: { slug: true, title: true, endsAt: true } }, standing: { select: { rank: true, solved: true } } } }),
    db.userAchievement.findMany({ where: { userId: profile.userId }, orderBy: { createdAt: "desc" }, take: 12, include: { achievement: true } }),
    db.$queryRaw<{ name: string; solved: number }[]>`SELECT t."name", COUNT(*)::int AS solved FROM "UserProblemSolve" s JOIN "ProblemTopic" pt ON pt."problemId" = s."problemId" JOIN "Topic" t ON t.id = pt."topicId" WHERE s."userId" = ${profile.userId}::uuid GROUP BY t.id ORDER BY solved DESC, t.name LIMIT 12`,
    db.userStatistics.count({ where: { user: { disabledAt: null, profile: { visibility: true, onboardedAt: { not: null } } }, OR: [
      { rating: { gt: profile.user.statistics?.rating ?? 1500 } },
      { rating: profile.user.statistics?.rating ?? 1500, solved: { gt: profile.user.statistics?.solved ?? 0 } },
      { rating: profile.user.statistics?.rating ?? 1500, solved: profile.user.statistics?.solved ?? 0, userId: { lt: profile.userId } },
    ] } }),
  ]);
  return {
    username: profile.username, displayName: profile.displayName, avatarUrl: profile.avatarUrl, bio: profile.bio, website: profile.website, github: profile.github,
    joinedAt: profile.user.createdAt, rating: profile.user.statistics?.rating ?? 1500, solved: profile.user.statistics?.solved ?? 0,
    submissions: profile.user.statistics?.submissions ?? 0, accepted: profile.user.statistics?.accepted ?? 0,
    rank: profile.visibility ? rank + 1 : null, activity, recent, contests, achievements, topics,
  };
}

export async function dashboard(userId: string) {
  const db = database();
  const now = new Date();
  const [statistics, breakdown, activity, recent, recommended, contests, achievements, bookmarks] = await Promise.all([
    db.userStatistics.findUnique({ where: { userId } }),
    db.$queryRaw<{ difficulty: string; solved: number; total: number }[]>`
      SELECT p.difficulty, COUNT(s."userId")::int AS solved, COUNT(*)::int AS total
      FROM "Problem" p
      LEFT JOIN "UserProblemSolve" s ON s."problemId" = p.id AND s."userId" = ${userId}::uuid
      WHERE p.state = 'PUBLISHED'
      GROUP BY p.difficulty
    `,
    db.userActivity.findMany({
      where: { userId, day: { gte: new Date(now.getTime() - 366 * 86_400_000) } },
      orderBy: { day: "asc" }, select: { day: true, submissions: true },
    }),
    db.submission.findMany({ where: { userId }, take: 6, orderBy: { createdAt: "desc" }, select: { id: true, language: true, verdict: true, mode: true, createdAt: true, problem: { select: { title: true, slug: true } } } }),
    db.problem.findMany({
      where: { state: "PUBLISHED", solves: { none: { userId } } },
      orderBy: [{ difficulty: "asc" }, { number: "asc" }], take: 4,
      select: { slug: true, title: true, difficulty: true, topics: { take: 2, orderBy: { topic: { name: "asc" } }, select: { topic: { select: { name: true } } } } },
    }),
    db.contest.findMany({
      where: { published: true, endsAt: { gt: now } },
      orderBy: [{ startsAt: "asc" }, { slug: "asc" }], take: 3,
      select: { slug: true, title: true, startsAt: true, endsAt: true, rated: true, participants: { where: { userId }, select: { userId: true } } },
    }),
    db.userAchievement.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 5, include: { achievement: true } }),
    db.bookmark.count({ where: { userId, problem: { state: "PUBLISHED" } } }),
  ]);
  const days = new Set(activity.filter((day) => day.submissions > 0).map((day) => day.day.toISOString().slice(0, 10)));
  const cursor = new Date(now);
  let streak = 0;
  if (!days.has(cursor.toISOString().slice(0, 10))) cursor.setUTCDate(cursor.getUTCDate() - 1);
  while (days.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return { now, statistics, breakdown, activity, recent, recommended, contests, achievements, streak, bookmarks };
}
