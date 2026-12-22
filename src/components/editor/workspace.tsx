"use client";

import { motion } from "framer-motion";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AlignLeft, ArrowUpRight, Code2, Play, Send } from "lucide-react";
import { type Language, languages, languageIds } from "@/config/languages";
import { useTheme } from "@/components/layout/theme";
import { useToast } from "@/components/layout/providers";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/client-api";
import { finalVerdict, type Verdict } from "@/features/submissions/contracts";
import { SubmissionStatus } from "./status";
import { useSubmission } from "./use-submission";

const Monaco = dynamic(() => import("./monaco"), { ssr: false, loading: () => <div className="editor-loading" aria-label="Loading editor"/> });
type Sample = { ordinal: number; input: string; expected: string };
export type Snapshot = {
  id: string; version: number; verdict: Verdict; timeMs: number | null; memoryKb: number | null; diagnostic: string | null;
  results: { ordinal: number; visible: boolean; verdict: Verdict; output: string | null; diagnostic: string | null }[];
};

export function ExecutionResults({ item }: { item: Snapshot }) {
  return <motion.div className="stack" aria-live="polite" data-submission-id={item.id} key={item.version} initial={{ opacity: 0.65 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }}>
    <div className="row"><SubmissionStatus verdict={item.verdict}/>{item.timeMs !== null && <span className="chip mono">{item.timeMs} ms</span>}{item.memoryKb !== null && <span className="chip mono">{(item.memoryKb / 1024).toFixed(1)} MiB</span>}</div>
    {item.diagnostic && <pre className="case-code">{item.diagnostic}</pre>}
    {item.results?.map((test) => <div className="result-case" key={test.ordinal}><div className="row between"><strong>{test.visible ? `Case ${test.ordinal}` : `Hidden case ${test.ordinal}`}</strong><SubmissionStatus verdict={test.verdict}/></div>{test.visible && test.output !== null && <pre className="case-code">{test.output || "(empty output)"}</pre>}{test.visible && test.diagnostic && <pre className="case-code">{test.diagnostic}</pre>}</div>)}
  </motion.div>;
}

export function Workspace({ slug, contestSlug, member, canSubmit, samples, starter, statement, editorial }: {
  slug: string; contestSlug?: string; member: boolean; canSubmit: boolean; samples: Sample[];
  starter: Partial<Record<Language, string>>; statement: ReactNode; editorial?: ReactNode;
}) {
  const [language, setLanguage] = useState<Language>("python");
  const [drafts, setDrafts] = useState<Partial<Record<Language, string>>>({});
  const [format, setFormat] = useState(0);
  const [custom, setCustom] = useState(false);
  const [input, setInput] = useState("");
  const [sample, setSample] = useState(0);
  const [tab, setTab] = useState<"statement" | "editorial">("statement");
  const [output, setOutput] = useState<"cases" | "results">("cases");
  const [result, setResult] = useState<{ id: string; verdict: Verdict; version: number }>();
  const [panel, setPanel] = useState(40);
  const [height, setHeight] = useState(480);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const currentResult = useRef("");
  const lastToast = useRef("");
  const theme = useTheme();
  const toast = useToast();
  const value = drafts[language] ?? starter[language] ?? languages[language].starter;
  const key = `codenothic:workspace:${contestSlug ?? "practice"}:${slug}`;
  const query = useSubmission(result?.id);

  useEffect(() => {
    const restore = requestAnimationFrame(() => {
      try {
        const stored = window.localStorage.getItem(key);
      if (stored) {
        const saved = JSON.parse(stored) as { drafts?: typeof drafts; language?: Language; panel?: number; height?: number };
        setDrafts(saved.drafts ?? {});
        if (saved.language && languageIds.includes(saved.language)) setLanguage(saved.language);
        if (saved.panel && saved.panel >= 25 && saved.panel <= 72) setPanel(saved.panel);
        if (saved.height && saved.height >= 230 && saved.height <= 650) setHeight(saved.height);
      }
      } catch { /* Browsers can disable local storage. */ }
    });
    return () => cancelAnimationFrame(restore);
  }, [key]);

  function remember(next: { drafts?: typeof drafts; language?: Language; panel?: number; height?: number }) {
    try { window.localStorage.setItem(key, JSON.stringify({ drafts, language, panel, height, ...next })); } catch {}
  }
  const submit = useCallback(async (mode: "RUN" | "SUBMIT") => {
    if (!member || !canSubmit || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      const item = await api<{ id: string; verdict: Verdict; version: number }>("/submissions", { method: "POST", body: JSON.stringify({
        problemSlug: slug, contestSlug, language, mode, source: value, requestKey: crypto.randomUUID(),
        ...(mode === "RUN" && custom ? { stdin: input } : {}),
      }) });
      currentResult.current = item.id;
      setResult(item);
      setOutput("results");
      toast(mode === "RUN" ? "Run queued" : "Submission queued");
    } catch (error) { toast(error instanceof Error ? error.message : "Could not queue code", true); }
    finally { busyRef.current = false; setBusy(false); }
  }, [canSubmit, contestSlug, custom, input, language, member, slug, toast, value]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter" && !event.repeat) {
        event.preventDefault();
        void submit(event.shiftKey ? "RUN" : "SUBMIT");
      }
    };
    window.addEventListener("keydown", handler, true);
    return () => window.removeEventListener("keydown", handler, true);
  }, [submit]);

  useEffect(() => {
    const item = query.data;
    if (item && item.id === currentResult.current && finalVerdict(item.verdict) && lastToast.current !== item.id) {
      lastToast.current = item.id;
      toast(`Execution ${item.verdict.toLowerCase().replaceAll("_", " ")}`, item.verdict !== "ACCEPTED");
    }
  }, [query.data, toast]);

  const chosen = samples[sample];
  return <div className="workspace" style={{ "--statement-width": `${panel}%`, "--editor-height": `${height}px` } as React.CSSProperties}>
    <section className="statement-panel" aria-label="Problem statement">
      <div className="workspace-tab-bar">
        <div className="workspace-tabs">
          <button onClick={() => setTab("statement")} aria-pressed={tab === "statement"}>Description</button>
          {editorial && <button onClick={() => setTab("editorial")} aria-pressed={tab === "editorial"}>Editorial</button>}
          {!contestSlug && <Link href={`/problems/${slug}/discussion`}>Discussion <ArrowUpRight size={13}/></Link>}
        </div>
      </div>
      <div className="statement-content">{tab === "editorial" ? editorial : statement}</div>
    </section>
    <div className="workspace-resize" role="separator" tabIndex={0} aria-label="Description pane width" aria-orientation="vertical"
      aria-valuemin={25} aria-valuemax={72} aria-valuenow={panel}
      onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
      onPointerMove={(event) => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const area = event.currentTarget.parentElement?.getBoundingClientRect();
        if (!area) return;
        const next = Math.max(25, Math.min(72, Math.round((event.clientX - area.left) * 100 / area.width)));
        setPanel(next); remember({ panel: next });
      }}
      onKeyDown={(event) => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const next = event.key === "Home" ? 25 : event.key === "End" ? 72 : Math.max(25, Math.min(72, panel + (event.key === "ArrowRight" ? 2 : -2)));
        setPanel(next); remember({ panel: next });
      }}/>
    <div className="workspace-right">
      <section className="workspace-code" id="workspace-code" aria-label="Code editor" tabIndex={-1}>
        <div className="editor-toolbar row between">
          <div className="row">
            <Code2 size={17} className="muted"/>
            <label>
              <span className="sr-only">Language</span>
              <select value={language} onChange={(event) => {
                const next = event.target.value as Language;
                setLanguage(next);
                remember({ language: next });
              }}>
                {languageIds.map((id) => <option key={id} value={id}>{languages[id].label}</option>)}
              </select>
            </label>
            <button className="icon-button" title="Format document" aria-label="Format code" onClick={() => setFormat((count) => count + 1)}><AlignLeft size={17}/></button>
          </div>
          {member ? <div className="row">
            <Button variant="outline" size="small" title="Ctrl or Cmd + Shift + Enter" onClick={() => void submit("RUN")} disabled={busy || !canSubmit}><Play size={15}/> Run</Button>
            <Button size="small" title="Ctrl or Cmd + Enter" onClick={() => void submit("SUBMIT")} disabled={busy || !canSubmit}><Send size={14}/> Submit</Button>
          </div> : <Button asChild size="small"><Link href="/sign-in">Sign in to run code</Link></Button>}
        </div>
        <Monaco value={value} update={(next) => {
          const updated = { ...drafts, [language]: next };
          setDrafts(updated);
          remember({ drafts: updated });
        }} language={languages[language].monaco} theme={theme} format={format}/>
      </section>
      <section className="workspace-tests" aria-label="Test cases and execution result">
        <div className="workspace-tab-bar">
          <div className="workspace-tabs">
            <button aria-pressed={output === "cases"} onClick={() => setOutput("cases")}>Test cases</button>
            <button aria-pressed={output === "results"} onClick={() => setOutput("results")}>Execution result</button>
          </div>
          <label className="editor-height">Editor height<input type="range" min="230" max="650" value={height} onChange={(event) => {
            const next = Number(event.target.value);
            setHeight(next);
            remember({ height: next });
          }}/></label>
        </div>
        <div className="test-content">
          {output === "cases" ? <div className="stack">
            <div className="row test-switcher">
              {samples.map((test, index) => <Button variant="ghost" size="small" key={test.ordinal} aria-pressed={!custom && sample === index} onClick={() => { setSample(index); setCustom(false); }}>Case {test.ordinal}</Button>)}
              <Button variant="ghost" size="small" aria-pressed={custom} onClick={() => setCustom(true)}>Custom input</Button>
            </div>
            {custom ? <label>Standard input<textarea className="mono" value={input} onChange={(event) => setInput(event.target.value)} rows={4}/></label> : chosen ? <div className="case-split">
              <div className="case-field"><span>Input</span><pre className="case-code">{chosen.input}</pre></div>
              <div className="case-field"><span>Expected output</span><pre className="case-code">{chosen.expected}</pre></div>
            </div> : <p className="muted">No public test cases.</p>}
          </div> : query.data ? <ExecutionResults item={query.data}/> : result ? <div className="row between"><SubmissionStatus verdict={result.verdict}/>{query.isError && <button className="text-action" onClick={() => void query.refetch()}>Retry status</button>}</div> : <p className="muted">Run your code to see the result here.</p>}
        </div>
      </section>
    </div>
  </div>;
}
