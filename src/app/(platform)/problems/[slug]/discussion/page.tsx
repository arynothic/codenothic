import Link from "next/link";
import Markdown from "react-markdown";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ThreadAction, ThreadForm } from "@/components/platform/discussion-form";
import { EmptyState, PageHeader } from "@/components/ui/states";
import { currentUser } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { slugSchema } from "@/lib/validation";
import { threads, threadFilters } from "@/features/discussions/service";
import { Button } from "@/components/ui/button";

function Author({ author }: { author: { username: string | null; name: string } }) {
  return author.username ? <Link href={`/users/${author.username}`}>{author.name}</Link> : <span>{author.name}</span>;
}

export default async function DiscussionPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const slug = slugSchema.safeParse((await params).slug);
  if (!slug.success) notFound();
  const maybe = threadFilters.safeParse(await searchParams);
  const filters = maybe.success ? maybe.data : threadFilters.parse({});
  const user = await currentUser();
  if (!user) filters.saved = "0";
  const base = `/problems/${slug.data}/discussion`;
  const data = await threads(slug.data, filters, user?.id).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  });
  return <>
    <Link className="row text-action" href={`/problems/${slug.data}`}><ArrowLeft size={15}/> {data.title}</Link>
    <PageHeader title="Discussion" description="Share approaches and ask questions about the problem."/>
    <div className="stack">
      {user ? <details className="card"><summary>New discussion</summary><ThreadForm slug={slug.data}/></details> : <div className="card"><Link href="/sign-in" className="text-action">Sign in to participate</Link></div>}
      <nav className="row" aria-label="Sort discussions"><Button asChild variant={filters.sort === "newest" && filters.saved === "0" ? "primary" : "outline"} size="small"><Link href={base}>Newest</Link></Button><Button asChild size="small" variant={filters.sort === "popular" ? "primary" : "outline"}><Link href={`${base}?sort=popular`}>Popular</Link></Button>{user && <Button asChild variant={filters.saved === "1" ? "primary" : "outline"} size="small"><Link href={`${base}?saved=1`}>Saved</Link></Button>}</nav>
      {data.items.length === 0 && <div className="card"><EmptyState title={filters.saved === "1" ? "No saved discussions" : "No discussions yet"}/></div>}
      {data.items.map((thread) => <article className="card stack" id={thread.id} key={thread.id}>
        <h2>{thread.title}</h2><div className="muted"><Author author={thread.author}/> · {thread.createdAt.toLocaleDateString("en", { dateStyle: "medium" })} · {thread.commentCount} comments</div>
        <div className="markdown"><Markdown skipHtml>{thread.body}</Markdown></div>
        {user && <ThreadAction id={thread.id} liked={thread.liked} saved={thread.saved} likes={thread.likeCount}/>}
        {thread.comments.map((comment) => <div key={comment.id} className={`discussion-comment ${comment.parentId ? "discussion-reply" : ""}`}>
          <div className="muted"><Author author={comment.author}/>{comment.parentId ? " · Reply" : ""}</div>
          <div className="markdown"><Markdown skipHtml>{comment.body}</Markdown></div>{user && <ThreadAction id={thread.id} parentId={comment.id}/>}
        </div>)}
        {thread.commentCount > thread.comments.length && <p className="muted">Showing the first {thread.comments.length} comments.</p>}
      </article>)}
      <nav className="pagination" aria-label="Discussion pages">{data.page > 1 && <Link className="text-action" href={`${base}?sort=${filters.sort}&saved=${filters.saved}&page=${data.page - 1}`}>Previous</Link>}{data.more && <Link className="text-action" href={`${base}?sort=${filters.sort}&saved=${filters.saved}&page=${data.page + 1}`}>Next</Link>}</nav>
    </div>
  </>;
}
