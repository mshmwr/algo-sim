import { pick, randInt } from '../core/engine';
import { L, TAP, type CellMark, type DragMove, type GraphLayer, type L10n, type Layer, type Problem } from '../core/types';
import { err, isObj } from './helpers';

const pairsOk = (x: unknown, n: number) => Array.isArray(x) && x.length <= 10 && x.every((p) => Array.isArray(p) && p.length === 2 && p.every((v) => Number.isInteger(v) && v >= 0 && v < n));
type Mark = NonNullable<GraphLayer['edges'][number]['mark']>;

// ================================================================ Kahn's topological sort (207, 210)

type TopoI = { numCourses: number; prerequisites: [number, number][] };
type TopoS = { n: number; pre: [number, number][]; indeg: number[]; queue: number[]; order: number[]; queued: boolean[]; done: boolean };

const zeros = (st: TopoS) => st.indeg.flatMap((d, v) => (d === 0 && !st.queued[v] ? [v] : []));
function topoCorrect(st: TopoS): string[] {
  const z = zeros(st);
  if (z.length) return z.map((v) => `enqueue@${v}`);
  return st.queue.length ? ['take'] : ['finish'];
}
function hasCycle(n: number, pre: [number, number][]): boolean {
  const adj = Array.from({ length: n }, () => [] as number[]);
  pre.forEach(([a, b]) => adj[b].push(a));
  const state = Array(n).fill(0);
  const dfs = (v: number): boolean => {
    if (state[v] === 1) return true;
    if (state[v] === 2) return false;
    state[v] = 1;
    const c = adj[v].some(dfs);
    state[v] = 2;
    return c;
  };
  return Array.from({ length: n }, (_, v) => v).some(dfs);
}
function randPre(): TopoI {
  const n = randInt(4, 5);
  const perm = Array.from({ length: n }, (_, i) => i).sort(() => Math.random() - 0.5);
  const pre: [number, number][] = [];
  const seen = new Set<string>();
  for (let k = 0; k < randInt(3, 5); k++) {
    const i = randInt(0, n - 2);
    const j = randInt(i + 1, n - 1);
    // perm[j] requires perm[i] (acyclic), occasionally reversed to make a cycle
    const [a, b] = Math.random() < 0.15 ? [perm[i], perm[j]] : [perm[j], perm[i]];
    if (!seen.has(`${a},${b}`)) {
      seen.add(`${a},${b}`);
      pre.push([a, b]);
    }
  }
  return { numCourses: n, prerequisites: pre };
}

function makeTopo(variant: 'can' | 'order'): Problem<TopoI, TopoS> {
  const p: Problem<TopoI, TopoS> = {
    id: variant === 'can' ? 'course-schedule' : 'course-schedule-ii',
    number: variant === 'can' ? 207 : 210,
    category: 'graphs',
    difficulty: 'Medium',
    title: variant === 'can' ? L('課程表', 'Course Schedule') : L('課程表 II', 'Course Schedule II'),
    description:
      variant === 'can'
        ? L('有 numCourses 門課，[a, b] 表示修 a 之前要先修 b。能不能修完所有課？', 'There are numCourses courses; [a, b] means b must be taken before a. Can every course be finished?')
        : L('有 numCourses 門課，[a, b] 表示修 a 之前要先修 b。回傳任一個能修完所有課的順序；做不到就回傳空陣列。', 'There are numCourses courses; [a, b] means b must be taken before a. Return any order that finishes every course, or an empty array if impossible.'),
    insight: L(
      '把課當節點、先修關係當有向邊 b → a，每門課記錄「還有幾門先修課沒修」（入度）。Kahn 演算法：入度 0 的課現在就能修，放進佇列；修完一門課，就把它指向的課入度各減 1，減到 0 的也放進佇列。如果最後修過的課少於總數，代表剩下的課互相卡住（有環）。',
      'Courses are nodes and prerequisites directed edges b → a; each course tracks how many prerequisites remain (its in-degree). Kahn\'s algorithm: in-degree-0 courses can be taken now, so queue them; after taking one, decrement the in-degree of each course it points to and queue any that reach 0. If fewer courses get taken than exist, the rest block each other (a cycle).',
    ),
    complexity: { time: 'O(V + E)', space: 'O(V + E)', why: L('每門課進出佇列一次，每條邊減一次入度。每一輪都重新掃描哪些課可以修是 O(V·(V + E))。', 'Each course enters and leaves the queue once; each edge decrements once. Rescanning for available courses every round is O(V·(V + E)).') },
    examples: [
      { numCourses: 4, prerequisites: [[1, 0], [2, 0], [3, 1], [3, 2]] },
      { numCourses: 2, prerequisites: [[1, 0], [0, 1]] },
      { numCourses: 5, prerequisites: [[1, 0], [2, 1], [4, 3]] },
    ],
    random: randPre,
    validate(x) {
      if (!isObj(x) || typeof x.numCourses !== 'number' || !Number.isInteger(x.numCourses) || x.numCourses < 1 || x.numCourses > 7) return err('numCourses 需要 1–7', 'numCourses must be 1–7');
      if (!pairsOk(x.prerequisites, x.numCourses)) return err('prerequisites 需要 [[a, b], ...]，0 ≤ a, b < numCourses，最多 10 組', 'prerequisites must be [[a, b], ...] with 0 ≤ a, b < numCourses, at most 10');
      if ((x.prerequisites as number[][]).some(([a, b]) => a === b)) return err('一門課不能是自己的先修課', 'A course cannot require itself');
      return null;
    },
    formatInput: (i) => `numCourses = ${i.numCourses}, prerequisites = ${JSON.stringify(i.prerequisites)}`,
    init({ numCourses: n, prerequisites: pre }) {
      const indeg = Array(n).fill(0);
      pre.forEach(([a]) => indeg[a]++);
      return { n, pre, indeg, queue: [], order: [], queued: Array(n).fill(false), done: false };
    },
    isDone: (st) => st.done,
    options: () => [
      { id: 'enqueue', label: L('入度 0 的課放進佇列', 'Queue an in-degree-0 course') },
      { id: 'take', label: L('修佇列最前面的課', 'Take the course at the front') },
      { id: 'finish', label: L('佇列空了：結束', 'Queue empty: finish') },
    ],
    correct: topoCorrect,
    apply(st, a) {
      if (a === 'finish') return { ...st, done: true };
      if (a === 'take') {
        const v = st.queue[0];
        const indeg = [...st.indeg];
        st.pre.forEach(([x, b]) => b === v && indeg[x]--);
        return { ...st, indeg, queue: st.queue.slice(1), order: [...st.order, v] };
      }
      const v = Number(a.split('@')[1]);
      return { ...st, queue: [...st.queue, v], queued: st.queued.map((q, i) => q || i === v) };
    },
    explain(st, a) {
      if (a === 'finish')
        return st.order.length === st.n
          ? L(`${st.n} 門課都修完了。`, `All ${st.n} courses are taken.`)
          : L(`佇列空了，但只修了 ${st.order.length} / ${st.n} 門：剩下的課互相是先修課（有環），修不完。`, `The queue is empty with only ${st.order.length} / ${st.n} taken: the rest require each other (a cycle).`);
      if (a === 'take') {
        const v = st.queue[0];
        const next = st.pre.filter(([, b]) => b === v).map(([x]) => x);
        return L(`修課程 ${v}。${next.length ? `它是 ${next.join('、')} 的先修課，那些課的入度各減 1。` : ''}`, `Take course ${v}.${next.length ? ` It is a prerequisite of ${next.join(', ')}; decrement their in-degrees.` : ''}`);
      }
      const v = Number(a.split('@')[1]);
      return L(`課程 ${v} 的入度是 0（先修課都修完了），放進佇列。`, `Course ${v} has in-degree 0 (all prerequisites done): queue it.`);
    },
    whyWrong(st, a) {
      const want = topoCorrect(st)[0];
      if (want.startsWith('enqueue')) return L(`還有入度 0、還沒放進佇列的課：${zeros(st).join('、')}。`, `Some in-degree-0 courses are not queued yet: ${zeros(st).join(', ')}.`);
      if (want === 'take') return L('沒有新的入度 0 的課了，修佇列最前面的課。', 'No new in-degree-0 courses: take the front of the queue.');
      return a === 'take' ? L('佇列是空的。', 'The queue is empty.') : L('佇列空了，該結束了。', 'The queue is empty: finish.');
    },
    hints: (st) => [L('先把所有入度 0 的課放進佇列；沒有了再修佇列最前面的課。', 'First queue every in-degree-0 course; when there are none, take the front of the queue.'), L(`入度：${st.indeg.map((d, v) => `${v}:${d}`).join(' ')}`, `in-degrees: ${st.indeg.map((d, v) => `${v}:${d}`).join(' ')}`)],
    scene(st): Layer[] {
      const taken = new Set(st.order);
      const marks: Record<number, CellMark> = {};
      for (let v = 0; v < st.n; v++) {
        if (taken.has(v)) marks[v] = 'done';
        else if (st.queue[0] === v) marks[v] = 'focus';
        else if (st.queued[v]) marks[v] = 'good';
      }
      const notes: Record<number, string> = {};
      for (let v = 0; v < st.n; v++) if (!taken.has(v)) notes[v] = `in ${st.indeg[v]}`;
      return [
        {
          kind: 'graph',
          id: 'g',
          label: L('先修關係 b → a（灰 = 修完了；in = 入度）', 'prerequisites b → a (grey = taken; in = in-degree)'),
          nodes: Array.from({ length: st.n }, (_, v) => ({ id: v, value: v })),
          edges: st.pre.map(([a, b]) => ({ a: b, b: a, mark: taken.has(b) ? ('gone' as Mark) : undefined })),
          directed: true,
          notes,
          marks,
          dragPrefix: st.done ? undefined : 'n',
        },
        { kind: 'array', id: 'queue', label: L('佇列（可以修的課）', 'queue (courses ready to take)'), values: st.queue.length ? st.queue : ['·'], dragPrefix: st.queue.length && !st.done ? 'q' : undefined, dragMask: st.queue.map((_, i) => i === 0) },
        { kind: 'array', id: 'order', label: L('修課順序', 'order taken'), values: st.order.length ? st.order : ['·'] },
        {
          kind: 'zones',
          id: 'zones',
          zones: [
            { id: 'queue', label: L('⬇ 放進佇列', '⬇ Queue it'), tone: 'info' },
            { id: 'take', label: L('✅ 修這門課', '✅ Take it'), tone: 'good' },
            { id: 'end', label: L('🏁 佇列空了', '🏁 Queue empty'), tone: 'good' },
          ],
        },
      ];
    },
    drag: {
      instructions: L('把入度 0（in 0）、還沒進佇列的課拖到 ⬇（順序不限）；沒有了就把佇列最前面的課拖到 ✅，它指向的課入度會減 1。佇列空了就點 🏁。', 'Drag every course with in-degree 0 that is not queued to ⬇ (any order); when none remain, drag the queue front to ✅, which decrements the courses it points to. When the queue is empty, tap 🏁.'),
      tapZones: ['end'],
      moves(st): DragMove[] {
        const a = topoCorrect(st);
        if (a[0] === 'take') return [{ action: 'take', from: 'q:0', to: 'take' }];
        if (a[0] === 'finish') return [{ action: 'finish', from: TAP, to: 'end' }];
        return a.map((x) => ({ action: x, from: `n:${x.split('@')[1]}`, to: 'queue' }));
      },
      whyWrong(st, from, to) {
        if (from === TAP) return p.whyWrong(st, 'finish') ?? L('', '');
        if (from === 'q:0') return to !== 'take' ? L('佇列最前面的課要拖到 ✅ 修掉。', 'The queue front goes to ✅.') : (p.whyWrong(st, 'take') ?? L('', ''));
        const v = Number(from.split(':')[1]);
        if (to === 'take') return L('要修的課從佇列最前面拿。', 'Take courses from the front of the queue.');
        if (to === 'end') return L('🏁 用點的。', 'Tap 🏁.');
        if (st.order.includes(v)) return L(`課程 ${v} 已經修完了。`, `Course ${v} is already taken.`);
        if (st.queued[v]) return L(`課程 ${v} 已經在佇列裡了。`, `Course ${v} is already queued.`);
        const need = st.pre.filter(([a, b]) => a === v && !st.order.includes(b)).map(([, b]) => b);
        return L(`課程 ${v} 還有 ${st.indeg[v]} 門先修課沒修（${need.join('、')}），還不能修。`, `Course ${v} still has ${st.indeg[v]} prerequisite(s) left (${need.join(', ')}).`);
      },
    },
    result: (st) =>
      variant === 'can'
        ? L(st.order.length === st.n ? 'true：修得完' : 'false：有環，修不完', st.order.length === st.n ? 'true: all can be finished' : 'false: a cycle blocks some courses')
        : L(st.order.length === st.n ? `順序：[${st.order.join(', ')}]` : '[]：有環，沒有可行的順序', st.order.length === st.n ? `Order: [${st.order.join(', ')}]` : '[]: a cycle makes it impossible'),
    code: `def ${variant === 'can' ? 'canFinish' : 'findOrder'}(self, numCourses: int, prerequisites: List[List[int]]) -> ${variant === 'can' ? 'bool' : 'List[int]'}:
    adj, indeg = [[] for _ in range(numCourses)], [0] * numCourses
    for a, b in prerequisites:
        adj[b].append(a); indeg[a] += 1
    q = deque(v for v in range(numCourses) if indeg[v] == 0)
    order = []
    while q:
        v = q.popleft()
        order.append(v)                   # take course v
        for nxt in adj[v]:
            indeg[nxt] -= 1
            if indeg[nxt] == 0:
                q.append(nxt)
    return ${variant === 'can' ? 'len(order) == numCourses' : 'order if len(order) == numCourses else []'}`,
    lineOf: { init: 4, enqueue: 13, take: 9, finish: 14 },
    answer: (st) => (variant === 'can' ? st.order.length === st.n : st.order.length === st.n ? st.order : []),
    verify({ numCourses: n, prerequisites: pre }, ans) {
      const cyc = hasCycle(n, pre);
      if (variant === 'can') return ans === !cyc;
      const order = ans as number[];
      if (cyc) return order.length === 0;
      if (order.length !== n || new Set(order).size !== n) return false;
      const pos = new Map(order.map((v, i) => [v, i]));
      return pre.every(([a, b]) => pos.get(b)! < pos.get(a)!);
    },
  };
  return p;
}
export const courseSchedule = makeTopo('can');
export const courseScheduleII = makeTopo('order');

// ================================================================ Union-Find (323, 684, 261)

type UfI = { n: number; edges: [number, number][] };
type UfS = { n: number; edges: [number, number][]; k: number; parent: number[]; size: number[]; unions: number; cycle: [number, number] | null; done: boolean };
const find = (st: UfS, x: number) => {
  while (st.parent[x] !== x) x = st.parent[x];
  return x;
};
type UfVariant = 'count' | 'redundant' | 'tree';

function ufCorrect(st: UfS): string[] {
  const [a, b] = st.edges[st.k];
  const ra = find(st, a);
  const rb = find(st, b);
  if (ra === rb) return ['cycle'];
  if (st.size[ra] > st.size[rb]) return [`union@${rb},${ra}`];
  if (st.size[ra] < st.size[rb]) return [`union@${ra},${rb}`];
  return [`union@${rb},${ra}`, `union@${ra},${rb}`];
}

function makeUf(variant: UfVariant): Problem<UfI, UfS> {
  const meta = {
    count: {
      id: 'number-of-connected-components-in-an-undirected-graph',
      number: 323,
      title: L('無向圖中的連通分量數', 'Number of Connected Components in an Undirected Graph'),
      description: L('有 n 個節點和一些無向邊，一共有幾個連通分量（互相連得到的一群）？', 'Given n nodes and undirected edges, how many connected components are there?'),
    },
    redundant: {
      id: 'redundant-connection',
      number: 684,
      title: L('多餘的連線', 'Redundant Connection'),
      description: L('一棵樹多加了一條邊，變成有一個環。找出拿掉後能變回樹的那條邊（有多條時，回傳最後出現的）。', 'A tree got one extra edge, creating a cycle. Return an edge whose removal leaves a tree (the last such edge in the input).'),
    },
    tree: {
      id: 'graph-valid-tree',
      number: 261,
      title: L('以圖判樹', 'Graph Valid Tree'),
      description: L('n 個節點和一些無向邊，它們能不能構成一棵樹（全部連通、而且沒有環）？', 'Do n nodes and these undirected edges form a valid tree (connected, with no cycle)?'),
    },
  }[variant];
  const finishCount = (st: UfS) => st.n - st.unions;
  const p: Problem<UfI, UfS> = {
    ...meta,
    category: 'graphs',
    difficulty: 'Medium',
    insight: L(
      '併查集（Union-Find）：每個節點記住自己的「父節點」，一路往上走到的根代表它所在的那一組。處理一條邊 (a, b) 時先找兩邊的根：根不同就把兩組合併（把小組的根掛到大組的根下面，樹才不會變高）；根相同代表 a 和 b 早就連通了，這條邊會形成環。',
      'Union-Find: every node stores a parent, and the root you reach by following parents names its group. For an edge (a, b), find both roots: different roots means merge the groups (hang the smaller group\'s root under the larger one\'s so the trees stay shallow); the same root means a and b are already connected, so this edge closes a cycle.',
    ),
    complexity: { time: 'O(E · log V)', space: 'O(V)', why: L('依大小合併讓樹高最多 log V，每次找根 O(log V)；再加上路徑壓縮幾乎是 O(1)。每條邊都重新 BFS 檢查連通是 O(E·(V + E))。', 'Union by size keeps trees at most log V tall, so each find is O(log V); adding path compression makes it nearly O(1). Re-running a BFS per edge is O(E·(V + E)).') },
    examples:
      variant === 'redundant'
        ? [
            { n: 3, edges: [[0, 1], [0, 2], [1, 2]] },
            { n: 5, edges: [[0, 1], [1, 2], [2, 3], [0, 3], [0, 4]] },
            { n: 4, edges: [[0, 1], [1, 2], [2, 3], [1, 3]] },
          ]
        : variant === 'tree'
          ? [
              { n: 5, edges: [[0, 1], [0, 2], [0, 3], [1, 4]] },
              { n: 5, edges: [[0, 1], [1, 2], [2, 3], [1, 3], [1, 4]] },
              { n: 4, edges: [[0, 1], [2, 3]] },
            ]
          : [
              { n: 5, edges: [[0, 1], [1, 2], [3, 4]] },
              { n: 5, edges: [[0, 1], [1, 2], [2, 3], [3, 4]] },
              { n: 6, edges: [[0, 1], [2, 3], [4, 5], [1, 3]] },
            ],
    random() {
      const n = randInt(4, 6);
      if (variant === 'redundant') {
        const edges: [number, number][] = [];
        for (let v = 1; v < n; v++) edges.push([randInt(0, v - 1), v]);
        let a = randInt(0, n - 1);
        let b = randInt(0, n - 1);
        while (a === b || edges.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) {
          a = randInt(0, n - 1);
          b = randInt(0, n - 1);
        }
        edges.splice(randInt(1, edges.length), 0, [Math.min(a, b), Math.max(a, b)]);
        return { n, edges };
      }
      const edges: [number, number][] = [];
      const seen = new Set<string>();
      for (let k = 0; k < randInt(n - 2, n); k++) {
        const a = randInt(0, n - 1);
        const b = randInt(0, n - 1);
        if (a === b || seen.has(`${Math.min(a, b)},${Math.max(a, b)}`)) continue;
        seen.add(`${Math.min(a, b)},${Math.max(a, b)}`);
        edges.push([a, b]);
      }
      return { n, edges: edges.length ? edges : [[0, 1]] };
    },
    validate(x) {
      if (!isObj(x) || typeof x.n !== 'number' || !Number.isInteger(x.n) || x.n < 2 || x.n > 8) return err('n 需要 2–8', 'n must be 2–8');
      if (!pairsOk(x.edges, x.n) || (x.edges as unknown[]).length < 1) return err('edges 需要 [[a, b], ...]，0 ≤ a, b < n，1–10 條', 'edges must be [[a, b], ...] with 0 ≤ a, b < n, 1–10 edges');
      const es = x.edges as number[][];
      if (es.some(([a, b]) => a === b)) return err('不能有自己連自己的邊', 'No self-loops');
      if (new Set(es.map(([a, b]) => `${Math.min(a, b)},${Math.max(a, b)}`)).size !== es.length) return err('不能有重複的邊', 'No duplicate edges');
      if (variant === 'redundant') {
        if (es.length !== x.n) return err('樹多一條邊：邊數要等於 n', 'A tree plus one edge: there must be exactly n edges');
        const adj = Array.from({ length: x.n }, () => [] as number[]);
        es.forEach(([a, b]) => (adj[a].push(b), adj[b].push(a)));
        const seen = new Set([0]);
        const stack = [0];
        while (stack.length) for (const w of adj[stack.pop()!]) if (!seen.has(w)) (seen.add(w), stack.push(w));
        if (seen.size !== x.n) return err('所有節點要連通', 'All nodes must be connected');
      }
      return null;
    },
    formatInput: (i) => `n = ${i.n}, edges = ${JSON.stringify(i.edges)}`,
    init: ({ n, edges }) => ({ n, edges, k: 0, parent: Array.from({ length: n }, (_, i) => i), size: Array(n).fill(1), unions: 0, cycle: null, done: false }),
    isDone: (st) => st.done,
    options: () => [
      { id: 'union', label: L('合併兩組', 'Merge the two groups') },
      { id: 'cycle', label: L('已經同一組：形成環', 'Same group: a cycle') },
    ],
    correct: ufCorrect,
    apply(st, a) {
      const k = st.k + 1;
      if (a === 'cycle') {
        const e = st.edges[st.k];
        if (variant === 'count') return { ...st, k, done: k >= st.edges.length };
        return { ...st, k, cycle: e, done: true };
      }
      const [c, par] = a.split('@')[1].split(',').map(Number);
      const parent = [...st.parent];
      const size = [...st.size];
      parent[c] = par;
      size[par] += size[c];
      return { ...st, k, parent, size, unions: st.unions + 1, done: k >= st.edges.length };
    },
    explain(st, a) {
      const [x, y] = st.edges[st.k];
      const rx = find(st, x);
      const ry = find(st, y);
      if (a === 'cycle')
        return L(
          `${x} 和 ${y} 的根都是 ${rx}，早就連通了，邊 (${x}, ${y}) 會形成環。${variant === 'count' ? '連通分量數不變，跳過。' : variant === 'redundant' ? '它就是多餘的那條邊。' : '有環就不是樹。'}`,
          `${x} and ${y} both have root ${rx}: already connected, so (${x}, ${y}) closes a cycle.${variant === 'count' ? ' The component count is unchanged: skip it.' : variant === 'redundant' ? ' This is the redundant edge.' : ' A cycle means it is not a tree.'}`,
        );
      const [c, par] = a.split('@')[1].split(',').map(Number);
      return L(`${x} 的根是 ${rx}、${y} 的根是 ${ry}，不同組。把較小那組的根 ${c}（${st.size[c]} 個）掛到 ${par}（${st.size[par]} 個）下面。`, `${x} has root ${rx} and ${y} has root ${ry}: different groups. Hang the smaller root ${c} (${st.size[c]} nodes) under ${par} (${st.size[par]} nodes).`);
    },
    whyWrong(st, a) {
      const want = ufCorrect(st)[0];
      return want === 'cycle' ? L('兩個端點已經是同一組了。', 'Both endpoints are already in the same group.') : a === 'cycle' ? L('兩個端點的根不同，還不是同一組。', 'The endpoints have different roots: not the same group yet.') : L('要把小的那組掛到大的那組下面。', 'Hang the smaller group under the larger one.');
    },
    hints(st) {
      const [x, y] = st.edges[st.k];
      return [L(`邊 (${x}, ${y})：沿著箭頭往上找兩邊的根。根一樣就是環，不一樣就合併。`, `Edge (${x}, ${y}): follow the arrows up to both roots. Same root means a cycle; otherwise merge.`), L(`${x} 的根 ${find(st, x)}、${y} 的根 ${find(st, y)}`, `root of ${x}: ${find(st, x)}, root of ${y}: ${find(st, y)}`)];
    },
    scene(st): Layer[] {
      const cur = st.done ? null : st.edges[st.k];
      const marks: Record<number, CellMark> = {};
      const notes: Record<number, string> = {};
      for (let v = 0; v < st.n; v++) if (st.parent[v] === v) notes[v] = `size ${st.size[v]}`;
      if (cur) {
        marks[find(st, cur[0])] = 'good';
        marks[find(st, cur[1])] = 'good';
        marks[cur[0]] = 'focus';
        marks[cur[1]] = 'focus';
      }
      const em: Record<number, CellMark> = {};
      st.edges.forEach((_, i) => (i < st.k ? (em[i] = 'done') : i === st.k && !st.done ? (em[i] = 'focus') : null));
      if (st.cycle) em[st.k - 1] = 'bad';
      return [
        { kind: 'array', id: 'edges', label: L('邊（依序處理）', 'edges (in order)'), values: st.edges.map(([a, b]) => `${a}-${b}`), marks: em },
        {
          kind: 'graph',
          id: 'uf',
          label: L('併查集：箭頭指向父節點，沒有箭頭出去的是根（黃 = 這條邊的兩端，綠 = 它們的根）', 'union-find: arrows point to parents; a node with no outgoing arrow is a root (yellow = edge endpoints, green = their roots)'),
          nodes: Array.from({ length: st.n }, (_, v) => ({ id: v, value: v })),
          edges: st.parent.flatMap((par, v) => (par !== v ? [{ a: v, b: par }] : [])),
          directed: true,
          notes,
          marks,
          dragPrefix: st.done ? undefined : 'n',
          dropPrefix: st.done ? undefined : 'n',
        },
        { kind: 'vars', id: 'v', vars: [{ name: 'components', value: st.n - st.unions, highlight: true }] },
        { kind: 'zones', id: 'zones', zones: [{ id: 'cycle', label: L('♻️ 已經同一組（形成環）', '♻️ Same group (cycle)'), tone: 'bad' }] },
      ];
    },
    drag: {
      instructions: L('看目前這條邊：沿箭頭找兩個端點的根。根不同，就把較小那組的根拖到較大那組的根上（一樣大就隨便）；根相同就點 ♻️。', 'For the current edge, follow arrows to both roots. If they differ, drag the smaller group\'s root onto the larger group\'s root (either way when equal); if they match, tap ♻️.'),
      tapZones: ['cycle'],
      moves(st): DragMove[] {
        return ufCorrect(st).map((a) => {
          if (a === 'cycle') return { action: a, from: TAP, to: 'cycle' };
          const [c, par] = a.split('@')[1].split(',');
          return { action: a, from: `n:${c}`, to: `n:${par}` };
        });
      },
      whyWrong(st, from, to) {
        const [x, y] = st.edges[st.k];
        const rx = find(st, x);
        const ry = find(st, y);
        if (from === TAP) return L(`${x} 的根是 ${rx}、${y} 的根是 ${ry}，不同組，不會形成環，要合併。`, `${x} has root ${rx} and ${y} has root ${ry}: different groups, no cycle. Merge them.`);
        if (rx === ry) return L(`${x} 和 ${y} 的根都是 ${rx}，已經同一組了：點 ♻️。`, `${x} and ${y} share root ${rx}: same group. Tap ♻️.`);
        const c = Number(from.split(':')[1]);
        if (to === 'cycle') return L('兩邊的根不同，不是環。', 'The roots differ: no cycle.');
        const t = Number(to.split(':')[1]);
        if (c !== rx && c !== ry) return L(`要拖的是根。${x} 的根是 ${rx}，${y} 的根是 ${ry}。`, `Drag a root. ${x}'s root is ${rx}; ${y}'s root is ${ry}.`);
        if (t !== rx && t !== ry) return L(`要掛到另一組的根上（${c === rx ? ry : rx}），不是中間的節點。`, `Attach it to the other group's root (${c === rx ? ry : rx}), not an inner node.`);
        if (c === t) return L('拖到另一組的根上。', "Drop it on the other group's root.");
        return L(`${c} 這組有 ${st.size[c]} 個、${t} 這組有 ${st.size[t]} 個：要把小的掛到大的下面，樹才不會變高。`, `Group ${c} has ${st.size[c]} and group ${t} has ${st.size[t]}: hang the smaller under the larger so the tree stays shallow.`);
      },
    },
    result: (st) =>
      variant === 'count'
        ? L(`${finishCount(st)} 個連通分量`, `${finishCount(st)} component(s)`)
        : variant === 'redundant'
          ? L(`多餘的邊：[${st.cycle?.join(', ')}]`, `Redundant edge: [${st.cycle?.join(', ')}]`)
          : st.cycle
            ? L('false：有環', 'false: there is a cycle')
            : L(st.unions === st.n - 1 ? 'true：連通而且沒有環' : `false：沒有全部連通（${st.n - st.unions} 塊）`, st.unions === st.n - 1 ? 'true: connected with no cycle' : `false: not connected (${st.n - st.unions} parts)`),
    code: `def ${variant === 'count' ? 'countComponents' : variant === 'redundant' ? 'findRedundantConnection' : 'validTree'}(self, n, edges):
    parent, size = list(range(n)), [1] * n
    def find(x):
        while parent[x] != x:
            x = parent[x]
        return x
    ${variant === 'count' ? 'comps = n' : variant === 'tree' ? 'unions = 0' : ''}
    for a, b in edges:
        ra, rb = find(a), find(b)
        if ra == rb:
            ${variant === 'count' ? 'continue                     # already connected' : variant === 'redundant' ? 'return [a, b]                # closes the cycle' : 'return False                 # cycle'}
        if size[ra] < size[rb]:
            ra, rb = rb, ra
        parent[rb] = ra; size[ra] += size[rb]   # smaller under larger
        ${variant === 'count' ? 'comps -= 1' : variant === 'tree' ? 'unions += 1' : 'pass'}
    return ${variant === 'count' ? 'comps' : variant === 'tree' ? 'unions == n - 1' : '[]'}`,
    lineOf: { init: 2, union: 14, cycle: 11 },
    answer: (st) => (variant === 'count' ? finishCount(st) : variant === 'redundant' ? st.cycle : !st.cycle && st.unions === st.n - 1),
    verify({ n, edges }, ans) {
      const comps = (es: [number, number][]) => {
        const adj = Array.from({ length: n }, () => [] as number[]);
        es.forEach(([a, b]) => (adj[a].push(b), adj[b].push(a)));
        const seen = new Set<number>();
        let c = 0;
        for (let v = 0; v < n; v++) {
          if (seen.has(v)) continue;
          c++;
          const stack = [v];
          seen.add(v);
          while (stack.length) for (const w of adj[stack.pop()!]) if (!seen.has(w)) (seen.add(w), stack.push(w));
        }
        return c;
      };
      if (variant === 'count') return ans === comps(edges);
      if (variant === 'tree') return ans === (edges.length === n - 1 && comps(edges) === 1);
      // last edge whose removal leaves a connected tree
      let exp: [number, number] | null = null;
      edges.forEach((e, i) => {
        if (comps(edges.filter((_, j) => j !== i)) === 1) exp = e;
      });
      return JSON.stringify(ans) === JSON.stringify(exp);
    },
  };
  return p;
}
export const connectedComponents = makeUf('count');
export const redundantConnection = makeUf('redundant');
export const graphValidTree = makeUf('tree');

// ================================================================ Graph BFS (133, 127)

type BfsS<C> = { ctx: C; adj: number[][]; dist: number[]; parent: number[]; queue: number[]; popped: number[]; done: boolean; hit: boolean };
interface BfsSpec<C> {
  adj(ctx: C): number[][];
  label(ctx: C, v: number): string;
  start(ctx: C): number;
  /** Stop as soon as this node is reached. */
  target?(ctx: C): number;
  graphLabel: L10n;
  explainVisit(st: BfsS<C>, v: number): L10n;
  explainPop(st: BfsS<C>): L10n;
  extraLayers?(st: BfsS<C>): Layer[];
}
const unseenNbrs = <C,>(st: BfsS<C>) => (st.queue.length ? st.adj[st.queue[0]].filter((w) => st.dist[w] === -1) : []);
const bfsCorrect = <C,>(st: BfsS<C>) => {
  const u = unseenNbrs(st);
  return u.length ? u.map((w) => `visit@${w}`) : ['pop'];
};
function bfsInit<C>(spec: BfsSpec<C>, ctx: C): BfsS<C> {
  const adj = spec.adj(ctx);
  const s = spec.start(ctx);
  const dist = adj.map(() => -1);
  dist[s] = 0;
  const hit = spec.target?.(ctx) === s;
  return { ctx, adj, dist, parent: adj.map(() => -1), queue: hit ? [] : [s], popped: [], done: hit, hit };
}
function makeGraphBfs<I, C>(
  meta: Omit<Problem<I, BfsS<C>>, 'init' | 'isDone' | 'options' | 'correct' | 'apply' | 'explain' | 'whyWrong' | 'hints' | 'scene' | 'drag'> & { toCtx: (i: I) => C; spec: BfsSpec<C> },
): Problem<I, BfsS<C>> {
  const { spec } = meta;
  const p: Problem<I, BfsS<C>> = {
    ...meta,
    init: (i) => bfsInit(spec, meta.toCtx(i)),
    isDone: (st) => st.done,
    options: () => [
      { id: 'visit', label: L('鄰居加入佇列', 'Enqueue a neighbour') },
      { id: 'pop', label: L('佇列前端處理完，移出', 'Front done: dequeue') },
    ],
    correct: bfsCorrect,
    apply(st, a) {
      if (a === 'pop') {
        const queue = st.queue.slice(1);
        return { ...st, queue, popped: [...st.popped, st.queue[0]], done: queue.length === 0 };
      }
      const w = Number(a.split('@')[1]);
      const dist = [...st.dist];
      const parent = [...st.parent];
      dist[w] = st.dist[st.queue[0]] + 1;
      parent[w] = st.queue[0];
      const hit = spec.target?.(st.ctx) === w;
      return { ...st, dist, parent, queue: [...st.queue, w], done: hit, hit };
    },
    explain: (st, a) => (a === 'pop' ? spec.explainPop(st) : spec.explainVisit(st, Number(a.split('@')[1]))),
    whyWrong: (st, a) => (bfsCorrect(st)[0] === 'pop' ? L('佇列前端的鄰居都看過了，把它移出。', 'Every neighbour of the front is seen: dequeue it.') : a === 'pop' ? L('佇列前端還有沒看過的鄰居。', 'The front still has unseen neighbours.') : L('要加入哪一個鄰居？把那個節點拖到 ⬇。', 'Which neighbour? Drag that node to ⬇.')),
    hints: (st) => [L('看佇列最前面的節點：它的鄰居裡哪些還沒看過？', 'Look at the queue front: which of its neighbours are unseen?'), L(`還沒看過的鄰居：${unseenNbrs(st).map((w) => spec.label(st.ctx, w)).join('、') || '沒有'}`, `Unseen neighbours: ${unseenNbrs(st).map((w) => spec.label(st.ctx, w)).join(', ') || 'none'}`)],
    scene(st): Layer[] {
      const front = st.queue[0];
      const inQ = new Set(st.queue);
      const marks: Record<number, CellMark> = {};
      const notes: Record<number, string> = {};
      st.adj.forEach((_, v) => {
        if (v === front && !st.done) marks[v] = 'focus';
        else if (inQ.has(v)) marks[v] = 'good';
        else if (st.dist[v] !== -1) marks[v] = 'done';
        if (st.dist[v] !== -1) notes[v] = `d ${st.dist[v]}`;
      });
      if (st.hit) marks[spec.target!(st.ctx)] = 'good';
      const edges: GraphLayer['edges'] = [];
      st.adj.forEach((ws, v) =>
        ws.forEach((w) => {
          if (v < w) edges.push({ a: v, b: w, mark: st.parent[w] === v || st.parent[v] === w ? 'good' : undefined });
        }),
      );
      return [
        { kind: 'graph', id: 'g', label: spec.graphLabel, nodes: st.adj.map((_, v) => ({ id: v, value: spec.label(st.ctx, v) })), edges, notes, marks, dragPrefix: st.done ? undefined : 'n' },
        ...(spec.extraLayers?.(st) ?? []),
        { kind: 'array', id: 'queue', label: L('佇列（最前面 = 正在處理）', 'queue (front = being processed)'), values: st.queue.length ? st.queue.map((v) => spec.label(st.ctx, v)) : ['·'], dragPrefix: st.queue.length && !st.done ? 'q' : undefined, dragMask: st.queue.map((_, i) => i === 0) },
        {
          kind: 'zones',
          id: 'zones',
          zones: [
            { id: 'queue', label: L('⬇ 加入佇列', '⬇ Enqueue'), tone: 'info' },
            { id: 'trash', label: L('🗑️ 移出佇列', '🗑️ Dequeue'), tone: 'trash' },
          ],
        },
      ];
    },
    drag: {
      instructions: L('把佇列最前面節點「還沒看過」的鄰居一個一個拖到 ⬇（順序不限）；都加完了，把佇列最前面拖進 🗑️。', 'Drag each unseen neighbour of the queue front to ⬇ (any order); when none remain, drag the front into 🗑️.'),
      moves(st): DragMove[] {
        const a = bfsCorrect(st);
        return a[0] === 'pop' ? [{ action: 'pop', from: 'q:0', to: 'trash' }] : a.map((x) => ({ action: x, from: `n:${x.split('@')[1]}`, to: 'queue' }));
      },
      whyWrong(st, from, to) {
        if (from === 'q:0') return to !== 'trash' ? L('佇列前端只能拖進 🗑️。', 'The front can only go to 🗑️.') : L('佇列前端還有沒看過的鄰居，先加入佇列。', 'The front still has unseen neighbours; enqueue them first.');
        if (to === 'trash') return L('要移出的是佇列最前面那一個。', 'Only the queue front can be dequeued.');
        const v = Number(from.split(':')[1]);
        const f = st.queue[0];
        if (st.dist[v] !== -1) return L(`${spec.label(st.ctx, v)} 已經看過了（距離 ${st.dist[v]}），不要重複加入。`, `${spec.label(st.ctx, v)} was already seen (distance ${st.dist[v]}).`);
        return L(`${spec.label(st.ctx, v)} 不是佇列前端 ${spec.label(st.ctx, f)} 的鄰居。`, `${spec.label(st.ctx, v)} is not a neighbour of the front ${spec.label(st.ctx, f)}.`);
      },
    },
  };
  return p;
}

// ---------------------------------------------------------------- 133 Clone Graph

/** Unit positions on the same circle GraphView uses, so a partial copy keeps each node in place. */
const circlePos = (n: number) =>
  Object.fromEntries(Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / Math.max(1, n);
    return [i, { x: 0.5 + 0.5 * Math.cos(a), y: 0.5 + 0.5 * Math.sin(a) }];
  }));

type CgI = { adjList: number[][] };
type CgC = { adj: number[][] };
export const cloneGraph = makeGraphBfs<CgI, CgC>({
  id: 'clone-graph',
  number: 133,
  category: 'graphs',
  difficulty: 'Medium',
  title: L('複製圖', 'Clone Graph'),
  description: L('給一個連通無向圖的節點 1，深拷貝整張圖（每個節點和它的鄰居清單）。節點以 1 到 n 編號。', 'Given node 1 of a connected undirected graph, deep-copy the whole graph (each node and its neighbour list). Nodes are numbered 1 to n.'),
  insight: L('用雜湊表記住「原節點 → 複製節點」。BFS 走訪原圖：第一次看到某個鄰居時建立它的複製並放進佇列；處理佇列前端時，把它的複製和所有鄰居的複製連起來。雜湊表同時當作「看過」的紀錄，避免在環上無限複製。', 'Keep a hash map from original to clone. BFS the original: the first time a neighbour is seen, create its clone and queue it; when processing the front, connect its clone to every neighbour\'s clone. The map doubles as the seen set, so cycles are not copied forever.'),
  complexity: { time: 'O(V + E)', space: 'O(V)', why: L('每個節點複製一次、每條邊連兩次（兩個方向）；雜湊表和佇列最多 V 個。', 'Each node is cloned once and each edge connected twice (both directions); the map and queue hold at most V nodes.') },
  examples: [{ adjList: [[2, 4], [1, 3], [2, 4], [1, 3]] }, { adjList: [[2], [1]] }, { adjList: [[2, 3], [1, 3], [1, 2, 4], [3]] }],
  random() {
    const n = randInt(3, 5);
    const es = new Set<string>();
    for (let v = 2; v <= n; v++) es.add(`${randInt(1, v - 1)},${v}`);
    for (let k = 0; k < randInt(0, 2); k++) {
      const a = randInt(1, n);
      const b = randInt(1, n);
      if (a !== b) es.add(`${Math.min(a, b)},${Math.max(a, b)}`);
    }
    const adj = Array.from({ length: n }, () => [] as number[]);
    for (const e of es) {
      const [a, b] = e.split(',').map(Number);
      adj[a - 1].push(b);
      adj[b - 1].push(a);
    }
    return { adjList: adj.map((l) => l.sort((x, y) => x - y)) };
  },
  validate(x) {
    if (!isObj(x) || !Array.isArray(x.adjList) || x.adjList.length < 1 || x.adjList.length > 6) return err('需要 {"adjList": [[2,4],[1,3],...]}，1–6 個節點', 'Expected {"adjList": [[2,4],[1,3],...]}, 1–6 nodes');
    const n = x.adjList.length;
    const adj = x.adjList as unknown[];
    if (!adj.every((l, i) => Array.isArray(l) && l.every((v) => Number.isInteger(v) && v >= 1 && v <= n && v !== i + 1) && new Set(l).size === l.length)) return err('鄰居要是 1 到 n、不能是自己、不能重複', 'Neighbours must be 1..n, not the node itself, without repeats');
    const a = adj as number[][];
    if (!a.every((l, i) => l.every((v) => a[v - 1].includes(i + 1)))) return err('無向圖：如果 a 的鄰居有 b，b 的鄰居也要有 a', 'Undirected: if a lists b, b must list a');
    const seen = new Set([0]);
    const stack = [0];
    while (stack.length) for (const w of a[stack.pop()!]) if (!seen.has(w - 1)) (seen.add(w - 1), stack.push(w - 1));
    if (seen.size !== n) return err('圖要連通', 'The graph must be connected');
    return null;
  },
  formatInput: (i) => `adjList = ${JSON.stringify(i.adjList)}`,
  toCtx: ({ adjList }) => ({ adj: adjList.map((l) => l.map((v) => v - 1)) }),
  spec: {
    adj: (c) => c.adj,
    label: (_c, v) => String(v + 1),
    start: () => 0,
    graphLabel: L('原圖（綠邊 = BFS 第一次發現鄰居的邊；d = 距離）', 'original graph (green = edge where a node was first discovered; d = distance)'),
    explainVisit: (_st, v) => L(`第一次看到節點 ${v + 1}：建立它的複製 ${v + 1}′，記進雜湊表，加入佇列。`, `First time seeing node ${v + 1}: create its clone ${v + 1}′, record it in the map, and queue it.`),
    explainPop: (st) => {
      const f = st.queue[0];
      return L(`節點 ${f + 1} 的鄰居都有複製了：把 ${f + 1}′ 連到 ${st.adj[f].map((w) => `${w + 1}′`).join('、')}，然後移出佇列。`, `Every neighbour of ${f + 1} has a clone: connect ${f + 1}′ to ${st.adj[f].map((w) => `${w + 1}′`).join(', ')}, then dequeue.`);
    },
    extraLayers(st): Layer[] {
      const cloned = st.adj.flatMap((_, v) => (st.dist[v] !== -1 ? [v] : []));
      const done = new Set(st.popped);
      const edges: GraphLayer['edges'] = [];
      st.adj.forEach((ws, v) => ws.forEach((w) => v < w && (done.has(v) || done.has(w)) && edges.push({ a: v, b: w })));
      return [{ kind: 'graph', id: 'clone', label: L('複製出來的圖（處理完一個節點就連上它的邊）', 'cloned graph (edges appear when a node is processed)'), nodes: cloned.map((v) => ({ id: v, value: `${v + 1}′` })), edges, pos: circlePos(st.adj.length) }];
    },
  },
  result: (st) => L(`複製完成：${st.adj.map((_, v) => `${v + 1}′→[${st.adj[v].map((w) => w + 1).join(',')}]`).join(' ')}`, `Cloned: ${st.adj.map((_, v) => `${v + 1}′→[${st.adj[v].map((w) => w + 1).join(',')}]`).join(' ')}`),
  code: `def cloneGraph(self, node: Optional['Node']) -> Optional['Node']:
    if not node:
        return None
    clones = {node: Node(node.val)}
    q = deque([node])
    while q:
        cur = q[0]
        for nb in cur.neighbors:
            if nb not in clones:               # first time seen
                clones[nb] = Node(nb.val)
                q.append(nb)
            clones[cur].neighbors.append(clones[nb])
        q.popleft()
    return clones[node]`,
  lineOf: { init: 5, visit: 10, pop: 13 },
  answer(st) {
    // rebuild the clone's adjacency from the processed nodes
    const done = new Set(st.popped);
    return st.adj.map((ws, v) => (done.has(v) ? ws.map((w) => w + 1) : []));
  },
  verify: ({ adjList }, ans) => JSON.stringify(ans) === JSON.stringify(adjList),
});

// ---------------------------------------------------------------- 127 Word Ladder

type WlI = { beginWord: string; endWord: string; wordList: string[] };
type WlC = { words: string[]; end: number };
const oneApart = (a: string, b: string) => a.length === b.length && [...a].filter((ch, i) => ch !== b[i]).length === 1;

export const wordLadder = makeGraphBfs<WlI, WlC>({
  id: 'word-ladder',
  number: 127,
  category: 'graphs',
  difficulty: 'Hard',
  title: L('單字接龍', 'Word Ladder'),
  description: L('每一步只能改一個字母，而且改完的字要在 wordList 裡。從 beginWord 變到 endWord 最少要經過幾個單字（包括頭尾）？到不了就回傳 0。', 'Each step changes one letter, and every new word must be in wordList. How many words are in the shortest sequence from beginWord to endWord (counting both ends)? Return 0 if impossible.'),
  insight: L('把單字當節點、只差一個字母的單字之間連一條邊，題目就變成無權圖的最短路徑，用 BFS：一層一層往外擴散，第一次走到 endWord 時的層數就是最短距離。', 'Words are nodes and words one letter apart share an edge, so this is a shortest path in an unweighted graph: BFS level by level, and the first time endWord is reached gives the shortest distance.'),
  complexity: { time: 'O(N · L² · 26)', space: 'O(N · L)', why: L('N 個單字、長度 L。每個單字試改每個位置成 26 個字母，再查集合（建字串 O(L)）。兩兩比較單字找鄰居是 O(N² · L)。', 'N words of length L. Each word tries 26 letters at each position, then a set lookup (building the string is O(L)). Comparing every pair of words is O(N² · L).') },
  examples: [
    { beginWord: 'hit', endWord: 'cog', wordList: ['hot', 'dot', 'dog', 'lot', 'log', 'cog'] },
    { beginWord: 'hit', endWord: 'cog', wordList: ['hot', 'dot', 'dog', 'lot', 'log'] },
    { beginWord: 'cat', endWord: 'dog', wordList: ['cot', 'cog', 'dot', 'dog'] },
  ],
  random() {
    const base = pick([['cat', 'cot', 'cog', 'dog', 'dot', 'cut', 'hot'], ['pin', 'pan', 'man', 'mat', 'pat', 'pit', 'tin'], ['red', 'rod', 'rot', 'not', 'nod', 'bed', 'bad']]);
    const list = base.slice(1).filter(() => Math.random() < 0.85);
    return { beginWord: base[0], endWord: list.length ? pick(list) : base[1], wordList: list.length ? list : [base[1]] };
  },
  validate(x) {
    if (!isObj(x) || typeof x.beginWord !== 'string' || typeof x.endWord !== 'string' || !Array.isArray(x.wordList)) return err('需要 {"beginWord": "...", "endWord": "...", "wordList": [...]}', 'Expected {"beginWord": "...", "endWord": "...", "wordList": [...]}');
    const L0 = x.beginWord.length;
    const all = [x.beginWord, x.endWord, ...x.wordList];
    if (L0 < 1 || L0 > 4 || !all.every((w) => typeof w === 'string' && /^[a-z]+$/.test(w) && w.length === L0)) return err('所有單字都要是一樣長的小寫字母（1–4 個）', 'All words must be lowercase and the same length (1–4)');
    if (x.wordList.length < 1 || x.wordList.length > 7 || new Set(x.wordList).size !== x.wordList.length) return err('wordList 需要 1–7 個不重複的單字', 'wordList needs 1–7 distinct words');
    if (x.beginWord === x.endWord) return err('beginWord 和 endWord 要不同', 'beginWord and endWord must differ');
    return null;
  },
  formatInput: (i) => `beginWord = "${i.beginWord}", endWord = "${i.endWord}", wordList = ${JSON.stringify(i.wordList)}`,
  toCtx({ beginWord, endWord, wordList }) {
    const words = [beginWord, ...wordList.filter((w) => w !== beginWord)];
    return { words, end: words.indexOf(endWord) };
  },
  spec: {
    adj: (c) => c.words.map((w) => c.words.flatMap((x, j) => (oneApart(w, x) ? [j] : []))),
    label: (c, v) => c.words[v],
    start: () => 0,
    target: (c) => c.end,
    graphLabel: L('單字圖（只差一個字母就相連；d = 從 beginWord 走幾步）', 'word graph (one letter apart = edge; d = steps from beginWord)'),
    explainVisit: (st, v) => {
      const f = st.queue[0];
      const d = st.dist[f] + 1;
      return v === st.ctx.end
        ? L(`${st.ctx.words[f]} → ${st.ctx.words[v]} 只差一個字母，走到 endWord 了！距離 ${d}，路徑上共 ${d + 1} 個單字。`, `${st.ctx.words[f]} → ${st.ctx.words[v]} differs by one letter: endWord reached! Distance ${d}, so ${d + 1} words.`)
        : L(`${st.ctx.words[f]} → ${st.ctx.words[v]} 只差一個字母，第一次看到，距離 ${d}，加入佇列。`, `${st.ctx.words[f]} → ${st.ctx.words[v]} differs by one letter; first seen at distance ${d}: queue it.`);
    },
    explainPop: (st) => L(`${st.ctx.words[st.queue[0]]} 的鄰居都看過了，移出佇列。${st.queue.length === 1 ? '佇列空了，走不到 endWord。' : ''}`, `Every neighbour of ${st.ctx.words[st.queue[0]]} is seen: dequeue.${st.queue.length === 1 ? ' The queue is empty: endWord is unreachable.' : ''}`),
    extraLayers: (st): Layer[] => [{ kind: 'vars', id: 'v', vars: [{ name: 'endWord', value: st.ctx.end === -1 ? '— (not in wordList)' : st.ctx.words[st.ctx.end], highlight: true }] }],
  },
  result: (st) => (st.hit ? L(`最短 ${st.dist[st.ctx.end] + 1} 個單字`, `Shortest: ${st.dist[st.ctx.end] + 1} words`) : L('走不到：0', 'Unreachable: 0')),
  code: `def ladderLength(self, beginWord: str, endWord: str, wordList: List[str]) -> int:
    words = set(wordList)
    dist, q = {beginWord: 1}, deque([beginWord])
    while q:
        w = q[0]
        for i in range(len(w)):
            for ch in "abcdefghijklmnopqrstuvwxyz":
                nxt = w[:i] + ch + w[i + 1:]
                if nxt in words and nxt not in dist:
                    dist[nxt] = dist[w] + 1
                    if nxt == endWord:
                        return dist[nxt]
                    q.append(nxt)
        q.popleft()
    return 0`,
  lineOf: { init: 3, visit: 10, pop: 14 },
  answer: (st) => (st.hit ? st.dist[st.ctx.end] + 1 : 0),
  verify({ beginWord, endWord, wordList }, ans) {
    const set = new Set(wordList);
    if (!set.has(endWord)) return ans === 0;
    const dist = new Map([[beginWord, 1]]);
    const q = [beginWord];
    while (q.length) {
      const w = q.shift()!;
      for (const x of set)
        if (!dist.has(x) && oneApart(w, x)) {
          dist.set(x, dist.get(w)! + 1);
          q.push(x);
        }
    }
    return ans === (dist.get(endWord) ?? 0);
  },
});
