import Link from "next/link";
import { notFound } from "next/navigation";
import { ProblemWorkspace } from "@/components/editor/problem-workspace";
import { ContestCountdown } from "@/components/platform/contest-controls";
import { contestTime, getContest } from "@/features/contests/service";
import { publicProblem } from "@/features/problems/service";
import { currentUser } from "@/lib/auth";
import { slugSchema } from "@/lib/validation";

export default async function ContestProblemPage({ params }: { params: Promise<{ slug: string; problemSlug: string }> }) {
  const path = await params;
  const slug = slugSchema.safeParse(path.slug);
  const problemSlug = slugSchema.safeParse(path.problemSlug);
  if (!slug.success || !problemSlug.success) notFound();
  const user = await currentUser();
  const [problem, contest] = await Promise.all([
    publicProblem(problemSlug.data, { slug: slug.data, userId: user?.id }),
    getContest(slug.data, user?.id),
  ]);
  if (!problem || !contest) notFound();
  return <div className="stack">
    <div className="row between"><Link href={`/contests/${contest.slug}`} className="text-action">{contest.title}</Link><ContestCountdown startsAt={contest.startsAt.toISOString()} endsAt={contest.endsAt.toISOString()} serverTime={contestTime()}/></div>
    <ProblemWorkspace problem={problem} member={Boolean(user)} contestSlug={contest.slug} canSubmit={contest.phase === "active" && contest.registered}/>
  </div>;
}
