import { describe, expect, it } from "vitest";
import { standings } from "@/features/contests/scoring";
import { calculateRatings } from "@/features/leaderboard/rating";

describe("contest scoring", () => {
  const entries = [
    { participantId: "a", problemId: "x", accepted: false, minutes: 1, points: 100 },
    { participantId: "b", problemId: "x", accepted: true, minutes: 15, points: 100 },
    { participantId: "a", problemId: "x", accepted: true, minutes: 10, points: 100 },
    { participantId: "a", problemId: "x", accepted: true, minutes: 11, points: 100 },
    { participantId: "a", problemId: "y", accepted: false, minutes: 12, points: 300 },
  ];

  it("counts wrong attempts only before an accepted solution", () => {
    expect(standings(["a","b"], entries, "ACM", 20)).toMatchObject([
      { participantId: "b", rank: 1, solved: 1, score: 1, penalty: 15 },
      { participantId: "a", rank: 2, solved: 1, score: 1, penalty: 30 },
    ]);
  });

  it("supports points and penalty scoring", () => {
    expect(standings(["a","b"], entries, "POINTS", 20)[0].score).toBe(100);
    expect(standings(["a","b"], entries, "PENALTY", 20).map((row) => row.score)).toEqual([85,70]);
  });

  it("uses shared ranks for ties", () => {
    expect(standings(["a","b","c"], entries.slice(0,2), "ACM", 20).map(({ rank }) => rank)).toEqual([1,2,2]);
  });

  it("applies configured Elo K and preserves equal ties", () => {
    const people = [{ userId: "a", rating: 1500, rank: 1 }, { userId: "b", rating: 1500, rank: 2 }];
    expect(calculateRatings(people, 32).map(({ after }) => after)).toEqual([1516,1484]);
    expect(calculateRatings(people.map((person) => ({ ...person, rank: 1 })), 32).map(({ after }) => after)).toEqual([1500,1500]);
    expect(calculateRatings(people.slice(0,1), 32)[0].after).toBe(1500);
  });
});
