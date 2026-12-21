"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/client-api";
import { finalVerdict } from "@/features/submissions/contracts";
import { ExecutionResults, type Snapshot } from "./workspace";

export function SubmissionViewer({ initial }: { initial: Snapshot }) {
  const query = useQuery({
    queryKey: ["submission", initial.id], initialData: initial,
    queryFn: () => api<Snapshot>(`/submissions/${initial.id}`),
    enabled: !finalVerdict(initial.verdict),
    refetchInterval: (value) => value.state.data && finalVerdict(value.state.data.verdict) ? false : Math.min(12_000, 600 * (2 ** Math.min(5, value.state.dataUpdateCount + value.state.errorUpdateCount))),
  });
  return <ExecutionResults item={query.data}/>;
}
