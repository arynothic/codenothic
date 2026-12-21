import Link from "next/link";
import { ArrowUpRight, Flame, Target, Trophy } from "lucide-react";
import { ActivityHeatmap, WeeklyActivity } from "@/components/platform/activity";
import { DifficultyBadge, EmptyState, PageHeader } from "@/components/ui/states";
import { dashboard } from "@/features/users/service";
import { pageUser } from "@/lib/auth";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await pageUser();
  const data = await dashboard(user.id);
  const stats = data.statistics;
  return <>
    <PageHeader title={`Welcome, ${user.profile?.displayName}`} description="Your practice activity and progress."/>
    <div className="metrics">
      <div className="card metric"><Target size={18}/><span>Problems solved</span><strong>{stats?.solved ?? 0}</strong></div>
      <div className="card metric"><Flame size={18}/><span>Current streak</span><strong>{data.streak} days</strong></div>
      <div className="card metric"><ArrowUpRight size={18}/><span>Acceptance rate</span><strong>{stats?.submissions ? (100 * stats.accepted / stats.submissions).toFixed(1) + "%" : "—"}</strong></div>
      <div className="card metric"><Trophy size={18}/><span>Rating</span><strong>{stats?.rating ?? 1500}</strong></div>
    </div>
    <div className="dashboard-grid">
      <section className="card stack"><h2>Activity</h2><ActivityHeatmap activity={data.activity}/><div className="row">{["EASY","MEDIUM","HARD"].map((difficulty) => <span className="row" key={difficulty}><DifficultyBadge difficulty={difficulty}/><b>{data.breakdown.find((entry) => entry.difficulty === difficulty)?.solved ?? 0}</b></span>)}</div></section>
      <section className="card"><h2>This week</h2><WeeklyActivity activity={data.activity}/></section>
      <section className="card"><h2>Recent submissions</h2>{data.recent.length ? data.recent.map((item) => <Link key={item.id} href={`/submissions/${item.id}`} className="line-item"><strong>{item.problem.title}</strong><span className={item.verdict === "ACCEPTED" ? "success-text" : "muted"}>{item.verdict.replaceAll("_"," ").toLowerCase()}</span></Link>) : <EmptyState kind="submissions" title="No submissions yet"><Link className="text-action" href="/problems">Choose a problem</Link></EmptyState>}</section>
      <section className="card"><h2>Recommended problems</h2>{data.recommended.map((problem) => <Link className="line-item" href={`/problems/${problem.slug}`} key={problem.slug}>{problem.title}<DifficultyBadge difficulty={problem.difficulty}/></Link>)}{!data.recommended.length && <EmptyState title="You’ve solved the current catalog"/>}</section>
      <section className="card"><h2>Active contests</h2>{data.contests.length ? data.contests.map((contest) => <Link key={contest.slug} href={`/contests/${contest.slug}`} className="line-item">{contest.title}<ArrowUpRight size={15}/></Link>) : <EmptyState kind="contests" title="No live contests"><Link href="/contests" className="text-action">Browse contests</Link></EmptyState>}</section>
      <section className="card"><h2>Recent achievements</h2>{data.achievements.length ? data.achievements.map(({ achievement }) => <div key={achievement.id} className="line-item"><span>{achievement.title}</span><Trophy size={17}/></div>) : <EmptyState kind="leaderboard" title="No achievements yet"/>}</section>
    </div>
  </>;
}
