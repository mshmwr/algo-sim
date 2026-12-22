import { pick, randInt } from '../core/engine';
import { L, TAP, type CellMark, type DragMove, type GraphLayer, type Layer, type Problem } from '../core/types';
import { heapLayer, hpop, hpush, type Cmp } from './heapUtil';
import { err, isObj } from './helpers';

const INF = Infinity;
const fmt = (d: number) => (d === INF ? '∞' : String(d));
const tripleOk = (x: unknown, n: number, base: number) =>
  Array.isArray(x) && x.length >= 1 && x.length <= 8 && x.every((t) => Array.isArray(t) && t.length === 3 && Number.isInteger(t[0]) && Number.isInteger(t[1]) && t[0] >= base && t[0] < n + base && t[1] >= base && t[1] < n + base && t[0] !== t[1] && Number.isInteger(t[2]) && t[2] >= 1 && t[2] <= 999);
const noDupPairs = (es: number[][]) => new Set(es.map(([a, b]) => `${a},${b}`)).size === es.length;
type EMark = GraphLayer['edges'][number]['mark'];

// ================================================================ 743 Network Delay Time (Dijkstra)

type NdI = { times: [number, number, number][]; n: number; k: number };
type NdS = { n: number; times: [number, number, number][]; best: number[]; fixed: boolean[]; heap: [number, number][]; from: number | null; done: boolean };
const ndLess: Cmp<[number, number]> = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
const ndCands = (st: NdS) => (st.from === null ? [] : st.times.filter(([u, v, w]) => u === st.from && !st.fixed[v] && st.best[u] + w < st.best[v]).map(([, v]) => v));
function ndNorm(st: NdS): NdS {
  if (st.from !== null && !ndCands(st).length) st = { ...st, from: null };
  if (st.from === null && !st.heap.length) st = { ...st, done: true };
  return st;
}
function ndCorrect(st: NdS): string[] {
  const c = ndCands(st);
  if (c.length) return c.map((v) => `relax@${v}`);
  return st.fixed[st.heap[0][1]] ? ['skip'] : ['settle'];
}
const ndAnswer = (st: NdS) => {
  const m = Math.max(...st.best.slice(1));
  return m === INF ? -1 : m;
};

export const networkDelay: Problem<NdI, NdS> = {
  id: 'network-delay-time',
  number: 743,
  category: 'advanced-graphs',
  difficulty: 'Medium',
  title: L('網路延遲時間', 'Network Delay Time'),
  description: L('n 個節點（1 到 n），times[i] = (u, v, w) 表示訊號從 u 傳到 v 要 w 時間。從 k 發出訊號，所有節點都收到要多久？有節點收不到就回傳 −1。', 'n nodes (1 to n); times[i] = (u, v, w) means a signal takes w time from u to v. Sending from k, how long until every node receives it? Return −1 if some node never does.'),
  insight: L(
    'Dijkstra：用最小堆積放 (目前距離, 節點)。每次拿出距離最小的節點；如果它已經確定過了，這是舊紀錄，丟掉；否則它的距離就是最短距離（邊權都是正的，之後不可能更短），確定它，再用它更新鄰居：走這條邊比較短就把新距離放進堆積。答案是所有最短距離的最大值。',
    'Dijkstra: a min-heap of (distance, node). Pop the smallest; if that node is already settled, the entry is stale, so discard it; otherwise its distance is final (with positive weights nothing later can be shorter), so settle it and relax its edges, pushing any neighbour whose distance improves. The answer is the largest shortest distance.',
  ),
  complexity: { time: 'O(E log E)', space: 'O(V + E)', why: L('每條邊最多讓堆積多一筆，push/pop 各 O(log E)。Bellman-Ford 是 O(V·E)；邊權都是正的時候 Dijkstra 比較快。', 'Each edge adds at most one heap entry, with O(log E) push and pop. Bellman-Ford is O(V·E); with positive weights Dijkstra is faster.') },
  examples: [
    { times: [[2, 1, 1], [2, 3, 1], [3, 4, 1]], n: 4, k: 2 },
    { times: [[1, 2, 4], [1, 3, 1], [3, 2, 2], [2, 4, 1], [3, 4, 5]], n: 4, k: 1 },
    { times: [[1, 2, 1]], n: 2, k: 2 },
  ],
  random() {
    const n = randInt(4, 5);
    const times: [number, number, number][] = [];
    const seen = new Set<string>();
    for (let t = 0; t < 12 && times.length < randInt(4, 6); t++) {
      const u = randInt(1, n);
      const v = randInt(1, n);
      if (u === v || seen.has(`${u},${v}`) || seen.has(`${v},${u}`)) continue;
      seen.add(`${u},${v}`);
      times.push([u, v, randInt(1, 6)]);
    }
    return { times, n, k: 1 };
  },
  validate(x) {
    if (!isObj(x) || typeof x.n !== 'number' || !Number.isInteger(x.n) || x.n < 1 || x.n > 6) return err('n 需要 1–6', 'n must be 1–6');
    if (!tripleOk(x.times, x.n, 1) || !noDupPairs(x.times as number[][])) return err('times 需要 [[u, v, w], ...]，1 ≤ u, v ≤ n、u ≠ v、1 ≤ w ≤ 999、不重複，最多 8 條', 'times must be [[u, v, w], ...] with 1 ≤ u, v ≤ n, u ≠ v, 1 ≤ w ≤ 999, no duplicates, at most 8');
    if (typeof x.k !== 'number' || !Number.isInteger(x.k) || x.k < 1 || x.k > x.n) return err('k 要在 1 到 n 之間', 'k must be between 1 and n');
    return null;
  },
  formatInput: (i) => `times = ${JSON.stringify(i.times)}, n = ${i.n}, k = ${i.k}`,
  init({ times, n, k }) {
    const best = Array(n + 1).fill(INF);
    best[k] = 0;
    return { n, times, best, fixed: Array(n + 1).fill(false), heap: [[0, k]], from: null, done: false };
  },
  isDone: (st) => st.done,
  options: () => [
    { id: 'settle', label: L('拿出最近的節點並確定', 'Pop and settle the nearest node') },
    { id: 'skip', label: L('舊紀錄：丟掉', 'Stale entry: discard') },
    { id: 'relax', label: L('更新鄰居的距離', "Relax a neighbour's distance") },
  ],
  correct: ndCorrect,
  apply(st, a) {
    if (a === 'skip') return ndNorm({ ...st, heap: hpop(st.heap, ndLess) });
    if (a === 'settle') {
      const v = st.heap[0][1];
      return ndNorm({ ...st, heap: hpop(st.heap, ndLess), fixed: st.fixed.map((f, i) => f || i === v), from: v });
    }
    const v = Number(a.split('@')[1]);
    const u = st.from!;
    const w = st.times.find(([x, y]) => x === u && y === v)![2];
    const best = [...st.best];
    best[v] = st.best[u] + w;
    return ndNorm({ ...st, best, heap: hpush(st.heap, [best[v], v], ndLess) });
  },
  explain(st, a) {
    if (a === 'skip') return L(`拿出 (${st.heap[0][0]}, 節點 ${st.heap[0][1]})，但節點 ${st.heap[0][1]} 已經確定過了，這是舊紀錄，丟掉。`, `Pop (${st.heap[0][0]}, node ${st.heap[0][1]}), but node ${st.heap[0][1]} is already settled: stale, discard it.`);
    if (a === 'settle') {
      const [d, v] = st.heap[0];
      return L(`拿出距離最小的節點 ${v}（${d}）。它第一次被拿出來，最短距離確定是 ${d}，接著更新它指出去的鄰居。`, `Pop the nearest node ${v} (${d}). Its first pop makes ${d} final; now relax its outgoing edges.`);
    }
    const v = Number(a.split('@')[1]);
    const u = st.from!;
    const w = st.times.find(([x, y]) => x === u && y === v)![2];
    return L(`經過節點 ${u} 到 ${v}：${st.best[u]} + ${w} = ${st.best[u] + w}，比原本的 ${fmt(st.best[v])} 短，更新並放進堆積。`, `Via node ${u} to ${v}: ${st.best[u]} + ${w} = ${st.best[u] + w} beats ${fmt(st.best[v])}; update it and push.`);
  },
  whyWrong(st, a) {
    const want = ndCorrect(st)[0];
    if (want.startsWith('relax')) return L(`節點 ${st.from} 還有鄰居的距離可以更新。`, `Node ${st.from} still has neighbours to relax.`);
    if (want === 'skip') return a === 'settle' ? L(`節點 ${st.heap[0][1]} 已經確定過了，這筆是舊紀錄。`, `Node ${st.heap[0][1]} is already settled; this entry is stale.`) : L('沒有鄰居要更新了，拿堆積的根。', 'Nothing left to relax: pop the heap root.');
    return a === 'skip' ? L(`節點 ${st.heap[0][1]} 是第一次被拿出來，不是舊紀錄。`, `This is node ${st.heap[0][1]}'s first pop, not a stale entry.`) : L('沒有鄰居要更新了，拿堆積的根。', 'Nothing left to relax: pop the heap root.');
  },
  hints: (st) =>
    st.from !== null
      ? [L(`看節點 ${st.from} 指出去的邊：best[${st.from}] + w 比鄰居目前的距離小嗎？`, `Check node ${st.from}'s outgoing edges: is best[${st.from}] + w smaller than the neighbour's distance?`), L(`可以更新的鄰居：${ndCands(st).join('、')}`, `Neighbours to update: ${ndCands(st).join(', ')}`)]
      : [L('拿堆積的根（距離最小的）。如果那個節點已經確定過，就丟掉。', 'Pop the heap root (smallest distance). If that node is settled already, discard it.'), L(`根是 (${st.heap[0]?.join(', ')})`, `Root: (${st.heap[0]?.join(', ')})`)],
  scene(st): Layer[] {
    const marks: Record<number, CellMark> = {};
    const notes: Record<number, string> = {};
    for (let v = 1; v <= st.n; v++) {
      notes[v] = fmt(st.best[v]);
      if (v === st.from) marks[v] = 'focus';
      else if (st.fixed[v]) marks[v] = 'good';
    }
    return [
      {
        kind: 'graph',
        id: 'g',
        label: L('有向圖（邊上的數字 = 傳送時間；節點旁 = 目前最短距離；綠 = 已確定）', 'directed graph (edge numbers = time; next to nodes = best distance; green = settled)'),
        nodes: Array.from({ length: st.n }, (_, i) => ({ id: i + 1, value: i + 1 })),
        edges: st.times.map(([u, v, w]) => ({ a: u, b: v, label: String(w), mark: (u === st.from ? 'focus' : undefined) as EMark })),
        directed: true,
        notes,
        marks,
        dragPrefix: st.done ? undefined : 'n',
      },
      heapLayer(st.heap.map(([d, v]) => `${v}:${d}`), { id: 'heap', label: L('最小堆積（節點:距離）', 'min-heap (node:distance)'), dragRoot: !st.done }),
      {
        kind: 'zones',
        id: 'zones',
        zones: [
          { id: 'heap', label: L('⬇ 更新距離並放進堆積', '⬇ Update and push'), tone: 'info' },
          { id: 'settle', label: L('✅ 確定最短距離', '✅ Settle'), tone: 'good' },
          { id: 'trash', label: L('🗑️ 舊紀錄', '🗑️ Stale'), tone: 'trash' },
        ],
      },
    ];
  },
  drag: {
    instructions: L('把堆積的根拖到 ✅（第一次拿出來）或 🗑️（節點已經確定過）。確定一個節點後，把它「走過去會比較短」的鄰居節點拖到 ⬇，順序不限。', "Drag the heap root to ✅ (first pop) or 🗑️ (node already settled). After settling a node, drag each neighbour it improves to ⬇, in any order."),
    moves(st): DragMove[] {
      const a = ndCorrect(st);
      if (a[0] === 'settle') return [{ action: 'settle', from: 'h:0', to: 'settle' }];
      if (a[0] === 'skip') return [{ action: 'skip', from: 'h:0', to: 'trash' }];
      return a.map((x) => ({ action: x, from: `n:${x.split('@')[1]}`, to: 'heap' }));
    },
    whyWrong(st, from, to) {
      if (from === 'h:0') {
        if (to === 'heap') return L('根已經在堆積裡了。', 'The root is already in the heap.');
        return networkDelay.whyWrong(st, to === 'settle' ? 'settle' : 'skip') ?? L('', '');
      }
      const v = Number(from.split(':')[1]);
      if (to !== 'heap') return L('節點要拖到 ⬇ 來更新距離。', 'Drag nodes to ⬇ to update distances.');
      if (st.from === null) return L('現在要先從堆積拿出距離最小的節點。', 'First pop the nearest node from the heap.');
      const u = st.from;
      if (st.fixed[v]) return L(`節點 ${v} 的最短距離已經確定了。`, `Node ${v} is already settled.`);
      const e = st.times.find(([x, y]) => x === u && y === v);
      if (!e) return L(`節點 ${u} 沒有直接指向 ${v} 的邊。`, `Node ${u} has no edge to ${v}.`);
      return L(`${st.best[u]} + ${e[2]} = ${st.best[u] + e[2]} 沒有比 ${v} 目前的 ${fmt(st.best[v])} 短，不用更新。`, `${st.best[u]} + ${e[2]} = ${st.best[u] + e[2]} is not shorter than ${v}'s ${fmt(st.best[v])}: no update.`);
    },
  },
  result: (st) => (ndAnswer(st) === -1 ? L('有節點收不到：−1', 'Some node is unreachable: −1') : L(`全部收到需要 ${ndAnswer(st)}`, `Everyone receives it after ${ndAnswer(st)}`)),
  code: `def networkDelayTime(self, times: List[List[int]], n: int, k: int) -> int:
    adj = defaultdict(list)
    for u, v, w in times:
        adj[u].append((v, w))
    best, heap, done = {k: 0}, [(0, k)], set()
    while heap:
        d, u = heapq.heappop(heap)
        if u in done:
            continue                        # stale entry
        done.add(u)                         # d is final
        for v, w in adj[u]:
            if v not in done and d + w < best.get(v, inf):
                best[v] = d + w
                heapq.heappush(heap, (d + w, v))
    return max(best.values()) if len(done) == n else -1`,
  lineOf: { init: 5, skip: 9, settle: 10, relax: 13 },
  answer: ndAnswer,
  verify({ times, n, k }, ans) {
    const d = Array(n + 1).fill(INF);
    d[k] = 0;
    for (let r = 0; r < n; r++) for (const [u, v, w] of times) if (d[u] + w < d[v]) d[v] = d[u] + w;
    const m = Math.max(...d.slice(1));
    return ans === (m === INF ? -1 : m);
  },
};

// ================================================================ 787 Cheapest Flights Within K Stops (Bellman-Ford)

type CfI = { n: number; flights: [number, number, number][]; src: number; dst: number; k: number };
type CfS = { n: number; flights: [number, number, number][]; dst: number; k: number; prices: number[]; tmp: number[]; round: number; e: number; done: boolean };
const cfImproves = (st: CfS) => {
  const [u, v, w] = st.flights[st.e];
  return st.prices[u] !== INF && st.prices[u] + w < st.tmp[v];
};
function cfStep(st: CfS, tmp: number[]): CfS {
  const e = st.e + 1;
  if (e < st.flights.length) return { ...st, tmp, e };
  const round = st.round + 1;
  return { ...st, prices: tmp, tmp: [...tmp], e: 0, round, done: round > st.k };
}

export const cheapestFlights: Problem<CfI, CfS> = {
  id: 'cheapest-flights-within-k-stops',
  number: 787,
  category: 'advanced-graphs',
  difficulty: 'Medium',
  title: L('K 站中轉內最便宜的航班', 'Cheapest Flights Within K Stops'),
  description: L('flights[i] = (u, v, price)。從 src 飛到 dst，最多中轉 k 次，最便宜要多少？到不了就回傳 −1。', 'flights[i] = (u, v, price). What is the cheapest way from src to dst with at most k stops? Return −1 if impossible.'),
  insight: L(
    'Bellman-Ford 跑 k + 1 輪：第 i 輪結束時，prices 是「最多搭 i 段航班」的最低價。每一輪都從上一輪的 prices 複製一份 tmp，只用上一輪的 prices 去更新 tmp，這樣同一輪裡不會連續接兩段航班，段數才不會超過限制。',
    'Run Bellman-Ford for k + 1 rounds: after round i, prices holds the cheapest cost using at most i flights. Each round copies prices into tmp and relaxes using only last round\'s prices, so one round never chains two flights and the flight count stays within the limit.',
  ),
  complexity: { time: 'O(k · E)', space: 'O(n)', why: L('k + 1 輪，每輪看每條航線一次。列舉所有最多 k + 1 段的路線是指數級。Dijkstra 不能直接用，因為「比較貴但段數比較少」的路線也可能是答案。', 'k + 1 rounds over every flight. Enumerating all routes of up to k + 1 flights is exponential. Plain Dijkstra fails because a pricier route with fewer stops can still win.') },
  examples: [
    { n: 4, flights: [[0, 1, 100], [1, 2, 100], [2, 0, 100], [1, 3, 600], [2, 3, 200]], src: 0, dst: 3, k: 1 },
    { n: 3, flights: [[0, 1, 100], [1, 2, 100], [0, 2, 500]], src: 0, dst: 2, k: 1 },
    { n: 3, flights: [[0, 1, 100], [1, 2, 100], [0, 2, 500]], src: 0, dst: 2, k: 0 },
  ],
  random() {
    const n = 4;
    const flights: [number, number, number][] = [];
    const seen = new Set<string>();
    for (let t = 0; t < 12 && flights.length < randInt(4, 5); t++) {
      const u = randInt(0, n - 1);
      const v = randInt(0, n - 1);
      if (u === v || seen.has(`${u},${v}`) || seen.has(`${v},${u}`)) continue;
      seen.add(`${u},${v}`);
      flights.push([u, v, randInt(1, 9) * 10]);
    }
    return { n, flights, src: 0, dst: 3, k: randInt(0, 2) };
  },
  validate(x) {
    if (!isObj(x) || typeof x.n !== 'number' || !Number.isInteger(x.n) || x.n < 2 || x.n > 6) return err('n 需要 2–6', 'n must be 2–6');
    if (!tripleOk(x.flights, x.n, 0) || !noDupPairs(x.flights as number[][])) return err('flights 需要 [[u, v, price], ...]，0 ≤ u, v < n、u ≠ v、1 ≤ price ≤ 999、不重複，最多 8 條', 'flights must be [[u, v, price], ...] with 0 ≤ u, v < n, u ≠ v, 1 ≤ price ≤ 999, no duplicates, at most 8');
    for (const key of ['src', 'dst'] as const) if (typeof x[key] !== 'number' || !Number.isInteger(x[key]) || (x[key] as number) < 0 || (x[key] as number) >= x.n) return err(`${key} 要在 0 到 n − 1 之間`, `${key} must be in 0..n − 1`);
    if (x.src === x.dst) return err('src 和 dst 要不同', 'src and dst must differ');
    if (typeof x.k !== 'number' || !Number.isInteger(x.k) || x.k < 0 || x.k > 3) return err('k 需要 0–3', 'k must be 0–3');
    return null;
  },
  formatInput: (i) => `n = ${i.n}, flights = ${JSON.stringify(i.flights)}, src = ${i.src}, dst = ${i.dst}, k = ${i.k}`,
  init({ n, flights, src, dst, k }) {
    const prices = Array(n).fill(INF);
    prices[src] = 0;
    return { n, flights, dst, k, prices, tmp: [...prices], round: 0, e: 0, done: false };
  },
  isDone: (st) => st.done,
  options: () => [
    { id: 'relax', label: L('這條航線比較便宜：更新', 'Cheaper via this flight: update') },
    { id: 'skip', label: L('沒有比較便宜：跳過', 'Not cheaper: skip') },
  ],
  correct: (st) => [cfImproves(st) ? 'relax' : 'skip'],
  apply(st, a) {
    if (a === 'skip') return cfStep(st, st.tmp);
    const [u, v, w] = st.flights[st.e];
    const tmp = [...st.tmp];
    tmp[v] = st.prices[u] + w;
    return cfStep(st, tmp);
  },
  explain(st, a) {
    const [u, v, w] = st.flights[st.e];
    const last = st.e === st.flights.length - 1 ? L(` 第 ${st.round + 1} 輪結束，prices ← tmp。`, ` Round ${st.round + 1} ends: prices ← tmp.`) : L('', '');
    if (a === 'relax') return L(`${u} → ${v}：prices[${u}] + ${w} = ${st.prices[u] + w}，比 tmp[${v}] = ${fmt(st.tmp[v])} 便宜，更新。${last.zh}`, `${u} → ${v}: prices[${u}] + ${w} = ${st.prices[u] + w} beats tmp[${v}] = ${fmt(st.tmp[v])}: update.${last.en}`);
    if (st.prices[u] === INF) return L(`${u} → ${v}：上一輪還到不了 ${u}（∞），不能從它出發。${last.zh}`, `${u} → ${v}: ${u} was unreachable last round (∞), so no flight from it yet.${last.en}`);
    return L(`${u} → ${v}：${st.prices[u]} + ${w} = ${st.prices[u] + w}，沒有比 tmp[${v}] = ${fmt(st.tmp[v])} 便宜，跳過。${last.zh}`, `${u} → ${v}: ${st.prices[u]} + ${w} = ${st.prices[u] + w} does not beat tmp[${v}] = ${fmt(st.tmp[v])}: skip.${last.en}`);
  },
  whyWrong(st) {
    const [u, v, w] = st.flights[st.e];
    if (cfImproves(st)) return L(`prices[${u}] + ${w} = ${st.prices[u] + w} 比 tmp[${v}] = ${fmt(st.tmp[v])} 便宜，要更新。`, `prices[${u}] + ${w} = ${st.prices[u] + w} beats tmp[${v}] = ${fmt(st.tmp[v])}: update.`);
    if (st.prices[u] === INF) return L(`上一輪的 prices[${u}] 是 ∞：還到不了 ${u}，不能從它出發。注意要用上一輪的 prices，不是這一輪的 tmp。`, `Last round's prices[${u}] is ∞: ${u} is not reachable yet. Use last round's prices, not this round's tmp.`);
    return L(`prices[${u}] + ${w} = ${st.prices[u] + w} 沒有比 tmp[${v}] = ${fmt(st.tmp[v])} 便宜。`, `prices[${u}] + ${w} = ${st.prices[u] + w} does not beat tmp[${v}] = ${fmt(st.tmp[v])}.`);
  },
  hints(st) {
    const [u, v, w] = st.flights[st.e];
    return [L('用上一輪的 prices[u] 加上票價，和這一輪的 tmp[v] 比。', "Add the fare to last round's prices[u] and compare with this round's tmp[v]."), L(`prices[${u}] + ${w} = ${st.prices[u] === INF ? '∞' : st.prices[u] + w}，tmp[${v}] = ${fmt(st.tmp[v])}`, `prices[${u}] + ${w} = ${st.prices[u] === INF ? '∞' : st.prices[u] + w}, tmp[${v}] = ${fmt(st.tmp[v])}`)];
  },
  scene(st): Layer[] {
    const cur = st.done ? null : st.flights[st.e];
    const marks: Record<number, CellMark> = {};
    if (cur) {
      marks[cur[0]] = 'focus';
      marks[cur[1]] = 'good';
    }
    const fm: Record<number, CellMark> = {};
    st.flights.forEach((_, i) => (i < st.e ? (fm[i] = 'done') : i === st.e && !st.done ? (fm[i] = 'focus') : null));
    return [
      {
        kind: 'graph',
        id: 'g',
        label: L('航線（邊上的數字 = 票價）', 'flights (edge numbers = fares)'),
        nodes: Array.from({ length: st.n }, (_, v) => ({ id: v, value: v })),
        edges: st.flights.map(([u, v, w], i) => ({ a: u, b: v, label: String(w), mark: (i === st.e && !st.done ? 'focus' : undefined) as EMark })),
        directed: true,
        marks,
        notes: { [st.dst]: 'dst' },
        dragPrefix: st.done ? undefined : 'n',
        dropPrefix: st.done ? undefined : 'n',
      },
      { kind: 'array', id: 'flights', label: L(`第 ${Math.min(st.round + 1, st.k + 1)} / ${st.k + 1} 輪：依序看每條航線`, `round ${Math.min(st.round + 1, st.k + 1)} / ${st.k + 1}: each flight in order`), values: st.flights.map(([u, v, w]) => `${u}→${v}:${w}`), marks: fm, dragPrefix: st.done ? undefined : 'e', dragMask: st.flights.map((_, i) => i === st.e) },
      { kind: 'array', id: 'prices', label: L('prices（上一輪結束時的最低價）', 'prices (cheapest after last round)'), values: st.prices.map(fmt) },
      { kind: 'array', id: 'tmp', label: L('tmp（這一輪更新中）', 'tmp (being updated this round)'), values: st.tmp.map(fmt), marks: cur ? { [cur[1]]: 'focus' } : {} },
      { kind: 'zones', id: 'zones', zones: [{ id: 'trash', label: L('🗑️ 不會比較便宜，跳過', '🗑️ Not cheaper: skip'), tone: 'trash' }] },
    ];
  },
  drag: {
    instructions: L('看目前這條航線 u → v：如果 prices[u] + 票價 比 tmp[v] 便宜，把節點 u 拖到節點 v 上更新；否則把這條航線拖進 🗑️。', 'For the current flight u → v: if prices[u] + fare beats tmp[v], drag node u onto node v; otherwise drag the flight into 🗑️.'),
    moves(st): DragMove[] {
      const [u, v] = st.flights[st.e];
      return cfImproves(st) ? [{ action: 'relax', from: `n:${u}`, to: `n:${v}` }] : [{ action: 'skip', from: `e:${st.e}`, to: 'trash' }];
    },
    whyWrong(st, from, to) {
      const [u, v] = st.flights[st.e];
      if (from.startsWith('e:')) return to === 'trash' ? (cheapestFlights.whyWrong(st, 'skip') ?? L('', '')) : L('航線只能拖進 🗑️ 跳過。', 'A flight can only go to 🗑️.');
      if (to === 'trash') return L('要跳過的話，拖目前這條航線。', 'To skip, drag the current flight.');
      if (from !== `n:${u}` || to !== `n:${v}`) return L(`目前這條航線是 ${u} → ${v}：要更新就把 ${u} 拖到 ${v} 上。`, `The current flight is ${u} → ${v}: to update, drag ${u} onto ${v}.`);
      return cheapestFlights.whyWrong(st, 'relax') ?? L('', '');
    },
  },
  result: (st) => (st.prices[st.dst] === INF ? L('到不了：−1', 'Unreachable: −1') : L(`最便宜 ${st.prices[st.dst]}`, `Cheapest: ${st.prices[st.dst]}`)),
  code: `def findCheapestPrice(self, n, flights, src, dst, k):
    prices = [inf] * n
    prices[src] = 0
    for _ in range(k + 1):
        tmp = prices[:]                     # this round's copy
        for u, v, w in flights:
            if prices[u] != inf and prices[u] + w < tmp[v]:
                tmp[v] = prices[u] + w
        prices = tmp
    return prices[dst] if prices[dst] != inf else -1`,
  lineOf: { init: 3, relax: 8, skip: 7 },
  answer: (st) => (st.prices[st.dst] === INF ? -1 : st.prices[st.dst]),
  verify({ flights, src, dst, k }, ans) {
    let best = INF;
    const go = (u: number, cost: number, used: number) => {
      if (u === dst) return void (best = Math.min(best, cost));
      if (used === k + 1) return;
      for (const [a, b, w] of flights) if (a === u) go(b, cost + w, used + 1);
    };
    go(src, 0, 0);
    return ans === (best === INF ? -1 : best);
  },
};

// ================================================================ 1584 Min Cost to Connect All Points (Prim)

type McI = { points: [number, number][] };
type McS = { pts: [number, number][]; inTree: boolean[]; best: number[]; from: number[]; total: number; edges: [number, number][] };
const man = (a: [number, number], b: [number, number]) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
const mcMin = (st: McS) => {
  const out = st.pts.flatMap((_, v) => (st.inTree[v] ? [] : [v]));
  const m = Math.min(...out.map((v) => st.best[v]));
  return out.filter((v) => st.best[v] === m);
};

export const minCostConnect: Problem<McI, McS> = {
  id: 'min-cost-to-connect-all-points',
  number: 1584,
  category: 'advanced-graphs',
  difficulty: 'Medium',
  title: L('連接所有點的最小費用', 'Min Cost to Connect All Points'),
  description: L('平面上有一些點，連接兩點的費用是曼哈頓距離 |x₁ − x₂| + |y₁ − y₂|。讓所有點都連通的最小總費用是多少？', 'Connecting two points costs their Manhattan distance |x₁ − x₂| + |y₁ − y₂|. What is the minimum total cost to connect every point?'),
  insight: L(
    '這是最小生成樹。Prim 演算法：從一個點開始長出一棵樹，每個還沒加入的點記住「接到樹上最便宜要多少」(best)。每一步把 best 最小的點接上去，再用它更新其他點的 best。',
    'This is a minimum spanning tree. Prim\'s algorithm grows a tree from one point; every point outside it remembers the cheapest way to attach to the tree (best). Each step attaches the point with the smallest best, then uses it to lower other points\' best.',
  ),
  complexity: { time: 'O(n²)', space: 'O(n)', why: L('n 個點每步掃一遍 best，共 n 步。點和點之間全部有邊（n² 條），所以這樣的陣列版 Prim 比用堆積的 O(n² log n) 或 Kruskal 先排序 n² 條邊更快。', 'n steps, each scanning best once. Every pair is an edge (n² edges), so this array version beats heap-based Prim at O(n² log n) or Kruskal sorting n² edges.') },
  examples: [
    { points: [[0, 0], [2, 2], [3, 10], [5, 2], [7, 0]] },
    { points: [[3, 12], [-2, 5], [-4, 1]] },
    { points: [[0, 0], [1, 1], [1, 0], [-1, 1]] },
  ],
  random() {
    const pts: [number, number][] = [];
    while (pts.length < randInt(4, 5)) {
      const p: [number, number] = [randInt(0, 6), randInt(0, 6)];
      if (!pts.some((q) => q[0] === p[0] && q[1] === p[1])) pts.push(p);
    }
    return { points: pts };
  },
  validate(x) {
    if (!isObj(x) || !Array.isArray(x.points) || x.points.length < 1 || x.points.length > 6 || !x.points.every((p) => Array.isArray(p) && p.length === 2 && p.every((v) => Number.isInteger(v) && Math.abs(v) <= 20)))
      return err('需要 {"points": [[x, y], ...]}，1–6 個點，座標絕對值 ≤ 20', 'Expected {"points": [[x, y], ...]}, 1–6 points with |coordinates| ≤ 20');
    if (new Set((x.points as number[][]).map((p) => p.join(','))).size !== x.points.length) return err('點不能重複', 'Points must be distinct');
    return null;
  },
  formatInput: (i) => `points = ${JSON.stringify(i.points)}`,
  init({ points }) {
    return { pts: points, inTree: points.map((_, i) => i === 0), best: points.map((p, i) => (i === 0 ? 0 : man(points[0], p))), from: points.map(() => 0), total: 0, edges: [] };
  },
  isDone: (st) => st.inTree.every(Boolean),
  options: () => [{ id: 'add', label: L('把最便宜的點接上樹', 'Attach the cheapest point') }],
  correct: (st) => mcMin(st).map((v) => `add@${v}`),
  apply(st, a) {
    const v = Number(a.split('@')[1]);
    const inTree = st.inTree.map((t, i) => t || i === v);
    const best = [...st.best];
    const from = [...st.from];
    st.pts.forEach((p, w) => {
      if (!inTree[w] && man(st.pts[v], p) < best[w]) {
        best[w] = man(st.pts[v], p);
        from[w] = v;
      }
    });
    return { ...st, inTree, best, from, total: st.total + st.best[v], edges: [...st.edges, [st.from[v], v]] };
  },
  explain(st, a) {
    const v = Number(a.split('@')[1]);
    return L(`點 ${v} 接到樹上最便宜：經過點 ${st.from[v]}，費用 ${st.best[v]}。接上後，用點 ${v} 更新其他點的 best。`, `Point ${v} is the cheapest to attach: via point ${st.from[v]} for ${st.best[v]}. Then use point ${v} to lower other points' best.`);
  },
  whyWrong: () => L('要接 best 最小的點。', 'Attach the point with the smallest best.'),
  hints: (st) => [L('比較每個還沒接上的點旁邊的數字（best），選最小的。', "Compare the best value of every point outside the tree; pick the smallest."), L(`最小的 best = ${st.best[mcMin(st)[0]]}`, `smallest best = ${st.best[mcMin(st)[0]]}`)],
  scene(st): Layer[] {
    const xs = st.pts.map((p) => p[0]);
    const ys = st.pts.map((p) => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const pos = Object.fromEntries(st.pts.map((p, i) => [i, { x: x1 === x0 ? 0.5 : (p[0] - x0) / (x1 - x0), y: y1 === y0 ? 0.5 : 1 - (p[1] - y0) / (y1 - y0) }]));
    const marks: Record<number, CellMark> = {};
    st.pts.forEach((_, v) => {
      if (st.inTree[v]) marks[v] = 'good';
    });
    const edges: GraphLayer['edges'] = [
      ...st.edges.map(([a, b]) => ({ a, b, mark: 'good' as EMark, label: String(man(st.pts[a], st.pts[b])) })),
      ...st.pts.flatMap((_, v) => (st.inTree[v] ? [] : [{ a: st.from[v], b: v, dashed: true, label: String(st.best[v]) }])),
    ];
    return [
      { kind: 'graph', id: 'g', label: L('點（綠 = 已在樹上；虛線 = 每個點接上樹最便宜的方式和費用）', 'points (green = in the tree; dashed = cheapest way for each point to attach, with its cost)'), nodes: st.pts.map((_, v) => ({ id: v, value: v })), edges, pos, marks, dragPrefix: st.inTree.every(Boolean) ? undefined : 'n' },
      { kind: 'array', id: 'pts', label: L('座標（編號 = 陣列索引）', 'coordinates (id = index)'), values: st.pts.map((p) => `${p[0]},${p[1]}`) },
      { kind: 'vars', id: 'v', vars: [{ name: 'total', value: st.total, highlight: true }] },
      { kind: 'zones', id: 'zones', zones: [{ id: 'tree', label: L('🌲 接上樹', '🌲 Attach to the tree'), tone: 'good' }] },
    ];
  },
  drag: {
    instructions: L('虛線上的數字是每個點接上樹的最低費用。把費用最小的點拖到 🌲（一樣小就任選）。', 'Dashed numbers are each point\'s cheapest attachment cost. Drag the point with the smallest cost to 🌲 (any one when tied).'),
    moves: (st): DragMove[] => mcMin(st).map((v) => ({ action: `add@${v}`, from: `n:${v}`, to: 'tree' })),
    whyWrong(st, from) {
      const v = Number(from.split(':')[1]);
      if (st.inTree[v]) return L(`點 ${v} 已經在樹上了。`, `Point ${v} is already in the tree.`);
      const m = mcMin(st)[0];
      return L(`點 ${v} 最便宜要 ${st.best[v]}，但點 ${m} 只要 ${st.best[m]}：先接最便宜的。`, `Point ${v} costs ${st.best[v]}, but point ${m} costs only ${st.best[m]}: attach the cheapest first.`);
    },
  },
  result: (st) => L(`最小總費用 ${st.total}`, `Minimum total cost ${st.total}`),
  code: `def minCostConnectPoints(self, points: List[List[int]]) -> int:
    n = len(points)
    dist = lambda a, b: abs(a[0] - b[0]) + abs(a[1] - b[1])
    in_tree, best = [False] * n, [inf] * n
    best[0], total = 0, 0
    for _ in range(n):
        v = min((i for i in range(n) if not in_tree[i]), key=lambda i: best[i])
        in_tree[v] = True; total += best[v]      # attach the cheapest
        for w in range(n):
            if not in_tree[w]:
                best[w] = min(best[w], dist(points[v], points[w]))
    return total`,
  lineOf: { init: 5, add: 8 },
  answer: (st) => st.total,
  verify({ points }, ans) {
    // Kruskal
    const n = points.length;
    const es: [number, number, number][] = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) es.push([man(points[i], points[j]), i, j]);
    es.sort((a, b) => a[0] - b[0]);
    const par = points.map((_, i) => i);
    const f = (x: number): number => (par[x] === x ? x : (par[x] = f(par[x])));
    let tot = 0;
    for (const [w, a, b] of es) if (f(a) !== f(b)) ((par[f(a)] = f(b)), (tot += w));
    return ans === tot;
  },
};

// ================================================================ 778 Swim in Rising Water

type SwI = { grid: number[][] };
type SwS = { g: number[][]; heap: [number, number, number][]; seen: boolean[][]; visited: boolean[][]; time: number; from: [number, number] | null; done: boolean };
const swLess: Cmp<[number, number, number]> = (a, b) => a[0] < b[0];
const DIRS: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const swCands = (st: SwS) => {
  if (!st.from) return [];
  const [r, c] = st.from;
  const n = st.g.length;
  return DIRS.map(([dr, dc]) => [r + dr, c + dc] as [number, number]).filter(([y, x]) => y >= 0 && x >= 0 && y < n && x < n && !st.seen[y][x]);
};
const swNorm = (st: SwS): SwS => (st.from && !swCands(st).length ? { ...st, from: null } : st);
const swCorrect = (st: SwS) => {
  const c = swCands(st);
  return c.length ? c.map(([r, x]) => `push@${r},${x}`) : ['pop'];
};

export const swimRisingWater: Problem<SwI, SwS> = {
  id: 'swim-in-rising-water',
  number: 778,
  category: 'advanced-graphs',
  difficulty: 'Hard',
  title: L('水位上升的泳池中游泳', 'Swim in Rising Water'),
  description: L('n×n 方格的數字是高度（0 到 n² − 1 各一個）。時間 t 時水深 t，只能游到高度 ≤ t 的相鄰格子。從左上角游到右下角最早要等到什麼時間？', 'An n×n grid holds heights (each of 0 to n² − 1 once). At time t the water is t deep and you can swim to adjacent cells of height ≤ t. What is the earliest time you can swim from top-left to bottom-right?'),
  insight: L(
    '一條路線要等到「路上最高的那一格」被淹沒才游得過，所以要找「最高點最低」的路線。用類似 Dijkstra 的最小堆積：每次從已經能到的邊界裡，挑高度最低的格子游過去，時間 = 目前為止遇過的最高高度。第一次拿出右下角時，時間就是答案。',
    'A route opens only once its highest cell is under water, so look for the route whose maximum is smallest. Use a Dijkstra-like min-heap: always swim into the lowest cell on the frontier you can reach, with time = the highest height seen so far. The first time the bottom-right cell is popped, that time is the answer.',
  ),
  complexity: { time: 'O(n² log n)', space: 'O(n²)', why: L('每格進堆積一次，push/pop O(log n²) = O(log n)。也可以對答案 t 做二分搜尋、每次 BFS 檢查，O(n² log n)。', 'Each cell enters the heap once with O(log n²) = O(log n) operations. Binary searching t with a BFS check is also O(n² log n).') },
  examples: [
    { grid: [[0, 2], [1, 3]] },
    { grid: [[0, 1, 2, 3, 4], [24, 23, 22, 21, 5], [12, 13, 14, 15, 16], [11, 17, 18, 19, 20], [10, 9, 8, 7, 6]] },
    { grid: [[3, 2], [0, 1]] },
  ],
  random() {
    const vals = Array.from({ length: 9 }, (_, i) => i).sort(() => Math.random() - 0.5);
    return { grid: [vals.slice(0, 3), vals.slice(3, 6), vals.slice(6, 9)] };
  },
  validate(x) {
    if (!isObj(x) || !Array.isArray(x.grid) || x.grid.length < 1 || x.grid.length > 5) return err('需要 {"grid": [[...], ...]}，1–5 列的正方形', 'Expected {"grid": [[...], ...]}, a square of 1–5 rows');
    const n = x.grid.length;
    const g = x.grid as unknown[];
    if (!g.every((r) => Array.isArray(r) && r.length === n && r.every((v) => Number.isInteger(v)))) return err('要是 n×n 的整數方格', 'It must be an n×n grid of integers');
    const flat = (g as number[][]).flat();
    if (new Set(flat).size !== n * n || flat.some((v) => v < 0 || v >= n * n)) return err('0 到 n² − 1 每個數字剛好出現一次', 'Each of 0 to n² − 1 must appear exactly once');
    return null;
  },
  formatInput: (i) => `grid = ${JSON.stringify(i.grid)}`,
  init({ grid }) {
    const seen = grid.map((row) => row.map(() => false));
    seen[0][0] = true;
    return { g: grid, heap: [[grid[0][0], 0, 0]], seen, visited: grid.map((row) => row.map(() => false)), time: 0, from: null, done: false };
  },
  isDone: (st) => st.done,
  options: () => [
    { id: 'pop', label: L('游進最低的格子', 'Swim into the lowest cell') },
    { id: 'push', label: L('相鄰格子放進堆積', 'Push a neighbour') },
  ],
  correct: swCorrect,
  apply(st, a) {
    if (a === 'pop') {
      const [h, r, c] = st.heap[0];
      const visited = st.visited.map((row) => [...row]);
      visited[r][c] = true;
      const time = Math.max(st.time, h);
      const n = st.g.length;
      if (r === n - 1 && c === n - 1) return { ...st, heap: hpop(st.heap, swLess), visited, time, from: null, done: true };
      return swNorm({ ...st, heap: hpop(st.heap, swLess), visited, time, from: [r, c] });
    }
    const [r, c] = a.split('@')[1].split(',').map(Number);
    const seen = st.seen.map((row) => [...row]);
    seen[r][c] = true;
    return swNorm({ ...st, seen, heap: hpush(st.heap, [st.g[r][c], r, c], swLess) });
  },
  explain(st, a) {
    if (a === 'pop') {
      const [h, r, c] = st.heap[0];
      const t = Math.max(st.time, h);
      const n = st.g.length;
      return r === n - 1 && c === n - 1
        ? L(`游到右下角 (${r}, ${c})！路上最高 ${t}，所以最早時間 ${t}。`, `Reached the bottom-right (${r}, ${c})! The highest cell on the way is ${t}, so the earliest time is ${t}.`)
        : L(`邊界上最低的是 (${r}, ${c})，高度 ${h}。游過去，時間 = max(${st.time}, ${h}) = ${t}。`, `The lowest frontier cell is (${r}, ${c}) at height ${h}. Swim there: time = max(${st.time}, ${h}) = ${t}.`);
    }
    const [r, c] = a.split('@')[1].split(',').map(Number);
    return L(`(${r}, ${c}) 是新的相鄰格子（高度 ${st.g[r][c]}），放進堆積。`, `(${r}, ${c}) is a new neighbour (height ${st.g[r][c]}): push it.`);
  },
  whyWrong: (st, a) => (swCorrect(st)[0] === 'pop' ? L('沒有新的相鄰格子了，游進堆積裡最低的格子。', 'No new neighbours: swim into the lowest cell in the heap.') : a === 'pop' ? L('先把剛到的格子周圍的新格子放進堆積。', 'First push the new neighbours of the cell you just reached.') : L('要放哪一格？把那一格拖到 ⬇。', 'Which cell? Drag it to ⬇.')),
  hints: (st) =>
    st.from
      ? [L(`把 (${st.from.join(', ')}) 上下左右還沒放進堆積的格子都放進去。`, `Push every neighbour of (${st.from.join(', ')}) not in the heap yet.`), L(`還有 ${swCands(st).length} 格。`, `${swCands(st).length} left.`)]
      : [L('游進堆積的根：目前能到的格子裡最低的。', 'Swim into the heap root: the lowest reachable cell.'), L(`根的高度 ${st.heap[0]?.[0]}`, `root height ${st.heap[0]?.[0]}`)],
  scene(st): Layer[] {
    const rows: Layer[] = st.g.map((row, r) => {
      const marks: Record<number, CellMark> = {};
      row.forEach((_, c) => {
        if (st.from && st.from[0] === r && st.from[1] === c) marks[c] = 'focus';
        else if (st.visited[r][c]) marks[c] = 'good';
        else if (st.seen[r][c]) marks[c] = 'done';
      });
      return { kind: 'array', id: `row${r}`, label: r === 0 ? L('高度（綠 = 游過，灰 = 在堆積裡等著）', 'heights (green = swum, grey = waiting in the heap)') : L('', ''), values: row, marks, compact: true, dragPrefix: st.done ? undefined : `r${r}` };
    });
    return [
      ...rows,
      heapLayer(st.heap.map(([h]) => h), { id: 'heap', label: L('最小堆積（能到的邊界格子的高度）', 'min-heap (heights of reachable frontier cells)'), dragRoot: !st.done && !st.from }),
      { kind: 'vars', id: 'v', vars: [{ name: 'time', value: st.time, highlight: true }] },
      {
        kind: 'zones',
        id: 'zones',
        zones: [
          { id: 'heap', label: L('⬇ 放進堆積', '⬇ Push'), tone: 'info' },
          { id: 'swim', label: L('🏊 游過去', '🏊 Swim there'), tone: 'good' },
        ],
      },
    ];
  },
  drag: {
    instructions: L('把堆積的根（最低的格子）拖到 🏊 游過去；然後把那一格上下左右還沒進堆積的格子拖到 ⬇（順序不限）。', 'Drag the heap root (lowest cell) to 🏊; then drag each of its neighbours not yet in the heap to ⬇ (any order).'),
    moves(st): DragMove[] {
      const a = swCorrect(st);
      if (a[0] === 'pop') return [{ action: 'pop', from: 'h:0', to: 'swim' }];
      return a.map((x) => {
        const [r, c] = x.split('@')[1].split(',');
        return { action: x, from: `r${r}:${c}`, to: 'heap' };
      });
    },
    whyWrong(st, from, to) {
      if (from === 'h:0') return to !== 'swim' ? L('根要拖到 🏊。', 'The root goes to 🏊.') : L('先把新的相鄰格子放進堆積。', 'Push the new neighbours first.');
      const [r, c] = from.slice(1).split(':').map(Number);
      if (to === 'swim') return L('要游的格子從堆積的根拿（最低的那一格）。', 'Swim into the heap root (the lowest cell).');
      if (!st.from) return L('現在要游進堆積裡最低的格子。', 'Now swim into the lowest cell in the heap.');
      if (st.seen[r][c]) return L(`(${r}, ${c}) 已經在堆積裡或游過了。`, `(${r}, ${c}) is already in the heap or swum.`);
      return L(`只能放 (${st.from.join(', ')}) 上下左右的格子。`, `Only neighbours of (${st.from.join(', ')}) can be pushed.`);
    },
  },
  result: (st) => L(`最早時間 ${st.time}`, `Earliest time ${st.time}`),
  code: `def swimInWater(self, grid: List[List[int]]) -> int:
    n = len(grid)
    heap, seen, time = [(grid[0][0], 0, 0)], {(0, 0)}, 0
    while heap:
        h, r, c = heapq.heappop(heap)           # lowest reachable cell
        time = max(time, h)
        if (r, c) == (n - 1, n - 1):
            return time
        for y, x in [(r+1, c), (r-1, c), (r, c+1), (r, c-1)]:
            if 0 <= y < n and 0 <= x < n and (y, x) not in seen:
                seen.add((y, x))
                heapq.heappush(heap, (grid[y][x], y, x))`,
  lineOf: { init: 3, pop: 6, push: 12 },
  answer: (st) => st.time,
  verify({ grid }, ans) {
    const n = grid.length;
    const ok = (t: number) => {
      if (grid[0][0] > t) return false;
      const seen = new Set(['0,0']);
      const stack: [number, number][] = [[0, 0]];
      while (stack.length) {
        const [r, c] = stack.pop()!;
        if (r === n - 1 && c === n - 1) return true;
        for (const [dr, dc] of DIRS) {
          const y = r + dr;
          const x = c + dc;
          if (y >= 0 && x >= 0 && y < n && x < n && !seen.has(`${y},${x}`) && grid[y][x] <= t) (seen.add(`${y},${x}`), stack.push([y, x]));
        }
      }
      return false;
    };
    let t = 0;
    while (!ok(t)) t++;
    return ans === t;
  },
};

// ================================================================ 269 Alien Dictionary

type AdI = { words: string[] };
type AdS = { words: string[]; letters: string[]; i: number; edges: [string, string][]; phase: 'compare' | 'sort'; indeg: number[]; queue: number[]; order: number[]; queued: boolean[]; invalid: boolean; done: boolean };
const firstDiff = (a: string, b: string) => {
  for (let j = 0; j < Math.min(a.length, b.length); j++) if (a[j] !== b[j]) return j;
  return -1;
};
function adToSort(st: AdS): AdS {
  const indeg = st.letters.map((ch) => st.edges.filter(([, b]) => b === ch).length);
  return { ...st, phase: 'sort', indeg };
}
const adZeros = (st: AdS) => st.indeg.flatMap((d, v) => (d === 0 && !st.queued[v] ? [v] : []));
function adCorrect(st: AdS): string[] {
  if (st.phase === 'compare') {
    const [a, b] = [st.words[st.i], st.words[st.i + 1]];
    const j = firstDiff(a, b);
    if (j >= 0) return ['edge'];
    return a.length > b.length ? ['invalid'] : ['noinfo'];
  }
  const z = adZeros(st);
  if (z.length) return z.map((v) => `enqueue@${v}`);
  return st.queue.length ? ['take'] : ['finish'];
}
const adAnswer = (st: AdS) => (st.invalid || st.order.length < st.letters.length ? '' : st.order.map((v) => st.letters[v]).join(''));

export const alienDictionary: Problem<AdI, AdS> = {
  id: 'alien-dictionary',
  number: 269,
  category: 'advanced-graphs',
  difficulty: 'Hard',
  title: L('火星詞典', 'Alien Dictionary'),
  description: L('外星語言也用英文字母，但順序不同。給一串已經照外星字母順序排好的單字，推出字母的順序；矛盾的話回傳空字串（有多種答案時回傳任一種）。', 'An alien language uses English letters in a different order. Given words already sorted in that order, derive the letter order; return "" if the input is contradictory (any valid order is accepted).'),
  insight: L(
    '相鄰兩個單字裡，第一個不一樣的字母就告訴我們一條規則：上面那個字母排在下面那個前面（只有第一個不同的位置有資訊）。把規則當成有向邊，再做拓撲排序。兩種矛盾：有環；或是上面的單字比較長、而且下面的單字是它的前綴（例如 "abc" 排在 "ab" 前面）。',
    'For each pair of adjacent words, the first differing letter gives one rule: the upper letter comes first (only the first difference carries information). Rules are directed edges; then topologically sort. Two contradictions: a cycle, or a longer word sorted before its own prefix (e.g. "abc" before "ab").',
  ),
  complexity: { time: 'O(C)', space: 'O(U + min(U², N))', why: L('C 是所有單字的總長度：每對相鄰單字最多比較到較短那個的長度。U 是不同字母數，拓撲排序 O(U + 邊數)。試遍所有字母排列是 O(U!·C)。', 'C is the total length of all words: each adjacent pair compares at most the shorter length. U distinct letters; topological sort is O(U + edges). Trying every letter permutation is O(U!·C).') },
  examples: [{ words: ['wrt', 'wrf', 'er', 'ett', 'rftt'] }, { words: ['z', 'x', 'z'] }, { words: ['abc', 'ab'] }],
  random() {
    const alpha = [...'abcd'].sort(() => Math.random() - 0.5);
    const rank = new Map(alpha.map((ch, i) => [ch, i]));
    const words = [...new Set(Array.from({ length: 4 }, () => Array.from({ length: randInt(1, 3) }, () => pick(alpha)).join('')))];
    words.sort((a, b) => {
      for (let j = 0; j < Math.min(a.length, b.length); j++) if (a[j] !== b[j]) return rank.get(a[j])! - rank.get(b[j])!;
      return a.length - b.length;
    });
    if (Math.random() < 0.2 && words.length > 1) [words[0], words[1]] = [words[1], words[0]];
    return { words };
  },
  validate(x) {
    if (!isObj(x) || !Array.isArray(x.words) || x.words.length < 1 || x.words.length > 6 || !x.words.every((w) => typeof w === 'string' && /^[a-z]{1,5}$/.test(w))) return err('需要 {"words": [...]}，1–6 個小寫單字（1–5 個字母）', 'Expected {"words": [...]}, 1–6 lowercase words of 1–5 letters');
    if (new Set((x.words as string[]).join('')).size > 6) return err('不同的字母最多 6 個', 'At most 6 distinct letters');
    return null;
  },
  formatInput: (i) => `words = ${JSON.stringify(i.words)}`,
  init({ words }) {
    const letters = [...new Set(words.join(''))].sort();
    const st: AdS = { words, letters, i: 0, edges: [], phase: 'compare', indeg: [], queue: [], order: [], queued: letters.map(() => false), invalid: false, done: false };
    return words.length < 2 ? adToSort(st) : st;
  },
  isDone: (st) => st.done,
  options: () => [
    { id: 'edge', label: L('記下第一個不同的字母規則', 'Record the first-difference rule') },
    { id: 'noinfo', label: L('看不出順序', 'No information') },
    { id: 'invalid', label: L('順序矛盾', 'Contradiction') },
    { id: 'enqueue', label: L('入度 0 的字母放進佇列', 'Queue an in-degree-0 letter') },
    { id: 'take', label: L('拿出佇列最前面的字母', 'Take the front letter') },
    { id: 'finish', label: L('佇列空了：結束', 'Queue empty: finish') },
  ],
  correct: adCorrect,
  apply(st, a) {
    if (a === 'invalid') return { ...st, invalid: true, done: true };
    if (a === 'edge' || a === 'noinfo') {
      let edges = st.edges;
      if (a === 'edge') {
        const [w1, w2] = [st.words[st.i], st.words[st.i + 1]];
        const j = firstDiff(w1, w2);
        if (!edges.some(([x, y]) => x === w1[j] && y === w2[j])) edges = [...edges, [w1[j], w2[j]]];
      }
      const next = { ...st, edges, i: st.i + 1 };
      return next.i >= st.words.length - 1 ? adToSort(next) : next;
    }
    if (a === 'finish') return { ...st, done: true };
    if (a === 'take') {
      const v = st.queue[0];
      const indeg = [...st.indeg];
      st.edges.forEach(([x, y]) => x === st.letters[v] && indeg[st.letters.indexOf(y)]--);
      return { ...st, indeg, queue: st.queue.slice(1), order: [...st.order, v] };
    }
    const v = Number(a.split('@')[1]);
    return { ...st, queue: [...st.queue, v], queued: st.queued.map((q, i) => q || i === v) };
  },
  explain(st, a) {
    if (st.phase === 'compare') {
      const [w1, w2] = [st.words[st.i], st.words[st.i + 1]];
      const j = firstDiff(w1, w2);
      if (a === 'edge') return L(`"${w1}" 和 "${w2}" 第一個不同的是第 ${j} 個字母：${w1[j]} 排在 ${w2[j]} 前面，記下 ${w1[j]} → ${w2[j]}。`, `"${w1}" and "${w2}" first differ at index ${j}: ${w1[j]} comes before ${w2[j]}. Record ${w1[j]} → ${w2[j]}.`);
      if (a === 'invalid') return L(`"${w1}" 比較長，而且 "${w2}" 是它的前綴，卻排在後面：矛盾，答案是空字串。`, `"${w1}" is longer and "${w2}" is its prefix, yet sorted after it: contradiction, the answer is "".`);
      return L(`"${w1}" 是 "${w2}" 的前綴，沒有不同的字母，看不出任何順序。`, `"${w1}" is a prefix of "${w2}": no differing letter, so no information.`);
    }
    if (a === 'finish') return st.order.length === st.letters.length ? L('所有字母都排好了。', 'Every letter is placed.') : L(`佇列空了，但只排了 ${st.order.length} / ${st.letters.length} 個字母：規則裡有環，矛盾。`, `The queue is empty with only ${st.order.length} / ${st.letters.length} letters placed: the rules have a cycle.`);
    if (a === 'take') return L(`拿出 ${st.letters[st.queue[0]]} 接到答案後面，它指向的字母入度各減 1。`, `Take ${st.letters[st.queue[0]]} into the answer; decrement the letters it points to.`);
    return L(`${st.letters[Number(a.split('@')[1])]} 的入度是 0（沒有字母規定要排在它前面），放進佇列。`, `${st.letters[Number(a.split('@')[1])]} has in-degree 0 (nothing must precede it): queue it.`);
  },
  whyWrong(st, a) {
    const want = adCorrect(st)[0];
    if (st.phase === 'compare') {
      const [w1, w2] = [st.words[st.i], st.words[st.i + 1]];
      const j = firstDiff(w1, w2);
      if (want === 'edge') return L(`第 ${j} 個字母不一樣（${w1[j]} vs ${w2[j]}），看得出順序。`, `They differ at index ${j} (${w1[j]} vs ${w2[j]}), which gives an order.`);
      if (want === 'invalid') return L(`"${w2}" 是 "${w1}" 的前綴卻排在後面，這是矛盾。`, `"${w2}" is a prefix of "${w1}" but comes after it: a contradiction.`);
      return L(`"${w1}" 是 "${w2}" 的前綴，短的排前面很正常，沒有矛盾也沒有資訊。`, `"${w1}" is a prefix of "${w2}"; shorter first is fine, so no contradiction and no information.`);
    }
    if (want.startsWith('enqueue')) return L(`還有入度 0、還沒進佇列的字母：${adZeros(st).map((v) => st.letters[v]).join('、')}。`, `In-degree-0 letters not queued yet: ${adZeros(st).map((v) => st.letters[v]).join(', ')}.`);
    if (want === 'take') return L('沒有新的入度 0 的字母了，拿佇列最前面的。', 'No new in-degree-0 letters: take the queue front.');
    return a === 'take' ? L('佇列是空的。', 'The queue is empty.') : L('佇列空了，該結束了。', 'The queue is empty: finish.');
  },
  hints: (st) =>
    st.phase === 'compare'
      ? [L('從左邊開始比，找兩個單字第一個不一樣的位置。', 'Compare from the left and find the first position where the two words differ.'), L(`"${st.words[st.i]}" vs "${st.words[st.i + 1]}"`, `"${st.words[st.i]}" vs "${st.words[st.i + 1]}"`)]
      : [L('先把入度 0 的字母都放進佇列；沒有了再拿佇列最前面的。', 'Queue every in-degree-0 letter first; then take the queue front.'), L(`入度：${st.letters.map((ch, v) => `${ch}:${st.indeg[v]}`).join(' ')}`, `in-degrees: ${st.letters.map((ch, v) => `${ch}:${st.indeg[v]}`).join(' ')}`)],
  scene(st): Layer[] {
    const wm: Record<number, CellMark> = {};
    st.words.forEach((_, k) => {
      if (st.phase === 'compare' && (k === st.i || k === st.i + 1)) wm[k] = 'focus';
      else if (st.phase === 'sort' || k < st.i) wm[k] = 'done';
    });
    const taken = new Set(st.order);
    const marks: Record<number, CellMark> = {};
    const notes: Record<number, string> = {};
    st.letters.forEach((_, v) => {
      if (st.phase !== 'sort') return;
      if (taken.has(v)) marks[v] = 'done';
      else if (st.queue[0] === v) marks[v] = 'focus';
      else if (st.queued[v]) marks[v] = 'good';
      if (!taken.has(v)) notes[v] = `in ${st.indeg[v]}`;
    });
    const graph: Layer = {
      kind: 'graph',
      id: 'g',
      label: L('字母規則 x → y（x 排在 y 前面）', 'letter rules x → y (x comes before y)'),
      nodes: st.letters.map((ch, v) => ({ id: v, value: ch })),
      edges: st.edges.map(([x, y]) => ({ a: st.letters.indexOf(x), b: st.letters.indexOf(y), mark: (taken.has(st.letters.indexOf(x)) ? 'gone' : undefined) as EMark })),
      directed: true,
      notes,
      marks,
      dragPrefix: st.phase === 'sort' && !st.done ? 'n' : undefined,
    };
    if (st.phase === 'compare') {
      const [w1, w2] = [st.words[st.i], st.words[st.i + 1]];
      return [
        { kind: 'array', id: 'words', label: L('單字（已照外星順序排好）', 'words (sorted in alien order)'), values: st.words, marks: wm },
        { kind: 'array', id: 'w1', label: L(`上面的單字 "${w1}"`, `upper word "${w1}"`), values: [...w1], dragPrefix: st.done ? undefined : 'a' },
        { kind: 'array', id: 'w2', label: L(`下面的單字 "${w2}"`, `lower word "${w2}"`), values: [...w2], dropPrefix: st.done ? undefined : 'b' },
        graph,
        {
          kind: 'zones',
          id: 'zones',
          zones: [
            { id: 'noinfo', label: L('➖ 看不出順序', '➖ No information'), tone: 'info' },
            { id: 'invalid', label: L('⛔ 順序矛盾', '⛔ Contradiction'), tone: 'bad' },
          ],
        },
      ];
    }
    return [
      graph,
      { kind: 'array', id: 'queue', label: L('佇列', 'queue'), values: st.queue.length ? st.queue.map((v) => st.letters[v]) : ['·'], dragPrefix: st.queue.length && !st.done ? 'q' : undefined, dragMask: st.queue.map((_, i) => i === 0) },
      { kind: 'array', id: 'order', label: L('字母順序', 'letter order'), values: st.order.length ? st.order.map((v) => st.letters[v]) : ['·'] },
      {
        kind: 'zones',
        id: 'zones',
        zones: [
          { id: 'queue', label: L('⬇ 放進佇列', '⬇ Queue it'), tone: 'info' },
          { id: 'take', label: L('✅ 接到答案後面', '✅ Append to the order'), tone: 'good' },
          { id: 'end', label: L('🏁 佇列空了', '🏁 Queue empty'), tone: 'good' },
        ],
      },
    ];
  },
  drag: {
    instructions: L(
      '第一階段：比較相鄰兩個單字，把上面單字「第一個不一樣的字母」拖到下面單字同一個位置的字母上，記下一條規則；沒有不一樣的字母時，點 ➖（短的在前，正常）或 ⛔（長的在前，矛盾）。第二階段：拓撲排序，入度 0 的字母拖到 ⬇，再把佇列最前面拖到 ✅，佇列空了點 🏁。',
      'Phase 1: compare adjacent words and drag the upper word\'s first differing letter onto the lower word\'s letter at the same position to record a rule; with no differing letter, tap ➖ (shorter first, fine) or ⛔ (longer first, contradiction). Phase 2: topological sort: drag in-degree-0 letters to ⬇, drag the queue front to ✅, and tap 🏁 when the queue is empty.',
    ),
    tapZones: ['noinfo', 'invalid', 'end'],
    moves(st): DragMove[] {
      const a = adCorrect(st);
      if (a[0] === 'edge') {
        const j = firstDiff(st.words[st.i], st.words[st.i + 1]);
        return [{ action: 'edge', from: `a:${j}`, to: `b:${j}` }];
      }
      if (a[0] === 'noinfo' || a[0] === 'invalid') return [{ action: a[0], from: TAP, to: a[0] }];
      if (a[0] === 'take') return [{ action: 'take', from: 'q:0', to: 'take' }];
      if (a[0] === 'finish') return [{ action: 'finish', from: TAP, to: 'end' }];
      return a.map((x) => ({ action: x, from: `n:${x.split('@')[1]}`, to: 'queue' }));
    },
    whyWrong(st, from, to) {
      if (st.phase === 'compare') {
        const [w1, w2] = [st.words[st.i], st.words[st.i + 1]];
        const j = firstDiff(w1, w2);
        if (from === TAP) return alienDictionary.whyWrong(st, to) ?? L('', '');
        if (j < 0) return L('這兩個單字沒有不一樣的字母：點 ➖ 或 ⛔。', 'These words have no differing letter: tap ➖ or ⛔.');
        const fj = Number(from.split(':')[1]);
        if (fj !== j) return fj < j ? L(`第 ${fj} 個字母兩邊都是 ${w1[fj]}，一樣的字母看不出順序。`, `Index ${fj} is ${w1[fj]} in both: equal letters give no order.`) : L(`第 ${j} 個字母就已經不一樣了，後面的字母不能提供任何資訊。`, `They already differ at index ${j}; later letters carry no information.`);
        return L(`要拖到下面單字同一個位置（第 ${j} 個）的字母上。`, `Drop it on the lower word's letter at the same index (${j}).`);
      }
      if (from === TAP) return alienDictionary.whyWrong(st, 'finish') ?? L('', '');
      if (from === 'q:0') return to !== 'take' ? L('佇列最前面的字母拖到 ✅。', 'The queue front goes to ✅.') : (alienDictionary.whyWrong(st, 'take') ?? L('', ''));
      const v = Number(from.split(':')[1]);
      if (to !== 'queue') return L('字母要先放進佇列，再從佇列前面拿。', 'Queue letters first, then take them from the front.');
      if (taken(st, v)) return L(`${st.letters[v]} 已經排好了。`, `${st.letters[v]} is already placed.`);
      if (st.queued[v]) return L(`${st.letters[v]} 已經在佇列裡了。`, `${st.letters[v]} is already queued.`);
      return L(`${st.letters[v]} 前面還有 ${st.indeg[v]} 個字母沒排（入度 ${st.indeg[v]}）。`, `${st.indeg[v]} letter(s) must still precede ${st.letters[v]} (in-degree ${st.indeg[v]}).`);
    },
  },
  result: (st) => (adAnswer(st) ? L(`字母順序 "${adAnswer(st)}"`, `Letter order "${adAnswer(st)}"`) : L('矛盾：""', 'Contradiction: ""')),
  code: `def alienOrder(self, words: List[str]) -> str:
    adj = {ch: set() for w in words for ch in w}
    for w1, w2 in zip(words, words[1:]):
        j = next((j for j in range(min(len(w1), len(w2))) if w1[j] != w2[j]), -1)
        if j == -1:
            if len(w1) > len(w2):
                return ""                       # longer word before its prefix
            continue                            # no information
        adj[w1[j]].add(w2[j])                   # w1[j] comes before w2[j]
    indeg = {ch: 0 for ch in adj}
    for ch in adj:
        for nxt in adj[ch]: indeg[nxt] += 1
    q, order = deque(ch for ch in adj if indeg[ch] == 0), []
    while q:
        ch = q.popleft(); order.append(ch)
        for nxt in adj[ch]:
            indeg[nxt] -= 1
            if indeg[nxt] == 0: q.append(nxt)
    return "".join(order) if len(order) == len(adj) else ""`,
  lineOf: { init: 2, edge: 9, noinfo: 8, invalid: 7, enqueue: 18, take: 15, finish: 19 },
  answer: adAnswer,
  verify({ words }, ans) {
    const letters = [...new Set(words.join(''))];
    const sortedUnder = (order: string) => {
      const rank = new Map([...order].map((ch, i) => [ch, i]));
      return words.every((w, k) => {
        if (k === 0) return true;
        const p = words[k - 1];
        const j = firstDiff(p, w);
        return j === -1 ? p.length <= w.length : rank.get(p[j])! < rank.get(w[j])!;
      });
    };
    const perms = (xs: string[]): string[] => (xs.length <= 1 ? [xs.join('')] : xs.flatMap((x, i) => perms(xs.filter((_, j) => j !== i)).map((r) => x + r)));
    const exists = perms(letters).some(sortedUnder);
    if (!exists) return ans === '';
    const a = ans as string;
    return a.length === letters.length && new Set(a).size === letters.length && letters.every((ch) => a.includes(ch)) && sortedUnder(a);
  },
};
const taken = (st: AdS, v: number) => st.order.includes(v);

// ================================================================ 332 Reconstruct Itinerary

type RiI = { tickets: [string, string][] };
type RiS = { tickets: [string, string][]; used: boolean[]; stack: string[]; res: string[] };
const riAvail = (st: RiS) => {
  const top = st.stack[st.stack.length - 1];
  const idx = st.tickets.flatMap((t, i) => (!st.used[i] && t[0] === top ? [i] : []));
  if (!idx.length) return [];
  const m = idx.map((i) => st.tickets[i][1]).sort()[0];
  return idx.filter((i) => st.tickets[i][1] === m);
};
const riCorrect = (st: RiS) => {
  const a = riAvail(st);
  return a.length ? a.map((i) => `fly@${i}`) : ['land'];
};

export const reconstructItinerary: Problem<RiI, RiS> = {
  id: 'reconstruct-itinerary',
  number: 332,
  category: 'advanced-graphs',
  difficulty: 'Hard',
  title: L('重新安排行程', 'Reconstruct Itinerary'),
  description: L('給一些機票 (出發, 抵達)，從 JFK 出發、每張票剛好用一次，排出行程。有多種行程時，回傳字典序最小的。', 'Given tickets (from, to), build an itinerary from JFK that uses every ticket exactly once. If several exist, return the lexicographically smallest.'),
  insight: L(
    '這是找「一筆畫」（尤拉路徑）。Hierholzer 演算法：用堆疊，從目前所在的機場一直飛「字典序最小、還沒用過」的票；飛到沒有票的機場就卡住了，把它從堆疊拿出來放到行程的最前面（倒著建）。繞進死路的那一段會被放在最後，所以照字典序貪心也不會漏掉票。',
    'This is an Eulerian path. Hierholzer\'s algorithm: with a stack, keep flying the smallest unused ticket from the current airport; at an airport with no tickets left you are stuck, so pop it onto the front of the itinerary (built backwards). A dead-end detour lands at the end, so greedy lexical choice never strands a ticket.',
  ),
  complexity: { time: 'O(E log E)', space: 'O(E)', why: L('每張票用一次；把每個機場的目的地排序 O(E log E)。一般回溯法遇到死路要退回重試，最壞是指數級。', 'Each ticket is used once; sorting destinations is O(E log E). Plain backtracking retries dead ends and is exponential in the worst case.') },
  examples: [
    { tickets: [['MUC', 'LHR'], ['JFK', 'MUC'], ['SFO', 'SJC'], ['LHR', 'SFO']] },
    { tickets: [['JFK', 'SFO'], ['JFK', 'ATL'], ['SFO', 'ATL'], ['ATL', 'JFK'], ['ATL', 'SFO']] },
    { tickets: [['JFK', 'KUL'], ['JFK', 'NRT'], ['NRT', 'JFK']] },
  ],
  random() {
    const ports = ['JFK', 'ATL', 'SFO', 'LAX'];
    let cur = 'JFK';
    const tickets: [string, string][] = [];
    for (let k = 0; k < randInt(4, 5); k++) {
      const nxt = pick(ports.filter((p) => p !== cur));
      tickets.push([cur, nxt]);
      cur = nxt;
    }
    return { tickets: tickets.sort(() => Math.random() - 0.5) };
  },
  validate(x) {
    if (!isObj(x) || !Array.isArray(x.tickets) || x.tickets.length < 1 || x.tickets.length > 7 || !x.tickets.every((t) => Array.isArray(t) && t.length === 2 && t.every((p) => typeof p === 'string' && /^[A-Z]{3}$/.test(p)) && t[0] !== t[1]))
      return err('需要 {"tickets": [["JFK","SFO"], ...]}，1–7 張、機場是 3 個大寫字母', 'Expected {"tickets": [["JFK","SFO"], ...]}, 1–7 tickets with 3-letter airports');
    // must have an itinerary from JFK using every ticket
    const ts = x.tickets as [string, string][];
    const used = ts.map(() => false);
    const go = (at: string, k: number): boolean => k === ts.length || ts.some((t, i) => !used[i] && t[0] === at && ((used[i] = true), go(t[1], k + 1) || ((used[i] = false), false)));
    if (!go('JFK', 0)) return err('這些機票排不出一個從 JFK 出發、每張都用到的行程', 'No itinerary from JFK uses every ticket');
    return null;
  },
  formatInput: (i) => `tickets = ${JSON.stringify(i.tickets)}`,
  init: ({ tickets }) => ({ tickets, used: tickets.map(() => false), stack: ['JFK'], res: [] }),
  isDone: (st) => st.stack.length === 0,
  options: () => [
    { id: 'fly', label: L('飛字典序最小的票', 'Fly the smallest ticket') },
    { id: 'land', label: L('沒票了：放到行程最前面', 'No tickets: prepend to the itinerary') },
  ],
  correct: riCorrect,
  apply(st, a) {
    if (a === 'land') return { ...st, stack: st.stack.slice(0, -1), res: [st.stack[st.stack.length - 1], ...st.res] };
    const i = Number(a.split('@')[1]);
    return { ...st, used: st.used.map((u, j) => u || j === i), stack: [...st.stack, st.tickets[i][1]] };
  },
  explain(st, a) {
    const top = st.stack[st.stack.length - 1];
    if (a === 'land') return L(`${top} 沒有沒用過的票了，卡住：把 ${top} 從堆疊拿出來，放到行程最前面。`, `${top} has no unused tickets: pop it and put it at the front of the itinerary.`);
    const i = Number(a.split('@')[1]);
    return L(`從 ${top} 出發的票裡，${st.tickets[i][1]} 字典序最小：飛過去，推進堆疊。`, `Among tickets from ${top}, ${st.tickets[i][1]} is smallest: fly there and push it.`);
  },
  whyWrong: (st, a) => (riCorrect(st)[0] === 'land' ? L(`${st.stack[st.stack.length - 1]} 沒有可以用的票了。`, `${st.stack[st.stack.length - 1]} has no tickets left.`) : a === 'land' ? L(`${st.stack[st.stack.length - 1]} 還有沒用過的票。`, `${st.stack[st.stack.length - 1]} still has unused tickets.`) : L('要用哪一張票？把那張票拖到堆疊。', 'Which ticket? Drag it to the stack.')),
  hints: (st) => [L('看堆疊最上面的機場：從它出發、還沒用過的票裡，選目的地字典序最小的。都沒有就把它放進行程。', 'Look at the airport on top of the stack: among its unused tickets pick the smallest destination. If none, move it to the itinerary.'), L(`目前在 ${st.stack[st.stack.length - 1] ?? '—'}`, `At ${st.stack[st.stack.length - 1] ?? '—'}`)],
  scene(st): Layer[] {
    const ports = [...new Set(st.tickets.flat())].sort();
    const top = st.stack[st.stack.length - 1];
    const tm: Record<number, CellMark> = {};
    st.tickets.forEach((t, i) => (st.used[i] ? (tm[i] = 'gone') : t[0] === top ? (tm[i] = 'focus') : null));
    const done = st.stack.length === 0;
    return [
      {
        kind: 'graph',
        id: 'g',
        label: L('機票（淡 = 用過了）', 'tickets (faint = used)'),
        nodes: ports.map((p, v) => ({ id: v, value: p })),
        edges: st.tickets.map(([a, b], i) => ({ a: ports.indexOf(a), b: ports.indexOf(b), mark: (st.used[i] ? 'gone' : undefined) as EMark })),
        directed: true,
        marks: top ? { [ports.indexOf(top)]: 'focus' } : {},
      },
      { kind: 'array', id: 'tickets', label: L('機票（黃 = 從目前機場出發）', 'tickets (yellow = from the current airport)'), values: st.tickets.map(([a, b]) => `${a}→${b}`), marks: tm, dragPrefix: done ? undefined : 't', dragMask: st.used.map((u) => !u) },
      { kind: 'stack', id: 'stack', label: L('堆疊（最上面 = 目前所在的機場）', 'stack (top = current airport)'), items: st.stack, dragPrefix: done ? undefined : 's', dropId: done ? undefined : 'stack' },
      { kind: 'array', id: 'res', label: L('行程（從後面往前建）', 'itinerary (built back to front)'), values: st.res.length ? st.res : ['·'] },
      { kind: 'zones', id: 'zones', zones: [{ id: 'res', label: L('⬅ 放到行程最前面', '⬅ Prepend to the itinerary'), tone: 'good' }] },
    ];
  },
  drag: {
    instructions: L('從堆疊最上面的機場出發的票裡，把目的地字典序最小的那張拖到堆疊；如果沒有票了，把堆疊最上面的機場拖到 ⬅ 放進行程。', 'Drag the ticket from the top airport with the smallest destination onto the stack; if it has no tickets left, drag the top airport to ⬅.'),
    moves(st): DragMove[] {
      const a = riCorrect(st);
      if (a[0] === 'land') return [{ action: 'land', from: `s:${st.stack.length - 1}`, to: 'res' }];
      return a.map((x) => ({ action: x, from: `t:${x.split('@')[1]}`, to: 'stack' }));
    },
    whyWrong(st, from, to) {
      const top = st.stack[st.stack.length - 1];
      if (from.startsWith('s:')) {
        if (to !== 'res') return L('堆疊裡的機場只能拖到 ⬅。', 'Stack airports can only go to ⬅.');
        if (Number(from.split(':')[1]) !== st.stack.length - 1) return L('只能拿堆疊最上面的機場。', 'Only the top airport can be moved.');
        return L(`${top} 還有沒用過的票，先飛出去。`, `${top} still has unused tickets; fly first.`);
      }
      const i = Number(from.split(':')[1]);
      if (to !== 'stack') return L('機票要拖到堆疊。', 'Tickets go onto the stack.');
      if (st.tickets[i][0] !== top) return L(`這張票從 ${st.tickets[i][0]} 出發，但你現在在 ${top}。`, `This ticket leaves from ${st.tickets[i][0]}, but you are at ${top}.`);
      const best = riAvail(st)[0];
      return L(`照字典序，${st.tickets[best][1]} 比 ${st.tickets[i][1]} 小，先飛 ${st.tickets[best][1]}。`, `${st.tickets[best][1]} comes before ${st.tickets[i][1]} lexically: fly there first.`);
    },
  },
  result: (st) => L(`行程：${st.res.join(' → ')}`, `Itinerary: ${st.res.join(' → ')}`),
  code: `def findItinerary(self, tickets: List[List[str]]) -> List[str]:
    adj = defaultdict(list)
    for a, b in sorted(tickets, reverse=True):
        adj[a].append(b)                    # pop() gives the smallest
    stack, res = ["JFK"], []
    while stack:
        if adj[stack[-1]]:
            stack.append(adj[stack[-1]].pop())
        else:
            res.append(stack.pop())         # stuck: goes to the front
    return res[::-1]`,
  lineOf: { init: 5, fly: 8, land: 10 },
  answer: (st) => st.res,
  verify({ tickets }, ans) {
    const sorted = tickets.map((t, i) => [t, i] as const).sort((a, b) => (a[0][1] < b[0][1] ? -1 : a[0][1] > b[0][1] ? 1 : 0));
    const used = tickets.map(() => false);
    const path = ['JFK'];
    const go = (at: string): boolean => {
      if (path.length === tickets.length + 1) return true;
      for (const [t, i] of sorted) {
        if (used[i] || t[0] !== at) continue;
        used[i] = true;
        path.push(t[1]);
        if (go(t[1])) return true;
        path.pop();
        used[i] = false;
      }
      return false;
    };
    go('JFK');
    return JSON.stringify(ans) === JSON.stringify(path);
  },
};
