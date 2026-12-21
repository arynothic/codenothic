import type { NotificationKind, Prisma } from "@/generated/prisma/client";
import { addEvent } from "@/lib/events";
import { database } from "@/lib/db";

export async function notify(tx: Prisma.TransactionClient, userId: string, kind: NotificationKind, title: string, href?: string) {
  const item = await tx.notification.create({ data: { userId, kind, title, href } });
  await addEvent(tx, "notification:new", userId, { notificationId: item.id, title, kind });
}

export async function notifications(userId: string, cursor?: string) {
  const db = database();
  const [items, unread] = await Promise.all([
    db.notification.findMany({
      where: { userId }, take: 21, orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    }),
    db.notification.count({ where: { userId, readAt: null } }),
  ]);
  return { items: items.slice(0, 20), unread, nextCursor: items.length > 20 ? items[19].id : null };
}

export async function markRead(userId: string, id?: string) {
  await database().notification.updateMany({ where: { userId, readAt: null, ...(id ? { id } : {}) }, data: { readAt: new Date() } });
}
