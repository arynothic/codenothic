import { z } from "zod";
import { database } from "@/lib/db";
import { ApiError } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { notify } from "@/features/notifications/service";

export const threadInput = z.object({ title: z.string().trim().min(4).max(140), body: z.string().trim().min(4).max(12_000) });
export const actionInput = z.discriminatedUnion("action", [
  z.object({ action: z.literal("comment"), body: z.string().trim().min(1).max(5000), parentId: z.uuid().optional() }),
  z.object({ action: z.literal("like"), active: z.boolean() }),
  z.object({ action: z.literal("bookmark"), active: z.boolean() }),
  z.object({ action: z.literal("report"), reason: z.string().trim().min(4).max(300) }),
]);
export const threadFilters = z.object({
  sort: z.enum(["newest", "popular"]).default("newest"),
  saved: z.enum(["0","1"]).default("0"),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});

const author = { select: { disabledAt: true, profile: { select: { username: true, displayName: true, visibility: true } } } } as const;
function safeAuthor(value: { disabledAt: Date | null; profile: { username: string; displayName: string; visibility: boolean } | null }) {
  return {
    username: value.disabledAt || !value.profile?.visibility ? null : value.profile.username,
    name: value.disabledAt ? "Former member" : value.profile?.displayName ?? "Member",
  };
}

export async function threads(slug: string, filters: z.infer<typeof threadFilters>, userId?: string) {
  const db = database();
  const problem = await db.problem.findFirst({ where: { slug, state: "PUBLISHED" }, select: { id: true, title: true } });
  if (!problem) throw new ApiError(404, "NOT_FOUND", "Problem not found.");
  if (filters.saved === "1" && !userId) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to view saved discussions.");
  const rows = await db.discussion.findMany({
    where: { problemId: problem.id, hidden: false, ...(filters.saved === "1" ? { bookmarks: { some: { userId } } } : {}) },
    orderBy: [...(filters.sort === "popular" ? [{ likeCount: "desc" as const }] : []), { createdAt: "desc" }, { id: "desc" }],
    take: 11, skip: (filters.page - 1) * 10,
    select: {
      id: true, title: true, body: true, likeCount: true, createdAt: true, author,
      _count: { select: { comments: { where: { hidden: false } } } },
      comments: { where: { hidden: false }, orderBy: [{ createdAt: "asc" }, { id: "asc" }], take: 30, select: { id: true, parentId: true, body: true, author, createdAt: true } },
      ...(userId ? {
        likes: { where: { userId }, select: { userId: true } },
        bookmarks: { where: { userId }, select: { userId: true } },
      } : {}),
    },
  });
  return { title: problem.title, items: rows.slice(0, 10).map(({ author, likes, bookmarks, comments, _count, ...thread }) => ({
    ...thread, author: safeAuthor(author), liked: Boolean(likes?.length), saved: Boolean(bookmarks?.length), commentCount: _count.comments,
    comments: comments.map((comment) => ({ ...comment, author: safeAuthor(comment.author) })),
  })), page: filters.page, more: rows.length > 10 };
}

export async function createThread(slug: string, userId: string, input: z.infer<typeof threadInput>) {
  await rateLimit("discussions", userId, 10, 60_000);
  const db = database();
  const problem = await db.problem.findFirst({ where: { slug, state: "PUBLISHED" }, select: { id: true } });
  if (!problem) throw new ApiError(404, "NOT_FOUND", "Problem not found.");
  return db.discussion.create({ data: { ...input, problemId: problem.id, authorId: userId }, select: { id: true } });
}

export async function threadAction(id: string, userId: string, input: z.infer<typeof actionInput>) {
  await rateLimit("discussion-actions", userId, 45, 60_000);
  return database().$transaction(async (tx) => {
    const thread = await tx.discussion.findFirst({
      where: { id, hidden: false, problem: { state: "PUBLISHED" } },
      select: { authorId: true, problem: { select: { slug: true } } },
    });
    if (!thread) throw new ApiError(404, "NOT_FOUND", "Discussion not found.");
    const key = { discussionId: id, userId };
    switch (input.action) {
      case "like": {
        await tx.$queryRaw`SELECT id FROM "Discussion" WHERE id = ${id}::uuid FOR UPDATE`;
        const changed = input.active ? await tx.discussionLike.createMany({ data: key, skipDuplicates: true }) : await tx.discussionLike.deleteMany({ where: key });
        if (changed.count) await tx.discussion.update({ where: { id }, data: { likeCount: { increment: input.active ? 1 : -1 } } });
        break;
      }
      case "bookmark":
        if (input.active) await tx.discussionBookmark.createMany({ data: key, skipDuplicates: true });
        else await tx.discussionBookmark.deleteMany({ where: key });
        break;
      case "report":
        await tx.discussionReport.createMany({ data: { discussionId: id, reporterId: userId, reason: input.reason }, skipDuplicates: true });
        break;
      case "comment": {
        const parent = input.parentId ? await tx.discussionComment.findFirst({
          where: { id: input.parentId, discussionId: id, hidden: false }, select: { authorId: true },
        }) : null;
        if (input.parentId && !parent) throw new ApiError(404, "NOT_FOUND", "Comment not found.");
        const comment = await tx.discussionComment.create({ data: { discussionId: id, authorId: userId, body: input.body, parentId: input.parentId }, select: { id: true } });
        for (const recipient of new Set([thread.authorId, parent?.authorId])) {
          if (recipient && recipient !== userId) await notify(tx, recipient, "COMMENT", "New comment in your discussion", `/problems/${thread.problem.slug}/discussion#${id}`);
        }
        return comment;
      }
    }
    return { id };
  });
}
