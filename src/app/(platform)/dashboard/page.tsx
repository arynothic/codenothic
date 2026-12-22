import Link from "next/link";
import { ArrowRight, ArrowUpRight, Award, Bookmark, CalendarDays, Code2, ListChecks, Trophy } from "lucide-react";
import { SubmissionStatus } from "@/components/editor/status";
import { ContestCountdown } from "@/components/platform/contest-controls";
import { DashboardActivity } from "@/components/platform/dashboard-activity";
import { PracticeSummary } from "@/components/platform/practice-summary";
import { DifficultyBadge } from "@/components/ui/states";
import { languages, type Language } from "@/config/languages";
import { dashboard } from "@/features/users/service";
import { pageUser } from "@/lib/auth";
import "./dashboard.css";

export const metadata = { title: "Dashboard" };

const dayFormat = new Intl.DateTimeFormat("en", { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" });
const timestamp = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC" });

export default async function DashboardPage() {
  const user = await pageUser();
  const data = await dashboard(user.id);
  const stats = data.statistics;

  return <div className="dashboard-overview">
    <header className="dashboard-header">
      <div>
        <p className="dashboard-date"><CalendarDays size={14}/> <time dateTime={data.now.toISOString()}>{dayFormat.format(data.now)}</time></p>
        <h1>Welcome, {user.profile?.displayName ?? "coder"}</h1>
      </div>
      <Link className="dashboard-saved" href="/problems?saved=1"><Bookmark size={16}/> Saved problems <span>{data.bookmarks}</span></Link>
    </header>

    <PracticeSummary breakdown={data.breakdown} streak={data.streak} accepted={stats?.accepted ?? 0} submissions={stats?.submissions ?? 0} rating={stats?.rating} nextProblem={data.recommended[0]?.slug}/>

    <div className="dashboard-widgets dashboard-widgets-top">
      <DashboardActivity activity={data.activity} now={data.now}/>
      <section className="dashboard-widget" aria-labelledby="dashboard-recommended-title">
        <header className="dashboard-widget-header">
          <h2 id="dashboard-recommended-title"><Code2 size={18}/> Up next</h2>
          <Link className="dashboard-widget-link" href="/problems">All problems <ArrowUpRight size={14}/></Link>
        </header>
        {data.recommended.length ? <ul className="dashboard-list">
          {data.recommended.map((problem) => <li key={problem.slug}>
            <Link className="dashboard-list-item" href={`/problems/${problem.slug}`}>
              <div className="dashboard-item-copy"><strong>{problem.title}</strong>{problem.topics.length > 0 && <span>{problem.topics.map(({ topic }) => topic.name).join(" · ")}</span>}</div>
              <DifficultyBadge difficulty={problem.difficulty}/>
              <ArrowRight size={15} className="dashboard-list-arrow"/>
            </Link>
          </li>)}
        </ul> : <p className="dashboard-empty">{data.breakdown.length ? "You’ve solved every published problem." : "The catalog has no published problems yet."}</p>}
      </section>
    </div>

    <div className="dashboard-widgets dashboard-widgets-bottom">
      <section className="dashboard-widget" aria-labelledby="dashboard-submissions-title">
        <header className="dashboard-widget-header">
          <h2 id="dashboard-submissions-title"><ListChecks size={18}/> Recent submissions</h2>
        </header>
        {data.recent.length ? <ul className="dashboard-list">
          {data.recent.map((item) => <li key={item.id}>
            <Link className="dashboard-list-item dashboard-submission" href={`/submissions/${item.id}`}>
              <div className="dashboard-item-copy">
                <strong>{item.problem.title}</strong>
                <span>{languages[item.language as Language]?.label ?? item.language} · {item.mode === "RUN" ? "Run" : "Submit"} · <time dateTime={item.createdAt.toISOString()}>{timestamp.format(item.createdAt)} UTC</time></span>
              </div>
              <SubmissionStatus verdict={item.verdict}/>
              <ArrowRight size={15} className="dashboard-list-arrow"/>
            </Link>
          </li>)}
        </ul> : <div className="dashboard-empty">
          <p>Run or submit a solution to see its verdict here.</p>
          <Link className="dashboard-widget-link" href="/problems">Choose a problem <ArrowUpRight size={14}/></Link>
        </div>}
      </section>

      <div className="dashboard-widget-stack">
        <section className="dashboard-widget" aria-labelledby="dashboard-contests-title">
          <header className="dashboard-widget-header">
            <h2 id="dashboard-contests-title"><Trophy size={18}/> Contests</h2>
            <Link className="dashboard-widget-link" href="/contests">All contests <ArrowUpRight size={14}/></Link>
          </header>
          {data.contests.length ? <ul className="dashboard-list">
            {data.contests.map((contest) => <li key={contest.slug}>
              <Link className="dashboard-list-item dashboard-contest" href={`/contests/${contest.slug}`}>
                <div className="dashboard-item-copy">
                  <strong>{contest.title}</strong>
                  <span>{contest.rated ? "Rated" : "Unrated"}{contest.participants.length > 0 && " · Registered"}</span>
                </div>
                <ContestCountdown startsAt={contest.startsAt.toISOString()} endsAt={contest.endsAt.toISOString()} serverTime={data.now.getTime()}/>
              </Link>
            </li>)}
          </ul> : <p className="dashboard-empty">No live or upcoming contests.</p>}
        </section>

        <section className="dashboard-widget" aria-labelledby="dashboard-achievements-title">
          <header className="dashboard-widget-header">
            <h2 id="dashboard-achievements-title"><Award size={18}/> Achievements</h2>
          </header>
          {data.achievements.length ? <ul className="dashboard-list">
            {data.achievements.map(({ achievement, createdAt }) => <li key={achievement.id} className="dashboard-list-item">
              <div className="dashboard-item-copy"><strong>{achievement.title}</strong><span>{achievement.description}</span></div>
              <time className="dashboard-achievement-date" dateTime={createdAt.toISOString()}>{dayFormat.format(createdAt)}</time>
            </li>)}
          </ul> : <p className="dashboard-empty">Your first accepted solution earns your first achievement.</p>}
        </section>
      </div>
    </div>
    <Link className="dashboard-standings" href="/leaderboard">View leaderboard <ArrowUpRight size={15}/></Link>
  </div>;
}
