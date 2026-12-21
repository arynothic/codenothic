import { z } from "zod";
import { database } from "@/lib/db";
import { addEvent } from "@/lib/events";
import { canTransition, executionResult, finalVerdict, matchesOutput, type ExecutionResult, type Verdict } from "@/features/submissions/contracts";
import { notify } from "@/features/notifications/service";
import type { Prisma } from "@/generated/prisma/client";

const jobPayload = z.object({ submissionId: z.uuid() });
export const judgePayload = jobPayload;
const caption = (verdict: Verdict) => verdict.toLowerCase().replace(/_/g, " ");

async function advance(id: string, to: "COMPILING" | "RUNNING") {
  await database().$transaction(async (tx) => {
    const item = await tx.submission.findUniqueOrThrow({ where: { id }, select: { verdict: true, version: true, userId: true, problemId: true } });
    if (!canTransition(item.verdict, to)) return;
    const updated = await tx.submission.updateMany({ where: { id, version: item.version }, data: { verdict: to, version: { increment: 1 } } });
    if (updated.count) await addEvent(tx, to === "COMPILING" ? "submission:compiling" : "submission:running", item.userId, {
      id, problemId: item.problemId, verdict: to, version: item.version + 1,
    });
  });
}

async function execute(data: Record<string, unknown>): Promise<ExecutionResult> {
  const origin = process.env.JUDGE_URL;
  const token = process.env.JUDGE_TOKEN;
  if (!origin || !token) throw new Error("JUDGE_URL and JUDGE_TOKEN are required");
  const response = await fetch(new URL("/v1/execute", origin), {
    method: "POST", body: JSON.stringify(data),
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    redirect: "error", signal: AbortSignal.timeout(66_000),
  });
  if (!response.ok) throw new Error(`Judge authority was unavailable (${response.status})`);
  const result = executionResult.parse(await response.json());
  if (result.verdict === "INTERNAL_ERROR") throw new Error("The judge could not execute this request");
  return result;
}

type Result = Omit<Prisma.SubmissionTestResultCreateManyInput, "submissionId">;

export async function judgeSubmission(id: string) {
  const item = await database().submission.findUnique({
    where: { id },
    select: {
      source: true, verdict: true, mode: true, language: true, stdin: true,
      revision: { select: { limitMs: true, memoryMb: true, cases: { orderBy: { ordinal: "asc" }, take: 24 } } },
    },
  });
  if (!item || finalVerdict(item.verdict)) return;
  const cases = item.mode === "RUN" && item.stdin !== null ?
    [{ id: null, input: item.stdin, expected: null, public: true, ordinal: 1 }] :
    item.revision.cases.filter((entry) => item.mode === "SUBMIT" || entry.public);
  if (!cases.length) throw new Error("The problem revision has no eligible test cases");
  const options = { source: item.source, language: item.language, limitMs: item.revision.limitMs, memoryMb: item.revision.memoryMb };
  if (item.verdict === "QUEUED") await advance(id, "COMPILING");
  let goExecutable: string | undefined;
  if (item.verdict !== "RUNNING" || item.language === "go") {
    const compilation = await execute({ ...options, input: "", compileOnly: true });
    if (compilation.verdict !== "ACCEPTED") {
      await finishSubmission(id, "COMPILATION_ERROR", [], compilation.diagnostic);
      return;
    }
    goExecutable = compilation.goExecutable;
    if (item.language === "go" && !goExecutable) throw new Error("The Go compiler returned no executable");
  }
  await advance(id, "RUNNING");
  const results: Result[] = [];
  let final: Verdict = "ACCEPTED";
  for (const test of cases) {
    const result = await execute({ ...options, input: test.input, goExecutable });
    const verdict = result.verdict === "ACCEPTED" && test.expected !== null && !matchesOutput(result.output, test.expected) ? "WRONG_ANSWER" : result.verdict;
    if (final === "ACCEPTED") final = verdict;
    results.push({
      testCaseId: test.id, ordinal: test.ordinal, visible: test.public, verdict,
      timeMs: result.timeMs, memoryKb: result.memoryKb,
      output: test.public ? result.output : null, diagnostic: test.public ? result.diagnostic : null,
    });
    if (verdict !== "ACCEPTED") break;
  }
  await finishSubmission(id, final, results);
}

export async function finishSubmission(id: string, verdict: Verdict, results: Result[] = [], diagnostic?: string) {
  const db = database();
  await db.$transaction(async (tx) => {
    const item = await tx.submission.findUnique({ where: { id }, include: { problem: { select: { slug: true, title: true } }, contest: { select: { participant: { select: { contestId: true } } } } } });
    if (!item || !canTransition(item.verdict, verdict)) return;
    const maximum = (key: "timeMs" | "memoryKb") => {
      const values = results.flatMap((row) => typeof row[key] === "number" ? [row[key]] : []);
      return values.length ? Math.max(...values) : null;
    };
    const timeMs = maximum("timeMs");
    const memoryKb = maximum("memoryKb");
    const changed = await tx.submission.updateMany({
      where: { id, version: item.version },
      data: { verdict, version: { increment: 1 }, diagnostic, timeMs, memoryKb, completedAt: new Date() },
    });
    if (!changed.count) return;
    if (results.length) await tx.submissionTestResult.createMany({ data: results.map((row) => ({ ...row, submissionId: id })) });
    if (item.mode === "SUBMIT" && verdict !== "INTERNAL_ERROR") await recordPractice(tx, item, verdict === "ACCEPTED");
    await addEvent(tx, "submission:completed", item.userId, { id, problemId: item.problemId, verdict, version: item.version + 1, timeMs, memoryKb });
    if (item.mode === "SUBMIT") {
      await notify(tx, item.userId, "SUBMISSION_COMPLETED", `${item.problem.title} — ${caption(verdict)}`, `/submissions/${id}`);
    }
    if (item.contest) await tx.outboxEvent.create({ data: { kind: "contest", payload: { contestId: item.contest.participant.contestId } } });
  });
}

async function recordPractice(tx: Prisma.TransactionClient, item: { userId: string; problemId: string; createdAt: Date }, accepted: boolean) {
  const orderedUser = await tx.userStatistics.update({
    where: { userId: item.userId }, data: { submissions: { increment: 1 }, accepted: { increment: accepted ? 1 : 0 } },
  });
  // Serialize updates for this problem before calculating the cached acceptance ratio.
  const problem = await tx.problem.update({
    where: { id: item.problemId }, data: { attempted: { increment: 1 }, accepted: { increment: accepted ? 1 : 0 } },
    select: { attempted: true, accepted: true },
  });
  await tx.problem.update({ where: { id: item.problemId }, data: { acceptance: 100 * problem.accepted / problem.attempted } });
  const day = new Date(`${item.createdAt.toISOString().slice(0, 10)}T00:00:00.000Z`);
  await tx.userActivity.upsert({
    where: { userId_day: { userId: item.userId, day } },
    update: { submissions: { increment: 1 }, accepted: { increment: accepted ? 1 : 0 } },
    create: { userId: item.userId, day, submissions: 1, accepted: accepted ? 1 : 0 },
  });
  if (!accepted) return;
  const solve = await tx.userProblemSolve.createMany({ data: { userId: item.userId, problemId: item.problemId, solvedAt: item.createdAt }, skipDuplicates: true });
  if (!solve.count) return;
  await tx.userStatistics.update({ where: { userId: item.userId }, data: { solved: { increment: 1 } } });
  const count = orderedUser.solved + 1;
  const milestone = count === 1 ? ["first-solve", "First solve"] : count === 10 ? ["ten-solves", "Ten solves"] : count === 30 ? ["thirty-solves", "Thirty solves"] : null;
  if (milestone) {
    await tx.achievement.upsert({ where: { id: milestone[0] }, update: {}, create: { id: milestone[0], title: milestone[1], description: `Solve ${count} distinct problems.` } });
    const gained = await tx.userAchievement.createMany({ data: { userId: item.userId, achievementId: milestone[0] }, skipDuplicates: true });
    if (gained.count) await notify(tx, item.userId, "ACHIEVEMENT", `Achievement unlocked — ${milestone[1]}`, "/dashboard");
  }
  await addEvent(tx, "leaderboard:updated", null, { scope: "global" });
}
