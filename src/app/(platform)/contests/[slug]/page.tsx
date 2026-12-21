import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, Users } from "lucide-react";
import Markdown from "react-markdown";
import { ContestCountdown, ContestRegistration, LiveContest } from "@/components/platform/contest-controls";
import { RankingTable } from "@/components/platform/ranking-table";
import { DifficultyBadge, EmptyState, PageHeader } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
import { contestTime, getContest } from "@/features/contests/service";
import { leaderboard } from "@/features/leaderboard/service";
import { currentUser } from "@/lib/auth";
import { slugSchema } from "@/lib/validation";

export default async function ContestPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = slugSchema.safeParse((await params).slug);
  if (!slug.success) notFound();
  const member = await currentUser();
  const contest = await getContest(slug.data, member?.id);
  if (!contest) notFound();
  const ranking = contest.phase === "upcoming" ? null : await leaderboard({ scope: "contest", page: 1, contest: contest.slug });
  return <>
    <LiveContest slug={contest.slug}/>
    <PageHeader title={contest.title} description={`${contest.policy} scoring · ${Math.round((contest.endsAt.getTime() - contest.startsAt.getTime()) / 60_000)} minutes · ${contest.rated ? "Rated" : "Unrated"}`}>
      {contest.phase !== "past" && (contest.registered ? <span className="chip success-text">Registered</span> : member ? <ContestRegistration slug={contest.slug}/> : <Button asChild><Link href="/sign-in">Sign in to register</Link></Button>)}
    </PageHeader>
    <div className="stack">
      <section className="card stack">
        <div className="row"><ContestCountdown startsAt={contest.startsAt.toISOString()} endsAt={contest.endsAt.toISOString()} serverTime={contestTime()}/><span className="chip"><Users size={14}/> {contest._count.participants} participants</span>{contest.standing && <span className="chip">Your rank #{contest.standing.rank}</span>}</div>
        <div className="markdown"><Markdown skipHtml>{contest.description}</Markdown></div><div className="muted mono">{contest.startsAt.toLocaleString("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" })} UTC</div>
      </section>
      <section className="card">
        <h2>Problem set</h2>
        {contest.problems.length ? contest.problems.map(({ ordinal, points, revision }) => <Link key={ordinal} className="line-item" href={`/contests/${contest.slug}/problems/${revision.problem.slug}`}><span>{String.fromCharCode(64 + ordinal)}. {revision.problem.title}</span><span className="row"><DifficultyBadge difficulty={revision.problem.difficulty}/><span className="muted">{points} pts</span><ArrowUpRight size={14}/></span></Link>) : <EmptyState kind="contests" title="Problems are locked" description="Registered participants can open the set when the contest starts."/>}
      </section>
      {ranking && <section className="stack">
        <div className="row between"><h2>{contest.phase === "past" && contest.settledAt ? "Final standings" : "Live standings"}</h2><Link className="text-action" href={`/leaderboard?scope=contest&contest=${contest.slug}`}>See all</Link></div>
        <RankingTable scope="contest" contest={contest.slug} initial={ranking} pager={false}/>
      </section>}
      {contest.registered && <section className="card"><h2>Your contest submissions</h2>{contest.history.length ? contest.history.map((entry) => <Link className="line-item" key={entry.id} href={`/submissions/${entry.id}`}>{entry.problem.title}<span className="mono">{entry.verdict.replaceAll("_"," ").toLowerCase()}</span></Link>) : <EmptyState kind="submissions" title="No contest submissions yet"/>}</section>}
    </div>
  </>;
}
