import { apiUser, currentUser } from "@/lib/auth";
import { ok, route } from "@/lib/api";
import { listProblems, problemFilters } from "@/features/problems/service";
export const GET = route(async (request) => {
  const query = problemFilters.parse(Object.fromEntries(new URL(request.url).searchParams));
  const user = query.saved || query.status ? await apiUser() : await currentUser();
  return ok(await listProblems(query, user?.id));
});
