import { apiUser } from "@/lib/auth";
import { json, ok, route } from "@/lib/api";
import { profileInput, updateProfile } from "@/features/users/service";
export const GET = route(async () => {
  const user = await apiUser();
  return ok({ profile: user.profile, role: user.role, statistics: user.statistics });
});
export const PATCH = route(async (request) => {
  const user = await apiUser();
  return ok(await updateProfile(user.id, await json(request, profileInput, 4096)));
});
