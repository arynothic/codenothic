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
