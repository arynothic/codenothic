import { notFound } from "next/navigation";
import { ProblemWorkspace } from "@/components/editor/problem-workspace";
import { publicProblem, slugSchema } from "@/features/problems/service";
import { currentUser } from "@/lib/auth";

export default async function ProblemPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = slugSchema.safeParse((await params).slug);
  if (!slug.success) notFound();
  const [problem, user] = await Promise.all([publicProblem(slug.data), currentUser()]);
  if (!problem) notFound();
  return <ProblemWorkspace problem={problem} member={Boolean(user)}/>;
}
