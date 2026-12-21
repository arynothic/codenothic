import { notFound } from "next/navigation";
import { z } from "zod";
import { ApiError } from "@/lib/api";
import { pageUser } from "@/lib/auth";
import { submissionById } from "@/features/submissions/service";
import { PageHeader } from "@/components/ui/states";
import { SubmissionViewer } from "@/components/editor/submission-viewer";

export default async function SubmissionPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await pageUser();
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  try {
    const item = await submissionById(user.id, id.data);
    return <><PageHeader title={item.mode === "RUN" ? "Code run" : "Submission"} description={item.id}/><div className="card"><SubmissionViewer initial={item}/></div></>;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}
