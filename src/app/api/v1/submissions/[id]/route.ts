import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { ok, route } from "@/lib/api";
import { submissionById } from "@/features/submissions/service";

export const GET = route(async (_request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const user = await apiUser();
  return ok(await submissionById(user.id, z.uuid().parse((await params).id)));
});
