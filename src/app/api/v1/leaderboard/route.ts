import { ok, route } from "@/lib/api";
import { leaderboard, rankingFilters } from "@/features/leaderboard/service";
export const GET = route(async (request) => ok(await leaderboard(rankingFilters.parse(Object.fromEntries(new URL(request.url).searchParams)))));
