import { Check, CheckCircle2, Code2 } from "lucide-react";

const code = [
  <span key="comment" className="code-comment"># Find two distinct numbers that add up to target.</span>,
  <span key="def"><span className="code-keyword">def</span> <span className="code-function">two_sum</span>(nums, target):</span>,
  "    seen = {}",
  <span key="loop">    <span className="code-keyword">for</span> index, value <span className="code-keyword">in</span> enumerate(nums):</span>,
  "        complement = target - value",
  <span key="if">        <span className="code-keyword">if</span> complement <span className="code-keyword">in</span> seen:</span>,
  <span key="return">            <span className="code-keyword">return</span> [seen[complement], index]</span>,
  "        seen[value] = index",
  <span key="last">    <span className="code-keyword">return</span> []</span>,
];

export function EditorPreview() {
  return <div className="preview" aria-label="Illustration of the coding workspace">
    <div className="preview-bar"><span className="preview-dots" aria-hidden="true"><i/><i/><i/></span><strong>two-sum.py</strong><span>Python 3</span></div>
    <div className="preview-tabs"><strong><Code2 size={13}/> Solution</strong><span>Test results</span></div>
    <pre>{code.map((line, index) => <span className="preview-line" key={index}><b>{index + 1}</b>{line}</span>)}</pre>
    <div className="preview-result"><strong><CheckCircle2 size={15}/> Example output</strong><div className="preview-cases"><b><Check size={11} className="inline"/> Case 1</b><b><Check size={11} className="inline"/> Case 2</b><span>Indices [0, 1]</span></div></div>
  </div>;
}
