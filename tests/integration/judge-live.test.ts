import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { io, type Socket } from "socket.io-client";
import { languages, type Language } from "@/config/languages";
import { database } from "@/lib/db";
import { syncIdentity } from "@/lib/auth";
import { liveEventSchema } from "@/lib/events";
import { issueTicket } from "@/lib/realtime-ticket";
import { executionResult } from "@/features/submissions/contracts";
import { createSubmission, submissionById } from "@/features/submissions/service";
import { redis } from "@/lib/redis";
import { registerContest } from "@/features/contests/service";
import { leaderboard } from "@/features/leaderboard/service";
import { updateProfile } from "@/features/users/service";

const sources: Record<Language, string> = {
  cpp17: "#include <iostream>\nint main(){int a,b;std::cin>>a>>b;std::cout<<a+b<<'\\n';}\n",
  cpp20: "#include <iostream>\nint main(){int a,b;std::cin>>a>>b;std::cout<<a+b<<'\\n';}\n",
  java: "import java.util.Scanner; public class Main {public static void main(String[] args){Scanner s=new Scanner(System.in);System.out.println(s.nextInt()+s.nextInt());}}",
  python: "print(sum(map(int, input().split())))\n",
  javascript: "const a = require('node:fs').readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number); console.log(a[0] + a[1]);",
  typescript: "import { readFileSync } from 'node:fs'; const a: number[] = readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number); console.log(a[0] + a[1]);",
  go: 'package main\nimport "fmt"\nfunc main(){var a,b int; fmt.Scan(&a,&b); fmt.Println(a+b)}\n',
};

const twoSum = "import sys\nn,t,*a=map(int,sys.stdin.read().split())\ns={}\nfor i,v in enumerate(a):\n if t-v in s:\n  print(s[t-v],i)\n  break\n s[v]=i\n";
const goTwoSum = `package main
import ("bufio"; "fmt"; "os")
func main() {
    in := bufio.NewReader(os.Stdin)
    var n, target int
    fmt.Fscan(in, &n, &target)
    seen := make(map[int]int)
    for i := 0; i < n; i++ {
        var value int
        fmt.Fscan(in, &value)
        if previous, ok := seen[target-value]; ok {
            fmt.Println(previous, i)
            return
        }
        seen[value] = i
    }
}
`;
const live = process.env.TEST_JUDGE_STACK === "1";

async function execute(language: Language, source: string, limits: { limitMs?: number; memoryMb?: number; compileOnly?: boolean; goExecutable?: string } = {}) {
  const origin = process.env.JUDGE_URL;
  const token = process.env.JUDGE_TOKEN;
  if (!origin || !token) throw new Error("JUDGE_URL and JUDGE_TOKEN are required for the judge test");
  const response = await fetch(new URL("/v1/execute", origin), {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ language, source, input: "19 23\n", limitMs: 2000, memoryMb: 256, ...limits }),
    signal: AbortSignal.timeout(75_000),
  });
  const result: unknown = await response.json();
  expect(response.status, JSON.stringify(result)).toBe(200);
  return executionResult.parse(result);
}

async function connect(userId: string): Promise<Socket> {
  const gateway = process.env.TEST_GATEWAY_URL;
  const origin = process.env.APP_ORIGIN;
  if (!gateway || !origin) throw new Error("TEST_GATEWAY_URL and APP_ORIGIN are required for the gateway test");
  const socket = io(gateway, {
    transports: ["websocket"], autoConnect: false, reconnection: false,
    auth: { ticket: await issueTicket(userId) }, extraHeaders: { origin }, timeout: 7000,
  });
  try {
    await new Promise<void>((resolve, reject) => {
      socket.once("connect", resolve);
      socket.once("connect_error", reject);
      socket.connect();
    });
    return socket;
  } catch (error) {
    socket.disconnect();
    throw error;
  }
}

describe.skipIf(!live)("isolated execution and live delivery", () => {
  afterAll(async () => {
    await database().$disconnect();
    redis().disconnect();
  });

  it.each(Object.keys(languages) as Language[])("runs %s with real input and records output", async (language) => {
    const result = await execute(language, sources[language]);
    expect(result.verdict, result.diagnostic).toBe("ACCEPTED");
    expect(result.output.trim()).toBe("42");
    expect(result.timeMs).toBeGreaterThanOrEqual(0);
  });

  it("runs a precompiled Go executable within a 64 MiB case limit", async () => {
    const compilation = await execute("go", sources.go, { compileOnly: true, memoryMb: 64 });
    expect(compilation.verdict, compilation.diagnostic).toBe("ACCEPTED");
    expect(compilation.goExecutable).toBeTruthy();
    const outcome = await execute("go", sources.go, { memoryMb: 64, goExecutable: compilation.goExecutable });
    expect(outcome.verdict, outcome.diagnostic).toBe("ACCEPTED");
    expect(outcome.output.trim()).toBe("42");
    expect(outcome.goExecutable).toBeUndefined();
  });

  it("reports compilation, runtime, and time limit verdicts", async () => {
    expect((await execute("python", "def invalid(\n", { compileOnly: true })).verdict).toBe("COMPILATION_ERROR");
    expect((await execute("python", "raise ValueError('expected runtime test')\n")).verdict).toBe("RUNTIME_ERROR");
    expect((await execute("python", "import time\ntime.sleep(2)\n", { limitMs: 200 })).verdict).toBe("TIME_LIMIT_EXCEEDED");
  });

  it("classifies a cgroup memory limit", async () => {
    const result = await execute("python", "print(len(bytearray(96 * 1024 * 1024)))\n", { memoryMb: 64, limitMs: 4000 });
    expect(result.verdict).toBe("MEMORY_LIMIT_EXCEEDED");
  });

  it("runs the submitted program as the restricted sandbox user", async () => {
    const result = await execute("python", "import os\nprint(os.getuid(), os.getgid())\n");
    expect(result.verdict, result.diagnostic).toBe("ACCEPTED");
    expect(result.output.trim()).toBe("10001 10001");
  });

  it("passes through the durable outbox and sends the verdict only to its owner", async () => {
    const db = database();
    const owner = await db.user.findUniqueOrThrow({ where: { clerkId: "seed:ada" } });
    const other = await db.user.findUniqueOrThrow({ where: { clerkId: "seed:leon" } });
    const ownerSocket = await connect(owner.id);
    let otherSocket: Socket | undefined;
    try {
      otherSocket = await connect(other.id);
      const privateIds = new Set<unknown>();
      const completed = new Set<unknown>();
      otherSocket.on("event", (value: unknown) => {
        const event = liveEventSchema.safeParse(value);
        if (event.success && event.data.type.startsWith("submission:")) privateIds.add(event.data.data.id);
      });
      ownerSocket.on("event", (value: unknown) => {
        const event = liveEventSchema.safeParse(value);
        if (event.success && event.data.type === "submission:completed") completed.add(event.data.data.id);
      });

      const submission = await createSubmission(owner.id, {
        mode: "SUBMIT", problemSlug: "two-sum", language: "go", requestKey: randomUUID(),
        source: goTwoSum,
      });
      await expect.poll(() => completed.has(submission.id), { timeout: 65_000, interval: 500 }).toBe(true);
      const verdict = await submissionById(owner.id, submission.id);
      expect(verdict.verdict).toBe("ACCEPTED");
      expect(verdict.completedAt).toBeInstanceOf(Date);
      expect(verdict.results.some((entry) => !entry.visible)).toBe(true);
      expect(verdict.results.filter((entry) => !entry.visible).every((entry) => entry.output === null && entry.diagnostic === null)).toBe(true);
      expect(privateIds.has(submission.id)).toBe(false);
      await expect(submissionById(other.id, submission.id)).rejects.toMatchObject({ status: 404 });
    } finally {
      otherSocket?.disconnect();
      ownerSocket.disconnect();
    }
  });
  it("provisions a Clerk identity once and ignores stale profile callbacks", async () => {
    const id = `user_verify_${randomUUID().replaceAll("-", "")}`;
    const older = { id, first_name: "First", updated_at: Date.now(), image_url: "https://example.com/old.png" };
    const fresh = Array.from({ length: 4 }, () => syncIdentity(older));
    const provisioned = await Promise.all(fresh);
    const user = provisioned[0];
    expect(user?.profile).toBeTruthy();
    expect(user?.statistics?.rating).toBe(1500);
    expect(user?.role).toBe("USER");
    expect(new Set(provisioned.map((entry) => entry?.id)).size).toBe(1);

    await updateProfile(user!.id, {
      username: `ci_${randomUUID().replaceAll("-", "").slice(0, 12)}`,
      displayName: "Chosen name", bio: "", website: "", github: "", visibility: true,
    });
    await syncIdentity({ ...older, first_name: "Newer", updated_at: older.updated_at + 1000, image_url: "https://example.com/new.png" });
    const replayed = await syncIdentity(older, new Date(older.updated_at + 60_000));
    expect(replayed?.profile).toMatchObject({ displayName: "Chosen name", avatarUrl: "https://example.com/new.png" });
  });

  it("settles a rated contest from judged submissions", { timeout: 125_000 }, async () => {
    const db = database();
    const [owner, other, problem] = await Promise.all([
      db.user.findUniqueOrThrow({ where: { clerkId: "seed:ada" }, select: { id: true } }),
      db.user.findUniqueOrThrow({ where: { clerkId: "seed:leon" }, select: { id: true } }),
      db.problem.findUniqueOrThrow({ where: { slug: "two-sum" }, select: { id: true, revision: true } }),
    ]);
    const revision = await db.problemRevision.findUniqueOrThrow({ where: { problemId_version: { problemId: problem.id, version: problem.revision } } });
    const started = new Date(Date.now() - 1000);
    const contest = await db.contest.create({
      data: {
        slug: `verify-${randomUUID()}`, title: "Judge integration contest", description: "A rated test round.",
        startsAt: started, endsAt: new Date(started.getTime() + 120_000), policy: "ACM", rated: true, published: true,
        problems: { create: [{ revisionId: revision.id, ordinal: 1, points: 100 }] },
      },
    });
    await Promise.all([registerContest(contest.slug, owner.id), registerContest(contest.slug, other.id)]);
    await expect(registerContest(contest.slug, owner.id)).resolves.toEqual({ registered: true });
    const submit = (userId: string, source: string) => createSubmission(userId, {
      mode: "SUBMIT", language: "python", contestSlug: contest.slug, problemSlug: "two-sum", source, requestKey: randomUUID(),
    });
    const [good, bad] = await Promise.all([submit(owner.id, twoSum), submit(other.id, "print(-1)\n")]);
    await expect.poll(async () => {
      const accepted = await submissionById(owner.id, good.id);
      const rejected = await submissionById(other.id, bad.id);
      return [accepted.verdict, rejected.verdict];
    }, { timeout: 50_000, interval: 500 }).toEqual(["ACCEPTED", "WRONG_ANSWER"]);
    await expect.poll(async () => {
      const ranking = await leaderboard({ scope: "contest", contest: contest.slug, page: 1 });
      return ranking.items.map(({ rank, solved, username }) => [rank, solved, username]);
    }, { timeout: 20_000, interval: 500 }).toEqual([[1, 1, "ada_vector"], [2, 0, "leon_stack"]]);

    await db.contest.update({ where: { id: contest.id }, data: { endsAt: new Date() } });
    await expect.poll(async () => {
      const completed = await db.contest.findUnique({ where: { id: contest.id }, select: { settledAt: true } });
      return Boolean(completed?.settledAt);
    }, { timeout: 40_000, interval: 1000 }).toBe(true);
    const ratings = await db.ratingHistory.findMany({ where: { contestId: contest.id }, orderBy: { after: "desc" } });
    expect(ratings).toHaveLength(2);
    expect(ratings[0]).toMatchObject({ userId: owner.id, before: 1500, after: 1516 });
    expect(ratings[1]).toMatchObject({ userId: other.id, before: 1500, after: 1484 });
  });
});
