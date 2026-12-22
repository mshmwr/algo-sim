import { randInt } from '../core/engine';
import { L, type CellMark, type Problem } from '../core/types';
import { err, isIntArray, isObj } from './helpers';
import { heapLayer, hpop, hpush, minCmp } from './heapUtil';

type I = { nums: number[]; k: number };
type S = { nums: number[]; k: number; i: number; heap: number[] };

export const kthLargestArray: Problem<I, S> = {
  id: 'kth-largest-element-in-an-array',
  number: 215,
  category: 'heap',
  difficulty: 'Medium',
  title: L('陣列中的第 K 個最大元素', 'Kth Largest Element in an Array'),
  description: L('不排序，找出陣列裡第 k 大的數（重複的數也算）。', 'Without sorting, find the k-th largest number (duplicates count).'),
  insight: L('維持一個大小 k 的最小堆積，裝「目前最大的 k 個」。每個數字都放進去，超過 k 個就把根（最小的）丟掉。掃完後根就是第 k 大。另一個做法是 Quickselect，平均 O(n)。', 'Keep a size-k min-heap of the largest k seen. Push every number and pop the root whenever the heap exceeds k. At the end the root is the k-th largest. Quickselect is another option, O(n) on average.'),
  complexity: { time: 'O(n log k)', space: 'O(k)', why: L('n 次 push、最多 n 次 pop，堆積大小 k。排序是 O(n log n)；Quickselect 平均 O(n) 但最壞 O(n²)。', 'n pushes and up to n pops on a size-k heap. Sorting is O(n log n); Quickselect averages O(n) but worst-case O(n²).') },
  examples: [
    { nums: [3, 2, 1, 5, 6, 4], k: 2 },
    { nums: [3, 2, 3, 1, 2, 4, 5, 5, 6], k: 4 },
    { nums: [7, 1, 9, 4], k: 3 },
  ],
  random() {
    const nums = Array.from({ length: randInt(5, 8) }, () => randInt(1, 9));
    return { nums, k: randInt(1, 3) };
  },
  validate(x) {
    if (!isObj(x) || !isIntArray(x.nums, 1, 12) || typeof x.k !== 'number' || !Number.isInteger(x.k) || x.k < 1 || x.k > x.nums.length) return err('需要 {"nums": [...], "k": 1 到長度}', 'Expected {"nums": [...], "k": 1..length}');
    return null;
  },
  formatInput: (i) => `nums = [${i.nums.join(', ')}], k = ${i.k}`,
  init: ({ nums, k }) => ({ nums, k, i: 0, heap: [] }),
  isDone: (st) => st.i >= st.nums.length && st.heap.length <= st.k,
  options: () => [
    { id: 'push', label: L('下一個數字放進堆積', 'Push the next number') },
    { id: 'pop', label: L('超過 k 個：丟掉根', 'Over k: pop the root') },
  ],
  correct: (st) => [st.heap.length > st.k ? 'pop' : 'push'],
  apply: (st, a) => (a === 'push' ? { ...st, heap: hpush(st.heap, st.nums[st.i], minCmp), i: st.i + 1 } : { ...st, heap: hpop(st.heap, minCmp) }),
  explain: (st, a) => (a === 'push' ? L(`${st.nums[st.i]} 放進最小堆積。`, `Push ${st.nums[st.i]} into the min-heap.`) : L(`堆積有 ${st.heap.length} 個 > k = ${st.k}，丟掉根 ${st.heap[0]}（最小的，不可能是前 k 大）。`, `${st.heap.length} > k = ${st.k}: pop the root ${st.heap[0]} (the smallest, not in the top k).`)),
  whyWrong: (st, a) => (a === 'push' ? L(`堆積已經超過 k = ${st.k} 個，先丟掉根。`, `The heap exceeds k = ${st.k}; pop the root first.`) : L(`堆積只有 ${st.heap.length} 個，還沒超過 k。`, `The heap has only ${st.heap.length}; not over k.`)),
  hints: (st) => [L('堆積超過 k 個就丟根，否則放下一個數字。', 'Over k: pop the root; otherwise push the next number.'), L(`堆積 ${st.heap.length} 個，k = ${st.k}。`, `Heap ${st.heap.length}, k = ${st.k}.`)],
  scene(st) {
    const done = kthLargestArray.isDone(st);
    const m: Record<number, CellMark> = {};
    st.nums.forEach((_, j) => j < st.i && (m[j] = 'done'));
    if (st.i < st.nums.length) m[st.i] = 'focus';
    return [
      { kind: 'array', id: 'nums', label: L('nums', 'nums'), values: st.nums, marks: m, dragPrefix: done ? undefined : 'x', dragMask: st.nums.map((_, j) => j === st.i) },
      heapLayer(st.heap, { id: 'heap', label: L(`最小堆積（最多 ${st.k} 個）`, `min-heap (at most ${st.k})`), dragRoot: !done }),
      {
        kind: 'zones',
        id: 'zones',
        zones: [
          { id: 'heap', label: L('⬇ 放進堆積', '⬇ Push into the heap'), tone: 'info' },
          { id: 'trash', label: L('🗑️ 丟掉', '🗑️ Pop'), tone: 'trash' },
        ],
      },
    ];
  },
  drag: {
    instructions: L('把下一個數字拖到 ⬇；堆積超過 k 個時，把根拖進 🗑️。最後的根就是第 k 大。', 'Drag the next number to ⬇; when the heap exceeds k, drag its root into 🗑️. The final root is the k-th largest.'),
    moves: (st) => (st.heap.length > st.k ? [{ action: 'pop', from: 'h:0', to: 'trash' }] : [{ action: 'push', from: `x:${st.i}`, to: 'heap' }]),
    whyWrong: (st, from, to) => (from === 'h:0' && to === 'heap' ? L('根已經在堆積裡了。', 'The root is already in the heap.') : (kthLargestArray.whyWrong(st, from.startsWith('x:') ? 'push' : 'pop') ?? L('', ''))),
  },
  result: (st) => L(`第 ${st.k} 大是 ${st.heap[0]}`, `The ${st.k}-th largest is ${st.heap[0]}`),
  code: `def findKthLargest(self, nums: List[int], k: int) -> int:
    heap = []
    for n in nums:
        heapq.heappush(heap, n)
        if len(heap) > k:
            heapq.heappop(heap)     # keep only the k largest
    return heap[0]`,
  lineOf: { init: 2, push: 4, pop: 6 },
  answer: (st) => st.heap[0],
  verify: ({ nums, k }, ans) => ans === [...nums].sort((a, b) => b - a)[k - 1],
};
