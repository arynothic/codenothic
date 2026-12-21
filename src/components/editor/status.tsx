import { CircleCheck, CircleX, LoaderCircle } from "lucide-react";
import { finalVerdict, type Verdict } from "@/features/submissions/contracts";

export function SubmissionStatus({ verdict }: { verdict: Verdict }) {
  const terminal = finalVerdict(verdict);
  const label = verdict.toLowerCase().replaceAll("_", " ");
  const icon = verdict === "ACCEPTED" ? <CircleCheck size={15}/> : terminal ? <CircleX size={15}/> : <LoaderCircle size={15} className="spin"/>;
  return <span className={`status-label ${verdict === "ACCEPTED" ? "success-text" : terminal ? "error-text" : "pending-text"}`}>{icon}{label}</span>;
}
