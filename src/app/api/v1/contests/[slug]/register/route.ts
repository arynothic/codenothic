import { apiUser } from "@/lib/auth";
import { ok, route } from "@/lib/api";
import { registerContest } from "@/features/contests/service";
import { slugSchema } from "@/lib/validation";
export const POST = route(async (_request: Request, { params }: { params: Promise<{ slug: string }> }) => {
  const user = await apiUser();
  return ok(await registerContest(slugSchema.parse((await params).slug), user.id));
});
