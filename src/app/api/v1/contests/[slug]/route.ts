import { currentUser } from "@/lib/auth";
import { ApiError, ok, route } from "@/lib/api";
import { getContest } from "@/features/contests/service";
import { slugSchema } from "@/lib/validation";
export const GET = route(async (_request: Request, { params }: { params: Promise<{ slug: string }> }) => {
  const user = await currentUser();
  const contest = await getContest(slugSchema.parse((await params).slug), user?.id);
  if (!contest) throw new ApiError(404, "NOT_FOUND", "Contest not found.");
  return ok(contest);
});
