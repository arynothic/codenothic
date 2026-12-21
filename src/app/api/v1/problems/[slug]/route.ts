import { ApiError, ok, route } from "@/lib/api";
import { publicProblem, slugSchema } from "@/features/problems/service";
export const GET = route(async (_request: Request, { params }: { params: Promise<{ slug: string }> }) => {
  const problem = await publicProblem(slugSchema.parse((await params).slug));
  if (!problem) throw new ApiError(404, "NOT_FOUND", "Problem not found.");
  return ok(problem);
});
