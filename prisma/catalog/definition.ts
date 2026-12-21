export type Difficulty = "EASY" | "MEDIUM" | "HARD";
export type Example = [input: string, expected: string];
export type SeedProblem = {
  slug: string; title: string; difficulty: Difficulty; topics: string[]; statement: string;
  input: string; output: string; constraints: string; hint: string; cases: Example[];
};

export function problem(
  slug: string, title: string, difficulty: Difficulty, topics: string, statement: string,
  input: string, output: string, constraints: string, hint: string, cases: Example[],
): SeedProblem {
  return { slug, title, difficulty, topics: topics.split(" "), statement, input, output, constraints, hint, cases };
}

export type Task = [
  slug: string, title: string, difficulty: Difficulty, topics: string,
  statement: string, output: string, hint: string,
];
type Atom = string | number | bigint;
export type Line = Atom | readonly Atom[];

export function lines(...rows: readonly Line[]) {
  return rows.map((row) => Array.isArray(row) ? row.join(" ") : String(row)).join("\n");
}

export function tested<T>(
  [slug, title, difficulty, topics, statement, output, hint]: Task,
  input: string, constraints: string, fixtures: readonly T[],
  encode: (fixture: T) => string, solve: (fixture: T) => Line,
) {
  return problem(slug, title, difficulty, topics, statement, input, output, constraints, hint,
    fixtures.map((fixture) => [encode(fixture) + "\n", lines(solve(fixture)) + "\n"]));
}

export function range(n: number) {
  return Array.from({ length: n }, (_, index) => index);
}

export function frequencies<T>(values: Iterable<T>) {
  const counts = new Map<T, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return counts;
}

export const ascending = (values: readonly number[]) => [...values].sort((a, b) => a - b);
export const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);
export const yes = (value: boolean) => value ? "YES" : "NO";
