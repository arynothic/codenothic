import { ok, route } from "@/lib/api";
import { contestsList } from "@/features/contests/service";
export const GET = route(async () => {
  const [upcoming, active, past] = await contestsList();
  return ok({ upcoming, active, past });
});
