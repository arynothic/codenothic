import { apiAdmin } from "@/lib/auth";
import { json, ok, route } from "@/lib/api";
import { problemAdminInput } from "@/features/admin/contracts";
import { saveProblem } from "@/features/admin/service";

const save = route(async (request: Request) => {
  await apiAdmin();
  const data = await json(request, problemAdminInput, 5_000_000);
  return ok(await saveProblem(data), request.method === "POST" ? 201 : 200);
});
export { save as POST, save as PATCH };
