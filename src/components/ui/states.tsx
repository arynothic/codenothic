import type { ReactNode } from "react";

type Kind = "problems" | "submissions" | "contests" | "leaderboard";

const illustrations = {
  problems: <><rect x="19" y="14" width="38" height="32" rx="5"/><path d="m32 24-5 6 5 6m12-12 5 6-5 6m-4-15-4 18"/></>,
  submissions: <><rect x="23" y="12" width="31" height="36" rx="5"/><path d="M30 22h17m-17 7h17m-17 7h10"/></>,
  contests: <><path d="M30 15h16v10a8 8 0 0 1-16 0V15Zm0 4H22v3c0 5 4 8 9 8m15-11h8v3c0 5-4 8-9 8m-7 3v11m-8 0h16"/></>,
  leaderboard: <><path d="M21 43V31h11v12m1 0V18h11v25m1 0V26h11v17M17 43h43"/></>,
};

export function EmptyState({ kind = "problems", title, description, children }: { kind?: Kind; title: string; description?: string; children?: ReactNode }) {
  return <div className="empty-state">
    <svg viewBox="0 0 76 60" width="76" height="60" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="72" height="56" rx="13" fill="var(--elevated)" />
      <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{illustrations[kind]}</g>
    </svg>
    <h3>{title}</h3>
    {description && <p>{description}</p>}
    {children}
  </div>;
}

export function PageHeader({ title, description, children }: { title: string; description?: string; children?: ReactNode }) {
  return <header className="page-heading"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{children}</header>;
}

export function DifficultyBadge({ difficulty }: { difficulty: string }) {
  return <span className={`difficulty difficulty-${difficulty.toLowerCase()}`}>{difficulty[0]}{difficulty.slice(1).toLowerCase()}</span>;
}
