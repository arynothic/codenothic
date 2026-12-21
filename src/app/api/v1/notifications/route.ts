import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { json, ok, route } from "@/lib/api";
import { markRead, notifications } from "@/features/notifications/service";

export const GET = route(async (request) => {
  const user = await apiUser();
  const cursor = z.uuid().optional().parse(new URL(request.url).searchParams.get("cursor") ?? undefined);
  return ok(await notifications(user.id, cursor));
});
export const PATCH = route(async (request) => {
  const user = await apiUser();
  const data = await json(request, z.union([z.object({ id: z.uuid() }).strict(), z.object({ all: z.literal(true) }).strict()]), 1024);
  await markRead(user.id, "id" in data ? data.id : undefined);
  return ok({ read: true });
});
