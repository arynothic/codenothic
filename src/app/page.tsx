import Link from "next/link";
import { ArrowRight, ArrowUpRight, Braces, Code2, GitBranch, ListChecks, MessageSquare, Terminal, Trophy, Users, Zap } from "lucide-react";
import { Realtime } from "@/components/layout/realtime";
import { Navigation } from "@/components/layout/navigation";
import { Brand } from "@/components/layout/brand";
import { Button } from "@/components/ui/button";
import { EditorPreview } from "@/components/illustrations/editor-preview";
import { languages } from "@/config/languages";
import { currentUser } from "@/lib/auth";
import { database } from "@/lib/db";

export const dynamic = "force-dynamic";

const features = [
  { label: "A problem set that grows with you", text: "Practice algorithms and data structures across topics and difficulty levels.", icon: Braces },
  { label: "A workspace built for focus", text: "Write, run, and debug code in seven languages with an integrated online judge.", icon: Terminal },
  { label: "Competition with real stakes", text: "Join timed contests, follow the standings live, and track your rating over time.", icon: Trophy },
];

async function stats() {
  if (!process.env.DATABASE_URL) return null;
  const db = database();
  try {
    return await Promise.all([db.problem.count({ where: { state: "PUBLISHED" } }), db.user.count({ where: { disabledAt: null } }), db.contest.count({ where: { published: true } })]);
  } catch (error) {
    console.error("Landing statistics unavailable", error);
    return null;
  }
}

export default async function Home() {
  const [user, totals] = await Promise.all([currentUser(), stats()]);
  return <>
    <Realtime enabled={Boolean(user)}><Navigation viewer={user?.profile ? { handle: user.profile.username, admin: user.role === "ADMIN" } : null} marketing /></Realtime>
    <main>
      <section className="hero">
        <svg className="hero-grid" aria-hidden="true" width="100%" height="100%"><defs><pattern id="grid" width="38" height="38" patternUnits="userSpaceOnUse"><path d="M 38 0 H 0 V 38" fill="none" stroke="currentColor" strokeWidth="1"/></pattern></defs><rect width="100%" height="100%" fill="url(#grid)"/></svg>
        <div className="shell hero-inner">
          <div className="hero-copy">
            <div className="chip"><Zap size={13}/> The competitive programming arena</div>
            <h1>Think. Code. <span>Compete.</span></h1>
            <p>Sharpen your problem-solving skills, compete with developers, and become a better engineer.</p>
            <div className="hero-actions">
              <Button asChild><Link href={user ? "/dashboard" : "/sign-up"}>Start Solving <ArrowRight size={16}/></Link></Button>
              <Button variant="outline" asChild><Link href="/problems">Explore Problems <ArrowUpRight size={15}/></Link></Button>
            </div>
            <div className="hero-caption"><GitBranch size={14}/> From your first solution to your next contest</div>
          </div>
          <EditorPreview/>
        </div>
      </section>
      <section className="stats-strip" aria-label="Platform statistics"><div className="shell stats-inner">
        {[
          { icon: Code2, value: totals?.[0], label: "Published problems" },
          { icon: Braces, value: Object.keys(languages).length, label: "Supported languages" },
          { icon: Users, value: totals?.[1], label: "Registered developers" },
          { icon: Trophy, value: totals?.[2], label: "Published contests" },
        ].map(({ icon: Icon, value, label }) => <div className="stats-item" key={label}><Icon size={19}/><div><strong>{value?.toLocaleString("en") ?? "—"}</strong><span>{label}</span></div></div>)}
      </div></section>
      <section className="shell section"><div className="section-label">The platform</div><h2>Build your edge, one problem at a time.</h2><p className="section-intro">Practice on your own schedule, then put your skills to the test in a live contest.</p>
        <div className="feature-grid">{features.map(({ label, text, icon: Icon }) => <article className="feature-card" key={label}><div className="feature-icon"><Icon size={18}/></div><h3>{label}</h3><p>{text}</p></article>)}</div>
      </section>
      <section className="section section-lined"><div className="shell section-columns">
        <div><div className="section-label">How it works</div><h2>Pick a problem. Make it pass.</h2><div className="language-chips" aria-label="Supported languages">{Object.values(languages).map((language) => <span className="chip mono" key={language.label}>{language.label}</span>)}</div></div>
        <ol className="step-list"><li><div><strong>Choose a challenge</strong><p>Filter the catalog by topic or difficulty.</p></div></li><li><div><strong>Write and run your solution</strong><p>Use sample cases or provide your own input.</p></div></li><li><div><strong>Submit to the judge</strong><p>See the verdict and your execution metrics.</p></div></li></ol>
      </div></section>
      <section className="shell section section-columns">
        <article><div className="section-label">Contests</div><h2>On the clock.</h2><div className="marketing-card"><div><h3>Find your next contest</h3><p>Timed sets, live standings, and rating changes.</p></div><Button asChild variant="outline" size="icon"><Link href="/contests" aria-label="Browse contests"><ListChecks size={17}/></Link></Button></div></article>
        <article><div className="section-label">Community</div><h2>Compare approaches.</h2><div className="marketing-card"><div><h3>Learn from other solvers</h3><p>Read editorials and discuss different solutions.</p></div><Button asChild variant="outline" size="icon"><Link href="/problems" aria-label="Find problem discussions"><MessageSquare size={17}/></Link></Button></div></article>
      </section>
    </main>
    <footer className="site-footer"><div className="shell footer-inner"><Brand/><nav aria-label="Footer"><Link href="/problems">Problems</Link><Link href="/contests">Contests</Link><Link href="/leaderboard">Leaderboard</Link></nav></div></footer>
  </>;
}
