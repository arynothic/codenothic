import type { Queue } from "bullmq";
import { z } from "zod";
import { database } from "@/lib/db";
import { eventChannel, liveEventSchema } from "@/lib/events";
import { redis } from "@/lib/redis";
import type { Prisma } from "@/generated/prisma/client";
import { finishSubmission, judgePayload } from "./judge";

export const judgeJobOptions = {
  attempts: 5, backoff: { type: "exponential", delay: 1500 },
  removeOnComplete: { age: 86_400, count: 20_000 },
  removeOnFail: { age: 604_800, count: 25_000 },
} as const;

type Job = { id: string; kind: string; payload: Prisma.JsonValue };
type ContestJob = (id: string) => Promise<void>;

export async function dispatch(queue: Queue, contestJob?: ContestJob) {
  const db = database();
  const pending = await db.outboxEvent.findMany({
    where: { deliveredAt: null, availableAt: { lte: new Date() } },
    orderBy: [{ availableAt: "asc" }, { createdAt: "asc" }], take: 30,
    select: { id: true, kind: true, payload: true },
  });
  for (const row of pending) {
    try {
      if (row.kind === "contest" && contestJob) {
        await contestJob(z.object({ contestId: z.uuid() }).parse(row.payload).contestId);
        await db.outboxEvent.updateMany({ where: { id: row.id, deliveredAt: null }, data: { deliveredAt: new Date() } });
      } else await deliver(queue, row);
    } catch (error) {
      console.error("Outbox delivery failed", row.id, error);
      await db.outboxEvent.updateMany({
        where: { id: row.id, deliveredAt: null },
        data: { availableAt: new Date(Date.now() + 10_000) },
      });
    }
  }
}

async function deliver(queue: Queue, row: Job) {
  await database().$transaction(async (tx) => {
    const claimed = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM "OutboxEvent" WHERE id = ${row.id}::uuid AND "deliveredAt" IS NULL FOR UPDATE SKIP LOCKED
    `;
    if (!claimed.length) return;
    if (row.kind === "judge") {
      const data = judgePayload.parse(row.payload);
      await queue.add("judge", data, { ...judgeJobOptions, jobId: data.submissionId });
    } else if (row.kind === "realtime") {
      const event = liveEventSchema.parse(row.payload);
      if (event.type === "leaderboard:updated") {
        await redis().incr("codenothic:rankings:version");
      }
      await redis().publish(eventChannel, JSON.stringify(event));
    } else {
      throw new Error(`Unknown outbox kind ${row.kind}`);
    }
    await tx.outboxEvent.update({ where: { id: row.id }, data: { deliveredAt: new Date() } });
  }, { timeout: 7000 });
}

export async function reconcile(queue: Queue) {
  const db = database();
  const stale = await db.submission.findMany({
    where: { verdict: { in: ["QUEUED", "COMPILING", "RUNNING"] }, updatedAt: { lt: new Date(Date.now() - 120_000) } },
    orderBy: { updatedAt: "asc" }, take: 100, select: { id: true },
  });
  for (const item of stale) {
    const job = await queue.getJob(item.id);
    if (!job) await queue.add("judge", { submissionId: item.id }, { ...judgeJobOptions, jobId: item.id });
    else if (await job.isFailed()) await finishSubmission(item.id, "INTERNAL_ERROR", [], "The execution service could not complete this request.");
  }
  await db.outboxEvent.deleteMany({ where: { deliveredAt: { lt: new Date(Date.now() - 7 * 86_400_000) } } });
}
