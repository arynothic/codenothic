import { apiUser } from "@/lib/auth";
import { ok, route } from "@/lib/api";
import { issueTicket } from "@/lib/realtime-ticket";

export const POST = route(async () => {
  const user = await apiUser();
  return ok({ ticket: await issueTicket(user.id) });
});
