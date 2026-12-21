"use client";

import { Bookmark } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { useToast } from "@/components/layout/providers";
import { api } from "@/lib/client-api";

export function BookmarkButton({ slug, initial, member }: { slug: string; initial: boolean; member: boolean }) {
  const [saved, setSaved] = useState(initial);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const label = saved ? "Remove bookmark" : "Bookmark problem";
  if (!member) return <Link href="/sign-in" aria-label={label} className="icon-button"><Bookmark size={16}/></Link>;
  return <button className="icon-button" aria-label={label} aria-pressed={saved} disabled={busy} onClick={async () => {
    setBusy(true);
    try {
      const result = await api<{ saved: boolean }>(`/problems/${slug}/bookmark`, { method: saved ? "DELETE" : "PUT" });
      setSaved(result.saved);
    } catch (error) { toast(error instanceof Error ? error.message : "Could not update bookmark", true); }
    finally { setBusy(false); }
  }}><Bookmark size={16} fill={saved ? "currentColor" : "none"}/></button>;
}
