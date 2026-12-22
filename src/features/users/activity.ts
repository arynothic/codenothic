export type ActivityDay = { day: Date; submissions: number };

const dayLength = 86_400_000;
export const activityDateKey = (day: Date) => day.toISOString().slice(0, 10);
const midnight = (day: Date) => Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate());

export function activityCalendar(activity: ActivityDay[], now: Date, weeks: number) {
  const today = midnight(now);
  const weekday = (now.getUTCDay() + 6) % 7;
  const todayIndex = (weeks - 1) * 7 + weekday;
  const first = today - todayIndex * dayLength;
  const counts = new Map(activity.map(({ day, submissions }) => [activityDateKey(day), submissions]));
  let submissions = 0;
  let activeDays = 0;

  const cells = Array.from({ length: weeks * 7 }, (_, index) => {
    const day = new Date(first + index * dayLength);
    const key = activityDateKey(day);
    const future = index > todayIndex;
    const count = future ? 0 : counts.get(key) ?? 0;
    const level = count >= 8 ? 4 : count >= 5 ? 3 : count >= 2 ? 2 : count;
    submissions += count;
    if (count) activeDays++;
    return { day, key, count, level, future };
  });

  return { cells, submissions, activeDays, todayIndex };
}

export function lastSevenDays(activity: ActivityDay[], now: Date) {
  const start = midnight(now) - 6 * dayLength;
  const counts = new Map(activity.map(({ day, submissions }) => [activityDateKey(day), submissions]));
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(start + index * dayLength);
    return { day, value: counts.get(activityDateKey(day)) ?? 0 };
  });
}
