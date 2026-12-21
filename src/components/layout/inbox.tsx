"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, Check } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/client-api";
import { useRealtime } from "./realtime";
import { useToast } from "./providers";
import { EmptyState } from "@/components/ui/states";

type Inbox = { unread: number; nextCursor: string | null; items: { id: string; title: string; href: string | null; createdAt: string; readAt: string | null }[] };

export function InboxPanel({ dropdown = false }: { dropdown?: boolean }) {
  const [cursor, setCursor] = useState<string>();
  const realtime = useRealtime();
  const toast = useToast();
  const query = useQuery({
    queryKey: ["inbox", cursor], queryFn: () => api<Inbox>(`/notifications${cursor ? `?cursor=${cursor}` : ""}`),
    refetchInterval: realtime.connected ? false : 60_000,
  });
  const { refetch } = query;
  useEffect(() => realtime.subscribe((event) => {
    if (event.type === "notification:new") void refetch();
  }), [realtime, refetch]);
  useEffect(() => { if (realtime.connected) void refetch(); }, [realtime.connected, refetch]);
  async function read(id?: string) {
    try {
      await api("/notifications", { method: "PATCH", body: JSON.stringify(id ? { id } : { all: true }) });
      await refetch();
    } catch (error) { toast(error instanceof Error ? error.message : "Action failed", true); }
  }
  const contents = <motion.div className="inbox-content" layout="position">
    <div className="row between"><strong>Notifications</strong><button className="text-action" onClick={() => void read()} disabled={!query.data?.unread}>Mark all as read</button></div>
    {query.isPending ? <p className="muted">Loading notifications…</p> : query.isError ? <p className="error-text">Could not load notifications.</p> : null}
    {query.data?.items.length === 0 && <EmptyState kind="submissions" title="You’re all caught up" />}
    {query.data?.items.map((item) => <div className="inbox-item" key={item.id}>
      <div>{item.href ? <Link href={item.href}>{item.title}</Link> : item.title}<small>{new Date(item.createdAt).toLocaleDateString()}</small></div>
      {!item.readAt && <button className="icon-button" onClick={() => void read(item.id)} aria-label="Mark as read"><Check size={16}/></button>}
    </div>)}
    {dropdown ? <Link className="text-action" href="/notifications">View all notifications</Link> : <div className="row">
      {cursor && <button className="text-action" onClick={() => setCursor(undefined)}>Newest</button>}
      {query.data?.nextCursor && <button className="text-action" onClick={() => setCursor(query.data.nextCursor ?? undefined)}>Older</button>}
    </div>}
  </motion.div>;
  if (!dropdown) return contents;
  return <details className="inbox-dropdown"><summary className="icon-button" aria-label={`Notifications${query.data?.unread ? `, ${query.data.unread} unread` : ""}`}><Bell size={17}/>{Boolean(query.data?.unread) && <i/>}</summary>{contents}</details>;
}
