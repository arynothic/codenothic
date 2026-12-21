import { Queue, Worker } from "bullmq";
import { randomUUID } from "node:crypto";
import { database } from "@/lib/db";
import { judgeQueue } from "@/lib/events";
import { redis, redisConnection } from "@/lib/redis";
import { contestClock, updateStandings } from "./contests";
import { dispatch, reconcile } from "./dispatch";
import { finishSubmission, judgePayload, judgeSubmission } from "./judge";

const concurrency = Number(process.env.WORKER_CONCURRENCY ?? 2);
if (!Number.isInteger(concurrency) || concurrency < 1) throw new Error("WORKER_CONCURRENCY must be positive");
const queue = new Queue(judgeQueue, { connection: redis() });
const workerConnection = redisConnection(true);
const worker = new Worker(judgeQueue, async (job) => {
  const { submissionId } = judgePayload.parse(job.data);
  await judgeSubmission(submissionId);
}, { connection: workerConnection, concurrency, lockDuration: 120_000 });
worker.on("error", (error) => console.error("Judge worker error", error));
worker.on("failed", (job, error) => {
  console.error("Judge job failed", job?.id, error);
  const data = judgePayload.safeParse(job?.data);
  if (data.success && job && job.attemptsMade >= (job.opts.attempts ?? 1)) {
    void finishSubmission(data.data.submissionId, "INTERNAL_ERROR", [], "The execution service could not complete this request.").catch(console.error);
  }
});

const instance = randomUUID();
const heartbeatKey = `codenothic:worker:${instance}`;
let stopped = false;

function loop(fn: () => Promise<void>, interval: number) {
  let timer: ReturnType<typeof setTimeout>;
  let running: Promise<void>;
  function tick() {
    running = fn().catch(console.error).finally(() => {
      if (!stopped) timer = setTimeout(tick, interval);
    });
  }
  tick();
  return async () => { clearTimeout(timer); await running; };
}

const drain = [
  loop(() => dispatch(queue, updateStandings), 500),
  loop(contestClock, 20_000),
  loop(() => reconcile(queue), 60_000),
  loop(async () => { await redis().set(heartbeatKey, new Date().toISOString(), "EX", 30); }, 10_000),
];

console.log("codenothic worker online");
for (const signal of ["SIGTERM", "SIGINT"] as const) process.once(signal, async () => {
  stopped = true;
  await Promise.allSettled([...drain.map((close) => close()), worker.close()]);
  await queue.close();
  await redis().del(heartbeatKey).catch(() => undefined);
  await database().$disconnect();
  workerConnection.disconnect();
  redis().disconnect();
});
