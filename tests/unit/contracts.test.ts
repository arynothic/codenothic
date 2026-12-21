import { describe, expect, it } from "vitest";
import { problemAdminInput, contestAdminInput } from "@/features/admin/contracts";
import { canTransition, executionInput, finalVerdict, matchesOutput, submissionInput } from "@/features/submissions/contracts";
import { problems } from "../../prisma/problems";

describe("judge contracts", () => {
  it("preserves terminal verdicts and enforces the compilation transition", () => {
    expect(canTransition("QUEUED", "ACCEPTED")).toBe(false);
    expect(canTransition("QUEUED", "COMPILING")).toBe(true);
    expect(canTransition("COMPILING", "COMPILATION_ERROR")).toBe(true);
    expect(canTransition("RUNNING", "WRONG_ANSWER")).toBe(true);
    expect(canTransition("WRONG_ANSWER", "RUNNING")).toBe(false);
    expect(finalVerdict("INTERNAL_ERROR")).toBe(true);
  });

  it("allows custom input only for a run", () => {
    const input = { problemSlug: "two-sum", language: "python", source: "print(0)", stdin: "1" };
    expect(submissionInput.safeParse({ ...input, mode: "SUBMIT" }).success).toBe(false);
    expect(submissionInput.safeParse({ ...input, mode: "RUN" }).success).toBe(true);
    expect(submissionInput.safeParse({ ...input, mode: "RUN", source: "é".repeat(40_000) }).success).toBe(false);
  });

  it("accepts a precompiled executable only on internal Go runs", () => {
    const input = { language: "go", source: "package main", input: "", memoryMb: 64, limitMs: 100, goExecutable: "AA==" };
    expect(executionInput.safeParse(input).success).toBe(true);
    expect(executionInput.safeParse({ ...input, compileOnly: true }).success).toBe(false);
    expect(executionInput.safeParse({ ...input, language: "python" }).success).toBe(false);
    const submitted = submissionInput.parse({ ...input, mode: "SUBMIT", problemSlug: "two-sum" });
    expect(submitted).not.toHaveProperty("goExecutable");
  });

  it("compares ordered output tokens", () => {
    expect(matchesOutput(" 0\r\n  1 \n", "0 1")).toBe(true);
    expect(matchesOutput("1 0", "0 1")).toBe(false);
    expect(matchesOutput("1.00", "1")).toBe(false);
  });
});

describe("admin contracts", () => {
  it("validates the seed corpus and requires hidden and public cases for publication", () => {
    expect(problems).toHaveLength(153);
    expect(problems.filter(({ difficulty }) => difficulty === "EASY")).toHaveLength(31);
    expect(problems.filter(({ difficulty }) => difficulty === "MEDIUM")).toHaveLength(99);
    expect(problems.filter(({ difficulty }) => difficulty === "HARD")).toHaveLength(23);
    expect(new Set(problems.map(({ slug }) => slug)).size).toBe(problems.length);
    expect(new Set(problems.map(({ title }) => title)).size).toBe(problems.length);
    for (const [index, problem] of problems.entries()) {
      const input = {
        slug: problem.slug, title: problem.title, difficulty: problem.difficulty, state: "PUBLISHED",
        statement: problem.statement, inputFormat: problem.input, outputFormat: problem.output, constraints: problem.constraints,
        limitMs: 2000, memoryMb: 256, topics: problem.topics, companies: [], hints: [problem.hint],
        cases: problem.cases.map(([input, expected], index) => ({ input, expected, public: index < 2 })),
      };
      expect(problem.cases.length, problem.slug).toBeGreaterThanOrEqual(index < 30 ? 3 : 4);
      expect(new Set(problem.cases.map(([input]) => input.trim())).size, problem.slug).toBe(problem.cases.length);
      expect(problemAdminInput.safeParse(input).success, problem.slug).toBe(true);
      expect(problemAdminInput.safeParse({ ...input, cases: input.cases.slice(0,2) }).success).toBe(false);
    }
  });

  it("rejects inverse schedules and duplicate contest problems", () => {
    const contest = { title: "Round 1", slug: "round-1", description: "A round", startsAt: "2027-01-02T12:00:00Z", endsAt: "2027-01-02T13:00:00Z", policy: "ACM", penaltyMinutes: 20, rated: true, published: true, problems: [{ slug: "two-sum", points: 100 }] };
    expect(contestAdminInput.safeParse(contest).success).toBe(true);
    expect(contestAdminInput.safeParse({ ...contest, endsAt: contest.startsAt }).success).toBe(false);
    expect(contestAdminInput.safeParse({ ...contest, problems: [...contest.problems, ...contest.problems] }).success).toBe(false);
  });
});
