import { apiAdmin } from "@/lib/auth";
import { json, ok, route } from "@/lib/api";
import { moderateInput } from "@/features/admin/contracts";
import { moderate } from "@/features/admin/service";

const save = route(async (request: Request) => {
  const admin = await apiAdmin();
  const data = await json(request, moderateInput, 5_000_000);
  return ok(await moderate(admin.id, data), request.method === "POST" ? 201 : 200);
});
export { save as POST, save as PATCH };
