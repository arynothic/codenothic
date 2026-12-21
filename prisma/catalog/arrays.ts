import { ascending, frequencies, lines, range, sum, tested, type Line, type Task } from "./definition";

const signed = [[3,-1,3,0,2,-4,3], [4,4,4], [-7], [0,0,1,0,-1], [-6,-4,-9,-2], [7,3,8,2,9,1]];
const positive = [[1,8,6,2,5,4,8,3,7], [2,2], [1,2,3,4,5], [7,1,1,7], [5,4,3,2,1]];
const bits = [[0,1,1,0,1,1,1,0], [1,1,1], [0], [1,0,1,0,1], [0,0,0,0]];
const intBounds = "1 ≤ n ≤ 8000. Each value is an integer from −1000 to 1000.";
const vector = (a: readonly number[]) => lines(a.length, a);
const array = (task: Task, solve: (a: number[]) => Line, fixtures = signed, bounds = intBounds) =>
  tested(task, "First line n. Second line n integers.", bounds, fixtures, vector, solve);
type Parameter = [number[], number];
const parameter = (task: Task, solve: (a: number[], k: number) => Line, fixtures: Parameter[], bounds: string) =>
  tested(task, "First line n k. Second line n integers.", bounds, fixtures, ([a, k]) => lines([a.length, k], a), ([a, k]) => solve(a, k));
type Pair = [number[], number[]];
const pair = (task: Task, solve: (a: number[], b: number[]) => Line, fixtures: Pair[]) =>
  tested(task, "First line n m. Second and third lines contain the respective arrays.",
    "1 ≤ n,m ≤ 5000. Integers are between −1000 and 1000.", fixtures,
    ([a,b]) => lines([a.length,b.length], a, b), ([a,b]) => solve(a,b));

const sortedPairs: Pair[] = [
  [[-2,1,1,4],[1,1,2,4,4]], [[1],[2]], [[-1,0,3],[-1,0,3]],
  [[1,1,1],[1,1]], [[1,2],[7,9]],
];
const signedTargets: Parameter[] = [[signed[0],3],[[-1,2,-1,2],2],[[0,0,0],0],[[1,2,1,2],3],[[-8],-8]];
const subarraySums = (a: number[]) => {
  const sums: number[] = [];
  for (let l = 0; l < a.length; l++) {
    let value = 0;
    for (let r = l; r < a.length; r++) { value += a[r]; sums.push(value); }
  }
  return sums;
};
const maxRun = (a: number[]) => {
  let best = 0, run = 0;
  for (const value of a) { run = value === 1 ? run + 1 : 0; best = Math.max(best, run); }
  return best;
};

export const arrays = [
  array(["running-totals","Running Totals","EASY","arrays prefix-sums","For each position, find the sum of the array through that position.","Print n prefix totals.","Keep one cumulative total."], a => {
    let total = 0;
    return a.map(value => total += value);
  }),
  array(["pivot-positions","Pivot Positions","EASY","arrays prefix-sums","A position is a pivot when the sum strictly before it equals the sum strictly after it.","Print all zero-based pivots in order, or NONE.","Subtract the current value and the running left sum from the total."], a => {
    let left = 0;
    const total = sum(a);
    return a.flatMap((value, index) => {
      const match = left === total - left - value;
      left += value;
      return match ? [index] : [];
    }).join(" ") || "NONE";
  }),
  array(["one-stock-trade","One Stock Trade","EASY","arrays greedy","Prices arrive in time order. Buy once and sell on a later day, or skip trading.","Print the largest attainable profit.","Track the minimum earlier price."], a => {
    let low = a[0], best = 0;
    for (const p of a) { best = Math.max(best, p - low); low = Math.min(low, p); }
    return best;
  }, positive, "1 ≤ n ≤ 8000. Prices are integers from 1 to 1000."),
  array(["maximum-width-ramp","Maximum Width Ramp","MEDIUM","arrays monotonic-stack","Find the largest j−i with i < j and a[i] ≤ a[j].","Print the width, or 0 if no pair qualifies.","Store decreasing prefix minima, then scan right endpoints backward."], a => {
    let width = 0;
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) {
      if (a[i] <= a[j]) width = Math.max(width, j - i);
    }
    return width;
  }),
  array(["strict-majority","Strict Majority","EASY","arrays hash-tables","A majority occurs strictly more than half the time. Decide whether one exists.","Print the majority value, or NONE.","Count occurrences or verify a voting candidate."], a =>
    [...frequencies(a)].find(([,count]) => count * 2 > a.length)?.[0] ?? "NONE"),
  parameter(["points-from-array-ends","Points From Array Ends","MEDIUM","arrays sliding-window prefix-sums","Take exactly k values, one at a time from either end of the array, to maximize the sum taken.","Print the maximum sum.","The values left behind form one contiguous window of length n−k."], (a,k) => {
    let best = -Infinity;
    for (let l = 0; l <= k; l++) {
      const takeRight = k - l;
      best = Math.max(best, sum(a.slice(0,l)) + sum(a.slice(a.length - takeRight)));
    }
    return best;
  }, [[[1,2,3,4,5,6,1],3], [[2,2,2],2], [[-4,-2,-9],2], [[0],0], [[9,1,2],3]], intBounds + " 0 ≤ k ≤ n."),
  array(["second-distinct-maximum","Second Distinct Maximum","EASY","arrays","Find the second largest distinct value.","Print it, or NONE if all values are equal.","Track the two greatest different values."], a => ascending([...new Set(a)]).at(-2) ?? "NONE"),
  array(["stable-zero-move","Stable Zero Move","EASY","arrays two-pointers","Move all zeroes to the end while retaining the order of nonzero values.","Print the resulting array.","Use a write position for nonzero values."], a =>
    [...a.filter(value => value !== 0), ...a.filter(value => value === 0)]),
  pair(["multiset-common-values","Multiset Common Values","EASY","arrays hash-tables sorting","Keep each integer as many times as it appears in both arrays.","Print the common values in ascending order, or NONE.","For each value use the smaller frequency."], (a,b) => {
    const remaining = frequencies(b);
    const common = ascending(a).filter(value => {
      const count = remaining.get(value) ?? 0;
      if (!count) return false;
      remaining.set(value, count - 1);
      return true;
    });
    return common.length ? common : "NONE";
  }, sortedPairs),
  array(["product-except-position","Product Except Position","MEDIUM","arrays prefix-sums","At each position multiply every other value. Use modulus 1000000007, with results in the nonnegative residue range.","Print n residues.","Combine prefix and suffix products without division."], a => {
    const mod = 1_000_000_007n;
    const output = a.map(() => 1n);
    let product = 1n;
    for (let i = 0; i < a.length; i++) { output[i] = product; product = (product * BigInt(a[i])) % mod; }
    product = 1n;
    for (let i = a.length - 1; i >= 0; i--) {
      output[i] = ((output[i] * product) % mod + mod) % mod;
      product = (product * BigInt(a[i])) % mod;
    }
    return output;
  }, [...signed, range(4000).map(i => i % 5 - 2)]),
  array(["circular-max-sum","Circular Maximum Sum","MEDIUM","arrays dynamic-programming","Find the maximum sum of a nonempty contiguous segment in a circular array. A segment may use each position at most once.","Print its sum.","A segment crossing the boundary excludes a minimum-sum middle segment."], a =>
    Math.max(...range(a.length).map(start => {
      let running = 0, best = -Infinity;
      for (let len = 0; len < a.length; len++) { running += a[(start + len) % a.length]; best = Math.max(best, running); }
      return best;
    }))),
  parameter(["target-subarray-count","Target Subarray Count","MEDIUM","arrays prefix-sums hash-tables","Count nonempty contiguous segments summing to k.","Print the count.","Count earlier prefix sums that differ from the current prefix by k."],
    (a,k) => {
      const seen = new Map([[0,1]]);
      let prefix = 0, total = 0;
      for (const value of a) { prefix += value; total += seen.get(prefix - k) ?? 0; seen.set(prefix, (seen.get(prefix) ?? 0) + 1); }
      return total;
    }, [...signedTargets, [Array.from({length:5000}, () => 0),0]], intBounds + " −10⁷ ≤ k ≤ 10⁷."),
  parameter(["divisible-subarray-count","Divisible Subarray Count","MEDIUM","arrays prefix-sums mathematics","Count nonempty contiguous segments whose sum is divisible by k.","Print the count.","Equal normalized prefix remainders form valid pairs."],
    (a,k) => subarraySums(a).filter(value => value % k === 0).length,
    [[signed[0],3],[[-2,2,3],2],[[0,0],1],[[1,1,1],5],[[8,-7,2],7]], intBounds + " 1 ≤ k ≤ 10000."),
  array(["balanced-binary-segment","Balanced Binary Segment","MEDIUM","arrays prefix-sums hash-tables","Find the longest contiguous segment containing equally many zeroes and ones.","Print its length, or 0.","Treat zero as −1 and look for repeated prefix sums."], a => {
    const first = new Map([[0,-1]]);
    let balance = 0, best = 0;
    a.forEach((value, index) => {
      balance += value === 1 ? 1 : -1;
      const previous = first.get(balance);
      if (previous === undefined) first.set(balance, index);
      else best = Math.max(best, index - previous);
    });
    return best;
  }, bits, "1 ≤ n ≤ 8000. Every value is 0 or 1."),
  array(["consecutive-integer-chain","Consecutive Integer Chain","MEDIUM","arrays hash-tables","Find the longest sequence of consecutive integer values that all occur in the array. Position does not matter.","Print its length.","Start a chain only at a value whose predecessor is absent."], a => {
    const values = new Set(a);
    let best = 0;
    for (const value of values) {
      if (values.has(value - 1)) continue;
      let stop = value + 1;
      while (values.has(stop)) stop++;
      best = Math.max(best, stop - value);
    }
    return best;
  }),
  parameter(["three-index-target","Three Index Target","MEDIUM","arrays sorting two-pointers","Count triples of distinct indices i < j < l whose values sum to k.","Print the count. Equal values at different indices are distinct choices.","Sort, fix one index, and count equal-value runs with two pointers."], (a,k) => {
    let total = 0;
    for (let i=0;i<a.length;i++) for (let j=i+1;j<a.length;j++) for (let l=j+1;l<a.length;l++) if (a[i]+a[j]+a[l]===k) total++;
    return total;
  }, [[[1,2,1,2,2],5],[[0,0,0,0],0],[[-5,1,2,6],3],[[1,1,1],8],[[3,3,3],9]], "3 ≤ n ≤ 2500. Values and k have absolute value at most 1000."),
  parameter(["nearest-triplet-sum","Nearest Triplet Sum","MEDIUM","arrays sorting two-pointers","Pick three distinct positions whose sum is closest to k. Break distance ties in favor of the smaller sum.","Print the chosen sum.","Sort first and move the two unfixed positions toward the target."], (a,k) => {
    let best = Infinity;
    for (let i=0;i<a.length;i++) for(let j=i+1;j<a.length;j++) for(let l=j+1;l<a.length;l++) {
      const s = a[i] + a[j] + a[l];
      if (Math.abs(s-k) < Math.abs(best-k) || (Math.abs(s-k) === Math.abs(best-k) && s < best)) best = s;
    }
    return best;
  }, [[[-1,2,1,-4],1],[[0,0,0],1],[[0,1,2,4],4],[[1,1,1,-1],2],[[-9,-3,-2,-1],0]], "3 ≤ n ≤ 2500. Values and k have absolute value at most 1000."),
  array(["widest-water-container","Widest Water Container","MEDIUM","arrays two-pointers greedy","Choose two vertical bars. The contained area is their horizontal distance times the smaller height.","Print the largest area.","Move the pointer on the shorter bar inward."], a => {
    let best = 0;
    for (let i=0;i<a.length;i++) for(let j=i+1;j<a.length;j++) best=Math.max(best,(j-i)*Math.min(a[i],a[j]));
    return best;
  }, positive, "2 ≤ n ≤ 8000. Heights are integers from 0 to 1000."),
  tested(["batched-range-increments","Batched Range Increments","MEDIUM","arrays prefix-sums","An n-element array starts at zero. Each operation adds d to every index in the inclusive one-based range [l,r].","Print the final values.","Record where each increment starts and stops in a difference array."],
    "First line n q, then q lines l r d.", "1 ≤ n,q ≤ 4000. 1 ≤ l ≤ r ≤ n. |d| ≤ 1000.",
    [[5,[[1,4,3],[2,5,-1]]],[1,[[1,1,-7]]],[4,[[1,4,2],[4,4,3]]],[3,[[2,2,5],[2,2,-5]]],[6,[[6,6,1]]]] as Array<[number,number[][]]>,
    ([n,ops]) => lines([n,ops.length],...ops), ([n,ops]) => range(n).map(i => ops.reduce((v,[l,r,d]) => v + (l <= i+1 && i+1 <= r ? d : 0),0))),
  parameter(["absolute-difference-pairs","Absolute Difference Pairs","MEDIUM","arrays hash-tables","Count pairs i < j with absolute value difference k.","Print their count.","Handle k=0 separately to avoid counting each pair twice."],
    (a,k) => a.reduce((total,value,i) => total + a.slice(i+1).filter(other => Math.abs(value-other) === k).length,0),
    [[signed[0],3],[[1,1,1],0],[[1,2,3,4],1],[[5,5,8,8],3],[[-8],0]], intBounds + " 0 ≤ k ≤ 2000."),
  array(["ones-after-one-delete","Ones After One Delete","MEDIUM","arrays sliding-window","Delete exactly one element. Find the longest contiguous run of ones obtainable afterward.","Print the maximal length.","Keep at most one zero in the window and subtract the mandatory deletion."],
    a => Math.max(...a.map((_,i) => maxRun(a.filter((__,j)=> i!==j)))), bits, "1 ≤ n ≤ 8000. Values are 0 or 1."),
  array(["max-product-segment","Maximum Product Segment","MEDIUM","arrays dynamic-programming","Find the largest product of any nonempty contiguous segment.","Print its product.","Track both the smallest and the largest product ending at each position."], a => {
    let result = -Infinity;
    for (let i=0;i<a.length;i++) {
      let product = 1;
      for (let j=i;j<a.length;j++) { product *= a[j]; result = Math.max(result, product); }
    }
    return result;
  }, [[2,3,-2,4],[-2,0,-1],[-2,3,-2],[-3],[-3,-2,0,-3,-1]], "1 ≤ n ≤ 32. −3 ≤ a[i] ≤ 3."),
  array(["minimal-sort-window","Minimal Sort Window","MEDIUM","arrays sorting","Find the smallest contiguous window that can be sorted to make the whole array sorted.","Print the length, or 0 if already sorted.","Compare the original order with a sorted copy, or track extreme misplaced values."], a => {
    const sorted = ascending(a);
    const misplaced = a.flatMap((value,i) => value !== sorted[i] ? [i] : []);
    return misplaced.length ? misplaced.at(-1)! - misplaced[0] + 1 : 0;
  }),
  parameter(["unique-window-sums","Unique Window Sums","MEDIUM","arrays sliding-window hash-tables","Among all length-k windows of distinct values, find the maximum sum.","Print the sum, or NONE if no window qualifies.","Maintain window frequencies and sum together."], (a,k) => {
    const sums = range(a.length-k+1).map(i=>a.slice(i,i+k)).filter(win=>new Set(win).size===k).map(sum);
    return sums.length ? Math.max(...sums) : "NONE";
  }, [[[1,5,4,2,9,9,9],3],[[4,4,4],2],[[-7,-3,-6],2],[[0],1],[[1,2,3],3]], intBounds + " 1 ≤ k ≤ n."),
  parameter(["longest-budget-window","Longest Budget Window","MEDIUM","arrays sliding-window","Find the longest contiguous segment with sum at most k. Values are nonnegative.","Print its length, or 0.","Move the left boundary until the current sum fits the budget."], (a,k) => {
    let l=0, total=0, result=0;
    a.forEach((value,r) => {
      total += value;
      while (total>k) total -= a[l++];
      result=Math.max(result,r-l+1);
    });
    return result;
  }, [[[1,2,1,0,4],4],[[1,2,3],0],[[0,0,0],0],[[8],8],[[5,3,1],3]], "1 ≤ n ≤ 8000. 0 ≤ a[i] ≤ 1000. 0 ≤ k ≤ 10⁷."),
  parameter(["pairs-with-bounded-sum","Pairs With Bounded Sum","MEDIUM","arrays sorting two-pointers","Count pairs of indices i < j whose values sum to at most k.","Print the count.","Once a sorted pair fits, all smaller right endpoints also fit that left endpoint."], (a,k) => {
    const ordered=ascending(a);
    let total=0,l=0,r=a.length-1;
    while(l<r) { if(ordered[l]+ordered[r]<=k) { total+=r-l; l++; } else r--; }
    return total;
  }, signedTargets, intBounds + " −2000 ≤ k ≤ 2000."),
  array(["right-side-leaders","Right-Side Leaders","MEDIUM","arrays stacks","A value is a leader if it is strictly greater than every value after it. The last value is a leader.","Print leaders in original order.","Scan from the end and keep the greatest value seen so far."], a => {
    let maximum = -Infinity;
    const leaders: number[] = [];
    for (let index = a.length - 1; index >= 0; index--) {
      if (a[index] <= maximum) continue;
      maximum = a[index];
      leaders.push(maximum);
    }
    return leaders.reverse();
  }),
  parameter(["shortest-signed-target","Shortest Signed Target","HARD","arrays prefix-sums deque","Find the shortest nonempty contiguous segment with sum at least k. The array can contain negative values.","Print its length, or −1.","Hold candidate prefix indices in a monotone deque."], (a,k) => {
    let best=Infinity;
    for(let l=0;l<a.length;l++){let current=0;for(let r=l;r<a.length;r++){current+=a[r];if(current>=k)best=Math.min(best,r-l+1);}}
    return Number.isFinite(best)?best:-1;
  }, [[[2,-1,2],3],[[1,2],4],[[84,-37,32,40,7],167],[[5],5],[[1,-9,4,4],7]], intBounds + " 1 ≤ k ≤ 10⁷."),
  parameter(["exact-distinct-segments","Exactly K Distinct Segments","HARD","arrays sliding-window hash-tables","Count nonempty contiguous segments containing exactly k distinct values.","Print the count.","Subtract the count for at most k−1 distinct values from at most k."], (a,k) => {
    let total=0;
    for(let l=0;l<a.length;l++){const found=new Set<number>();for(let r=l;r<a.length;r++){found.add(a[r]);if(found.size>k)break;if(found.size===k)total++;}}
    return total;
  }, [[[1,2,1,2,3],2],[[1,1,1],1],[[1,2,3],4],[[0],1],[[0,1,0,2],3]], intBounds + " 1 ≤ k ≤ 8000."),
  tested(["count-sums-in-range","Count Sums in Range","HARD","arrays prefix-sums divide-and-conquer","Count nonempty contiguous segments whose sum lies between low and high inclusive.","Print the number of segments.","During a prefix-sum merge, find the eligible right prefixes with two boundaries."],
    "First line n low high. Second line n integers.", intBounds + " −10⁷ ≤ low ≤ high ≤ 10⁷.",
    [[[-2,5,-1],-2,2],[[0,0,0],0,0],[[1,2,3],7,9],[[3,-3],-3,3],[[4,-1,2],1,4]] as Array<[number[],number,number]>,
    ([a,lo,hi]) => lines([a.length,lo,hi],a), ([a,lo,hi]) => subarraySums(a).filter(value=>lo<=value&&value<=hi).length),
];
