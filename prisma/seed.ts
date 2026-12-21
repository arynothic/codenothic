import "dotenv/config";
import { database } from "../src/lib/db";
import { addEvent } from "../src/lib/events";
import { problems } from "./problems";

const db = database();
const demoAdmin = "seed:curator";
const python = `import sys

n, target, *values = map(int, sys.stdin.buffer.read().split())
seen = {}
for index, value in enumerate(values):
    other = target - value
    if other in seen:
        print(seen[other], index)
        break
    seen[value] = index
`;

async function seedCatalog() {
  const seeded = new Map<string, { id: string; revisionId: string }>();
  const topics = new Map<string, string>();
  for (const slug of new Set(problems.flatMap((problem) => problem.topics))) {
    const name = slug.split("-").map((piece) => piece[0].toUpperCase() + piece.slice(1)).join(" ");
    const topic = await db.topic.upsert({ where: { slug }, update: {}, create: { slug, name } });
    topics.set(slug, topic.id);
  }
  for (const [index, definition] of problems.entries()) {
    await db.$transaction(async (tx) => {
      const problem = await tx.problem.upsert({
        where: { slug: definition.slug }, update: {},
        create: {
          slug: definition.slug, title: definition.title, difficulty: definition.difficulty, state: "PUBLISHED",
          companies: index < 30 ? [["Practice Lab", "Interview Workshop", "Algorithm Studio"][index % 3]] : [],
          topics: { create: definition.topics.map((slug) => ({ topicId: topics.get(slug)! })) },
        },
      });
      const revision = await tx.problemRevision.upsert({
        where: { problemId_version: { problemId: problem.id, version: 1 } }, update: {},
        create: {
          problemId: problem.id, version: 1, statement: definition.statement, inputFormat: definition.input,
          outputFormat: definition.output, constraints: definition.constraints, hints: [definition.hint],
          cases: { create: definition.cases.map(([input, expected], caseIndex) => ({ input, expected, ordinal: caseIndex + 1, public: caseIndex < 2 })) },
          reference: definition.slug === "two-sum" ? { python } : {},
        },
      });
      seeded.set(problem.slug, { id: problem.id, revisionId: revision.id });
    });
  }
  return seeded;
}

async function seed() {
  const seeded = await seedCatalog();
  if (process.argv.includes("--catalog-only")) {
    console.log(`Synced ${seeded.size} practice problem definitions.`);
    return;
  }

  const users = await Promise.all([
    ["seed:ada", "ada_vector", "Ada Vector"],
    ["seed:leon", "leon_stack", "Leon Stack"],
    ["seed:mira", "mira_graph", "Mira Graph"],
    [demoAdmin, "codenothic_editor", "codenothic Editorial"],
  ].map(([clerkId, username, displayName]) => db.user.upsert({
    where: { clerkId },
    update: {},
    create: { clerkId, profile: { create: { username, displayName, onboardedAt: new Date() } }, statistics: { create: {} } },
  })));

  const curated = seeded.get("two-sum")!;
  const editor = users[3];
  await db.editorial.upsert({
    where: { problemId: curated.id }, update: {},
    create: { problemId: curated.id, authorId: editor.id, publishedAt: new Date(),
      body: "## Approach\n\nScan from left to right while keeping a map from values to their previous indices. For each value x, look up target − x before inserting x. This order ensures that an element cannot match itself.\n\n## Complexity\n\nAverage O(n) time and O(n) extra space.",
      solutions: { python, javascript: "const [n, target, ...a] = require('node:fs').readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\nconst seen = new Map();\nfor (let i = 0; i < n; i++) {\n  if (seen.has(target - a[i])) { console.log(seen.get(target - a[i]), i); break; }\n  seen.set(a[i], i);\n}" },
    },
  });

  for (const [index, info] of [
    { slug: "warmup-round", title: "Warmup Round", shift: 2, policy: "ACM" },
    { slug: "algorithm-sprint", title: "Algorithm Sprint", shift: 5, policy: "POINTS" },
    { slug: "founders-cup", title: "Founders Cup", shift: -5, policy: "PENALTY" },
  ].entries()) {
    const start = Date.now() + info.shift * 86_400_000;
    await db.contest.upsert({
      where: { slug: info.slug }, update: {},
      create: {
        slug: info.slug, title: info.title, startsAt: new Date(start), endsAt: new Date(start + 90 * 60_000),
        description: "A 90-minute round with a mix of array, string, and graph challenges.",
        policy: info.policy as "ACM" | "POINTS" | "PENALTY", published: true,
        problems: { create: problems.slice(index * 3, index * 3 + 3).map((entry, ordinal) => ({
          revisionId: seeded.get(entry.slug)!.revisionId, ordinal: ordinal + 1, points: 100 * (ordinal + 1),
        })) },
        participants: { create: users.slice(0, 3).map((user) => ({ userId: user.id })) },
      },
    });
  }
  for (const [index, user] of users.slice(0,3).entries()) {
    const requestKey = `00000000-0000-4000-8000-00000000000${index}`;
    await db.$transaction(async (tx) => {
      if (await tx.submission.findUnique({ where: { userId_requestKey: { userId: user.id, requestKey } } })) return;
      const item = await tx.submission.create({ data: {
        userId: user.id, problemId: curated.id, revisionId: curated.revisionId,
        language: "python", source: index === 1 ? "print(-1)\n" : python, mode: "SUBMIT", requestKey,
      } });
      await tx.outboxEvent.create({ data: { kind: "judge", payload: { submissionId: item.id } } });
      await addEvent(tx, "submission:queued", user.id, { id: item.id, problemId: curated.id, verdict: item.verdict, version: item.version });
    });
  }
  console.log(`Seeded ${problems.length} practice problems, three contests and example queued submissions.`);
}

seed().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => db.$disconnect());
