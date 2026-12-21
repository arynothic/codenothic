import { randomUUID } from "node:crypto";
import { database } from "@/lib/db";
import { Prisma, type NotificationKind } from "@/generated/prisma/client";
import { addEvent } from "@/lib/events";
import { standings } from "@/features/contests/scoring";
import { calculateRatings } from "@/features/leaderboard/rating";

async function notifyMany(tx: Prisma.TransactionClient, items: { userId: string; title: string; href: string }[], kind: NotificationKind) {
  const now = new Date();
  for (let offset = 0; offset < items.length; offset += 1000) {
    const rows = items.slice(offset, offset + 1000).map((item) => ({ ...item, id: randomUUID(), kind, createdAt: now }));
    await tx.notification.createMany({ data: rows });
    await tx.outboxEvent.createMany({ data: rows.map((row) => {
      const id = randomUUID();
      return { id, kind: "realtime", payload: { id, type: "notification:new", userId: row.userId, timestamp: now.toISOString(), data: { notificationId: row.id, title: row.title, kind } } };
    }) });
  }
}

export async function updateStandings(contestId: string) {
  const db = database();
  await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Contest" WHERE id = ${contestId}::uuid FOR UPDATE`;
    const contest = await tx.contest.findUnique({ where: { id: contestId } });
    if (!contest?.published || contest.settledAt) return;
    const now = new Date();
    const href = `/contests/${contest.slug}`;
    const participants = await tx.contestParticipant.findMany({
      where: { contestId }, select: { id: true, userId: true, standing: { select: { rank: true, solved: true, score: true, penalty: true } } },
    });
    if (!contest.remindersAt && contest.startsAt > now && contest.startsAt.getTime() - now.getTime() <= 30 * 60_000) {
      await tx.contest.update({ where: { id: contestId }, data: { remindersAt: now } });
      await notifyMany(tx, participants.map(({ userId }) => ({ userId, title: `${contest.title} starts soon`, href })), "CONTEST_SOON");
    }
    if (!contest.startedEventAt && contest.startsAt <= now) {
      await tx.contest.update({ where: { id: contestId }, data: { startedEventAt: now } });
      await addEvent(tx, "contest:started", null, { slug: contest.slug });
    }
    const entries = await tx.contestSubmission.findMany({
      where: {
        contestProblem: { contestId },
        submission: { verdict: { in: ["ACCEPTED", "WRONG_ANSWER", "TIME_LIMIT_EXCEEDED", "MEMORY_LIMIT_EXCEEDED", "RUNTIME_ERROR"] } },
      },
      orderBy: [{ submission: { createdAt: "asc" } }, { submissionId: "asc" }],
      select: { participantId: true, contestProblemId: true, contestProblem: { select: { points: true } }, submission: { select: { verdict: true, createdAt: true } } },
    });
    const rows = standings(participants.map(({ id }) => id), entries.map((entry) => ({
      participantId: entry.participantId, problemId: entry.contestProblemId, points: entry.contestProblem.points,
      accepted: entry.submission.verdict === "ACCEPTED", minutes: Math.max(0, Math.floor((entry.submission.createdAt.getTime() - contest.startsAt.getTime()) / 60_000)),
    })), contest.policy, contest.penaltyMinutes);
    const byId = new Map(participants.map((p) => [p.id, p]));
    const changed = rows.filter((row) => {
      const existing = byId.get(row.participantId)?.standing;
      return !existing || existing.rank !== row.rank || existing.score !== row.score || existing.solved !== row.solved || existing.penalty !== row.penalty;
    });
    for (let offset = 0; offset < changed.length; offset += 1000) {
      await tx.$executeRaw`
        INSERT INTO "ContestStanding" ("participantId", rank, solved, score, penalty, "updatedAt")
        SELECT t."participantId", t.rank, t.solved, t.score, t.penalty, now()
        FROM jsonb_to_recordset(${JSON.stringify(changed.slice(offset, offset + 1000))}::jsonb)
        AS t("participantId" uuid, rank int, solved int, score int, penalty int)
        ON CONFLICT ("participantId") DO UPDATE SET
        "previousRank" = CASE WHEN "ContestStanding".rank <> EXCLUDED.rank THEN "ContestStanding".rank ELSE "ContestStanding"."previousRank" END,
        rank=EXCLUDED.rank, solved=EXCLUDED.solved, score=EXCLUDED.score, penalty=EXCLUDED.penalty, "updatedAt"=EXCLUDED."updatedAt"
      `;
    }
    if (changed.length) {
      await addEvent(tx, "leaderboard:updated", null, { scope: "contest", contestSlug: contest.slug });
      if (contest.startsAt <= now) {
        const changedRanks = changed.flatMap((row) => {
          const participant = byId.get(row.participantId);
          return participant?.standing && participant.standing.rank !== row.rank
            ? [{ userId: participant.userId, title: `${contest.title}: you’re now ranked #${row.rank}`, href }] : [];
        });
        await notifyMany(tx, changedRanks, "RANK_CHANGED");
      }
    }
    if (contest.endsAt > now) return;
    const pending = await tx.contestSubmission.count({
      where: { contestProblem: { contestId }, submission: { verdict: { in: ["QUEUED", "COMPILING", "RUNNING"] } } },
    });
    if (pending) return;
    if (contest.rated) {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(2374668)`;
      const competed = new Set(entries.map((entry) => entry.participantId));
      const scored = rows.filter((row) => competed.has(row.participantId)).map((row, index, ranked) => ({ ...row, ratingRank: index && row.rank === ranked[index - 1].rank ? 0 : index + 1 }));
      for (let index = 1; index < scored.length; index += 1) if (!scored[index].ratingRank) scored[index].ratingRank = scored[index - 1].ratingRank;
      const users = scored.map((row) => ({ userId: byId.get(row.participantId)!.userId, rank: row.ratingRank }));
      const ratings = new Map((await tx.userStatistics.findMany({ where: { userId: { in: users.map((row) => row.userId) } }, select: { userId: true, rating: true } })).map((row) => [row.userId, row.rating]));
      const factor = Number(process.env.RATING_K_FACTOR ?? 32);
      if (!Number.isInteger(factor) || factor < 1 || factor > 128) throw new Error("RATING_K_FACTOR must be between 1 and 128");
      const scores = calculateRatings(users.map((user) => ({ ...user, rating: ratings.get(user.userId) ?? 1500 })), factor);
      for (let offset = 0; offset < scores.length; offset += 1000) {
        const batch = scores.slice(offset, offset + 1000);
        await tx.ratingHistory.createMany({ data: batch.map((row) => ({ ...row, contestId })) });
        await tx.$executeRaw`
          UPDATE "UserStatistics" u SET rating = t.after
          FROM jsonb_to_recordset(${JSON.stringify(batch)}::jsonb) AS t("userId" uuid, after int)
          WHERE u."userId" = t."userId"
        `;
      }
      await addEvent(tx, "leaderboard:updated", null, { scope: "global" });
    }
    await tx.contest.update({ where: { id: contestId }, data: { settledAt: now } });
    await addEvent(tx, "contest:ended", null, { slug: contest.slug });
    await notifyMany(tx, participants.map(({ userId }) => ({ userId, title: `${contest.title} has ended`, href })), "CONTEST_ENDED");
  }, { timeout: 30_000, isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
}

export async function contestClock() {
  const now = new Date();
  const next = new Date(now.getTime() + 30 * 60_000);
  const contests = await database().contest.findMany({
    where: { published: true, settledAt: null, OR: [
      { startsAt: { lte: now }, startedEventAt: null },
      { endsAt: { lte: now } },
      { startsAt: { gt: now, lte: next }, remindersAt: null },
    ] }, orderBy: { startsAt: "asc" }, take: 40, select: { id: true },
  });
  for (const contest of contests) await updateStandings(contest.id);
}
