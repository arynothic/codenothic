import { apiUser } from "@/lib/auth";
import { ok, route } from "@/lib/api";
import { setBookmark, slugSchema } from "@/features/problems/service";
const bookmark = route(async (request: Request, { params }: { params: Promise<{ slug: string }> }) => {
  const user = await apiUser();
  return ok(await setBookmark(user.id, slugSchema.parse((await params).slug), request.method === "PUT"));
});
export { bookmark as PUT, bookmark as DELETE };
