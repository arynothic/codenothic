import { Queue } from "bullmq";
import type { z } from "zod";
import { ApiError } from "@/lib/api";
import { database } from "@/lib/db";
import { redis } from "@/lib/redis";
import { addEvent, judgeQueue } from "@/lib/events";
import type { contestAdminInput, editorialAdminInput, moderateInput, problemAdminInput } from "./contracts";

export async function saveProblem(input: z.infer<typeof problemAdminInput>) {
  const db = database();
  const { id, expectedRevision, topics, statement, inputFormat, outputFormat, constraints, hints, starterCode, reference, limitMs, memoryMb, cases, ...details } = input;
  return db.$transaction(async (tx) => {
    let problem: { id: string; revision: number; slug: string };
    if (id) {
      const result = await tx.problem.updateMany({
        where: { id, revision: expectedRevision }, data: { ...details, revision: { increment: 1 } },
      });
      if (!result.count) throw new ApiError(409, "REVISION_CONFLICT", "The problem changed. Reload before saving.");
      problem = await tx.problem.findUniqueOrThrow({ where: { id }, select: { id: true, revision: true, slug: true } });
      await tx.problemTopic.deleteMany({ where: { problemId: id } });
    } else {
      problem = await tx.problem.create({ data: details, select: { id: true, revision: true, slug: true } });
    }
    for (const slug of new Set(topics)) {
      const title = slug.split("-").map((piece) => piece[0].toUpperCase() + piece.slice(1)).join(" ");
      const topic = await tx.topic.upsert({ where: { slug }, create: { slug, name: title }, update: {} });
      await tx.problemTopic.create({ data: { problemId: problem.id, topicId: topic.id } });
    }
    await tx.problemRevision.create({ data: {
      problemId: problem.id, version: problem.revision, statement, inputFormat, outputFormat, constraints, hints, starterCode, reference,
      limitMs, memoryMb, cases: { create: cases.map((test, index) => ({ ...test, ordinal: index + 1 })) },
    } });
    return problem;
  }, { timeout: 15_000 });
}

export async function getAdminProblem(slug: string) {
  const db = database();
  const problem = await db.problem.findUnique({ where: { slug }, include: { topics: { include: { topic: true } }, editorials: true } });
  if (!problem) return null;
  const revision = await db.problemRevision.findUnique({ where: { problemId_version: { problemId: problem.id, version: problem.revision } }, include: { cases: { orderBy: { ordinal: "asc" } } } });
  if (!revision) return null;
  return {
    id: problem.id, expectedRevision: problem.revision, title: problem.title, slug: problem.slug, difficulty: problem.difficulty,
    state: problem.state, topics: problem.topics.map(({ topic }) => topic.slug), companies: problem.companies,
    statement: revision.statement, inputFormat: revision.inputFormat, outputFormat: revision.outputFormat, constraints: revision.constraints,
    hints: revision.hints, starterCode: revision.starterCode, reference: revision.reference, limitMs: revision.limitMs,
    memoryMb: revision.memoryMb, cases: revision.cases.map(({ input, expected, public: visible }) => ({ input, expected, public: visible })),
    editorial: problem.editorials[0] ? {
      body: problem.editorials[0].body, solutions: problem.editorials[0].solutions, published: Boolean(problem.editorials[0].publishedAt),
    } : null,
  };
}

export async function saveContest(input: z.infer<typeof contestAdminInput>) {
  const { id, problems, startsAt, endsAt, ...details } = input;
  const dates = { startsAt: new Date(startsAt), endsAt: new Date(endsAt) };
  const db = database();
  return db.$transaction(async (tx) => {
    if (dates.startsAt <= new Date()) throw new ApiError(409, "CONTEST_SCHEDULE", "Use a future start date for this contest.");
    if (id) {
      await tx.$queryRaw`SELECT id FROM "Contest" WHERE id = ${id}::uuid FOR UPDATE`;
      const existing = await tx.contest.findUnique({ where: { id } });
      if (!existing) throw new ApiError(404, "NOT_FOUND", "Contest not found.");
      if (existing.startsAt <= new Date()) throw new ApiError(409, "CONTEST_STARTED", "The contest configuration is locked once it starts.");
    }
    const revisions = await tx.$queryRaw<{ slug: string; id: string }[]>`
      SELECT p.slug, r.id FROM "Problem" p JOIN "ProblemRevision" r ON r."problemId" = p.id AND r.version = p.revision
      WHERE p.slug = ANY(${problems.map((problem) => problem.slug)}::text[]) AND p.state <> 'ARCHIVED'
        AND EXISTS (SELECT 1 FROM "ProblemTestCase" t WHERE t."revisionId" = r.id AND t.public)
        AND EXISTS (SELECT 1 FROM "ProblemTestCase" t WHERE t."revisionId" = r.id AND NOT t.public)
    `;
    const revisionIds = new Map(revisions.map((revision) => [revision.slug, revision.id]));
    if (revisionIds.size !== problems.length) throw new ApiError(400, "INVALID_PROBLEM_SET", "Each contest problem needs an active revision with public and hidden tests.");
    const contest = id ? await tx.contest.update({ where: { id }, data: { ...details, ...dates, remindersAt: null } }) : await tx.contest.create({ data: { ...details, ...dates } });
    await tx.contestProblem.deleteMany({ where: { contestId: contest.id } });
    await tx.contestProblem.createMany({ data: problems.map((problem, index) => ({
      contestId: contest.id, revisionId: revisionIds.get(problem.slug)!, ordinal: index + 1, points: problem.points,
    })) });
    return { id: contest.id, slug: contest.slug };
  });
}

export async function getAdminContest(slug: string) {
  const contest = await database().contest.findUnique({ where: { slug }, include: { problems: { orderBy: { ordinal: "asc" }, select: { points: true, revision: { select: { problem: { select: { slug: true } } } } } } } });
  if (!contest) return null;
  return {
    id: contest.id, slug: contest.slug, title: contest.title, description: contest.description,
    startsAt: contest.startsAt.toISOString(), endsAt: contest.endsAt.toISOString(), penaltyMinutes: contest.penaltyMinutes,
    rated: contest.rated, published: contest.published, policy: contest.policy, problems: contest.problems.map(({ points, revision }) => ({ points, slug: revision.problem.slug })),
  };
}

export async function saveEditorial(editorId: string, input: z.infer<typeof editorialAdminInput>) {
  const db = database();
  const problem = await db.problem.findUnique({ where: { slug: input.slug }, select: { id: true } });
  if (!problem) throw new ApiError(404, "NOT_FOUND", "Problem not found.");
  const data = { body: input.body, solutions: input.solutions, authorId: editorId, publishedAt: input.published ? new Date() : null };
  return db.editorial.upsert({ where: { problemId: problem.id }, create: { ...data, problemId: problem.id }, update: data, select: { id: true } });
}

export async function moderate(adminId: string, input: z.infer<typeof moderateInput>) {
  const db = database();
  switch (input.kind) {
    case "user":
      if (input.id === adminId) throw new ApiError(409, "SELF_MODERATION", "You cannot suspend your own account.");
      await db.$transaction(async (tx) => {
        const result = await tx.user.updateMany({ where: { id: input.id, role: "USER" }, data: { disabledAt: input.hidden ? new Date() : null } });
        if (!result.count) throw new ApiError(404, "NOT_FOUND", "Member not found.");
        await addEvent(tx, "leaderboard:updated", null, { scope: "global" });
      });
      break;
    case "discussion":
      await db.discussion.update({ where: { id: input.id }, data: { hidden: input.hidden } });
      break;
    case "comment":
      await db.discussionComment.update({ where: { id: input.id }, data: { hidden: input.hidden } });
      break;
    case "report":
      await db.discussionReport.update({ where: { id: input.id }, data: { state: input.state } });
      break;
  }
  return { updated: true };
}

export async function adminSummary() {
  const db = database();
  const [users, problems, submissions, accepted, judged, live, registrations, reports, discussions, comments, catalog, contests] = await Promise.all([
    db.user.count(), db.problem.count(), db.submission.count(), db.submission.count({ where: { mode: "SUBMIT", verdict: "ACCEPTED" } }),
    db.submission.count({ where: { mode: "SUBMIT", completedAt: { not: null } } }),
    db.contest.count({ where: { published: true, startsAt: { lte: new Date() }, endsAt: { gt: new Date() } } }),
    db.user.findMany({ take: 15, orderBy: { createdAt: "desc" }, select: { id: true, role: true, disabledAt: true, profile: { select: { username: true, displayName: true } } } }),
    db.discussionReport.findMany({ where: { state: "OPEN" }, take: 30, orderBy: { createdAt: "asc" }, select: { id: true, reason: true, discussion: { select: { id: true, title: true, hidden: true } } } }),
    db.discussion.findMany({ take: 15, orderBy: { createdAt: "desc" }, select: { id: true, title: true, hidden: true } }),
    db.discussionComment.findMany({ take: 15, orderBy: { createdAt: "desc" }, select: { id: true, body: true, hidden: true } }),
    db.problem.findMany({ take: 50, orderBy: { number: "desc" }, select: { title: true, slug: true, state: true } }),
    db.contest.findMany({ take: 50, orderBy: { startsAt: "desc" }, select: { title: true, slug: true, published: true } }),
  ]);
  let operations: { waiting: number; active: number; failed: number; workers: number } | null = null;
  if (process.env.REDIS_URL) {
    const connection = redis();
    const queue = new Queue(judgeQueue, { connection });
    try {
      const [jobs, heartbeat] = await Promise.all([queue.getJobCounts("waiting", "active", "failed"), connection.scan(0, "MATCH", "codenothic:worker:*", "COUNT", 1000)]);
      operations = { waiting: jobs.waiting ?? 0, active: jobs.active ?? 0, failed: jobs.failed ?? 0, workers: heartbeat[1].length };
    } catch (error) { console.error("Queue metrics unavailable", error); }
    finally { await queue.close(); }
  }
  return { users, problems, submissions, judged, accepted, live, registrations, reports, discussions, comments, catalog, contests, operations };
}
