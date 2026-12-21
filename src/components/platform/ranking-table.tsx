"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { useRealtime } from "@/components/layout/realtime";
import { EmptyState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/client-api";
import type { Ranking } from "@/features/leaderboard/service";

type Data = { items: Ranking[]; page: number; hasMore: boolean };

export function RankingTable({ scope, contest, initial, pager = true }: { scope: string; contest?: string; initial: Data; pager?: boolean }) {
  const realtime = useRealtime();
  const page = initial.page;
  const params = (next: number) => new URLSearchParams({ scope, page: String(next), ...(contest ? { contest } : {}) }).toString();
  const query = useQuery({
    queryKey: ["leaderboard", scope, contest, page], initialData: initial,
    queryFn: () => api<Data>(`/leaderboard?${params(page)}`), staleTime: 10_000,
    refetchInterval: realtime.connected ? false : 40_000,
  });
  const { refetch } = query;
  useEffect(() => realtime.subscribe((event) => {
    if (event.type !== "leaderboard:updated") return;
    if (scope === "contest" ? event.data.contestSlug === contest : event.data.scope === "global") void refetch();
  }), [contest, realtime, refetch, scope]);
  useEffect(() => { if (realtime.connected) void refetch(); }, [realtime.connected, refetch]);
  const rows = query.data.items;
  return <>
    <div className="card table-card">{rows.length ? <table>
      <thead><tr><th>Rank</th><th>Developer</th><th>Rating</th><th>Solved</th>{scope === "contest" && <><th>Score</th><th>Penalty</th></>}<th>Rank change</th></tr></thead>
      <tbody>{rows.map((item) => <motion.tr key={item.username} layout="position" initial={{ opacity: 0.8 }} animate={{ opacity: 1 }} transition={{ duration: 0.17 }}>
        <td className="mono">#{item.rank}</td><td><Link href={`/users/${item.username}`} className="table-title">{item.displayName}</Link><small className="ranking-handle">@{item.username}</small></td>
        <td className="mono">{item.rating}</td><td className="mono">{item.solved}</td>{scope === "contest" && <><td className="mono">{item.score}</td><td className="mono">{item.penalty}</td></>}
        <td>{item.change ? <span className={`row mono ${item.change > 0 ? "success-text" : "error-text"}`}>{item.change > 0 ? <ArrowUp size={14}/> : <ArrowDown size={14}/>} {Math.abs(item.change)}</span> : <Minus className="muted" size={14} aria-label="No recorded rank change"/>}</td>
      </motion.tr>)}</tbody>
    </table> : <EmptyState kind="leaderboard" title="No rankings yet" description="Rankings appear as activity is recorded."/>}</div>
    {pager && <nav className="pagination" aria-label="Leaderboard pages">{page > 1 && <Button asChild size="small" variant="outline"><Link href={`/leaderboard?${params(page - 1)}`}>Previous</Link></Button>}<span>Page {page}</span>{query.data.hasMore && <Button asChild size="small" variant="outline"><Link href={`/leaderboard?${params(page + 1)}`}>Next</Link></Button>}</nav>}
  </>;
}
