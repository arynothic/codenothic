export const policies = ["ACM", "POINTS", "PENALTY"] as const;
export type Policy = typeof policies[number];
type Entry = { participantId: string; problemId: string; accepted: boolean; minutes: number; points: number };
type Standing = { participantId: string; solved: number; score: number; penalty: number; rank: number };

export function standings(participants: string[], entries: Entry[], policy: Policy, wrongMinutes: number): Standing[] {
  const table = new Map(participants.map((participantId) => [participantId, { participantId, solved: 0, score: 0, penalty: 0, rank: 0 }]));
  const history = new Map<string, number>();
  for (const entry of entries) {
    const row = table.get(entry.participantId);
    if (!row) continue;
    const key = `${entry.participantId}/${entry.problemId}`;
    const wrong = history.get(key) ?? 0;
    if (wrong < 0) continue;
    if (!entry.accepted) {
      history.set(key, wrong + 1);
      continue;
    }
    history.set(key, -1);
    row.solved += 1;
    row.penalty += entry.minutes + wrong * wrongMinutes;
    row.score += policy === "ACM" ? 1 : policy === "POINTS" ? entry.points : Math.max(1, entry.points - entry.minutes - wrong * wrongMinutes);
  }
  const compare = (first: Standing, second: Standing) =>
    second.score - first.score || second.solved - first.solved || first.penalty - second.penalty;
  const sorted = [...table.values()].sort((a, b) => compare(a, b) || a.participantId.localeCompare(b.participantId));
  sorted.forEach((item, index) => { item.rank = index && compare(item, sorted[index - 1]) === 0 ? sorted[index - 1].rank : index + 1; });
  return sorted;
}

export function calculateRatings(input: { userId: string; rating: number; rank: number }[], k: number) {
  if (input.length <= 1) return input.map(({ userId, rating }) => ({ userId, before: rating, after: rating }));
  const total = input.reduce((sum, item) => sum + item.rating, 0);
  const sorted = [...input].sort((a, b) => a.rank - b.rank);
  const counts = new Map<number, number>();
  for (const item of sorted) counts.set(item.rank, (counts.get(item.rank) ?? 0) + 1);
  return sorted.map(({ userId, rating, rank }) => {
    const others = (total - rating) / (input.length - 1);
    const expected = 1 / (1 + 10 ** ((others - rating) / 400));
    const actual = (input.length - rank - ((counts.get(rank) ?? 1) - 1) / 2) / (input.length - 1);
    return { userId, before: rating, after: Math.max(100, Math.min(4000, rating + Math.round(k * (actual - expected)))) };
  });
}
