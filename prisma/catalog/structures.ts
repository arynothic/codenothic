import { ascending, frequencies, lines, range, sum, tested, type Line, type Task } from "./definition";

type Op = [command: string, value?: number];
const samples = [[2,1,2,4,3,4],[3,3,3],[9],[5,4,3,2,1],[1,3,4,2,5]];
const sign = [[-3,5,0,-1,3,7,-8],[4,4,-4],[-1],[5,6,7],[-1,0,0,-5]];
const array = (task:Task, solve:(a:number[])=>Line, fixtures=samples, limits="1 ≤ n ≤ 8000. Integer magnitudes are at most 1000.") =>
  tested(task,"First line n. Second line n integers.",limits,fixtures,a=>lines(a.length,a),solve);
const window = (task:Task, solve:(a:number[],k:number)=>Line, fixtures:Array<[number[],number]>) =>
  tested(task,"First line n k. Second line n integers.","1 ≤ k ≤ n ≤ 8000. Integer magnitudes are at most 1000.",fixtures,([a,k])=>lines([a.length,k],a),([a,k])=>solve(a,k));
const operations:Op[][]=[
  [["PUSH",3],["PUSH",1],["PEEK"],["POP"],["PUSH",-2],["PEEK"]], [["POP"],["PEEK"]], [["PUSH",0],["PEEK"]],
  [["PUSH",4],["PUSH",4],["POP"],["POP"],["PEEK"]], [["PUSH",7],["PUSH",8],["PEEK"],["POP"],["PEEK"]]
];
const protocol = (task:Task, opDescription:string, fixtures:Op[][], solve:(ops:Op[])=>Line) =>
  tested(task,"First line q. Then q commands. "+opDescription,"1 ≤ q ≤ 4000. PUSH values are between −1000 and 1000.",fixtures,
    ops=>lines(ops.length,...ops.map(([cmd,v])=>v===undefined?cmd:[cmd,v])),solve);
function stackOrQueue(ops:Op[], fifo:boolean){
  const data:number[]=[],out:Line[]=[];
  for(const [cmd,value] of ops){
    if(cmd==="PUSH")data.push(value!);
    else if(cmd==="POP")out.push((fifo?data.shift():data.pop())??"EMPTY");
    else out.push((fifo?data[0]:data.at(-1))??"EMPTY");
  }
  return out.join("\n");
}
const sliding = (a:number[],k:number)=>range(a.length-k+1).map(i=>a.slice(i,i+k));
const cases:Array<[number[],number]> = [[sign[0],3],[[4,4,4],2],[[1],1],[[1,2,3,4],4],[[-1,-7,0],1]];

export const structures = [
  protocol(["stack-commands","Stack Commands","EASY","stacks simulation","Simulate a last-in-first-out stack.","For each PEEK or POP print the value, or EMPTY.","Push and pop at the same end."],
    "PUSH x inserts, PEEK reads the top, and POP removes and returns the top.",operations,ops=>stackOrQueue(ops,false)),
  protocol(["queue-commands","Queue Commands","EASY","queues simulation","Simulate a first-in-first-out queue.","For each PEEK or POP print the value, or EMPTY.","Retain a head index instead of shifting an array."],
    "PUSH x enqueues, PEEK reads the front, and POP removes and returns the front.",operations,ops=>stackOrQueue(ops,true)),
  tested(["smallest-sign-permutation","Smallest Sign Permutation","MEDIUM","stacks greedy","Construct the lexicographically smallest permutation of 1 through n+1 whose adjacent comparisons follow the given n signs. I means increasing and D means decreasing.","Print the permutation, with spaces between numbers.","Push increasing labels and flush them at an I or at the end."],
    "One string of n signs I and D.","1 ≤ n ≤ 8000.",
    ["IIIDIDDD","DDD","I","D","DIDI"],s=>s,s=>{
      const stack:number[]=[], result:number[]=[];
      for(let i=0;i<=s.length;i++){
        stack.push(i+1);
        if(s[i]!=="D") while(stack.length)result.push(stack.pop()!);
      }
      return result;
    }),
  array(["visible-people-to-right","Visible People to the Right","HARD","stacks monotonic-stack","People stand in a line with distinct heights. Person i sees person j to their right when everyone in between is shorter than both endpoints.","Print the visible-person count for every position.","Scan right to left and pop shorter visible heights from a monotone stack."],a=>a.map((x,i)=>{
    let highest=-Infinity,count=0;
    for(let j=i+1;j<a.length;j++){
      if(highest<Math.min(x,a[j]))count++;
      highest=Math.max(highest,a[j]);
      if(highest>=x)break;
    }
    return count;
  }),[[10,6,8,5,11,9],[5,1,2,3,10],[1],[4,3,2,1],[1,2,3,4]], "1 ≤ n ≤ 8000. Heights are distinct integers from 1 to 10000."),
  array(["circular-next-greater","Circular Next Greater","MEDIUM","arrays monotonic-stack","For each position, find the first strictly greater value encountered by scanning cyclically at most one full turn.","Print the next values, using NONE when absent.","Scan indices twice and resolve waiting positions with a monotone stack."],a=>
    a.map((value,i)=>range(a.length-1).map(j=>a[(i+j+1)%a.length]).find(x=>x>value)??"NONE")),
  array(["consecutive-stock-span","Consecutive Stock Span","MEDIUM","stacks monotonic-stack","For each day, count consecutive days ending today whose prices are at most today's price.","Print all spans.","Use a decreasing stack of price boundaries."],a=>a.map((x,i)=>i-a.slice(0,i).findLastIndex(v=>v>x))),
  array(["moving-block-collisions","Moving Block Collisions","MEDIUM","stacks simulation","Nonzero blocks move right if positive and left if negative. When opposing blocks collide, the smaller absolute size disappears. Equal sizes both disappear.","Print surviving blocks in order, or NONE.","Only a positive stack top and a negative incoming block can collide."],a=>{
    const stack:number[]=[];
    for(const value of a){
      let alive=true;
      while(alive&&value<0&&(stack.at(-1)??0)>0){const top=stack.at(-1)!;
        if(top<-value)stack.pop();else {if(top===-value)stack.pop();alive=false;}
      }
      if(alive)stack.push(value);
    }
    return stack.length?stack:"NONE";
  }, [[5,10,-5],[8,-8],[10,2,-5],[-2,-1,1,2],[4,-7,2,-2]],"1 ≤ n ≤ 8000. Nonzero integer magnitudes are at most 1000."),
  tested(["postfix-arithmetic","Postfix Arithmetic","MEDIUM","stacks implementation","Evaluate a valid postfix expression with +, −, *, and /, where division truncates toward zero.","Print the result.","Pop the right operand before the left operand."],
    "First line n, then n tokens separated by spaces.","1 ≤ n ≤ 4000. Operands and intermediate values fit signed 32-bit integers. Division by zero never occurs.",
    [["2","1","+","3","*"],["4","13","5","/","+"],["-7","3","/"],["4","5","-"],["10"]],a=>lines(a.length,a),a=>{
      const st:number[]=[];for(const t of a){
        if(["+","-","*","/"].includes(t)){const right=st.pop()!,left=st.pop()!;st.push(t==="+"?left+right:t==="-"?left-right:t==="*"?left*right:Math.trunc(left/right));}
        else st.push(Number(t));
      }return st[0];
    }),
  protocol(["minimum-stack-log","Minimum Stack Log","MEDIUM","stacks design","Implement a stack with a MIN query for its smallest element.","Print one line for each MIN, using EMPTY when the stack is empty.","Store the minimum through each position.",
    ],"PUSH x adds to the stack, POP removes its top if present, and MIN queries its minimum.",
    operations.map(ops=>ops.map(([c,x]):Op=>[c==="PEEK"?"MIN":c,x])),ops=>{
      const a:number[]=[],out:Line[]=[];
      for(const [cmd,v]of ops){if(cmd==="PUSH")a.push(v!);else if(cmd==="POP")a.pop();else out.push(a.length?Math.min(...a):"EMPTY");}
      return out.join("\n");
    }),
  protocol(["maximum-queue-log","Maximum Queue Log","MEDIUM","queues deque design","Implement a queue with a MAX query for its greatest element.","Print one line for each MAX, using EMPTY for an empty queue.","Keep a second deque of candidate maxima."],
    "PUSH x enqueues, POP discards the front if present, and MAX queries the greatest value.",
    operations.map(ops=>ops.map(([c,x]):Op=>[c==="PEEK"?"MAX":c,x])),ops=>{
      const a:number[]=[],out:Line[]=[];
      for(const [cmd,v]of ops){if(cmd==="PUSH")a.push(v!);else if(cmd==="POP")a.shift();else out.push(a.length?Math.max(...a):"EMPTY");}
      return out.join("\n");
    }),
  window(["first-negative-window","First Negative in Each Window","MEDIUM","arrays sliding-window deque","Find the first negative value in each length-k contiguous window.","Print the values, or 0 for a window without negatives.","Queue negative indices and expire those left of the window."],(a,k)=>sliding(a,k).map(win=>win.find(x=>x<0)??0),cases),
  window(["maximum-in-each-window","Maximum in Each Window","MEDIUM","arrays sliding-window deque","For every length-k contiguous window, find its maximum.","Print the maxima from left to right.","Use a deque that keeps indices in decreasing value order."],(a,k)=>sliding(a,k).map(win=>Math.max(...win)),cases),
  array(["optimal-rope-merges","Optimal Rope Merges","MEDIUM","heap greedy","Join all ropes by repeatedly merging two lengths. Each merge costs their sum and makes a rope of that length.","Print the minimum total cost.","A min-heap gives the cheapest two ropes at each step."],a=>{
    const pending=[...a];let cost=0;
    while(pending.length>1){pending.sort((x,y)=>y-x);const joined=pending.pop()!+pending.pop()!;cost+=joined;pending.push(joined);}return cost;
  },samples,"1 ≤ n ≤ 8000. Lengths are positive integers at most 1000."),
  window(["static-kth-largest","Static Kth Largest","MEDIUM","arrays heap quickselect","Find the kth largest array value, with duplicate occurrences counted.","Print the value.","Keep the largest k values in a min-heap or use partition selection."],(a,k)=>ascending(a).at(-k)!,cases),
  window(["top-frequency-values","Top Frequency Values","MEDIUM","hash-tables heap sorting","Return up to k distinct values ranked by descending frequency. Break frequency ties by smaller value.","Print the ranked values.","Aggregate frequencies before ordering the candidates."],(a,k)=>[...frequencies(a)].sort(([x,n],[y,m])=>m-n||x-y).slice(0,k).map(([x])=>x),cases),
  tested(["smallest-pair-sums","Smallest Pair Sums","MEDIUM","arrays heap","Form all pairs of positions with one from each sorted list. Return the k smallest pair sums, counting multiplicity.","Print k sums in ascending order.","Each first-array index defines a sorted row of pair sums."],
    "First line n m k. Next two lines are the sorted arrays.","1 ≤ n,m ≤ 1000. 1 ≤ k ≤ min(nm,5000). Values have magnitude at most 1000.",
    [[[1,7,11],[2,4,6],3],[[1,1,2],[1,2,3],4],[[9],[-8],1],[[0,2],[0],2],[[4,5],[1,3],4]] as Array<[number[],number[],number]>,
    ([a,b,k])=>lines([a.length,b.length,k],a,b),([a,b,k])=>ascending(a.flatMap(x=>b.map(y=>x+y))).slice(0,k)),
  tested(["processor-task-order","Processor Task Order","MEDIUM","heap sorting simulation","Tasks have arrival times and positive durations. Whenever the processor is free, it selects the shortest available task, breaking ties by smaller input index. It jumps to the next arrival if no task is available.","Print the zero-based task execution order.","Track arrivals separately from available tasks."],"First line n. Then n pairs arrival duration.",
    "1 ≤ n ≤ 3000. Arrival is in [0,10⁶]. Duration is in [1,1000].",
    [[[1,2],[2,4],[3,2],[4,1]],[[7,2],[7,2]],[[4,1]],[[9,8],[0,3],[2,1]],[[0,2],[0,1],[1,1]]],
    a=>lines(a.length,...a),a=>{
      const pending=new Set(range(a.length)),order:number[]=[];let clock=0;
      while(pending.size){
        const available=[...pending].filter(i=>a[i][0]<=clock).sort((x,y)=>a[x][1]-a[y][1]||x-y);
        if(!available.length){clock=Math.min(...[...pending].map(i=>a[i][0]));continue;}
        const i=available[0];pending.delete(i);order.push(i);clock+=a[i][1];
      }return order;
    }),
  tested(["exclusive-function-clock","Exclusive Function Clock","MEDIUM","stacks prefix-sums","Compute exclusive time for nested function calls on a single thread. Begin events occur at the start of their timestamp and end events at its end.","Print exclusive times for function IDs 0 through n−1.","Charge elapsed time to the frame on top before changing it."],
    "First line n q. Then q lines id B time or id E time.","1 ≤ n ≤ 500, 2 ≤ q ≤ 4000. Calls are properly nested, all calls end, timestamps are nonnegative and strictly increasing.",
    [[2,[[0,"B",0],[1,"B",2],[1,"E",5],[0,"E",6]]],[1,[[0,"B",0],[0,"E",2]]],[2,[[0,"B",1],[0,"E",2],[1,"B",5],[1,"E",8]]],
     [1,[[0,"B",0],[0,"B",2],[0,"E",3],[0,"E",5]]],[3,[[1,"B",0],[1,"E",1]]]] as Array<[number,Array<[number,string,number]>]>,
    ([n,log])=>lines([n,log.length],...log),([n,log])=>{
      const times=range(n).map(()=>0),stack:number[]=[];let previous=0;
      for(const [id,kind,t] of log){const active=stack.at(-1);
        if(kind==="B"){if(active!==undefined)times[active]+=t-previous;stack.push(id);previous=t;}
        else{times[stack.pop()!]+=t+1-previous;previous=t+1;}
      }return times;
    }),
  array(["queue-target-departures","Queue Target Departures","MEDIUM","queues simulation","The queue contains a permutation of 1 through n. Rotate its front to the back until the next desired value can be removed. Desired removals are 1 through n in order.","Print the number of rotations.","Account for positions already removed from the circular queue."],a=>{
    const q=[...a];let moves=0;
    for(let target=1;target<=a.length;target++){while(q[0]!==target){q.push(q.shift()!);moves++;}q.shift();}
    return moves;
  }, [[3,1,2],[1],[1,2,3,4],[4,3,2,1],[2,5,1,4,3]],"1 ≤ n ≤ 4000. The array is a permutation of 1 through n."),
  tested(["competing-print-jobs","Competing Print Jobs","MEDIUM","queues heap simulation","Inspect the front job. If a higher priority remains, move it to the back. Otherwise print it. Track the job originally at zero-based index k.","Print how many jobs finish through that job, including it.","Keep priority counts alongside queue order."],
    "First line n k. Second line n priorities.","1 ≤ n ≤ 4000. 0 ≤ k < n. Priorities are integers from 1 to 1000.",
    [[[1,1,9,1,1,1],0],[[2,1,3,2],2],[[5],0],[[1,1,1],2],[[9,8,7],1]] as Array<[number[],number]>,
    ([a,k])=>lines([a.length,k],a),([a,k])=>{
      const q=a.map((priority,i)=>({priority,i}));let printed=0;
      while(q.length){const head=q.shift()!;if(q.some(job=>job.priority>head.priority))q.push(head);else {printed++;if(head.i===k)return printed;}}
      return printed;
    }),
  window(["sliding-window-double-median","Sliding Window Double Median","HARD","arrays sliding-window heap","Compute each length-k window's median. When k is even, its median is the mean of the two middle values.","Print twice each median as an integer.","Maintain balanced heaps or an ordered frequency structure supporting deletions."],(a,k)=>sliding(a,k).map(win=>{
    const sorted=ascending(win),mid=Math.floor(k/2);
    return k%2?2*sorted[mid]:sorted[mid-1]+sorted[mid];
  }),cases),
  array(["sum-of-subarray-minimums","Sum of Subarray Minimums","HARD","arrays monotonic-stack","Sum the minimum values of all nonempty contiguous subarrays. Report the nonnegative residue modulo 1000000007.","Print the residue.","Count the number of subarrays assigned to each minimum by using strict comparison on one side."],a=>{
    let total=0;
    for(let l=0;l<a.length;l++){let low=Infinity;for(let r=l;r<a.length;r++){low=Math.min(low,a[r]);total=(total+low)%1000000007;}}
    return (total+1000000007)%1000000007;
  },sign),
  array(["trapped-bar-water","Trapped Water Between Bars","HARD","arrays monotonic-stack two-pointers","Bars have unit width. Compute how much rainwater is trapped between them.","Print the total volume.","For each position compare the highest bar to its left with the highest bar to its right."],a=>
    sum(a.map((x,i)=>Math.min(Math.max(...a.slice(0,i+1)),Math.max(...a.slice(i)))-x)),
    [[0,1,0,2,1,0,1,3,2,1,2,1],[4,2,0,3,2,5],[3],[0,1,2],[5,0,5]],"1 ≤ n ≤ 8000. Heights are from 0 to 1000."),
];
