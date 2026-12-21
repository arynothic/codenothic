import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { expect, it } from "vitest";

it("applies the migration to PostgreSQL and enforces unique membership, ownership and case order", async () => {
  const db = new PGlite();
  try {
    const sql = await readFile(new URL("../../prisma/migrations/20261221000000_initial/migration.sql", import.meta.url), "utf8");
    await db.exec(sql);
    const owner = "11111111-1111-4111-8111-111111111111";
    const contest = "22222222-2222-4222-8222-222222222222";
    const problem = "33333333-3333-4333-8333-333333333333";
    const revision = "44444444-4444-4444-8444-444444444444";
    await db.query('INSERT INTO "User" (id, "clerkId", "updatedAt") VALUES ($1, $2, now())', [owner, "test-owner"]);
    await db.query('INSERT INTO "Contest" (id, slug, title, description, "startsAt", "endsAt") VALUES ($1, $2, $3, $4, now(), now() + interval \'1 hour\')', [contest, "test", "Test", "Test contest"]);
    await db.query('INSERT INTO "ContestParticipant" (id, "userId", "contestId") VALUES ($1, $2, $3)', [crypto.randomUUID(), owner, contest]);
    await expect(db.query('INSERT INTO "ContestParticipant" (id, "userId", "contestId") VALUES ($1, $2, $3)', [crypto.randomUUID(), owner, contest])).rejects.toThrow(/unique constraint/);
    await expect(db.query('INSERT INTO "Bookmark" ("userId", "problemId") VALUES ($1, $2)', [owner, problem])).rejects.toThrow(/foreign key constraint/);
    await db.query('INSERT INTO "Problem" (id, slug, title, difficulty, "updatedAt") VALUES ($1, $2, $3, $4, now())', [problem, "test", "Test problem", "EASY"]);
    await db.query('INSERT INTO "ProblemRevision" (id, "problemId", version, statement, "inputFormat", "outputFormat", constraints) VALUES ($1, $2, 1, $3, $3, $3, $3)', [revision, problem, "Example"]);
    await db.query('INSERT INTO "ProblemTestCase" (id,"revisionId",ordinal,input,expected,"public") VALUES ($1,$2,1,$3,$4,true)', [crypto.randomUUID(), revision, "1", "2"]);
    await expect(db.query('INSERT INTO "ProblemTestCase" (id,"revisionId",ordinal,input,expected) VALUES ($1,$2,1,$3,$4)', [crypto.randomUUID(), revision, "1", "2"])).rejects.toThrow(/unique constraint/);
  } finally {
    await db.close();
  }
});
