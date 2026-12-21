import { z } from "zod";
import { ApiError } from "@/lib/api";
import { database } from "@/lib/db";
import { addEvent } from "@/lib/events";
import { Prisma } from "@/generated/prisma/client";
import { rateLimit } from "@/lib/rate-limit";
import type { submissionInput } from "./contracts";

const snapshot = {
  id: true, userId: true, problemId: true, verdict: true, version: true, language: true, mode: true,
  diagnostic: true, timeMs: true, memoryKb: true, createdAt: true, updatedAt: true, completedAt: true,
  results: { orderBy: { ordinal: "asc" as const }, select: { ordinal: true, visible: true, verdict: true, timeMs: true, memoryKb: true, output: true, diagnostic: true } },
} satisfies Prisma.SubmissionSelect;

export async function createSubmission(userId: string, input: z.infer<typeof submissionInput>) {
  const db = database();
  const retry = input.requestKey ? { userId_requestKey: { userId, requestKey: input.requestKey } } : undefined;
  if (retry) {
    const existing = await db.submission.findUnique({ where: retry, select: { id: true, verdict: true, version: true } });
    if (existing) return existing;
  }
  await rateLimit("submission", userId, 12, 60_000);
  try {
    return await db.$transaction(async (tx) => {
      const now = new Date();
      const problem = await tx.problem.findUnique({ where: { slug: input.problemSlug }, select: { id: true, state: true, revision: true } });
      if (!problem || (!input.contestSlug && problem.state !== "PUBLISHED")) throw new ApiError(404, "NOT_FOUND", "Problem not found.");
      let contestEntry: { participantId: string; contestProblemId: string } | undefined;
      let revisionId: string;
      if (input.contestSlug) {
        const contest = await tx.contest.findFirst({
          where: { slug: input.contestSlug, published: true },
          select: {
            id: true, startsAt: true, endsAt: true,
            problems: { where: { revision: { problemId: problem.id } }, select: { id: true, revisionId: true }, take: 1 },
            participants: { where: { userId }, select: { id: true }, take: 1 },
          },
        });
        if (!contest || !contest.problems[0]) throw new ApiError(404, "NOT_FOUND", "Contest problem not found.");
        // Settlement takes the same lock before looking for pending submissions.
        await tx.$queryRaw`SELECT id FROM "Contest" WHERE id = ${contest.id}::uuid FOR SHARE`;
        const schedule = await tx.contest.findUniqueOrThrow({ where: { id: contest.id }, select: { startsAt: true, endsAt: true, published: true } });
        const acceptedAt = new Date();
        if (!schedule.published || schedule.startsAt > acceptedAt || schedule.endsAt <= acceptedAt || !contest.participants[0]) {
          throw new ApiError(403, "CONTEST_ELIGIBILITY", "Register and submit during the live contest.");
        }
        revisionId = contest.problems[0].revisionId;
        if (input.mode === "SUBMIT") contestEntry = { participantId: contest.participants[0].id, contestProblemId: contest.problems[0].id };
        now.setTime(acceptedAt.getTime());
      } else {
        const revision = await tx.problemRevision.findUnique({
          where: { problemId_version: { problemId: problem.id, version: problem.revision } },
          select: { id: true },
        });
        if (!revision) throw new ApiError(409, "NO_REVISION", "The problem has no current revision.");
        revisionId = revision.id;
      }
      const item = await tx.submission.create({
        data: {
          userId, problemId: problem.id, revisionId, language: input.language, mode: input.mode,
          source: input.source, stdin: input.stdin, requestKey: input.requestKey, createdAt: now,
          contest: contestEntry ? { create: contestEntry } : undefined,
        }, select: { id: true, verdict: true, version: true },
      });
      await tx.outboxEvent.create({ data: { kind: "judge", payload: { submissionId: item.id } } });
      await addEvent(tx, "submission:queued", userId, { ...item, problemId: problem.id });
      return item;
    });
  } catch (error) {
    if (retry && error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const existing = await db.submission.findUnique({ where: retry, select: { id: true, verdict: true, version: true } });
      if (existing) return existing;
    }
    throw error;
  }
}

export async function submissionById(userId: string, id: string) {
  const row = await database().submission.findFirst({ where: { id, userId }, select: snapshot });
  if (!row) throw new ApiError(404, "NOT_FOUND", "Submission not found.");
  return row;
}

export async function submissionHistory(userId: string, cursor?: string, problemSlug?: string) {
  const items = await database().submission.findMany({
    where: { userId, ...(problemSlug ? { problem: { slug: problemSlug } } : {}) },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 21,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: {
      id: true, verdict: true, language: true, mode: true, timeMs: true, memoryKb: true, createdAt: true,
      problem: { select: { title: true, slug: true } },
    },
  });
  return { items: items.slice(0, 20), nextCursor: items.length > 20 ? items[19].id : null };
}
