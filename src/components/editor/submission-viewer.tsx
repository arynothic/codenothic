"use client";

import { useSubmission } from "./use-submission";
import { ExecutionResults, type Snapshot } from "./workspace";

export function SubmissionViewer({ initial }: { initial: Snapshot }) {
  const query = useSubmission(initial.id, initial);
  return <ExecutionResults item={query.data ?? initial}/>;
}
