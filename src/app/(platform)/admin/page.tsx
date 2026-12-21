import Link from "next/link";
import { ContestForm, EditorialForm, ModerateButton, ProblemForm } from "@/components/platform/admin-forms";
import { EmptyState, PageHeader } from "@/components/ui/states";
import { adminSummary, getAdminContest, getAdminProblem } from "@/features/admin/service";
import { pageUser } from "@/lib/auth";
import { slugSchema } from "@/lib/validation";

export const metadata = { title: "Administration" };

export default async function AdminPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await pageUser({ admin: true });
  const params = await searchParams;
  const problemSlug = slugSchema.safeParse(params.problem);
  const contestSlug = slugSchema.safeParse(params.contest);
  const [data, problem, contest] = await Promise.all([
    adminSummary(), problemSlug.success ? getAdminProblem(problemSlug.data) : null, contestSlug.success ? getAdminContest(contestSlug.data) : null,
  ]);
  return <>
    <PageHeader title="Administration" description="Manage the catalog, contests, and community."/>
    <div className="metrics">{[["Users", data.users], ["Problems", data.problems], ["Submissions", data.submissions], ["Live contests", data.live]].map(([label, number]) => <div className="card metric" key={label}><span>{label}</span><strong>{number}</strong></div>)}</div>
    <div className="dashboard-grid">
      <section className="card"><h2>Judge operations</h2>{data.operations ? <>
        <div className="line-item">Workers reporting<strong>{data.operations.workers}</strong></div><div className="line-item">Waiting<strong>{data.operations.waiting}</strong></div><div className="line-item">Active<strong>{data.operations.active}</strong></div><div className="line-item">Failed jobs<strong>{data.operations.failed}</strong></div>
      </> : <p className="muted">Queue metrics unavailable.</p>}
        <div className="line-item">Acceptance on completed submissions<strong>{data.judged ? `${(100 * data.accepted / data.judged).toFixed(1)}%` : "—"}</strong></div>
      </section>
      <section className="card"><h2>Recent registrations</h2>{data.registrations.map((user) => <div key={user.id} className="line-item"><div>{user.profile?.displayName ?? user.id}<span className="ranking-handle">{user.profile?.username}</span></div>{user.role === "USER" && <ModerateButton payload={{ kind: "user", id: user.id, hidden: !user.disabledAt }} label={user.disabledAt ? "Restore" : "Suspend"}/>}</div>)}</section>
      <section className="card"><h2>Problem management</h2><Link className="text-action" href="/admin?problem=new#problem-form">New problem</Link>{data.catalog.map((item) => <Link className="line-item" key={item.slug} href={`/admin?problem=${item.slug}#problem-form`}>{item.title}<span className="muted">{item.state.toLowerCase()}</span></Link>)}</section>
      <section className="card"><h2>Contest management</h2><Link className="text-action" href="/admin?contest=new#contest-form">New contest</Link>{data.contests.map((item) => <Link className="line-item" key={item.slug} href={`/admin?contest=${item.slug}#contest-form`}>{item.title}<span className="muted">{item.published ? "Published" : "Draft"}</span></Link>)}</section>
      {problemSlug.success && <section className="stack" id="problem-form"><ProblemForm key={problem?.expectedRevision ?? problemSlug.data} problem={problem ?? undefined}/>{problem && <EditorialForm key={problem.id} problem={problem}/>}</section>}
      {contestSlug.success && <section className="stack" id="contest-form"><ContestForm key={contest?.id ?? contestSlug.data} contest={contest ?? undefined}/></section>}
      <section className="card"><h2>Open discussion reports</h2>{data.reports.map((report) => <div key={report.id} className="line-item"><div><strong>{report.discussion.title}</strong><p className="muted">{report.reason}</p></div><div className="row"><ModerateButton payload={{ kind: "discussion", id: report.discussion.id, hidden: !report.discussion.hidden }} label={report.discussion.hidden ? "Unhide" : "Hide"}/><ModerateButton payload={{ kind: "report", id: report.id, state: "RESOLVED" }} label="Resolve"/><ModerateButton payload={{ kind: "report", id: report.id, state: "DISMISSED" }} label="Dismiss"/></div></div>)}{!data.reports.length && <EmptyState title="No open reports"/>}</section>
      <section className="card"><h2>Recent discussions and comments</h2>{data.discussions.map((entry) => <div key={entry.id} className="line-item">{entry.title}<ModerateButton payload={{ kind: "discussion", id: entry.id, hidden: !entry.hidden }} label={entry.hidden ? "Unhide" : "Hide"}/></div>)}{data.comments.map((entry) => <div key={entry.id} className="line-item"><span>{entry.body.slice(0,100)}</span><ModerateButton payload={{ kind: "comment", id: entry.id, hidden: !entry.hidden }} label={entry.hidden ? "Unhide" : "Hide"}/></div>)}</section>
    </div>
  </>;
}
