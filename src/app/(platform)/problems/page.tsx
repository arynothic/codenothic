import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronDown, Circle, Clock3, Search, SlidersHorizontal } from "lucide-react";
import { problemFilters, listProblems, type ProblemFilters } from "@/features/problems/service";
import { Button } from "@/components/ui/button";
import { DifficultyBadge, EmptyState, PageHeader } from "@/components/ui/states";
import { BookmarkButton } from "@/components/platform/bookmark";
import { currentUser } from "@/lib/auth";
import { database } from "@/lib/db";

export const metadata = { title: "Problems" };
const defaults = problemFilters.parse({});

function catalogUrl(filters: ProblemFilters, changes: Partial<ProblemFilters> = {}) {
  const next = { ...filters, ...changes };
  const params = new URLSearchParams();
  for (const key of Object.keys(defaults) as (keyof ProblemFilters)[]) {
    if (next[key] !== defaults[key]) params.set(key, String(next[key]));
  }
  return params.size ? `/problems?${params}` : "/problems";
}

export default async function ProblemsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const parsed = problemFilters.safeParse(Object.fromEntries(Object.entries(raw).filter(([, value]) => typeof value === "string")));
  const user = await currentUser();
  const filters = { ...(parsed.success ? parsed.data : defaults) };
  if (!user) { filters.saved = ""; filters.status = ""; }
  if (!process.env.DATABASE_URL) return <><PageHeader title="Problems"/><div className="card"><EmptyState title="The problem catalog is unavailable" description="Try again once the platform database is connected."/></div></>;
  const db = database();
  const [data, topics, companies] = await Promise.all([
    listProblems(filters, user?.id), db.topic.findMany({ where: { problems: { some: { problem: { state: "PUBLISHED" } } } }, orderBy: { name: "asc" }, select: { slug: true, name: true } }),
    db.$queryRaw<{ company: string }[]>`SELECT DISTINCT unnest(companies) AS company FROM "Problem" WHERE state = 'PUBLISHED' ORDER BY company LIMIT 100`,
  ]);
  const moreCount = [filters.company, filters.acceptance, filters.status, filters.sort !== "number"].filter(Boolean).length;
  const clearUrl = catalogUrl(defaults, { saved: filters.saved, perPage: filters.perPage });
  const active = Boolean(filters.q || filters.difficulty || filters.topic || moreCount);
  const rates = [...new Set([0, 25, 50, 75, 90, filters.acceptance])].sort((a, b) => a - b);
  return <div className="catalog" data-public={!user || undefined}>
    <header className="catalog-heading">
      <h1>{filters.saved ? "Bookmarked problems" : "Problems"}</h1>
      <p>{data.total.toLocaleString("en")} {data.total === 1 ? "problem" : "problems"}</p>
    </header>
    <form className="catalog-filters" action="/problems" key={catalogUrl(filters, { page: 1 })}>
      <div className="catalog-search">
        <label><span className="sr-only">Search problems</span><Search size={17}/><input name="q" type="search" maxLength={120} defaultValue={filters.q} placeholder="Search by title or ID"/></label>
        <Button type="submit">Search</Button>
      </div>
      <div className="catalog-filter-row">
        <label className="catalog-filter"><span className="sr-only">Difficulty</span><select name="difficulty" defaultValue={filters.difficulty}><option value="">All difficulties</option><option value="EASY">Easy</option><option value="MEDIUM">Medium</option><option value="HARD">Hard</option></select></label>
        <label className="catalog-filter"><span className="sr-only">Topic</span><select name="topic" defaultValue={filters.topic}><option value="">All topics</option>{topics.map((topic) => <option key={topic.slug} value={topic.slug}>{topic.name}</option>)}</select></label>
        <details className="catalog-more">
          <summary><SlidersHorizontal size={15}/> More filters{moreCount > 0 && <span className="catalog-filter-count">{moreCount}</span>}<ChevronDown size={14} className="catalog-caret"/></summary>
          <div className="catalog-more-fields">
            <label>Company<select name="company" defaultValue={filters.company}><option value="">All companies</option>{companies.map(({ company }) => <option key={company}>{company}</option>)}</select></label>
            <label>Min. acceptance<select name="acceptance" defaultValue={filters.acceptance}>{rates.map((rate) => <option key={rate} value={rate}>{rate ? `${rate}%` : "Any"}</option>)}</select></label>
            {user && <label>Status<select name="status" defaultValue={filters.status}><option value="">Any status</option><option value="solved">Solved</option><option value="attempted">Attempted</option><option value="unsolved">Unsolved</option></select></label>}
            <label>Sort by<select name="sort" defaultValue={filters.sort}><option value="number">Problem ID</option><option value="difficulty">Difficulty</option><option value="acceptance">Acceptance</option></select></label>
            <Button type="submit" size="small" variant="outline">Apply filters</Button>
          </div>
        </details>
        {active && <Link className="catalog-clear" href={clearUrl}>Clear filters</Link>}
      </div>
      {filters.saved && <input name="saved" type="hidden" value={filters.saved}/>}
      {filters.perPage !== defaults.perPage && <input name="perPage" type="hidden" value={filters.perPage}/>}
    </form>
    <div className="catalog-table">
      {data.items.length ? <table>
        <thead><tr>
          <th scope="col" className="catalog-icon"><span className="sr-only">Status</span></th>
          <th scope="col" className="catalog-extra">ID</th>
          <th scope="col">Title</th>
          <th scope="col">Difficulty</th>
          <th scope="col" className="catalog-extra">Acceptance</th>
          <th scope="col" className="catalog-extra">Topics</th>
          <th scope="col" className="catalog-icon"><span className="sr-only">Bookmark</span></th>
        </tr></thead>
        <tbody>{data.items.map((problem) => <tr key={problem.id}>
          <td className="catalog-icon"><span className="sr-only">{problem.status}</span>{problem.status === "solved" ? <CheckCircle2 className="success-text" size={16}/> : problem.status === "attempted" ? <Clock3 className="pending-text" size={16}/> : <Circle className="muted" size={14}/>}</td>
          <td className="catalog-extra mono muted">{problem.number}</td>
          <td className="catalog-title"><Link className="table-title" href={`/problems/${problem.slug}`}>{problem.title}</Link><span className="catalog-mobile-id mono muted">#{problem.number}</span></td>
          <td><DifficultyBadge difficulty={problem.difficulty}/></td>
          <td className="catalog-extra mono muted">{problem.attempted ? `${problem.acceptance.toFixed(1)}%` : "—"}</td>
          <td className="catalog-extra"><div className="catalog-topics">{problem.topics.map((topic) => <Link key={topic.slug} href={catalogUrl(filters, { topic: topic.slug, page: 1 })}>{topic.name}</Link>)}</div></td>
          <td className="catalog-icon"><BookmarkButton initial={problem.saved} slug={problem.slug} member={Boolean(user)}/></td>
        </tr>)}</tbody></table> : <EmptyState title="No matching problems" description="Try changing your filters."/>}
    </div>
    {(data.pages > 1 || data.page > 1) && <nav className="catalog-pagination" aria-label="Problem pages">
      <span>Page {data.page} of {data.pages}</span>
      <div className="row">
        {data.page > 1 && <Button asChild variant="outline" size="small"><Link href={catalogUrl(filters, { page: data.page - 1 })}><ArrowLeft size={14}/> Previous</Link></Button>}
        {data.page < data.pages && <Button asChild variant="outline" size="small"><Link href={catalogUrl(filters, { page: data.page + 1 })}>Next <ArrowRight size={14}/></Link></Button>}
      </div>
    </nav>}
  </div>;
}
