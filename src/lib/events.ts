import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";

export const eventChannel = "codenothic:events:v1";
export const judgeQueue = "codenothic-judge-v1";

export const liveEventSchema = z.object({
  id: z.uuid(),
  type: z.enum(["submission:queued", "submission:compiling", "submission:running", "submission:completed", "contest:started", "contest:ended", "leaderboard:updated", "notification:new"]),
  userId: z.uuid().nullable(),
  timestamp: z.iso.datetime(),
  data: z.record(z.string(), z.unknown()),
});

export async function addEvent(tx: Prisma.TransactionClient, type: z.infer<typeof liveEventSchema>["type"], userId: string | null, data: Record<string, Prisma.InputJsonValue | null>) {
  const id = randomUUID();
  return tx.outboxEvent.create({ data: {
    id, kind: "realtime", payload: { id, type, userId, timestamp: new Date().toISOString(), data },
  } });
}
