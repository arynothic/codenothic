import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";

const origin = process.env.TEST_APP_URL;
const token = process.env.TEST_CLERK_TOKEN;
const headers = { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };

describe.skipIf(!origin)("deployed API", () => {
  beforeAll(() => { expect(origin).toBeTruthy(); });
  it("lists seeded problems and keeps private resources authenticated", async () => {
    const response = await fetch(`${origin}/api/v1/problems?q=two%20sum`);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data.items.some((item: { slug: string }) => item.slug === "two-sum")).toBe(true);
    expect((await fetch(`${origin}/api/v1/users/me`)).status).toBe(401);
    expect((await fetch(`${origin}/api/v1/admin/problems`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" })).status).toBe(401);
    expect(JSON.stringify(await (await fetch(`${origin}/api/v1/problems/two-sum`)).json())).not.toContain('"reference"');
  });

  it.skipIf(process.env.TEST_JUDGE_STACK !== "1")("publishes the full practice catalog with paginated difficulty filters", async () => {
    const cases = [["", 153], ["EASY", 31], ["MEDIUM", 99], ["HARD", 23]] as const;
    await Promise.all(cases.map(async ([difficulty, total]) => {
      const params = new URLSearchParams({ perPage: "20", page: String(Math.ceil(total / 20)) });
      if (difficulty) params.set("difficulty", difficulty);
      const response = await fetch(`${origin}/api/v1/problems?${params}`);
      expect(response.status).toBe(200);
      const { data } = await response.json();
      expect(data.total).toBe(total);
      expect(data.pages).toBe(Math.ceil(total / 20));
      expect(data.items).toHaveLength(total % 20 || 20);
    }));
  });

  it.skipIf(!token)("creates an idempotent submission and reads a real worker verdict", async () => {
    const id = randomUUID();
    const request = () => fetch(`${origin}/api/v1/submissions`, { method: "POST", headers, body: JSON.stringify({
      mode: "RUN", language: "python", problemSlug: "two-sum", source: "print(sum(map(int, input().split())))", stdin: "1 4 7\n", requestKey: id,
    }) });
    const create = await request();
    expect(create.status).toBe(202);
    const item = (await create.json()).data;
    expect((await (await request()).json()).data.id).toBe(item.id);
    for (let attempt = 0; attempt < 30; attempt += 1) {
      const res = await fetch(`${origin}/api/v1/submissions/${item.id}`, { headers });
      expect(res.status).toBe(200);
      const { data } = await res.json();
      if (data.completedAt) {
        expect(data.verdict).toBe("ACCEPTED");
        expect(data.results[0].output.trim()).toBe("12");
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
    throw new Error("Judge did not finish within 60 seconds");
  });

  it.skipIf(!token)("registers once and exposes contest rankings", async () => {
    const slug = process.env.TEST_CONTEST_SLUG ?? "warmup-round";
    const url = `${origin}/api/v1/contests/${slug}/register`;
    const register = () => fetch(url, { method: "POST", headers });
    expect((await register()).status).toBe(200);
    expect((await register()).status).toBe(200);
    const contest = await (await fetch(`${origin}/api/v1/contests/${slug}`, { headers })).json();
    expect(contest.data.registered).toBe(true);
    const rankings = await fetch(`${origin}/api/v1/leaderboard?scope=contest&contest=${slug}`);
    expect(rankings.status).toBe(200);
  });
});
