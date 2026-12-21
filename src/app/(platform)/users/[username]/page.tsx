import Link from "next/link";
import { notFound } from "next/navigation";
import { GitBranch, Globe, Trophy, UserRound } from "lucide-react";
import { ActivityHeatmap } from "@/components/platform/activity";
import { EmptyState, PageHeader } from "@/components/ui/states";
import { profileByHandle, usernameSchema } from "@/features/users/service";
import { currentUser } from "@/lib/auth";

export default async function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const handle = usernameSchema.safeParse((await params).username);
  if (!handle.success) notFound();
  const viewer = await currentUser();
  const profile = await profileByHandle(handle.data, viewer?.id);
  if (!profile) notFound();
  return <>
    <div className="row profile-header">
      <div className="avatar" style={profile.avatarUrl?.startsWith("https://") ? { backgroundImage: `url(${JSON.stringify(profile.avatarUrl)})` } : {}}>{!profile.avatarUrl && <UserRound size={26}/>}</div>
      <PageHeader title={profile.displayName} description={`@${profile.username} · Joined ${profile.joinedAt.toLocaleDateString("en", { dateStyle: "medium", timeZone: "UTC" })}`}/>
    </div>
    {profile.bio && <p className="profile-bio">{profile.bio}</p>}
    <div className="row profile-links">{profile.website && <a href={profile.website} rel="noopener noreferrer"><Globe size={16}/> Website</a>}{profile.github && <a href={profile.github} rel="noopener noreferrer"><GitBranch size={16}/> GitHub</a>}</div>
    <div className="metrics">
      <div className="card metric"><span>Rating</span><strong>{profile.rating}</strong></div>
      <div className="card metric"><span>Global rank</span><strong>{profile.rank ? `#${profile.rank}` : "—"}</strong></div>
      <div className="card metric"><span>Problems solved</span><strong>{profile.solved}</strong></div>
      <div className="card metric"><span>Acceptance rate</span><strong>{profile.submissions ? `${(100 * profile.accepted / profile.submissions).toFixed(1)}%` : "—"}</strong></div>
    </div>
    <div className="dashboard-grid">
      <section className="card"><h2>Activity</h2><ActivityHeatmap activity={profile.activity}/><p className="muted">{profile.accepted} accepted of {profile.submissions} submissions</p></section>
      <section className="card"><h2>Topic performance</h2>{profile.topics.length ? profile.topics.map((topic) => <div className="line-item" key={topic.name}>{topic.name}<span className="mono">{topic.solved} solved</span></div>) : <EmptyState title="No solved topics yet"/>}</section>
      <section className="card"><h2>Recent submissions</h2>{profile.recent.length ? profile.recent.map((item) => <div key={item.id} className="line-item"><Link href={`/problems/${item.problem.slug}`}>{item.problem.title}</Link><span className="mono">{item.verdict.toLowerCase().replaceAll("_"," ")}</span></div>) : <EmptyState kind="submissions" title="No public submissions"/>}</section>
      <section className="card"><h2>Contest history</h2>{profile.contests.length ? profile.contests.map(({ contest, standing }) => <Link key={contest.slug} href={`/contests/${contest.slug}`} className="line-item">{contest.title}<span>{standing ? `#${standing.rank}` : "—"}</span></Link>) : <EmptyState kind="contests" title="No completed contests"/>}</section>
      <section className="card"><h2>Achievements</h2>{profile.achievements.length ? profile.achievements.map(({ achievement }) => <div key={achievement.id} className="line-item">{achievement.title}<Trophy size={17}/></div>) : <EmptyState kind="leaderboard" title="No achievements yet"/>}</section>
    </div>
  </>;
}
