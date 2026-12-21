import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { json, ok, route } from "@/lib/api";
import { actionInput, threadAction } from "@/features/discussions/service";

export const POST = route(async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const user = await apiUser();
  return ok(await threadAction(z.uuid().parse((await params).id), user.id, await json(request, actionInput, 35_000)));
});
