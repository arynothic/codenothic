import Link from "next/link";
import { ArrowRight, CheckCircle2, Circle, Clock3, Search } from "lucide-react";
import { problemFilters, listProblems, type ProblemFilters } from "@/features/problems/service";
import { Button } from "@/components/ui/button";
import { DifficultyBadge, EmptyState, PageHeader } from "@/components/ui/states";
import { BookmarkButton } from "@/components/platform/bookmark";
import { currentUser } from "@/lib/auth";
import { database } from "@/lib/db";

export const metadata = { title: "Problems" };

function withPage(filters: ProblemFilters, page: number) {
  return "/problems?" + new URLSearchParams(Object.entries({ ...filters, page }).filter(([, value]) => value !== "").map(([key, value]) => [key, String(value)]));
}

export default async function ProblemsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const parsed = problemFilters.safeParse(Object.fromEntries(Object.entries(raw).filter(([, value]) => typeof value === "string")));
  const user = await currentUser();
  const filters = { ...(parsed.success ? parsed.data : problemFilters.parse({})) };
  if (!user) { filters.saved = ""; filters.status = ""; }
  if (!process.env.DATABASE_URL) return <><PageHeader title="Problems"/><div className="card"><EmptyState title="The problem catalog is unavailable" description="Try again once the platform database is connected."/></div></>;
  const db = database();
  const [data, topics, companies] = await Promise.all([
    listProblems(filters, user?.id), db.topic.findMany({ where: { problems: { some: { problem: { state: "PUBLISHED" } } } }, orderBy: { name: "asc" }, select: { slug: true, name: true } }),
    db.$queryRaw<{ company: string }[]>`SELECT DISTINCT unnest(companies) AS company FROM "Problem" WHERE state = 'PUBLISHED' ORDER BY company LIMIT 100`,
  ]);
  return <>
    <PageHeader title={filters.saved ? "Bookmarked problems" : "Problems"} description="Find your next challenge in the problem set."/>
    <form className="card filter-bar" action="/problems">
      <label className="search-field"><span className="sr-only">Search problems</span><Search size={16}/><input name="q" defaultValue={filters.q} placeholder="Search by title or ID"/></label>
      <label>Difficulty<select name="difficulty" defaultValue={filters.difficulty}><option value="">All</option>{["EASY","MEDIUM","HARD"].map((level) => <option key={level} value={level}>{level[0]}{level.slice(1).toLowerCase()}</option>)}</select></label>
      <label>Topic<select name="topic" defaultValue={filters.topic}><option value="">All topics</option>{topics.map((topic) => <option key={topic.slug} value={topic.slug}>{topic.name}</option>)}</select></label>
      <label>Company<select name="company" defaultValue={filters.company}><option value="">All companies</option>{companies.map(({ company }) => <option key={company}>{company}</option>)}</select></label>
      <label>Min. acceptance<select name="acceptance" defaultValue={filters.acceptance}>{[0,25,50,75,90].map((rate) => <option key={rate} value={rate}>{rate ? `${rate}%` : "Any"}</option>)}</select></label>
      {user && <label>Status<select name="status" defaultValue={filters.status}><option value="">All</option><option value="solved">Solved</option><option value="attempted">Attempted</option><option value="unsolved">Unsolved</option></select></label>}
      <label>Sort by<select name="sort" defaultValue={filters.sort}><option value="number">Problem ID</option><option value="difficulty">Difficulty</option><option value="acceptance">Acceptance</option></select></label>
      {filters.saved && <input name="saved" type="hidden" value="1"/>}
      <Button type="submit">Apply</Button><Button asChild variant="ghost"><Link href="/problems">Reset</Link></Button>
    </form>
    <p className="table-count">{data.total} {data.total === 1 ? "problem" : "problems"}</p>
    <div className="card table-card">
      {data.items.length ? <table><thead><tr><th>Status</th><th>ID</th><th>Title</th><th>Difficulty</th><th>Acceptance</th><th>Topics</th><th><span className="sr-only">Bookmark</span></th></tr></thead>
        <tbody>{data.items.map((problem) => <tr key={problem.id}>
          <td aria-label={problem.status}>{problem.status === "solved" ? <CheckCircle2 className="success-text" size={17}/> : problem.status === "attempted" ? <Clock3 size={17}/> : <Circle className="muted" size={15}/>}</td>
          <td className="mono muted">{String(problem.number).padStart(3,"0")}</td><td><Link className="table-title" href={`/problems/${problem.slug}`}>{problem.title}</Link></td>
          <td><DifficultyBadge difficulty={problem.difficulty}/></td><td className="mono">{problem.attempted ? `${problem.acceptance.toFixed(1)}%` : "—"}</td>
          <td><div className="row topic-list">{problem.topics.map((topic) => <Link className="chip" key={topic.slug} href={`/problems?topic=${topic.slug}`}>{topic.name}</Link>)}</div></td>
          <td><BookmarkButton initial={problem.saved} slug={problem.slug} member={Boolean(user)}/></td>
        </tr>)}</tbody></table> : <EmptyState title="No matching problems" description="Try changing your filters."/>}
    </div>
    <nav className="pagination" aria-label="Problem pages">
      {data.page > 1 && <Button asChild variant="outline" size="small"><Link href={withPage(filters, data.page - 1)}>Previous</Link></Button>}
      <span>Page {data.page} of {data.pages}</span>
      {data.page < data.pages && <Button asChild variant="outline" size="small"><Link href={withPage(filters, data.page + 1)}>Next <ArrowRight size={14}/></Link></Button>}
    </nav>
  </>;
}
