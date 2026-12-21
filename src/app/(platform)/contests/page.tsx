import Link from "next/link";
import { ArrowUpRight, CalendarDays, Users } from "lucide-react";
import { ContestCountdown } from "@/components/platform/contest-controls";
import { EmptyState, PageHeader } from "@/components/ui/states";
import { contestTime, contestsList } from "@/features/contests/service";
export const metadata = { title: "Contests" };

export default async function ContestsPage() {
  const [upcoming, active, past] = process.env.DATABASE_URL ? await contestsList() : [[], [], []];
  const now = contestTime();
  return <><PageHeader title="Contests" description="Register, solve timed problem sets, and follow live standings."/>
    <div className="stack">{([["Live now", active], ["Upcoming", upcoming], ["Past contests", past]] as const).map(([label, items]) => <section className="card" key={label}>
      <h2>{label}</h2>{items.length ? <div className="contest-grid">{items.map((contest) => <Link href={`/contests/${contest.slug}`} className="contest-tile" key={contest.id}>
        <div className="row between"><ContestCountdown startsAt={contest.startsAt.toISOString()} endsAt={contest.endsAt.toISOString()} serverTime={now}/><ArrowUpRight size={16}/></div>
        <h3>{contest.title}</h3><p className="muted">{contest.description}</p>
        <div className="row muted"><CalendarDays size={15}/> {contest.startsAt.toLocaleDateString("en", { dateStyle: "medium", timeZone: "UTC" })}<Users size={15}/> {contest._count.participants}</div>
      </Link>)}</div> : <EmptyState kind="contests" title={`No ${label === "Live now" ? "live contests" : label === "Upcoming" ? "upcoming contests" : "past contests"}`}/>}
    </section>)}</div>
  </>;
}
