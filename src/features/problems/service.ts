import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { ApiError } from "@/lib/api";
import { database } from "@/lib/db";

export { slugSchema } from "@/lib/validation";
export const problemFilters = z.object({
  q: z.string().trim().max(120).default(""),
  difficulty: z.enum(["", "EASY", "MEDIUM", "HARD"]).default(""),
  topic: z.string().max(100).default(""),
  company: z.string().max(100).default(""),
  acceptance: z.coerce.number().min(0).max(100).default(0),
  status: z.enum(["", "solved", "attempted", "unsolved"]).default(""),
  sort: z.enum(["number", "difficulty", "acceptance"]).default("number"),
  saved: z.enum(["", "1"]).default(""),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  perPage: z.coerce.number().int().min(1).max(60).default(20),
});
export type ProblemFilters = z.infer<typeof problemFilters>;

export async function listProblems(filters: ProblemFilters, userId?: string) {
  const { q, difficulty, topic, company, acceptance, status, saved, page, perPage, sort } = filters;
  if ((saved || status) && !userId) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to filter by your activity.");
  const where: Prisma.ProblemWhereInput = {
    state: "PUBLISHED",
    ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { slug: { contains: q.toLowerCase() } }, ...(/^\d{1,9}$/.test(q) ? [{ number: Number(q) }] : [])] } : {}),
    ...(difficulty ? { difficulty } : {}),
    ...(topic ? { topics: { some: { topic: { slug: topic } } } } : {}),
    ...(company ? { companies: { has: company } } : {}),
    ...(acceptance ? { acceptance: { gte: acceptance } } : {}),
    ...(saved ? { bookmarks: { some: { userId } } } : {}),
    ...(status === "solved" ? { solves: { some: { userId } } } : {}),
    ...(status === "unsolved" || status === "attempted" ? { solves: { none: { userId } } } : {}),
    ...(status === "attempted" ? { submissions: { some: { userId, mode: "SUBMIT" } } } : {}),
  };
  const orderBy: Prisma.ProblemOrderByWithRelationInput[] = sort === "difficulty" ? [{ difficulty: "asc" }, { number: "asc" }] : sort === "acceptance" ? [{ acceptance: "desc" }, { number: "asc" }] : [{ number: "asc" }];
  const db = database();
  const [rows, total] = await db.$transaction([
    db.problem.findMany({
      where, orderBy, skip: (page - 1) * perPage, take: perPage,
      select: {
        id: true, number: true, slug: true, title: true, difficulty: true, acceptance: true, attempted: true,
        topics: { select: { topic: { select: { name: true, slug: true } } } },
        ...(userId ? {
          solves: { where: { userId }, select: { solvedAt: true } },
          bookmarks: { where: { userId }, select: { problemId: true } },
          submissions: { where: { userId, mode: "SUBMIT" }, take: 1, select: { id: true } },
        } : {}),
      },
    }), db.problem.count({ where }),
  ]);
  return {
    items: rows.map(({ solves, bookmarks, submissions, topics, ...problem }) => ({
      ...problem, topics: topics.map(({ topic }) => topic),
      status: solves?.length ? "solved" : submissions?.length ? "attempted" : "unsolved",
      saved: Boolean(bookmarks?.length),
    })),
    page, perPage, total, pages: Math.max(1, Math.ceil(total / perPage)),
  };
}

export async function publicProblem(slug: string, contest?: { slug: string; userId?: string }) {
  const db = database();
  const problem = await db.problem.findFirst({
    where: { slug, ...(contest ? {} : { state: "PUBLISHED" }) },
    select: {
      id: true, number: true, slug: true, title: true, difficulty: true, acceptance: true, attempted: true, revision: true,
      topics: { select: { topic: { select: { name: true, slug: true } } } },
    },
  });
  if (!problem) return null;
  const select = {
    statement: true, inputFormat: true, outputFormat: true, constraints: true, hints: true,
    starterCode: true, limitMs: true, memoryMb: true, cases: {
      where: { public: true }, orderBy: { ordinal: "asc" as const }, select: { ordinal: true, input: true, expected: true },
    },
  };
  const revision = contest ? await db.problemRevision.findFirst({
    where: { problemId: problem.id, contests: { some: { contest: {
      slug: contest.slug, published: true, startsAt: { lte: new Date() },
      OR: [{ endsAt: { lte: new Date() } }, ...(contest.userId ? [{ participants: { some: { userId: contest.userId } } }] : [])],
    } } } },
    select,
  }) : await db.problemRevision.findUnique({ where: { problemId_version: { problemId: problem.id, version: problem.revision } }, select });
  if (!revision) return null;
  const editorial = contest ? null : await db.editorial.findFirst({
    where: { problemId: problem.id, publishedAt: { lte: new Date() } },
    select: { body: true, solutions: true },
  });
  return { ...problem, ...revision, editorial, topics: problem.topics.map(({ topic }) => topic) };
}

export async function setBookmark(userId: string, slug: string, saved: boolean) {
  const db = database();
  const problem = await db.problem.findFirst({ where: { slug, state: "PUBLISHED" }, select: { id: true } });
  if (!problem) throw new ApiError(404, "NOT_FOUND", "Problem not found.");
  if (saved) {
    await db.bookmark.createMany({ data: { userId, problemId: problem.id }, skipDuplicates: true });
  } else {
    await db.bookmark.deleteMany({ where: { userId, problemId: problem.id } });
  }
  return { saved };
}
