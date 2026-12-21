import Link from "next/link";
import { RankingTable } from "@/components/platform/ranking-table";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/states";
import { contestsList } from "@/features/contests/service";
import { leaderboard, rankingFilters } from "@/features/leaderboard/service";

export const metadata = { title: "Leaderboard" };

export default async function LeaderboardPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const parsed = rankingFilters.safeParse(await searchParams);
  const filters = parsed.success ? parsed.data : rankingFilters.parse({});
  const [data, contests] = process.env.DATABASE_URL ? await Promise.all([leaderboard(filters), contestsList()]) : [{ items: [], page: filters.page, hasMore: false }, [[], [], []]];
  return <>
    <PageHeader title="Leaderboard" description="Track rating, recent solves, and contest standings."/>
    <div className="row between ranking-tabs"><nav className="row" aria-label="Ranking period">{["global","weekly","monthly"].map((scope) => <Button key={scope} variant={scope === filters.scope ? "primary" : "outline"} size="small" asChild><Link href={`/leaderboard?scope=${scope}`}>{scope[0].toUpperCase()}{scope.slice(1)}</Link></Button>)}</nav>
      <form className="row" action="/leaderboard"><input type="hidden" name="scope" value="contest"/><label><span className="sr-only">Select a contest</span><select name="contest" defaultValue={filters.contest ?? ""} required><option value="">Contest rankings</option>{[...contests[1], ...contests[2]].map((contest) => <option value={contest.slug} key={contest.id}>{contest.title}</option>)}</select></label><Button type="submit" size="small" variant="outline">View</Button></form>
    </div>
    <RankingTable key={`${filters.scope}/${filters.contest ?? ""}/${data.page}`} scope={filters.scope} contest={filters.contest} initial={data}/>
  </>;
}
