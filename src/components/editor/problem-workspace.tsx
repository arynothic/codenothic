import Link from "next/link";
import Markdown from "react-markdown";
import type { publicProblem } from "@/features/problems/service";
import type { Language } from "@/config/languages";
import { DifficultyBadge } from "@/components/ui/states";
import { Workspace } from "./workspace";

type Problem = NonNullable<Awaited<ReturnType<typeof publicProblem>>>;

export function ProblemWorkspace({ problem, member, contestSlug, canSubmit = true }: { problem: Problem; member: boolean; contestSlug?: string; canSubmit?: boolean }) {
  const starter = problem.starterCode && typeof problem.starterCode === "object" && !Array.isArray(problem.starterCode)
    ? Object.fromEntries(Object.entries(problem.starterCode).filter(([, value]) => typeof value === "string")) as Partial<Record<Language, string>>
    : {};
  const editorialSolutions = problem.editorial?.solutions;
  return <Workspace slug={problem.slug} contestSlug={contestSlug} canSubmit={canSubmit} member={member} starter={starter} samples={problem.cases}
    statement={<>
      <div className="row"><DifficultyBadge difficulty={problem.difficulty}/><span className="muted mono">{problem.attempted ? `${problem.acceptance.toFixed(1)}% accepted` : "No submissions yet"}</span></div>
      <h1>{problem.number}. {problem.title}</h1>
      <div className="markdown"><Markdown skipHtml>{problem.statement}</Markdown></div>
      {([["Input", problem.inputFormat], ["Output", problem.outputFormat], ["Constraints", problem.constraints]] as const).map(([title, body]) => <section key={title}><h2>{title}</h2><div className={title === "Constraints" ? "markdown mono" : "markdown"}><Markdown skipHtml>{body}</Markdown></div></section>)}
      {problem.cases.length > 0 && <section><h2>Examples</h2>{problem.cases.map((test) => <div className="case-example" key={test.ordinal}><strong>Example {test.ordinal}</strong><div className="case-split"><label>Input<pre className="case-code">{test.input}</pre></label><label>Output<pre className="case-code">{test.expected}</pre></label></div></div>)}</section>}
      <section><h2>Topics</h2><div className="row">{problem.topics.map((topic) => <Link className="chip" href={`/problems?topic=${topic.slug}`} key={topic.slug}>{topic.name}</Link>)}</div></section>
      {problem.hints.map((hint, index) => <details className="hint" key={index}><summary>Hint {index + 1}</summary><div className="markdown"><Markdown skipHtml>{hint}</Markdown></div></details>)}
      <div className="row muted mono"><span>{problem.limitMs} ms</span><span>{problem.memoryMb} MiB</span></div>
    </>}
    editorial={contestSlug ? undefined : <div className="markdown">{problem.editorial ? <>
      <Markdown skipHtml>{problem.editorial.body}</Markdown>
      {editorialSolutions && !Array.isArray(editorialSolutions) && typeof editorialSolutions === "object" && Object.entries(editorialSolutions).map(([language, solution]) => typeof solution === "string" && <section key={language}><h2>{language}</h2><pre className="case-code">{solution}</pre></section>)}
    </> : <><h2>Editorial</h2><p className="muted">An official editorial hasn’t been published yet.</p></>}</div>}/>;
}
