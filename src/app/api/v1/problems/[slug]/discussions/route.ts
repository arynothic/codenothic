import { apiUser, currentUser } from "@/lib/auth";
import { json, ok, route } from "@/lib/api";
import { createThread, threads, threadFilters, threadInput } from "@/features/discussions/service";
import { slugSchema } from "@/lib/validation";

type Context = { params: Promise<{ slug: string }> };
export const GET = route(async (request: Request, { params }: Context) => {
  const user = await currentUser();
  const filters = threadFilters.parse(Object.fromEntries(new URL(request.url).searchParams));
  return ok(await threads(slugSchema.parse((await params).slug), filters, user?.id));
});
export const POST = route(async (request: Request, { params }: Context) => {
  const user = await apiUser();
  return ok(await createThread(slugSchema.parse((await params).slug), user.id, await json(request, threadInput, 80_000)), 201);
});
