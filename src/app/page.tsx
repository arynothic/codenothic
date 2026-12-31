import Link from "next/link";
import { ArrowRight, ArrowUpRight, Code2, ListFilter, MessagesSquare, Trophy } from "lucide-react";
import { Realtime } from "@/components/layout/realtime";
import { Navigation } from "@/components/layout/navigation";
import { Brand } from "@/components/layout/brand";
import { Button } from "@/components/ui/button";
import { EditorPreview } from "@/components/illustrations/editor-preview";
import { languages } from "@/config/languages";
import { currentUser } from "@/lib/auth";
import { database } from "@/lib/db";
import "./landing.css";

export const dynamic = "force-dynamic";

async function stats() {
  if (!process.env.DATABASE_URL) return null;
  const db = database();
  try {
    return await Promise.all([
      db.problem.count({ where: { state: "PUBLISHED" } }),
      db.user.count({ where: { disabledAt: null } }),
      db.contest.count({ where: { published: true } }),
    ]);
  } catch (error) {
    console.error("Landing statistics unavailable", error);
    return null;
  }
}

export default async function Home() {
  const [user, totals] = await Promise.all([currentUser(), stats()]);
  const facts = [
    { value: totals?.[0], label: "Published problems" },
    { value: Object.keys(languages).length, label: "Supported languages" },
    { value: totals?.[1], label: "Registered developers" },
    { value: totals?.[2], label: "Published contests" },
  ];

  return <>
    <Realtime enabled={Boolean(user)}><Navigation viewer={user?.profile ? { handle: user.profile.username, admin: user.role === "ADMIN" } : null} marketing /></Realtime>
    <main>
      <section className="landing-hero shell">
        <div className="landing-copy">
          <h1><span>Think.</span>{" "}<span>Code.</span>{" "}<span>Compete<span className="landing-period">.</span></span></h1>
          <p>Sharpen your problem-solving skills, compete with developers, and become a better engineer.</p>
          <div className="landing-actions">
            <Button asChild><Link href={user ? "/dashboard" : "/sign-up"}>Start Solving <ArrowRight size={17} aria-hidden="true"/></Link></Button>
            <Button asChild variant="ghost"><Link href="/problems">Explore Problems <ArrowUpRight size={15} aria-hidden="true"/></Link></Button>
          </div>
        </div>
        <div className="landing-example">
          <EditorPreview/>
        </div>
      </section>

      <section className="landing-facts" aria-label="Platform statistics">
        <dl className="shell landing-facts-inner">
          {facts.filter(({ value }) => value !== undefined).map(({ value, label }) => <div key={label}>
            <dt>{label}</dt><dd>{value?.toLocaleString("en")}</dd>
          </div>)}
        </dl>
      </section>

      <section className="shell landing-workflow" aria-labelledby="workflow-title">
        <div className="landing-workflow-intro">
          <h2 id="workflow-title">From practice<br/>to competition.</h2>
          <p>Get comfortable with a topic at your own pace. Then test what you know against the clock.</p>
        </div>
        <ol className="landing-paths">
          <li>
            <ListFilter size={21} aria-hidden="true"/>
            <div><h3>Pick a problem</h3><p>Find a challenge by topic or difficulty and save it to your practice list.</p></div>
            <Link href="/problems" aria-label="Browse the problem catalog"><ArrowUpRight size={21} aria-hidden="true"/></Link>
          </li>
          <li>
            <Code2 size={21} aria-hidden="true"/>
            <div><h3>Run and submit</h3><p>Check sample cases or supply your own input. Submit to the judge for a verdict and execution metrics.</p></div>
            <Link href="/problems/two-sum" aria-label="Open the Two Sum workspace"><ArrowUpRight size={21} aria-hidden="true"/></Link>
          </li>
          <li>
            <Trophy size={21} aria-hidden="true"/>
            <div><h3>Enter a contest</h3><p>Solve timed problem sets, follow the live standings, and track your rating.</p></div>
            <Link href="/contests" aria-label="Browse contests"><ArrowUpRight size={21} aria-hidden="true"/></Link>
          </li>
          <li>
            <MessagesSquare size={21} aria-hidden="true"/>
            <div><h3>Compare approaches</h3><p>Read editorials and discuss alternative solutions with other solvers.</p></div>
            <Link href="/problems/two-sum/discussion" aria-label="Open the Two Sum discussion"><ArrowUpRight size={21} aria-hidden="true"/></Link>
          </li>
        </ol>
      </section>

      <section className="landing-languages" aria-labelledby="landing-languages-title">
        <div className="shell landing-languages-inner">
          <h2 id="landing-languages-title">Supported languages</h2>
          <ul>{Object.values(languages).map(({ label }) => <li key={label}>{label}</li>)}</ul>
        </div>
      </section>
    </main>
    <footer className="site-footer"><div className="shell footer-inner"><Brand/><nav aria-label="Footer"><Link href="/problems">Problems</Link><Link href="/contests">Contests</Link><Link href="/leaderboard">Leaderboard</Link></nav></div></footer>
  </>;
}
