import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { json, ok, route } from "@/lib/api";
import { slugSchema } from "@/features/problems/service";
import { submissionInput } from "@/features/submissions/contracts";
import { createSubmission, submissionHistory } from "@/features/submissions/service";

const filters = z.object({ cursor: z.uuid().optional(), problemSlug: slugSchema.optional() });
export const GET = route(async (request) => {
  const user = await apiUser();
  const { cursor, problemSlug } = filters.parse(Object.fromEntries(new URL(request.url).searchParams));
  return ok(await submissionHistory(user.id, cursor, problemSlug));
});
export const POST = route(async (request) => {
  const user = await apiUser();
  return ok(await createSubmission(user.id, await json(request, submissionInput, 800_000)), 202);
});
