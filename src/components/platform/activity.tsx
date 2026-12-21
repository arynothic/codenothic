import { cn } from "@/lib/utils";

type Day = { day: Date; submissions: number };
const dateKey = (date: Date) => date.toISOString().slice(0, 10);

export function ActivityHeatmap({ activity }: { activity: Day[] }) {
  const today = new Date();
  const start = new Date(today);
  start.setUTCDate(today.getUTCDate() - (25 * 7 + today.getUTCDay()));
  const counts = new Map(activity.map((entry) => [dateKey(entry.day), entry.submissions]));
  const cells = Array.from({ length: 26 * 7 }, (_, index) => {
    const day = new Date(start);
    day.setUTCDate(start.getUTCDate() + index);
    const date = dateKey(day);
    const count = counts.get(date) ?? 0;
    const level = count >= 8 ? 4 : count >= 5 ? 3 : count >= 2 ? 2 : count;
    return <span key={date} className={cn("heat-cell", `heat-${level}`)} title={`${date} · ${count} submissions`} aria-label={`${date}, ${count} submissions`}/>;
  });
  return <figure aria-label="Submission activity over the last 26 weeks">
    <div className="heat-scroll"><div className="heat-map">{cells}</div></div>
    <figcaption className="muted">Submission activity · last 26 weeks</figcaption>
  </figure>;
}

export function WeeklyActivity({ activity }: { activity: Day[] }) {
  const now = new Date();
  const days = new Map(activity.map((day) => [dateKey(day.day), day.submissions]));
  const counts = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(now);
    day.setUTCDate(day.getUTCDate() - 6 + index);
    return { label: day.toLocaleDateString("en", { weekday: "short", timeZone: "UTC" }), value: days.get(dateKey(day)) ?? 0 };
  });
  const max = Math.max(1, ...counts.map((day) => day.value));
  return <svg className="week-chart" viewBox="0 0 280 123" role="img" aria-label="Submissions per day this week">
    {counts.map((day, index) => {
      const x = 9 + index * 40;
      const height = Math.max(2, 90 * day.value / max);
      return <g key={day.label}>
        <title>{day.label}: {day.value} submissions</title>
        <rect x={x} y={5} width={22} height={90} rx={4} fill="var(--elevated)"/>
        <rect x={x} y={95 - height} width={22} height={height} rx={4} fill="var(--accent-solid)"/>
        <text x={x + 11} y={115} textAnchor="middle" fill="var(--secondary)" fontSize={10}>{day.label}</text>
      </g>;
    })}
  </svg>;
}
