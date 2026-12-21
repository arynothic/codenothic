import { ascending, lines, sum, tested, yes, type Line, type Task } from "./definition";

type Matrix = number[][];
type WithNumber = [number[], number];
const values = [[7,4,2,9,3,3],[-2,-1,9],[-5,-2,-1,-8],[4,4],[0,1,2,3,4]];
const simple = (task:Task, solve:(a:number[])=>Line, fixtures=values, limits="1 ≤ n ≤ 5000. |a[i]| ≤ 10⁶.") =>
  tested(task,"First line n. Second line n integers.",limits,fixtures,a=>lines(a.length,a),solve);
const parameter = (task:Task, solve:(a:number[],k:number)=>Line, fixtures:WithNumber[],limits:string) =>
  tested(task,"First line n k. Second line n integers.",limits,fixtures,([a,k])=>lines([a.length,k],a),([a,k])=>solve(a,k));
const numRows = (task:Task, names:string, solve:(a:Matrix)=>Line, fixtures:Matrix[], limits:string) =>
  tested(task,"First line n. Then n rows "+names+".",limits,fixtures,a=>lines(a.length,...a),solve);
const twoLists = (task:Task, solve:(a:number[],b:number[])=>Line, fixtures:Array<[number[],number[]]>, limits:string) =>
  tested(task,"First line n m. The next two lines are the arrays.",limits,fixtures,([a,b])=>lines([a.length,b.length],a,b),([a,b])=>solve(a,b));
const programs:Matrix[] = [[[1,4],[3,7],[8,9],[9,11]],[[1,2]],[[1,5],[2,4],[5,6]],[[0,2],[2,6],[6,10]],[[2,3],[2,3],[2,3]]];
const intervalBounds="1 ≤ n ≤ 4000. 0 ≤ start < end ≤ 10⁶.";
const workload:WithNumber[] = [[[3,2,2,4,1,4],3],[[1,2,3,4,5],2],[[9],1],[[4,4,4,4],4],[[8,1,1,1],2]];
function minFeasible(left:number,right:number,valid:(x:number)=>boolean) {
  while(left<right){const mid=left+Math.floor((right-left)/2);if(valid(mid))right=mid;else left=mid+1;}
  return left;
}
function daysNeeded(weights:number[],limit:number) {
  let groups=1,current=0;
  for(const weight of weights){if(current+weight>limit){groups++;current=0;}current+=weight;}
  return groups;
}
function byEnd(a:Matrix){return [...a].sort((x,y)=>x[1]-y[1]);}
function minimumCapacity(a:number[],groups:number){return minFeasible(Math.max(...a),sum(a),capacity=>daysNeeded(a,capacity)<=groups);}

export const order = [
  tested(["closest-sum-across-lists","Closest Sum Across Lists","MEDIUM","sorting two-pointers","Choose one value from each sorted list so their sum is as close as possible to k. Ties favor the smaller sum.","Print the chosen sum.","Start with the first value in one list and the last in the other."],
    "First line n m k. The next two lines contain the sorted arrays.","1 ≤ n,m ≤ 5000. Magnitudes of values and k are at most 1000.",
    [[[1,4,8],[3,7,9],11],[[-6,-4],[4,6],1],[[1],[1],-50],[[2,2],[2,2],4],[[1,5],[2,8],8]] as Array<[number[],number[],number]>,
    ([a,b,k])=>lines([a.length,b.length,k],a,b), ([a,b,k])=>a.flatMap(x=>b.map(y=>x+y)).sort((x,y)=>Math.abs(x-k)-Math.abs(y-k)||x-y)[0]),
  simple(["smallest-adjacent-gap","Smallest Adjacent Gap","EASY","sorting arrays","Find the smallest absolute difference between values at two different positions.","Print the minimum, or NONE for one value.","Sort and compare adjacent values."],a=>{
    const sorted=ascending(a);
    return sorted.length===1?"NONE":Math.min(...sorted.slice(1).map((x,i)=>x-sorted[i]));
  }, [...values,[5]]),
  parameter(["strictly-smaller-count","Strictly Smaller Count","EASY","binary-search arrays","Count values strictly smaller than k in a sorted array.","Print the count.","Locate the first position whose value is at least k."],
    (a,k)=>a.filter(x=>x<k).length, [[[1,3,3,7],3],[[0,0],0],[[-5,-2,1],0],[[9],12],[[1,4,7],-1]],
    "1 ≤ n ≤ 10000. Values are sorted and |a[i]|,|k| ≤ 1000."),
  parameter(["closest-sorted-value","Closest Sorted Value","EASY","binary-search arrays","Find the sorted-array value closest to k. If distances tie, choose the smaller value.","Print the chosen integer.","Compare the two neighbors around the insertion position."],
    (a,k)=>a.reduce((best,x)=>Math.abs(x-k)<Math.abs(best-k)?x:best),[[[1,5,9],7],[[3],100],[[-7,-5,-2],-4],[[1,1,3,3],1],[[0,10],-5]],"1 ≤ n ≤ 10000. Values are sorted and have magnitude at most 1000."),
  tested(["interval-coverage-queries","Interval Coverage Queries","MEDIUM","sorting binary-search intervals","For each query coordinate, count how many closed intervals contain it.","Print one count per query.","Subtract the number of ends strictly before the coordinate from the number of starts at or before it."],
    "First line n q. Then n lines start end. Last line q coordinates.","1 ≤ n,q ≤ 3000. Coordinate magnitudes are at most 1000. Each start ≤ end.",
    [[[[1,6],[3,7],[9,12]],[0,3,7,12]],[[[0,0]],[0,1]],[[[-2,2],[-1,3]],[2,3,-2]],[[[4,4],[4,4]],[4]],[[[1,2]],[1,2,3]]] as Array<[Matrix,number[]]>,
    ([a,q])=>lines([a.length,q.length],...a,q),([a,q])=>q.map(x=>a.filter(([l,r])=>l<=x&&x<=r).length).join("\n")),
  numRows(["schedule-conflict","Schedule Conflict","EASY","intervals sorting","Determine whether two half-open intervals overlap. Touching endpoints are allowed.","Print YES if there is any conflict, or NO.","Sort by start time and compare neighbors."],"start end",a=>{
    const ordered=[...a].sort((x,y)=>x[0]-y[0]);
    return yes(ordered.some(([l],i)=>i>0&&l<ordered[i-1][1]));
  },programs,intervalBounds),
  parameter(["find-in-rotated-array","Find in a Rotated Array","MEDIUM","binary-search arrays","A strictly increasing array was cyclically rotated. Find the target k.","Print its zero-based index, or −1.","A binary-search midpoint leaves at least one sorted half."],(a,k)=>a.indexOf(k),
    [[[4,5,6,0,1,2],1],[[1,2,3],2],[[2,1],2],[[8],6],[[0],0]],"1 ≤ n ≤ 8000. Distinct values have magnitude at most 1000."),
  simple(["minimum-in-rotated-array","Minimum in a Rotated Array","MEDIUM","binary-search arrays","A nondecreasing array was cyclically rotated, and duplicates are allowed. Find its minimum.","Print the minimum value.","Compare midpoint with the right endpoint and shrink when equal."],a=>Math.min(...a),
    [[2,2,2,0,1,2],[10,1,10,10,10],[1],[1,1,1],[4,5,6,7,0,1,2]]),
  tested(["integer-square-root","Integer Square Root","MEDIUM","binary-search mathematics","For a nonnegative integer n, find the greatest integer x with x² ≤ n.","Print x.","Use integer arithmetic in the binary-search predicate."],"One integer n.","0 ≤ n ≤ 10¹⁸.",
    [17n,0n,1n,999999999999999999n,1000000000000000000n,15n],String,n=>{
      let l=0n,r=1000000001n;while(r-l>1n){const m=(l+r)/2n;if(m*m<=n)l=m;else r=m;}
      return l;
    }),
  parameter(["shipping-capacity","Shipping Capacity","MEDIUM","binary-search greedy","Ship packages in input order in at most k days. Each day's load is a contiguous group. Find the smallest daily weight capacity.","Print the capacity.","Greedily pack each day to test a proposed capacity."],minimumCapacity,workload,"1 ≤ k ≤ n ≤ 5000. Weights are integers from 1 to 10⁶."),
  parameter(["minimum-processing-rate","Minimum Processing Rate","MEDIUM","binary-search greedy","At rate r, a worker needs ceil(size/r) hours for each pile. Hours cannot be shared between piles. Find the smallest integer rate that finishes all piles in k hours.","Print r.","Test the sum of the rounded time requirements for a rate."],
    (a,k)=>minFeasible(1,Math.max(...a),r=>sum(a.map(size=>Math.ceil(size/r)))<=k),
    [[[3,6,7,11],8],[[30,11,23,4,20],5],[[30,11,23,4,20],6],[[1],1],[[12,12],3]],"1 ≤ n ≤ 5000. 1 ≤ sizes ≤ 10⁶. n ≤ k ≤ 10⁹."),
  simple(["mountain-peak-index","Mountain Peak Index","MEDIUM","binary-search arrays","Find the peak of a strictly increasing then strictly decreasing array. The peak is internal.","Print its zero-based index.","Follow the slope between the midpoint and its next neighbor."],a=>a.indexOf(Math.max(...a)),
    [[0,2,1],[0,10,9,8],[1,2,3,5,4],[3,10,1],[0,1,2,3,2,1]],"3 ≤ n ≤ 8000. Magnitudes at most 1000. The array is a strict mountain."),
  numRows(["compatible-appointments","Compatible Appointments","MEDIUM","intervals greedy","Choose the maximum number of nonoverlapping half-open appointments.","Print the number chosen.","Pick the earliest finishing appointment that fits."],"start end",a=>{
    let end=-1,total=0;
    for(const [l,r] of byEnd(a)){if(l>=end){end=r;total++;}}return total;
  },programs,intervalBounds),
  numRows(["closed-interval-stabbing","Closed Interval Stabbing","MEDIUM","intervals greedy","Choose the fewest integer points such that each closed interval contains a chosen point.","Print the minimum number of points.","Place a point at the earliest remaining right endpoint."],"start end",a=>{
    let last=-1,total=0;
    for(const [l,r] of byEnd(a)){if(l>last){last=r;total++;}}return total;
  },[...programs,[[4,4],[4,9]]],"1 ≤ n ≤ 4000. 0 ≤ start ≤ end ≤ 10⁶."),
  parameter(["balanced-rescue-boats","Balanced Rescue Boats","MEDIUM","sorting two-pointers greedy","Each boat can carry at most two people and total weight at most k. Find the fewest boats needed.","Print the minimum number of boats.","Try pairing the lightest remaining person with the heaviest."],(a,k)=>{
    const arr=ascending(a);let l=0,r=arr.length-1,total=0;
    while(l<=r){if(arr[l]+arr[r]<=k)l++;r--;total++;}return total;
  }, [[[3,2,2,1],3],[[3,5,3,4],5],[[1,2],3],[[2,2,2],4],[[1],1]],"1 ≤ n ≤ 5000. 1 ≤ weights ≤ k ≤ 10⁶."),
  twoLists(["match-tasks-to-workers","Match Tasks to Workers","MEDIUM","sorting two-pointers greedy","Each worker completes at most one task whose requirement is at most the worker's capacity.","Print the maximum number of completed tasks.","Sort both lists and assign the smallest feasible worker to each task."],(a,b)=>{
    const tasks=ascending(a);let index=0;
    for(const worker of ascending(b)){if(index<tasks.length&&tasks[index]<=worker)index++;}
    return index;
  },[[[2,4,7],[3,6,2]],[[9],[1]],[[1,1,1],[1,1]],[[5],[9,2]],[[3,5],[3,4]]],"1 ≤ n,m ≤ 5000. Capacities and requirements are positive integers ≤ 1000."),
  twoLists(["fuel-route-start","Fuel Route Start","MEDIUM","arrays greedy","At station i collect fuel A[i], then spend B[i] to reach the next station cyclically. Start with an empty tank and find the smallest feasible starting index.","Print the zero-based index or −1.","A failed start eliminates all candidates up through the point where its tank became negative."],(a,b)=>a.findIndex((_,s)=>{
    let left=0;
    return a.every((__,i)=>(left+=a[(s+i)%a.length]-b[(s+i)%a.length])>=0);
  }),[[[1,2,3,4,5],[3,4,5,1,2]],[[2,3,4],[3,4,3]],[[4],[4]],[[3,1,1],[2,1,2]],[[0,2],[1,1]]],"n = m. 1 ≤ n ≤ 5000. Fuel and cost are nonnegative integers ≤ 1000."),
  parameter(["separated-build-sites","Separated Build Sites","MEDIUM","binary-search greedy","Choose k distinct sites on a line to maximize the minimum distance between consecutive chosen sites.","Print the maximum minimum distance.","Binary search a spacing and greedily choose the leftmost available sites."],(a,k)=>{
    const arr=ascending(a);
    const valid=(spacing:number)=>{let count=1,last=arr[0];for(const x of arr.slice(1))if(x-last>=spacing){count++;last=x;}return count>=k;};
    return minFeasible(0,arr.at(-1)!-arr[0]+1,d=>!valid(d))-1;
  }, [[[1,2,4,8,9],3],[[1,2],2],[[0,10,20],2],[[2,4,6,8],4],[[5,-5,1],2]],"2 ≤ k ≤ n ≤ 5000. Coordinates are distinct and |x| ≤ 10⁶."),
  numRows(["finish-before-deadline","Finish Before Deadline","MEDIUM","sorting greedy heap","A single machine starts at time zero. Each job has duration d and deadline t. A completed job must finish by its deadline.","Print the largest number of jobs that can be completed.","Consider jobs by deadline and drop the longest scheduled job when necessary."],"d t",a=>{
    let elapsed=0; const chosen:number[]=[];
    for(const [d,t] of byEnd(a)){chosen.push(d);elapsed+=d;if(elapsed>t){chosen.sort((x,y)=>x-y);elapsed-=chosen.pop()!;}}
    return chosen.length;
  }, [[[100,200],[200,1300],[1000,1250],[2000,3200]],[[3,2]],[[3,3],[2,4],[2,5]],[[1,1],[1,1],[1,2]],[[2,4],[3,8],[5,10]]],
  "1 ≤ n ≤ 4000. 1 ≤ d,t ≤ 10⁶."),
  numRows(["unit-job-rewards","Unit Job Rewards","MEDIUM","greedy heap sorting","Each job takes one time unit, has a positive reward, and must finish by its deadline. Find the maximum total reward.","Print the reward.","Process deadlines in order and discard the smallest reward whenever there are too many chosen jobs."],"deadline reward",a=>{
    const chosen:number[]=[];
    for(const [deadline,reward] of [...a].sort((x,y)=>x[0]-y[0])){chosen.push(reward);if(chosen.length>deadline){chosen.sort((x,y)=>y-x);chosen.pop();}}
    return sum(chosen);
  }, [[[2,100],[1,19],[2,27],[1,25],[3,15]],[[1,5]],[[1,2],[1,9],[1,4]],[[2,7],[2,8],[3,3]],[[5,6],[5,7]]],
  "1 ≤ n ≤ 4000. Deadline and reward are positive integers ≤ 10⁶."),
  parameter(["minimax-disjoint-pairs","Minimax Disjoint Pairs","MEDIUM","binary-search sorting greedy","Choose k disjoint pairs of array positions to minimize the largest absolute difference in a pair.","Print that minimum maximum. If k=0, print 0.","After sorting, greedily pair neighboring values with difference at most the trial threshold."],(a,k)=>{
    const arr=ascending(a);
    return minFeasible(0,arr.at(-1)!-arr[0],limit=>{
      let count=0;
      for(let i=1;i<arr.length;i++)if(arr[i]-arr[i-1]<=limit){count++;i++;}
      return count>=k;
    });
  }, [[[10,1,2,7,1,3],2],[[4,2,1,2],1],[[5],0],[[4,4,4,4],2],[[1,3,100,101],2]],"1 ≤ n ≤ 5000. 0 ≤ 2k ≤ n. |a[i]| ≤ 10⁶."),
  simple(["triangle-triplets","Triangle Triplets","MEDIUM","sorting two-pointers","Count triples of positions whose positive values can be side lengths of a nondegenerate triangle.","Print the count.","Sort the sides and check that the two shorter sides sum to more than the largest."],a=>{
    const sorted=ascending(a);let count=0;
    for(let i=2;i<sorted.length;i++){let l=0,r=i-1;while(l<r){if(sorted[l]+sorted[r]>sorted[i]){count+=r-l;r--;}else l++;}}
    return count;
  }, [[2,2,3,4],[4,2,3,4],[1,2,3],[3],[3,3,3,3]],"1 ≤ n ≤ 3000. Positive sides are at most 1000."),
  wordDigits(),
  tested(["intersect-booking-lists","Intersect Booking Lists","MEDIUM","intervals two-pointers","Two lists of half-open intervals are sorted and internally disjoint. Find the nonempty intersections.","Print one start/end pair per line in increasing order, or NONE.",
    "Compare two intervals at a time and advance the one ending first."],
    "First line n m. Then n interval pairs in the first list, followed by m interval pairs in the second.",
    "1 ≤ n,m ≤ 2000. 0 ≤ start < end ≤ 10⁶. Each list is sorted and internally disjoint.",
    [[[[0,2],[5,10]],[[1,5],[8,12]]],[[[0,1]],[[1,2]]],[[[1,10]],[[2,3],[5,6]]],[[[1,2]],[[1,2]]],[[[1,3],[3,4]],[[2,4]]]] as Array<[Matrix,Matrix]>,
    ([a,b])=>lines([a.length,b.length],...a,...b),([a,b])=>{
      const result:number[][]=[];
      for(const [l,r] of a)for(const [x,y] of b)if(Math.max(l,x)<Math.min(r,y))result.push([Math.max(l,x),Math.min(r,y)]);
      return result.length?lines(...result):"NONE";
    }),
  tested(["insert-booking","Insert Booking","MEDIUM","intervals sorting","Insert a new closed interval into an interval list. Merge all pairs that intersect, including at a shared endpoint.","Print the final intervals in start order, one pair per line.","Sort by left endpoint and extend the last active interval."],
    "First line n l r, with the new interval l r. Then n existing intervals.", "1 ≤ n ≤ 4000. 0 ≤ endpoints ≤ 10⁶. Left endpoints are at most right endpoints.",
    [[[[1,3],[6,9]],2,5],[[[1,2]],4,5],[[[1,4],[4,6]],3,4],[[[0,0]],0,0],[[[5,7],[1,3]],0,9]] as Array<[Matrix,number,number]>,
    ([a,l,r])=>lines([a.length,l,r],...a),([a,l,r])=>{
      const result:number[][]=[];
      for(const [x,y] of [...a,[l,r]].sort((b,c)=>b[0]-c[0])){const last=result.at(-1);if(last&&x<=last[1])last[1]=Math.max(last[1],y);else result.push([x,y]);}
      return lines(...result);
    }),
  twoLists(["middle-of-two-sorted-lists","Middle of Two Sorted Lists","HARD","binary-search arrays","Find the median of the combined sorted lists. For even total length, use the arithmetic mean of the two middle elements.","Print twice the median as an integer.","Binary search the smaller list for a partition with balanced left and right halves."],(a,b)=>{
    const sorted=ascending([...a,...b]);const mid=Math.floor(sorted.length/2);
    return sorted.length%2?2*sorted[mid]:sorted[mid-1]+sorted[mid];
  },[[[1,3],[2]],[[1,2],[3,4]],[[],[-8]],[[-3,-2],[-2,-1]],[[0,0],[0,0]]],
  "0 ≤ n,m ≤ 5000 and n+m ≥ 1. Both arrays are sorted. Values are between −1000 and 1000."),
  numRows(["weighted-appointment-selection","Weighted Appointment Selection","HARD","intervals binary-search dynamic-programming","Each half-open appointment pays a reward. Choose nonoverlapping appointments of maximum total reward.","Print the maximum reward.","Sort by finish time and combine each reward with the best compatible prefix."],"start end reward",a=>{
    const jobs=byEnd(a), dp=[0];
    jobs.forEach(([l,,reward],i)=>{let previous=i;while(previous>0&&jobs[previous-1][1]>l)previous--;dp.push(Math.max(dp[i],reward+dp[previous]));});
    return dp.at(-1)!;
  }, [[[1,3,50],[2,4,10],[3,5,40],[3,6,70]],[[0,1,5]],[[1,4,6],[2,3,9],[4,5,2]],[[0,2,3],[2,4,4]],[[1,2,3],[1,2,9]]],
  "1 ≤ n ≤ 3000. 0 ≤ start < end ≤ 10⁶. 1 ≤ reward ≤ 1000."),
  tested(["smallest-multilist-range","Smallest Multilist Range","HARD","sorting heap two-pointers","Find the narrowest closed interval containing at least one value from every sorted list. Break ties by smaller left endpoint.","Print the two endpoints.","Track one item per list and advance the list supplying the minimum."],
    "First line k. Then k rows, each consisting of a length followed by that list's sorted values.","1 ≤ k ≤ 1000. Each list is nonempty. Total length ≤ 5000. Values have magnitude at most 1000.",
    [[[4,10,15,24,26],[0,9,12,20],[5,18,22,30]],[[1,5],[2,5]],[[1]],[[1],[8],[-2]],[[1,2],[2,3],[2,4]]],
    a=>lines(a.length,...a.map(list=>[list.length,...list])),a=>{
      const all=ascending(a.flat());let best=[all[0],all.at(-1)!];
      for(const l of all)for(const r of all)if(r>=l&&r-l<best[1]-best[0]&&a.every(list=>list.some(x=>l<=x&&x<=r)))best=[l,r];
      return best;
    }),
];

function wordDigits() {
  return tested(["rearrange-decimal-digits","Rearrange Decimal Digits","MEDIUM","sorting greedy strings","Rearrange the digits into the smallest integer with no leading zero. All-zero input represents zero.","Print its decimal representation.","Put the smallest nonzero digit first, then the remaining digits in sorted order."],
    "One string of decimal digits.","1 ≤ length ≤ 16000.",["906021","0000","1020","9876","5","1110"],s=>s,s=>{
      const digits=[...s].sort();
      const start=digits.findIndex(c=>c!=="0");
      return start<0?"0":digits.splice(start,1)[0]+digits.join("");
    });
}
