import { cache } from "react";
import { ApiError } from "@/lib/api";
import { database } from "@/lib/db";

export const contestTime = cache(() => Date.now());

export function phase(startsAt: Date, endsAt: Date, at = new Date()) {
  return at < startsAt ? "upcoming" : at < endsAt ? "active" : "past";
}

export async function contestsList() {
  const db = database();
  const now = new Date();
  const include = { _count: { select: { participants: true, problems: true } } } as const;
  return db.$transaction([
    db.contest.findMany({ where: { published: true, startsAt: { gt: now } }, orderBy: { startsAt: "asc" }, take: 30, include }),
    db.contest.findMany({ where: { published: true, startsAt: { lte: now }, endsAt: { gt: now } }, orderBy: { endsAt: "asc" }, take: 30, include }),
    db.contest.findMany({ where: { published: true, endsAt: { lte: now } }, orderBy: { endsAt: "desc" }, take: 30, include }),
  ]);
}

export async function getContest(slug: string, userId?: string) {
  const db = database();
  const contest = await db.contest.findFirst({ where: { slug, published: true }, include: { _count: { select: { participants: true, problems: true } } } });
  if (!contest) return null;
  const state = phase(contest.startsAt, contest.endsAt);
  const participant = userId ? await db.contestParticipant.findUnique({
    where: { contestId_userId: { contestId: contest.id, userId } },
    select: { id: true, standing: { select: { rank: true, score: true, solved: true, penalty: true } }, entries: {
      orderBy: { submission: { createdAt: "desc" } }, take: 15,
      select: { submission: { select: { id: true, verdict: true, language: true, createdAt: true, problem: { select: { title: true } } } } },
    } },
  }) : null;

  const visible = state === "past" || (state === "active" && Boolean(participant));
  const problems = visible ? await db.contestProblem.findMany({
    where: { contestId: contest.id }, orderBy: { ordinal: "asc" },
    select: { ordinal: true, points: true, revision: { select: { problem: { select: { slug: true, title: true, difficulty: true } } } } },
  }) : [];
  return { ...contest, phase: state, registered: Boolean(participant), standing: participant?.standing ?? null, history: participant?.entries.map(({ submission }) => submission) ?? [], problems };
}

export async function registerContest(slug: string, userId: string) {
  const db = database();
  return db.$transaction(async (tx) => {
    const contest = await tx.contest.findFirst({ where: { slug, published: true }, select: { id: true } });
    if (!contest) throw new ApiError(404, "NOT_FOUND", "Contest not found.");
    await tx.$queryRaw`SELECT id FROM "Contest" WHERE id = ${contest.id}::uuid FOR SHARE`;
    const existing = await tx.contestParticipant.findUnique({ where: { contestId_userId: { contestId: contest.id, userId } } });
    if (existing) return { registered: true };
    const schedule = await tx.contest.findUniqueOrThrow({ where: { id: contest.id }, select: { endsAt: true, published: true } });
    if (!schedule.published || schedule.endsAt <= new Date()) throw new ApiError(409, "CONTEST_ENDED", "Registration has closed.");
    await tx.contestParticipant.createMany({ data: { contestId: contest.id, userId }, skipDuplicates: true });
    await tx.outboxEvent.create({ data: { kind: "contest", payload: { contestId: contest.id } } });
    return { registered: true };
  });
}
