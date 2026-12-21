import { lines, range, tested, yes, type Line, type Task } from "./definition";

type Node = readonly [value: number, left: number, right: number];
type Tree = readonly Node[];

const balanced: Tree = [[4, 1, 2], [2, 3, 4], [6, 5, 6], [1, -1, -1], [3, -1, -1], [5, -1, -1], [7, -1, -1]];
const single: Tree = [[-3, -1, -1]];
const skewed: Tree = [[-8, -1, 1], [-4, -1, 2], [0, -1, 3], [9, -1, -1]];
const unbalanced: Tree = [[-10, 1, 2], [9, -1, -1], [20, 3, 4], [15, -1, -1], [7, -1, -1]];
const mixed: Tree = [[3, 1, 4], [2, 3, 2], [2, -1, -1], [-1, -1, -1], [-7, 5, -1], [5, -1, -1]];

const treeRows = "Each of the next n lines has `value left right` for its node. Child indices are zero-based, and -1 means absent. Node 0 is the root.";
const treeBounds = "1 ≤ n ≤ 3000. Node values have absolute value at most 10⁶. The links form a valid binary tree.";
function tree(task: Task, solve: (nodes: Tree) => Line, fixtures = [balanced, unbalanced, single, skewed, mixed]) {
  return tested(task, "`n`. " + treeRows, treeBounds, fixtures,
    (nodes) => lines(nodes.length, ...nodes), solve);
}

function levels(nodes: Tree) {
  const result: number[][] = [];
  const queue: [number, number][] = [[0, 0]];
  for (let head = 0; head < queue.length; head++) {
    const [index, depth] = queue[head];
    const [, left, right] = nodes[index];
    (result[depth] ??= []).push(index);
    if (left !== -1) queue.push([left, depth + 1]);
    if (right !== -1) queue.push([right, depth + 1]);
  }
  return result;
}

type Edge = readonly [number, number];
type Graph = readonly [n: number, edges: readonly Edge[]];
const graphs: readonly Graph[] = [
  [4, [[0, 1], [1, 2], [2, 3], [3, 0]]],
  [3, [[0, 1], [1, 2], [2, 0]]],
  [5, [[0, 1], [2, 3], [3, 4]]],
  [1, []],
  [6, [[0, 1], [1, 0], [1, 2], [2, 3], [3, 2], [3, 4]]],
  [2, [[1, 1]]],
];

export const core = [
  tested(["reverse-linked-list", "Reverse a Linked List", "EASY", "linked-lists", "Reverse the links reachable from head and report the new order of node indices. Every node belongs to the list.", "Print all node indices in reversed traversal order.", "While walking forward, save the successor before redirecting each link."],
    "`n head` followed by n successor indices, one for each node. Indices are zero-based, and the tail points to -1.",
    "1 ≤ n ≤ 8000. The links describe one acyclic list.",
    [[2, [3, -1, 0, 1]], [0, [1, 2, -1]], [0, [-1]], [1, [-1, 0]], [4, [3, 2, 0, -1, 1]]] as const,
    ([head, next]) => lines([next.length, head], next), ([head, next]) => {
      const order = [];
      for (let cursor: number = head; cursor !== -1; cursor = next[cursor]) order.push(cursor);
      return order.reverse();
    }),
  tested(["linked-list-cycle-check", "Linked List Cycle Check", "EASY", "linked-lists two-pointers", "Starting at head, detect whether following successor links ever visits a node twice.", "Print YES if the reachable list contains a cycle, or NO otherwise.", "Advance two pointers at different speeds, checking for a meeting or the end of the list."],
    "`n head` followed by n successor indices. Indices are zero-based, and -1 means no successor or an empty head.",
    "1 ≤ n ≤ 8000. Unreachable nodes may exist.",
    [[0, [1, 2, 1]], [0, [1, -1]], [-1, [0]], [0, [0]], [2, [1, 0, 3, -1]], [2, [0, -1, 0]]] as const,
    ([head, next]) => lines([next.length, head], next), ([head, next]) => {
      const seen = new Set<number>();
      for (let cursor: number = head; cursor !== -1; cursor = next[cursor]) {
        if (seen.has(cursor)) return "YES";
        seen.add(cursor);
      }
      return "NO";
    }),
  tree(["tree-leaf-count", "Binary Tree Leaf Count", "EASY", "trees", "Count the nodes that have no left or right child.", "Print the number of leaves.", "A node with just one child is still an internal node."],
    (nodes) => nodes.filter(([, left, right]) => left === -1 && right === -1).length),
  tree(["binary-tree-height", "Binary Tree Height", "EASY", "trees breadth-first-search", "Find the maximum number of nodes on a path from the root to any leaf.", "Print the height measured in nodes.", "Count all nonempty levels, starting at the root."],
    (nodes) => levels(nodes).length),
  tested(["kth-smallest-in-bst", "Kth Smallest in a Search Tree", "MEDIUM", "trees depth-first-search", "Return the kth smallest value stored in a binary search tree. Each left subtree contains smaller keys and each right subtree contains larger keys.", "Print the kth smallest key. Counting starts at 1.", "Visit the left subtree before the current node, then visit the right subtree."],
    "`n k`. " + treeRows, treeBounds + " All values are distinct. 1 ≤ k ≤ n.",
    [[balanced, 3], [balanced, 7], [single, 1], [skewed, 2], [balanced, 1], [skewed, 4]] as const,
    ([nodes, k]) => lines([nodes.length, k], ...nodes), ([nodes, k]) => nodes.map(([key]) => key).sort((a, b) => a - b)[k - 1]),
  tree(["tree-zigzag-order", "Zigzag Tree Traversal", "MEDIUM", "trees breadth-first-search", "Visit the root level from left to right. Alternate the direction at each following level.", "Print one line of values per level in traversal order.", "Collect each level before deciding how to print it."],
    (nodes) => levels(nodes).map((level, index) => lines((index % 2 === 0 ? level : level.toReversed()).map((node) => nodes[node][0]))).join("\n")),
  tested(["tree-lowest-common-ancestor", "Lowest Common Ancestor", "MEDIUM", "trees depth-first-search", "Find the deepest node whose subtree includes both requested nodes. A node belongs to its own subtree.", "Print the zero-based index of the lowest common ancestor.", "Track whether each child subtree contains either of the target indices."],
    "`n a b`. " + treeRows, treeBounds + " 0 ≤ a,b < n.",
    [[balanced, 3, 4], [balanced, 1, 6], [balanced, 2, 6], [single, 0, 0], [skewed, 0, 3], [mixed, 2, 2]] as const,
    ([nodes, a, b]) => lines([nodes.length, a, b], ...nodes), ([nodes, a, b]) => {
      const parent = nodes.map(() => -1);
      nodes.forEach(([, left, right], index) => {
        if (left !== -1) parent[left] = index;
        if (right !== -1) parent[right] = index;
      });
      const ancestors = new Set<number>();
      for (let cursor: number = a; cursor !== -1; cursor = parent[cursor]) ancestors.add(cursor);
      for (let cursor: number = b; cursor !== -1; cursor = parent[cursor]) if (ancestors.has(cursor)) return cursor;
      throw new Error("Tree has no common ancestor");
    }),
  tested(["bipartite-components", "Bipartite Graph Check", "MEDIUM", "graphs breadth-first-search", "Assign one of two colors to every vertex so that endpoints of every undirected edge have different colors. Decide if this is possible.", "Print YES or NO.", "Start a two-color traversal from each unvisited vertex and check for conflicts."],
    "`n m` followed by m undirected edges `u v` with zero-based vertex indices.",
    "1 ≤ n ≤ 2000. 0 ≤ m ≤ 5000. Edges may repeat or connect a vertex to itself.",
    graphs, ([n, edges]) => lines([n, edges.length], ...edges),
    ([n, edges]) => yes(range(2 ** n).some((mask) => edges.every(([u, v]) => (mask >>> u & 1) !== (mask >>> v & 1))))),
  tested(["dynamic-connectivity", "Dynamic Connectivity Queries", "MEDIUM", "graphs disjoint-set", "A graph starts with no edges. Add undirected edges and determine whether pairs of vertices are connected at the time of each query.", "For each ASK, print YES or NO.", "Represent each connected component with a disjoint-set representative."],
    "`n q` followed by q lines `ADD u v` or `ASK u v`. Vertex indices are zero-based.",
    "1 ≤ n ≤ 4000. 1 ≤ q ≤ 4000. At least one operation is ASK.",
    [[4,[["ASK",0,3],["ADD",0,1],["ADD",1,3],["ASK",0,3],["ASK",0,2]]],
      [3,[["ADD",1,0],["ADD",0,1],["ASK",0,1],["ASK",2,2]]], [1,[["ASK",0,0]]],
      [5,[["ADD",0,1],["ADD",3,4],["ASK",0,4],["ADD",1,3],["ASK",0,4]]],
      [2,[["ADD",1,1],["ASK",0,1],["ADD",1,0],["ASK",0,1]]]] as const,
    ([n, queries]) => lines([n, queries.length], ...queries), ([n, queries]) => {
      const components = range(n);
      const results: string[] = [];
      for (const [operation, u, v] of queries) {
        if (operation === "ASK") {
          results.push(yes(components[u] === components[v]));
        } else {
          const from = components[u];
          const to = components[v];
          components.forEach((current, index) => { if (current === from) components[index] = to; });
        }
      }
      return results.join("\n");
    }),
  tested(["binary-edge-shortest-path", "Binary Edge Shortest Path", "MEDIUM", "graphs shortest-paths deque", "Compute the minimum total cost from vertex 0 to vertex n−1 in a directed graph where each edge costs zero or one.", "Print the minimum cost or -1 if the destination is unreachable.", "Keep two types of work in a deque: put cost-zero relaxations before cost-one relaxations."],
    "`n m` followed by m triples `u v cost`. Vertex indices are zero-based.",
    "1 ≤ n ≤ 3000. 0 ≤ m ≤ 4000. Edge costs are 0 or 1.",
    [[4,[[0,3,1],[0,1,0],[1,2,0],[2,3,0]]], [4,[[0,1,1],[1,3,1],[2,3,0]]], [1,[]],
      [3,[[0,1,0],[1,0,0],[2,1,1]]], [3,[[0,1,0],[1,0,1],[1,2,1],[0,2,1]]]] as const,
    ([n, edges]) => lines([n, edges.length], ...edges), ([n, edges]) => {
      const distance = Array<number>(n).fill(Infinity);
      distance[0] = 0;
      for (let pass = 1; pass < n; pass++) {
        for (const [u, v, cost] of edges) distance[v] = Math.min(distance[v], distance[u] + cost);
      }
      return Number.isFinite(distance[n - 1]) ? distance[n - 1] : -1;
    }),
  tested(["once-only-knapsack", "Once-Only Knapsack", "MEDIUM", "dynamic-programming knapsack", "Each item has a weight and a value. Select each item at most once without exceeding the total weight limit.", "Print the maximum achievable total value. Choosing nothing is allowed.", "For a fixed capacity, compare skipping an item with taking it once."],
    "`n capacity` followed by n pairs `weight value`.",
    "1 ≤ n ≤ 500. 0 ≤ capacity ≤ 5000. 1 ≤ weight ≤ 5000. 0 ≤ value ≤ 10⁶.",
    [[7,[[3,4],[4,5],[2,3]]], [4,[[2,5],[3,8],[5,100]]], [0,[[1,10]]],
      [6,[[3,4],[3,4],[2,3],[5,10]]], [3,[[4,2],[4,3]]], [9,[[2,4],[4,8],[7,13],[1,3]]]] as const,
    ([capacity, items]) => lines([items.length, capacity], ...items), ([capacity, items]) => {
      let best = 0;
      for (let mask = 0; mask < 2 ** items.length; mask++) {
        let weight = 0;
        let value = 0;
        items.forEach(([itemWeight, itemValue], index) => {
          if (mask >>> index & 1) { weight += itemWeight; value += itemValue; }
        });
        if (weight <= capacity) best = Math.max(best, value);
      }
      return best;
    }),
  tested(["combination-total-count", "Combination Total Count", "MEDIUM", "backtracking dynamic-programming", "Use each distinct positive candidate any number of times to reach a target sum. Count unordered choices, including the empty choice for target zero.", "Print the count modulo 1000000007.", "Fix a candidate order and choose its multiplicity before moving to the next."],
    "`n target` followed by n distinct candidate integers.",
    "1 ≤ n ≤ 30. 0 ≤ target ≤ 300. 1 ≤ candidate ≤ 300.",
    [[7,[2,3,6,7]], [8,[2,3,5]], [0,[2,3]], [5,[4,6]], [5,[1,2,5]], [14,[7]]] as const,
    ([target, values]) => lines([values.length, target], values), ([target, values]) => {
      const count = [1, ...Array<number>(target).fill(0)];
      for (const value of values) {
        for (let total = value; total <= target; total++) count[total] = (count[total] + count[total - value]) % 1_000_000_007;
      }
      return count[target];
    }),
  tested(["grid-word-path", "Grid Word Path", "MEDIUM", "backtracking grids depth-first-search", "Find a path of orthogonally adjacent cells that spells the given word. Each cell may be used at most once in a path.", "Print YES if the path exists or NO otherwise.", "Mark each cell on the current path, then remove the mark when backtracking."],
    "`r c`, followed by r rows of c lowercase letters and then the lowercase word.",
    "1 ≤ r,c ≤ 8. Word length is between 1 and 10.",
    [[["abce","sfcs","adee"],"abcced"], [["abce","sfcs","adee"],"abcb"], [["a"],"a"],
      [["a"],"aa"], [["zx","ya"],"za"], [["aba","aaa"],"baaab"]] as const,
    ([grid, word]) => lines([grid.length, grid[0].length], ...grid, word), ([grid, word]) => {
      const used = new Set<number>();
      function visit(row: number, column: number, offset: number): boolean {
        if (grid[row]?.[column] !== word[offset]) return false;
        const id = row * grid[0].length + column;
        if (used.has(id)) return false;
        if (offset === word.length - 1) return true;
        used.add(id);
        const found = visit(row - 1, column, offset + 1) || visit(row + 1, column, offset + 1)
          || visit(row, column - 1, offset + 1) || visit(row, column + 1, offset + 1);
        used.delete(id);
        return found;
      }
      return yes(grid.some((row, r) => range(row.length).some((c) => visit(r, c, 0))));
    }),
  tree(["tree-maximum-path-sum", "Maximum Tree Path Sum", "HARD", "trees dynamic-programming", "Find the maximum sum of values on any nonempty simple path in the tree. A path may start and end at any nodes and may move along parent or child links.", "Print the maximum path sum.", "Use the best single path descending from each child to evaluate paths through the current node."],
    (nodes) => {
      const neighbors: number[][] = nodes.map(() => []);
      nodes.forEach(([, left, right], index) => {
        for (const child of [left, right]) {
          if (child === -1) continue;
          neighbors[index].push(child);
          neighbors[child].push(index);
        }
      });
      let best = -Infinity;
      function walk(node: number, parent: number, previous: number) {
        const total = previous + nodes[node][0];
        best = Math.max(best, total);
        for (const next of neighbors[node]) if (next !== parent) walk(next, node, total);
      }
      nodes.forEach((_, index) => walk(index, -1, 0));
      return best;
    }, [unbalanced, balanced, single, [[-6, 1, 2], [-2, -1, -1], [-3, -1, -1]], skewed, mixed]),
  tested(["strong-component-count", "Strong Component Count", "HARD", "graphs depth-first-search", "Partition the directed graph into maximal sets of vertices that can reach each other in both directions.", "Print the number of strongly connected components, counting isolated vertices.", "Record finishing times, then explore reversed edges in decreasing finishing order."],
    "`n m` followed by m directed edges `u v` with zero-based vertex indices.",
    "1 ≤ n ≤ 3000. 0 ≤ m ≤ 5000. Edges may repeat or connect a vertex to itself.",
    graphs, ([n, edges]) => lines([n, edges.length], ...edges), ([n, edges]) => {
      const reach = range(n).map((u) => range(n).map((v) => u === v));
      for (const [u, v] of edges) reach[u][v] = true;
      for (let k = 0; k < n; k++) {
        for (let u = 0; u < n; u++) {
          for (let v = 0; v < n; v++) reach[u][v] ||= reach[u][k] && reach[k][v];
        }
      }
      return range(n).filter((u) => !range(u).some((v) => reach[u][v] && reach[v][u])).length;
    }),
  tested(["minimum-round-trip", "Minimum Round Trip", "HARD", "graphs dynamic-programming bitmasks", "Start in city 0, visit every other city exactly once, and return to city 0. Costs can differ by travel direction.", "Print the minimum cost, or 0 for a single city.", "Represent the visited cities with a bitmask. Keep the cheapest cost for each visited set and current city."],
    "`n` followed by n rows of n travel costs. Row i, column j gives the cost from city i to city j.",
    "1 ≤ n ≤ 15. Diagonal costs are zero. All other costs are integers from 0 through 10⁶.",
    [[[0,10,15,20],[10,0,35,25],[15,35,0,30],[20,25,30,0]],
      [[0,1,9],[4,0,2],[3,8,0]], [[0]], [[0,0],[5,0]],
      [[0,4,8,2],[6,0,1,9],[5,7,0,3],[3,4,9,0]]] as const,
    (cost) => lines(cost.length, ...cost), (cost) => {
      function route(city: number, others: number[]): number {
        if (others.length === 0) return cost[city][0];
        return Math.min(...others.map((next) => cost[city][next] + route(next, others.filter((candidate) => candidate !== next))));
      }
      return route(0, range(cost.length).slice(1));
    }),
];
