import { randInt } from '../core/engine';
import { L, type Problem } from '../core/types';
import { err, isObj } from './helpers';
import { heapify, heapLayer, hpop, type Cmp } from './heapUtil';

type P = [number, number];
type I = { points: P[]; k: number };
type S = { heap: P[]; k: number; out: P[] };

const d2 = ([x, y]: P) => x * x + y * y;
const less: Cmp<P> = (a, b) => d2(a) < d2(b) || (d2(a) === d2(b) && (a[0] < b[0] || (a[0] === b[0] && a[1] < b[1])));
const fmt = (p: P) => `(${p[0]},${p[1]})`;

export const kClosestPoints: Problem<I, S> = {
  id: 'k-closest-points-to-origin',
  number: 973,
  category: 'heap',
  difficulty: 'Medium',
  title: L('最接近原點的 K 個點', 'K Closest Points to Origin'),
  description: L('找出離原點 (0, 0) 最近的 k 個點。', 'Find the k points closest to the origin (0, 0).'),
  insight: L('距離只要比較 x² + y²（不用開根號）。把所有點依距離放進最小堆積，根就是最近的點；pop k 次就拿到最近的 k 個。也可以維持大小 k 的最大堆積，空間更省。', 'Compare x² + y² (no square root needed). Put every point in a min-heap by distance: the root is the closest; pop k times for the k closest. A size-k max-heap also works and saves space.'),
  complexity: { time: 'O(n + k log n)', space: 'O(n)', why: L('heapify 是 O(n)，pop k 次各 O(log n)。全部排序是 O(n log n)；大小 k 的最大堆積是 O(n log k)、空間 O(k)。', 'heapify is O(n) and k pops are O(log n) each. Sorting everything is O(n log n); a size-k max-heap is O(n log k) with O(k) space.') },
  examples: [
    { points: [[1, 3], [-2, 2]], k: 1 },
    { points: [[3, 3], [5, -1], [-2, 4]], k: 2 },
    { points: [[0, 1], [2, 2], [-1, -1], [3, 0], [1, -2]], k: 3 },
  ],
  random() {
    const n = randInt(3, 6);
    return { points: Array.from({ length: n }, () => [randInt(-4, 4), randInt(-4, 4)] as P), k: randInt(1, n - 1) };
  },
  validate(x) {
    if (!isObj(x) || !Array.isArray(x.points) || x.points.length < 1 || x.points.length > 8 || !x.points.every((p) => Array.isArray(p) && p.length === 2 && p.every((v) => Number.isInteger(v) && Math.abs(v) <= 20)))
      return err('需要 {"points": [[x, y], ...], "k": 整數}，1–8 個點', 'Expected {"points": [[x, y], ...], "k": int}, 1–8 points');
    if (typeof x.k !== 'number' || !Number.isInteger(x.k) || x.k < 1 || x.k > x.points.length) return err('k 要在 1 到點數之間', 'k must be between 1 and the number of points');
    return null;
  },
  formatInput: (i) => `points = ${JSON.stringify(i.points)}, k = ${i.k}`,
  init: ({ points, k }) => ({ heap: heapify(points, less), k, out: [] }),
  isDone: (st) => st.out.length >= st.k,
  options: () => [{ id: 'take', label: L('拿出最近的點', 'Take the closest point') }],
  correct: () => ['take'],
  apply: (st) => ({ ...st, out: [...st.out, st.heap[0]], heap: hpop(st.heap, less) }),
  explain: (st) => L(`根 ${fmt(st.heap[0])} 的距離² = ${d2(st.heap[0])}，是剩下的點裡最近的，放進答案。`, `The root ${fmt(st.heap[0])} has distance² ${d2(st.heap[0])}, the closest remaining. Add it.`),
  whyWrong: () => null,
  hints: (st) => [L('最小堆積的根就是最近的點。', "The min-heap's root is the closest point."), L(`還要拿 ${st.k - st.out.length} 個。`, `${st.k - st.out.length} more to take.`)],
  scene(st) {
    const done = st.out.length >= st.k;
    return [
      heapLayer(st.heap.map((p) => `${fmt(p)}`), { id: 'heap', label: L('最小堆積（依 x² + y²；根 = 最近的點）', 'min-heap by x² + y² (root = closest)'), dragRoot: !done }),
      { kind: 'array', id: 'd', label: L('堆積裡每個點的距離²', 'distance² of each point in the heap'), values: st.heap.length ? st.heap.map(d2) : ['·'] },
      { kind: 'set', id: 'out', label: L(`答案（要 ${st.k} 個）`, `answer (need ${st.k})`), items: st.out.map(fmt) },
      { kind: 'zones', id: 'zones', zones: [{ id: 'out', label: L('📥 放進答案', '📥 Add to the answer'), tone: 'good' }] },
    ];
  },
  drag: {
    instructions: L('把最小堆積的根（目前最近的點）拖到 📥，拿滿 k 個。', 'Drag the min-heap root (the closest point left) to 📥 until you have k.'),
    moves: () => [{ action: 'take', from: 'h:0', to: 'out' }],
    whyWrong: () => L('只能拿根：它是剩下的點裡最近的。', 'Only the root can be taken: it is the closest left.'),
  },
  result: (st) => L(`最近的 ${st.k} 個點：${st.out.map(fmt).join(' ')}`, `The ${st.k} closest: ${st.out.map(fmt).join(' ')}`),
  code: `def kClosest(self, points: List[List[int]], k: int) -> List[List[int]]:
    heap = [(x * x + y * y, x, y) for x, y in points]
    heapq.heapify(heap)
    res = []
    for _ in range(k):
        d, x, y = heapq.heappop(heap)     # closest remaining
        res.append([x, y])
    return res`,
  lineOf: { init: 3, take: 6 },
  answer: (st) => st.out.map(d2).sort((a, b) => a - b),
  verify: ({ points, k }, ans) => JSON.stringify(ans) === JSON.stringify(points.map(d2).sort((a, b) => a - b).slice(0, k)),
};
