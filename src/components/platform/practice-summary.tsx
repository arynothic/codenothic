import Link from "next/link";
import { ArrowUpRight, CircleCheck, Flame, Target, Trophy } from "lucide-react";
import type { CSSProperties } from "react";

const difficulties = ["Easy", "Medium", "Hard"] as const;
const format = (value: number) => value.toLocaleString("en");
const fraction = (part: number, whole: number) => whole ? 100 * part / whole : 0;
const progressFormat = new Intl.NumberFormat("en", { maximumFractionDigits: 1 });

export function PracticeSummary({ breakdown, streak, accepted, submissions, rating, nextProblem }: {
  breakdown: { difficulty: string; solved: number; total: number }[];
  streak: number;
  accepted: number;
  submissions: number;
  rating?: number;
  nextProblem?: string;
}) {
  const solved = breakdown.reduce((sum, entry) => sum + entry.solved, 0);
  const total = breakdown.reduce((sum, entry) => sum + entry.total, 0);
  const percent = fraction(solved, total);

  return <section className="dashboard-hero" aria-labelledby="practice-progress-title">
    <svg className="dashboard-hero-art" viewBox="0 0 620 370" fill="none" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      {Array.from({ length: 9 }, (_, index) => <ellipse
        key={index}
        cx={452 + index * 8}
        cy={102 + index * 6}
        rx={162 + index * 18}
        ry={72 + index * 13}
        transform="rotate(-24 452 102)"
        stroke="currentColor"
      />)}
    </svg>
    <div className="dashboard-hero-content">
      <div className="dashboard-hero-copy">
        <h2 id="practice-progress-title"><Target size={20}/> Practice progress</h2>
        <div className="dashboard-solved">
          <strong>{format(solved)}</strong>
          <span>{total ? `of ${format(total)} catalog problems solved` : "Published problems solved"}</span>
        </div>
        {total > 0 && <p>{solved === total ? "Catalog complete" : `${format(total - solved)} left in the catalog`}</p>}
        <Link className="dashboard-hero-button" href={nextProblem ? `/problems/${nextProblem}` : "/problems"}>
          {nextProblem ? (solved > 0 ? "Continue practice" : "Start solving") : "Browse problems"} <ArrowUpRight size={16}/>
        </Link>
      </div>
      <div className="dashboard-progress">
        <div className="dashboard-ring" role="progressbar" aria-label="Catalog completion" aria-valuenow={total ? percent : undefined} aria-valuetext={total ? `${format(solved)} of ${format(total)} problems solved` : "No published problems"}>
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle className="dashboard-ring-track" cx={60} cy={60} r={51} fill="none"/>
            {percent > 0 && <circle
              className="dashboard-ring-value"
              cx={60} cy={60} r={51}
              pathLength={100}
              fill="none"
              transform="rotate(-90 60 60)"
              style={{ "--ring-value": percent } as CSSProperties}
            />}
          </svg>
          <div className="dashboard-ring-caption"><strong>{total ? `${progressFormat.format(percent)}%` : "—"}</strong><span>Complete</span></div>
        </div>
        <dl className="dashboard-difficulty-progress">
          {difficulties.map((label) => {
            const row = breakdown.find(({ difficulty }) => difficulty === label.toUpperCase());
            const count = row?.solved ?? 0;
            const available = row?.total ?? 0;
            return <div key={label} data-difficulty={label}>
              <dt>{label}</dt>
              <dd>{format(count)} / {format(available)}</dd>
              <dd className="dashboard-progress-track" aria-hidden="true"><i style={{ width: `${fraction(count, available)}%` }}/></dd>
            </div>;
          })}
        </dl>
      </div>
    </div>
    <dl className="dashboard-hero-stats">
      <div><dt><Flame size={17}/> Streak</dt><dd>{streak} {streak === 1 ? "day" : "days"}</dd></div>
      <div><dt><CircleCheck size={17}/> Acceptance</dt><dd>{submissions ? `${fraction(accepted, submissions).toFixed(1)}%` : "—"}</dd></div>
      <div><dt><Trophy size={17}/> Contest rating</dt><dd>{rating === undefined ? "—" : format(rating)}</dd></div>
    </dl>
  </section>;
}
