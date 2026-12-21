import { frequencies, lines, range, tested, yes, type Line, type Task } from "./definition";

const words = ["abacabad", "zzzz", "a", "abba", "zyxzxy", "abcde"];
const word = (task: Task, solve: (s: string) => Line, fixtures = words, limits = "1 ≤ length ≤ 16000. Letters are lowercase a–z.") =>
  tested(task, "One string on a line.", limits, fixtures, x => x, solve);
type WordPair = [string,string];
const pairs: WordPair[] = [["abca","xyzx"],["aa","ab"],["a","a"],["paper","title"],["ab","abaa"],["abc","acb"]];
const pair = (task: Task, solve: (s: string,t: string) => Line, fixtures = pairs, limits = "Each string contains 1–16000 lowercase letters.") =>
  tested(task, "Two strings, one per line.", limits, fixtures, ([s,t]) => lines(s,t), ([s,t]) => solve(s,t));
const list = (task: Task, solve: (s: string[]) => Line, fixtures: string[][], limits = "1 ≤ n ≤ 3000. Each word has 1–15 lowercase letters.") =>
  tested(task, "First line n, followed by n words, one per line.", limits, fixtures, s=>lines(s.length,...s),solve);
const signature = (s: string) => [...s].sort().join("");
const palindrome = (s: string) => s === [...s].reverse().join("");
const contains = (s: string, t: string) => {
  let index=0;
  for (const letter of t) if(letter===s[index]) index++;
  return index===s.length;
};
const allSubstrings = (s: string) => range(s.length).flatMap(i => range(s.length-i).map(j=>s.slice(i,i+j+1)));
const bracketSamples = ["a)b(c)d","))((","abc","(()","(a(b)c)d","())(()"];

export const strings = [
  word(["normalized-palindrome","Normalized Palindrome","EASY","strings two-pointers","Check whether the alphanumeric characters read the same forward and backward, ignoring letter case.","Print YES or NO.","Skip punctuation as the two pointers move inward."], s=>yes(palindrome(s.toLowerCase().replace(/[^a-z0-9]/g,""))), ["A man, a plan, a canal: Panama!","0P","...","RaceCar","12ab21"], "1 ≤ length ≤ 16000. Input uses printable ASCII."),
  tested(["longest-frequency-valid-segment","Frequency-Valid String Segment","MEDIUM","strings sliding-window divide-and-conquer","Find the longest substring in which every letter that appears occurs at least k times.","Print the length or 0.","A letter occurring fewer than k times cannot be part of any valid segment crossing it."],
    "First line k. Second line s.","1 ≤ |s| ≤ 16000. 1 ≤ k ≤ |s|. Letters are lowercase.",
    [["aaabb",3],["ababbc",2],["abcdef",2],["aaaa",4],["a",1]] as Array<[string,number]>,
    ([s,k])=>lines(k,s), ([s,k])=> Math.max(0,...allSubstrings(s).filter(w=>[...frequencies(w).values()].every(n=>n>=k)).map(w=>w.length))),
  pair(["target-subsequence-count","Target Subsequence Count","HARD","strings dynamic-programming","Count the ways to delete characters from the first string so the remaining sequence equals the second. Choices of positions are distinct.","Print the count modulo 1000000007.","Match the next target character or skip the current source character."], (s,t)=>{
    const ways = Array(t.length+1).fill(0) as number[];
    ways[0] = 1;
    for(const letter of s) for(let j=t.length;j>=1;j--) {
      if(letter===t[j-1]) ways[j]=(ways[j]+ways[j-1])%1000000007;
    }
    return ways[t.length];
  }, [["rabbbit","rabbit"],["babgbag","bag"],["aaaa","aa"],["abc","abcd"],["abc","abc"]], "The first string contains 1–4000 lowercase letters. The second contains 1–1500."),
  word(["run-length-encoding","Run Length Encoding","EASY","strings","Group consecutive equal letters. Encode each run as its letter followed by its length.","Print the encoded string, including length 1.","Start a new run each time the letter changes."], s=>s.replace(/(.)\1*/g, group=>group[0]+group.length), [...words,"a".repeat(4500)+"b"], "1 ≤ length ≤ 16000. Letters are lowercase a–z."),
  list(["shared-word-prefix","Shared Word Prefix","EASY","strings tries","Find the longest prefix common to every word.","Print the prefix or NONE.","Shorten a candidate prefix until it fits the next word."], list=>{
    let prefix=list[0];
    for(const s of list) while(!s.startsWith(prefix)) prefix=prefix.slice(0,-1);
    return prefix||"NONE";
  }, [["flower","flow","flight"],["dog","race","car"],["solo"],["aa","aa","aa"],["a","ab"]]),
  pair(["subsequence-check","Subsequence Check","EASY","strings two-pointers","Determine whether the first string occurs as a subsequence of the second.","Print YES or NO.","Advance the first pointer whenever a character matches."], (s,t)=>yes(contains(s,t))),
  list(["largest-anagram-group","Largest Anagram Group","MEDIUM","strings hash-tables","Group words by anagram equivalence, including repeated words.","Print the size of the largest group.","Use a sorted-letter signature or a frequency vector."], a=>Math.max(...frequencies(a.map(signature)).values()),
    [["tea","eat","bat","ate"],["a"],["abc","cba","bac","ab"],["x","x","y"],["tab","bat","cat"]]),
  word(["canonical-file-path","Canonical File Path","MEDIUM","strings stacks","Simplify an absolute path. Repeated slashes and dot segments are ignored. A double dot moves to the parent unless already at the root.","Print the simplified absolute path.","Store folder names on a stack."], s=>{
    const path:string[]=[];
    for(const part of s.split("/")) { if(part==="..")path.pop();else if(part&&part!==".")path.push(part); }
    return "/"+path.join("/");
  }, ["/a/./b/../../c/","/../","//home//user/","/a/.../b/../","/a/.."], "Starts with /. Uses lowercase letters, periods and slashes. Length ≤ 16000."),
  word(["decode-repeat-blocks","Decode Repeat Blocks","MEDIUM","strings stacks","Decode nested k[block] notation. Digits appear only as positive repeat counts.","Print the fully expanded string.","Push the multiplier and current prefix at each opening bracket."], s=>{
    const frames:Array<[string,number]>=[];
    let text="", count=0;
    for(const c of s) {
      if(c>="0"&&c<="9") count=count*10+Number(c);
      else if(c==="["){frames.push([text,count]);text="";count=0;}
      else if(c==="]"){const [prefix,repeats]=frames.pop()!;text=prefix+text.repeat(repeats);}
      else text+=c;
    }
    return text;
  }, ["3[a2[c]]","2[abc]3[cd]ef","abc","10[a]","2[ab2[z]]x"], "The input is well formed and at most 2000 characters. The decoded length is at most 20000."),
  tested(["collapse-adjacent-groups","Collapse Adjacent Groups","MEDIUM","strings stacks","Repeatedly remove a block of k adjacent identical letters. Deletions can make new blocks adjacent.","Print the remaining string, or EMPTY.","Store each run as a letter and a count on a stack."],
    "First line k. Second line the word.","2 ≤ k ≤ 16000. The word has 1–16000 lowercase letters.",
    [["deeedbbcccbdaa",3],["abcd",2],["pbbcggttciiippooaais",2],["aaaa",2],["abbba",3]] as Array<[string,number]>,
    ([s,k])=>lines(k,s), ([s,k])=>{
      const stack:Array<[string,number]>=[];
      for(const c of s){
        const previous=stack.at(-1);
        if(previous?.[0]===c){previous[1]++;if(previous[1]===k)stack.pop();}
        else stack.push([c,1]);
      }
      return stack.map(([c,count])=>c.repeat(count)).join("")||"EMPTY";
    }),
  word(["alternating-bit-flips","Alternating Bit Flips","MEDIUM","strings greedy","Each move flips one bit. Make the binary string alternate between zero and one.","Print the minimum number of flips.","Compare the string with the two possible alternating patterns."], s=>{
    const mismatches=[...s].filter((c,i)=>Number(c)!==i%2).length;
    return Math.min(mismatches,s.length-mismatches);
  }, ["111000","010","1","00000","1011"], "1 ≤ length ≤ 16000. Every character is 0 or 1."),
  word(["palindromic-substring-count","Palindromic Substring Count","MEDIUM","strings two-pointers","Count all palindromic substrings. Occurrences at different positions count separately.","Print the count.","Expand around both characters and gaps."], s=>{
    let total=0;
    for(let center=0;center<2*s.length-1;center++){
      let l=Math.floor(center/2),r=Math.ceil(center/2);
      while(l>=0&&r<s.length&&s[l]===s[r]) {total++;l--;r++;}
    }
    return total;
  }, words, "1 ≤ length ≤ 3000. Letters are lowercase a–z."),
  word(["longest-palindrome-text","Longest Palindrome Text","MEDIUM","strings two-pointers","Find the longest contiguous palindrome. If several have equal maximum length, choose the earliest start.","Print the chosen substring.","Expand at every center and compare candidate start positions."], s=>allSubstrings(s).filter(palindrome).sort((a,b)=>b.length-a.length)[0],
    ["babad","cbbd","aaaa","abc","zabccbaz"],"1 ≤ length ≤ 3000. Letters are lowercase a–z."),
  pair(["common-subsequence-length","Common Subsequence Length","MEDIUM","strings dynamic-programming","Find the length of the longest subsequence common to both strings.","Print the length.","Build a table for pairs of prefixes."], (s,t)=>{
    let row=Array(t.length+1).fill(0) as number[];
    for(const a of s){const next=[0];for(let i=0;i<t.length;i++)next.push(a===t[i]?row[i]+1:Math.max(row[i+1],next[i]));row=next;}
    return row.at(-1)!;
  }, [["abcde","ace"],["abc","abc"],["abc","def"],["aaabb","bbaaa"],["abcaa","acaba"]], "Each string contains 1–2000 lowercase letters."),
  pair(["within-one-edit","Within One Edit","MEDIUM","strings two-pointers","Determine whether zero or one insertion, deletion or substitution changes the first word into the second.","Print YES or NO.","After the first mismatch, only one position can be skipped on either side."], (s,t)=>{
    if(s.length>t.length)[s,t]=[t,s];
    if(t.length-s.length>1)return "NO";
    if(s.length===t.length)return yes([...s].filter((c,i)=>c!==t[i]).length<=1);
    return yes([...t].some((_,i)=>t.slice(0,i)+t.slice(i+1)===s));
  }, [["pale","ple"],["pale","bake"],["same","same"],["a","ba"],["ab","abcd"],["aba","abc"]]),
  pair(["compare-release-versions","Compare Release Versions","MEDIUM","strings two-pointers","Compare dot-separated nonnegative version components numerically. Missing components are zero, and leading zeroes have no effect.","Print −1, 0, or 1 as the first version is smaller, equal, or larger.","Read one component at a time and normalize leading zeroes."], (s,t)=>{
    const [a,b]=[s,t].map(x=>x.split(".").map(BigInt));
    for(let i=0;i<Math.max(a.length,b.length);i++){const x=a[i]??0n,y=b[i]??0n;if(x!==y)return x<y?-1:1;}
    return 0;
  }, [["1.001","1.1"],["1.0","1.0.0"],["0.1","1.1"],["1.10","1.2"],["9007199254740993","9007199254740992"]],
    "Each version has length 1–4000 and contains nonempty decimal components."),
  pair(["rotation-check","Rotation Check","MEDIUM","strings string-matching","Determine whether a cyclic rotation of the first word equals the second.","Print YES or NO.","Search the doubled first word after checking lengths."], (s,t)=>yes(s.length===t.length&&(s+s).includes(t)),
    [["abcde","cdeab"],["aaaa","aaaa"],["ab","ba"],["abc","acb"],["ab","abab"]]),
  word(["disjoint-letter-partitions","Disjoint Letter Partitions","MEDIUM","strings greedy","Split the string into as many contiguous parts as possible so each letter occurs in at most one part.","Print the lengths in order.","The current part must reach the last position of every letter it contains."], s=>{
    const last=new Map([...s].map((c,i)=>[c,i]));
    const sizes: number[] = [];
    let start = 0;
    let end = 0;
    for (const [index, letter] of [...s].entries()) {
      end = Math.max(end, last.get(letter)!);
      if (index !== end) continue;
      sizes.push(end - start + 1);
      start = index + 1;
    }
    return sizes;
  }, ["ababcbacadefegdehijhklij","eccbbbbdec","abcd","a","abac"]),
  tested(["replacement-run-length","Replacement Run Length","MEDIUM","strings sliding-window","Change at most k letters to make some contiguous segment consist of one repeated letter.","Print the maximum segment length.","A window needs length minus its largest frequency replacements."],
    "First line k. Second line s.","1 ≤ |s| ≤ 16000. 0 ≤ k ≤ |s|. Letters are lowercase.",
    [["aababba",1],["abcd",0],["abbb",2],["abc",3],["zzzz",0]] as Array<[string,number]>, ([s,k])=>lines(k,s), ([s,k])=>
      Math.max(...allSubstrings(s).filter(t=>t.length-Math.max(...frequencies(t).values())<=k).map(t=>t.length))),
  pair(["anagram-window-positions","Anagram Window Positions","MEDIUM","strings sliding-window","Find every window of the first string whose letters can be rearranged into the second.","Print zero-based starting positions or NONE.","Slide a fixed-length letter-count window."], (s,t)=>{
    const key=signature(t);
    const starts=range(Math.max(0,s.length-t.length+1)).filter(i=>signature(s.slice(i,i+t.length))===key);
    return starts.length?starts:"NONE";
  }, [["cbaebabacd","abc"],["abab","ab"],["a","aa"],["aaaa","aa"],["abc","b"]]),
  word(["remove-invalid-parentheses","Remove Invalid Parentheses","MEDIUM","strings stacks","Make parentheses balanced with the fewest deletions. Use this precise rule: discard unmatched closing parentheses while scanning from left to right, then discard the opening parentheses still unmatched. Keep letters in place.","Print the resulting string or EMPTY.","Store positions of unmatched openings."], s=>{
    const remaining:number[]=[], bad=new Set<number>();
    [...s].forEach((c,i)=>{if(c==="(")remaining.push(i);else if(c===")"&&!remaining.length)bad.add(i);else if(c===")")remaining.pop();});
    for(const i of remaining)bad.add(i);
    return [...s].filter((_,i)=>!bad.has(i)).join("")||"EMPTY";
  }, bracketSamples, "1 ≤ length ≤ 16000. The string uses lowercase letters and parentheses."),
  tested(["word-pattern-bijection","Word Pattern Bijection","MEDIUM","strings hash-tables","Determine whether pattern letters can be mapped one-to-one to the words at their positions.","Print YES or NO.","Compare the first-occurrence patterns on both sides."],
    "First line a pattern of lowercase letters. Second line the words separated by spaces.","Pattern length and number of words are between 1 and 1000. Each word has at most 15 lowercase letters.",
    [["abba","dog cat cat dog"],["abba","dog cat cat fish"],["aaaa","dog cat cat dog"],["abba","dog dog dog dog"],["ab","red"]] as WordPair[],
    ([s,t])=>lines(s,t), ([s,t])=>{
      const w=t.split(" ");
      return yes(s.length===w.length&&[...s].every((c,i)=>s.indexOf(c)===w.indexOf(w[i])));
    }),
  tested(["dictionary-prefix-queries","Dictionary Prefix Queries","MEDIUM","strings tries","For each query, count dictionary words beginning with the given prefix. Include duplicates.","Print one count per query.","Store the number of words passing through each trie node."],
    "First line n q. Then n dictionary words and q prefixes, one per line.","1 ≤ n,q ≤ 1500. Each word and prefix has 1–15 lowercase letters.",
    [[["able","about","ab","able"],["a","ab","able","x"]],[["a"],["a","aa"]],[["cat","car","dog"],["ca","d"]],[["abb","abc"],["ab","abb","e"]],[["aaa","aa","a"],["a","aaa"]]] as Array<[string[],string[]]>,
    ([a,b])=>lines([a.length,b.length],...a,...b), ([a,b])=>b.map(q=>a.filter(w=>w.startsWith(q)).length).join("\n")),
  pair(["minimum-covering-window","Minimum Covering Window","HARD","strings sliding-window hash-tables","Find the shortest substring of the first word containing all occurrences required by the second. Break ties by earliest start.","Print the substring or NONE.","Track unsatisfied letter counts, then shrink the window once it covers the target."], (s,t)=>{
    const wanted=frequencies(t);
    return allSubstrings(s).filter(w=>{const counts=frequencies(w);return [...wanted].every(([c,n])=>(counts.get(c)??0)>=n);}).sort((a,b)=>a.length-b.length)[0]??"NONE";
  }, [["adobecodebanc","abc"],["a","a"],["a","aa"],["baaac","aac"],["abxxba","ab"]]),
  tested(["dictionary-split-count","Dictionary Split Count","HARD","strings dynamic-programming tries","Count splits of a target word into dictionary words. A word can be used multiple times. Identical dictionary entries are treated as one.","Print the count modulo 1000000007.","Walk a trie from each reachable position and propagate the number of splits."],
    "First line the target. Next line n, then n dictionary words.","Target length 1–5000. 1 ≤ n ≤ 1000. Dictionary words have length 1–20. All letters are lowercase.",
    [["catsanddog",["cat","cats","and","sand","dog"]],["aaaa",["a","aa"]],["abc",["ab"]],["a",["a","a"]],["racecar",["race","car","racecar"]]] as Array<[string,string[]]>,
    ([s,d])=>lines(s,d.length,...d), ([s,d])=>{
      const ways=Array(s.length+1).fill(0) as number[];ways[0]=1;
      for(let i=0;i<s.length;i++)for(const w of new Set(d))if(s.startsWith(w,i))ways[i+w.length]=(ways[i+w.length]+ways[i])%1000000007;
      return ways[s.length];
    }),
  list(["palindrome-concatenation-pairs","Palindrome Concatenation Pairs","HARD","strings tries hash-tables","Count ordered pairs of different word positions such that concatenating in that order forms a palindrome.","Print the count.","Split each word at every position and query for the reversed complement."], a=>
    a.reduce((count,s,i)=>count+a.filter((t,j)=>i!==j&&palindrome(s+t)).length,0),
  [["bat","tab","cat"],["a","aa","b"],["abcd","dcba","lls","s","sssll"],["aa","aa"],["abc"]],
  "1 ≤ n ≤ 3000. Words have 1–15 lowercase letters."),
];
