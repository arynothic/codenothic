"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/layout/providers";
import { api } from "@/lib/client-api";
import type { getAdminContest, getAdminProblem } from "@/features/admin/service";

const parse = (value: FormDataEntryValue | null, label: string) => {
  try { return JSON.parse(String(value)) as unknown; }
  catch { throw new Error(`${label} needs valid JSON.`); }
};

function Form({ endpoint, children, payload, after, label }: {
  endpoint: string; children: ReactNode; payload: (fields: FormData) => unknown;
  after?: (result: { slug?: string }) => string; label: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState("");
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setFailure("");
    const fields = new FormData(event.currentTarget);
    try {
      const result = await api<{ slug?: string }>(`/admin/${endpoint}`, { method: "POST", body: JSON.stringify(payload(fields)) });
      toast("Changes saved");
      if (after) router.push(after(result));
      router.refresh();
    } catch (error) { setFailure(error instanceof Error ? error.message : "Could not save changes"); }
    finally { setPending(false); }
  }
  return <form className="card stack admin-form" onSubmit={save}>{children}{failure && <p className="error-text" role="alert">{failure}</p>}<div><Button type="submit" disabled={pending}>{pending ? "Saving…" : label}</Button></div></form>;
}

type AdminProblem = NonNullable<Awaited<ReturnType<typeof getAdminProblem>>>;
type AdminContest = NonNullable<Awaited<ReturnType<typeof getAdminContest>>>;

export function ProblemForm({ problem }: { problem?: AdminProblem }) {
  const list = (value: FormDataEntryValue | null) => String(value ?? "").split(",").map((item) => item.trim()).filter(Boolean);
  return <Form endpoint="problems" label="Save problem revision" after={({ slug }) => `/admin?problem=${slug}`} payload={(data) => ({
    id: problem?.id, expectedRevision: problem?.expectedRevision,
    slug: data.get("slug"), title: data.get("title"), difficulty: data.get("difficulty"), state: data.get("state"), topics: list(data.get("topics")), companies: list(data.get("companies")),
    statement: data.get("statement"), inputFormat: data.get("inputFormat"), outputFormat: data.get("outputFormat"), constraints: data.get("constraints"), hints: String(data.get("hints") ?? "").split("\n").map((hint) => hint.trim()).filter(Boolean),
    starterCode: parse(data.get("starterCode"), "Starter code"), reference: parse(data.get("reference"), "Reference solutions"), cases: parse(data.get("cases"), "Test cases"),
    limitMs: Number(data.get("limitMs")), memoryMb: Number(data.get("memoryMb")),
  })}>
    <h2>{problem ? `Edit ${problem.title}` : "Create problem"}</h2>
    <div className="field-grid"><label>Title<input name="title" required defaultValue={problem?.title}/></label><label>Slug<input name="slug" required defaultValue={problem?.slug}/></label>
      <label>Difficulty<select name="difficulty" defaultValue={problem?.difficulty ?? "EASY"}>{["EASY","MEDIUM","HARD"].map((level) => <option key={level}>{level}</option>)}</select></label>
      <label>Publication status<select name="state" defaultValue={problem?.state ?? "DRAFT"}>{["DRAFT","PUBLISHED","ARCHIVED"].map((state) => <option key={state}>{state}</option>)}</select></label>
      <label>Topics (comma-separated slugs)<input name="topics" defaultValue={problem?.topics.join(", ")}/></label><label>Companies (comma-separated)<input name="companies" defaultValue={problem?.companies.join(", ")}/></label>
      <label>Time limit in ms<input name="limitMs" type="number" min={100} max={8000} defaultValue={problem?.limitMs ?? 2000}/></label><label>Memory limit in MiB<input name="memoryMb" type="number" min={64} max={512} defaultValue={problem?.memoryMb ?? 256}/></label>
    </div>
    <label>Statement (Markdown)<textarea required name="statement" defaultValue={problem?.statement} rows={5}/></label>
    <label>Input format (Markdown)<textarea required name="inputFormat" defaultValue={problem?.inputFormat} rows={2}/></label>
    <label>Output format (Markdown)<textarea required name="outputFormat" defaultValue={problem?.outputFormat} rows={2}/></label>
    <label>Constraints (Markdown)<textarea required name="constraints" defaultValue={problem?.constraints} rows={2}/></label>
    <label>Hints (one per line)<textarea name="hints" defaultValue={problem?.hints.join("\n")} rows={2}/></label>
    <label>Test cases (JSON array with input, expected, and public)<textarea className="mono" required name="cases" defaultValue={JSON.stringify(problem?.cases ?? [{ input: "", expected: "", public: true }, { input: "", expected: "", public: false }], null, 2)} rows={7}/></label>
    <label>Starter code (JSON keyed by language)<textarea className="mono" required name="starterCode" defaultValue={JSON.stringify(problem?.starterCode ?? {}, null, 2)} rows={3}/></label>
    <label>Private reference solutions (JSON keyed by language)<textarea className="mono" required name="reference" defaultValue={JSON.stringify(problem?.reference ?? {}, null, 2)} rows={3}/></label>
  </Form>;
}

export function EditorialForm({ problem }: { problem: AdminProblem }) {
  return <Form endpoint="editorials" label="Save editorial" payload={(data) => ({ slug: problem.slug, body: data.get("body"), solutions: parse(data.get("solutions"), "Editorial solutions"), published: data.has("published") })}>
    <h2>Official editorial</h2><label>Explanation, approach and complexity (Markdown)<textarea name="body" rows={6} required defaultValue={problem.editorial?.body}/></label>
    <label>Solutions (JSON keyed by language)<textarea className="mono" name="solutions" required rows={4} defaultValue={JSON.stringify(problem.editorial?.solutions ?? {}, null, 2)}/></label>
    <label className="row"><input type="checkbox" name="published" defaultChecked={problem.editorial?.published}/> Publish editorial</label>
  </Form>;
}

export function ContestForm({ contest }: { contest?: AdminContest }) {
  return <Form endpoint="contests" label="Save contest" after={({ slug }) => `/admin?contest=${slug}`} payload={(data) => ({
    id: contest?.id, title: data.get("title"), slug: data.get("slug"), description: data.get("description"), startsAt: data.get("startsAt"), endsAt: data.get("endsAt"),
    policy: data.get("policy"), penaltyMinutes: Number(data.get("penaltyMinutes")), rated: data.has("rated"), published: data.has("published"), problems: parse(data.get("problems"), "Problem set"),
  })}>
    <h2>{contest ? `Edit ${contest.title}` : "Create contest"}</h2>
    <div className="field-grid"><label>Title<input name="title" required defaultValue={contest?.title}/></label><label>Slug<input name="slug" required defaultValue={contest?.slug}/></label>
      <label>Starts at (ISO UTC)<input name="startsAt" required defaultValue={contest?.startsAt} placeholder="2027-01-01T18:00:00Z"/></label>
      <label>Ends at (ISO UTC)<input name="endsAt" required defaultValue={contest?.endsAt} placeholder="2027-01-01T20:00:00Z"/></label>
      <label>Scoring<select name="policy" defaultValue={contest?.policy ?? "ACM"}>{["ACM","POINTS","PENALTY"].map((policy) => <option key={policy}>{policy}</option>)}</select></label>
      <label>Wrong-answer penalty<input type="number" name="penaltyMinutes" min={0} max={120} defaultValue={contest?.penaltyMinutes ?? 20}/></label>
    </div>
    <label>Description (Markdown)<textarea name="description" required rows={4} defaultValue={contest?.description}/></label>
    <label>Problem set (JSON array with slug and points)<textarea className="mono" name="problems" required rows={5} defaultValue={JSON.stringify(contest?.problems ?? [], null, 2)}/></label>
    <div className="row"><label className="row"><input type="checkbox" name="rated" defaultChecked={contest?.rated ?? true}/> Rated</label><label className="row"><input type="checkbox" name="published" defaultChecked={contest?.published}/> Publish contest</label></div>
  </Form>;
}

export function ModerateButton({ payload, label }: { payload: Record<string, unknown>; label: string }) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const router = useRouter();
  return <Button variant="outline" size="small" disabled={busy} onClick={async () => {
    setBusy(true);
    try {
      await api("/admin/moderation", { method: "PATCH", body: JSON.stringify(payload) });
      toast("Moderation updated");
      router.refresh();
    } catch (error) { toast(error instanceof Error ? error.message : "Could not update moderation", true); }
    finally { setBusy(false); }
  }}>{label}</Button>;
}
