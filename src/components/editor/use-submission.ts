"use client";

import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRealtime } from "@/components/layout/realtime";
import { api } from "@/lib/client-api";
import { finalVerdict } from "@/features/submissions/contracts";
import type { Snapshot } from "./workspace";

export function useSubmission(id?: string, initial?: Snapshot) {
  const { connected, subscribe } = useRealtime();
  const query = useQuery({
    queryKey: ["submission", id],
    enabled: Boolean(id) && (!initial || !finalVerdict(initial.verdict)),
    initialData: initial,
    queryFn: () => api<Snapshot>(`/submissions/${id}`),
    refetchInterval: (value) => connected || (value.state.data && finalVerdict(value.state.data.verdict))
      ? false : Math.min(12_000, 600 * (2 ** Math.min(5, value.state.dataUpdateCount + value.state.errorUpdateCount))),
  });
  const { refetch, data } = query;
  const version = data?.version ?? -1;
  const complete = data ? finalVerdict(data.verdict) : false;
  useEffect(() => {
    if (!id || complete) return;
    return subscribe((event) => {
      if (event.type.startsWith("submission:") && event.data.id === id &&
          typeof event.data.version === "number" && event.data.version > version) void refetch();
    });
  }, [id, complete, version, subscribe, refetch]);
  useEffect(() => { if (id && connected && !complete) void refetch(); }, [id, connected, complete, refetch]);
  return query;
}
