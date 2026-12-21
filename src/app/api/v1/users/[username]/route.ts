import { currentUser } from "@/lib/auth";
import { ApiError, ok, route } from "@/lib/api";
import { profileByHandle, usernameSchema } from "@/features/users/service";
export const GET = route(async (_request: Request, { params }: { params: Promise<{ username: string }> }) => {
  const user = await currentUser();
  const profile = await profileByHandle(usernameSchema.parse((await params).username), user?.id);
  if (!profile) throw new ApiError(404, "NOT_FOUND", "Profile not found.");
  return ok(profile);
});
