"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Braces, RotateCcw, StepForward } from "lucide-react";
import { Button } from "@/components/ui/button";

const values = [2, 7, 11, 15];
const target = 9;
const frames = (() => {
  const seen = new Map<number, number>();
  const steps = [];
  for (const [index, value] of values.entries()) {
    const complement = target - value;
    const match = seen.get(complement);
    steps.push({ index, value, complement, match });
    if (match !== undefined) break;
    seen.set(value, index);
  }
  return steps;
})();

const code = [
  <><span className="code-keyword">def</span> <span className="code-function">two_sum</span>(values, target):</>,
  "    seen = {}",
  <>    <span className="code-keyword">for</span> i, value <span className="code-keyword">in</span> enumerate(values):</>,
  "        need = target - value",
  <>        <span className="code-keyword">if</span> need <span className="code-keyword">in</span> seen:</>,
  <>            <span className="code-keyword">return</span> seen[need], i</>,
  "        seen[value] = i",
];

export function EditorPreview() {
  const [step, setStep] = useState(0);
  const frame = frames[step - 1];
  const match = frame?.match;
  const complete = step === frames.length;

  return <figure className="example-panel" aria-labelledby="example-title">
    <header className="example-header">
      <div className="example-title"><Braces size={19} aria-hidden="true"/><strong id="example-title">Two Sum</strong></div>
      <Link href="/problems/two-sum" className="example-open">Open problem <ArrowUpRight size={14} aria-hidden="true"/></Link>
    </header>
    <div className="example-source">
      <div className="example-file"><span>solution.py</span><span>Python 3</span></div>
      <pre tabIndex={0} aria-label="Two Sum solution in Python"><code>{code.map((line, index) => <span key={index}
        className="example-line" data-active={frame !== undefined && index === (match === undefined ? 6 : 5) ? "" : undefined}
      ><span className="example-line-number" aria-hidden="true">{index + 1}</span>{line}</span>)}</code></pre>
    </div>
    <div className="example-trace">
      <div className="example-trace-info"><strong>Sample input</strong><span className="mono">target = {target}</span></div>
      <ol className="example-array" aria-label="Input values by index">
        {values.map((value, index) => <li key={index} data-selected={index === frame?.index || index === match ? "" : undefined}>
          <span>{value}</span><small>index {index}</small>
        </li>)}
      </ol>
      <div role="status" className="example-output">
        {match !== undefined
          ? <>Found {frame.complement} + {frame.value} = {target}. Output <code>{match} {frame.index}</code>.</>
          : frame ? <>Need {frame.complement}. Store {frame.value} at index {frame.index}.</>
            : <>Find two values that add up to {target}.</>}
      </div>
      <Button type="button" size="small" variant="outline" onClick={() => setStep(complete ? 0 : step + 1)}>
        {complete ? <RotateCcw size={15} aria-hidden="true"/> : <StepForward size={15} aria-hidden="true"/>}
        {complete ? "Reset example" : step === 0 ? "Step through example" : "Next step"}
      </Button>
    </div>
  </figure>;
}
