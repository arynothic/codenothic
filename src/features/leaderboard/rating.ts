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
