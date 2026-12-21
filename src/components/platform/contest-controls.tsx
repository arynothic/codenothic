"use client";

import { useEffect, useState } from "react";
import { Clock3 } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/layout/providers";
import { useRealtime } from "@/components/layout/realtime";
import { api } from "@/lib/client-api";

export function ContestCountdown({ startsAt, endsAt, serverTime }: { startsAt: string; endsAt: string; serverTime: number }) {
  const [time, setTime] = useState(serverTime);
  const router = useRouter();
  const start = Date.parse(startsAt);
  const end = Date.parse(endsAt);
  useEffect(() => {
    let last = serverTime;
    const timer = setInterval(() => {
      const now = Date.now();
      if ((last < start && now >= start) || (last < end && now >= end)) router.refresh();
      last = now;
      setTime(now);
    }, 1000);
    return () => clearInterval(timer);
  }, [start, end, serverTime, router]);
  if (time >= end) return <span className="chip">Ended</span>;
  const seconds = Math.ceil(((time < start ? start : end) - time) / 1000);
  const parts = [Math.floor(seconds / 3600), Math.floor(seconds % 3600 / 60), seconds % 60];
  return <span className="chip mono"><Clock3 size={13}/> {time < start ? "Starts in" : "Ends in"} {parts.map((part) => String(part).padStart(2,"0")).join(":")}</span>;
}

export function ContestRegistration({ slug }: { slug: string }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  return <Button disabled={busy} onClick={async () => {
    setBusy(true);
    try {
      await api(`/contests/${slug}/register`, { method: "POST" });
      toast("Contest registration confirmed");
      router.refresh();
    } catch (error) { toast(error instanceof Error ? error.message : "Registration failed", true); }
    finally { setBusy(false); }
  }}>{busy ? "Registering…" : "Register"}</Button>;
}

export function LiveContest({ slug }: { slug: string }) {
  const realtime = useRealtime();
  const router = useRouter();
  useEffect(() => realtime.subscribe((event) => {
    if (event.data.slug === slug && (event.type === "contest:started" || event.type === "contest:ended")) router.refresh();
  }), [realtime, router, slug]);
  return null;
}
