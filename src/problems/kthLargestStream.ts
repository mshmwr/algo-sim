import { randInt } from '../core/engine';
import { L, type CellMark, type Problem } from '../core/types';
import { err, isIntArray, isObj } from './helpers';
import { heapLayer, hpop, hpush, minCmp } from './heapUtil';

type I = { k: number; nums: number[]; adds: number[] };
/** All numbers in arrival order (initial nums, then adds); i = next to push. */
type S = { k: number; seq: number[]; init: number; i: number; heap: number[]; out: number[] };

export const kthLargestStream: Problem<I, S> = {
  id: 'kth-largest-element-in-a-stream',
  number: 703,
  category: 'heap',
  difficulty: 'Easy',
  title: L('資料流中的第 K 大元素', 'Kth Largest Element in a Stream'),
  description: L('數字一個一個進來，每次 add 之後回傳目前所有數字裡第 k 大的。', 'Numbers arrive one by one; after each add, return the k-th largest so far.'),
  insight: L('只留「最大的 k 個」就好，用大小 k 的最小堆積：根就是這 k 個裡最小的，也就是第 k 大。新數字先放進去，超過 k 個就把根（最小的）丟掉。', 'Keep only the k largest numbers in a size-k min-heap: its root is the smallest of them, which is exactly the k-th largest. Push each new number; if the heap exceeds k, pop the root.'),
  complexity: { time: 'O(log k)', space: 'O(k)', why: L('每次 add 只做一次 push、最多一次 pop，都是 O(log k)；堆積最多 k 個。每次都把所有數字排序是 O(n log n)。', 'Each add is one push and at most one pop, each O(log k); the heap holds k numbers. Sorting everything on each add is O(n log n).') },
  examples: [
    { k: 3, nums: [4, 5, 8, 2], adds: [3, 5, 10, 9, 4] },
    { k: 1, nums: [], adds: [-3, -2, -4, 0, 4] },
    { k: 2, nums: [1], adds: [-1, 1, -2, -4, 3] },
  ],
  random() {
    const k = randInt(2, 3);
    return { k, nums: Array.from({ length: randInt(k - 1, k + 1) }, () => randInt(1, 9)), adds: Array.from({ length: randInt(3, 4) }, () => randInt(1, 9)) };
  },
  validate(x) {
    if (!isObj(x) || !isIntArray(x.nums, 0, 8) || !isIntArray(x.adds, 1, 8) || typeof x.k !== 'number' || !Number.isInteger(x.k) || x.k < 1 || x.k > x.nums.length + 1)
      return err('需要 {"k": ≥1, "nums": [...], "adds": [...]}，k 不能超過 nums 長度 + 1', 'Expected {"k": ≥1, "nums": [...], "adds": [...]} with k ≤ len(nums) + 1');
    return null;
  },
  formatInput: (i) => `k = ${i.k}, nums = [${i.nums.join(', ')}], adds = [${i.adds.join(', ')}]`,

  init: ({ k, nums, adds }) => ({ k, seq: [...nums, ...adds], init: nums.length, i: 0, heap: [], out: [] }),
  isDone: (st) => st.i >= st.seq.length && st.heap.length <= st.k,
  options: () => [
    { id: 'push', label: L('下一個數字放進堆積', 'Push the next number') },
    { id: 'pop', label: L('超過 k 個：丟掉根（最小的）', 'Over k: pop the root (smallest)') },
  ],
  correct: (st) => [st.heap.length > st.k ? 'pop' : 'push'],
  apply(st, a) {
    if (a === 'push') {
      const heap = hpush(st.heap, st.seq[st.i], minCmp);
      const i = st.i + 1;
      const out = heap.length <= st.k && i > st.init ? [...st.out, heap[0]] : st.out;
      return { ...st, heap, i, out };
    }
    const heap = hpop(st.heap, minCmp);
    const out = st.i > st.init ? [...st.out, heap[0]] : st.out;
    return { ...st, heap, out };
  },
  explain(st, a) {
    if (a === 'push') {
      const v = st.seq[st.i];
      const stream = st.i >= st.init;
      const after = hpush(st.heap, v, minCmp);
      return L(
        `${stream ? 'add' : '初始化'}：${v} 放進最小堆積（往上浮到正確位置）。${after.length <= st.k && stream ? `堆積剛好 ${after.length} 個，根 ${after[0]} 就是第 ${st.k} 大。` : ''}`,
        `${stream ? 'add' : 'init'}: push ${v} into the min-heap (it sifts up into place).${after.length <= st.k && stream ? ` The heap has ${after.length}; its root ${after[0]} is the ${st.k}-th largest.` : ''}`,
      );
    }
    const after = hpop(st.heap, minCmp);
    return L(`堆積有 ${st.heap.length} 個，超過 k = ${st.k}，丟掉根 ${st.heap[0]}（這 ${st.heap.length} 個裡最小的，不可能是前 k 大）。${st.i > st.init ? `現在根 ${after[0]} 是第 ${st.k} 大。` : ''}`, `The heap has ${st.heap.length} > k = ${st.k}: pop the root ${st.heap[0]} (the smallest, so not in the top k).${st.i > st.init ? ` Now the root ${after[0]} is the ${st.k}-th largest.` : ''}`);
  },
  whyWrong: (st, a) => (a === 'push' ? L(`堆積已經有 ${st.heap.length} 個，超過 k = ${st.k}，先把最小的丟掉。`, `The heap has ${st.heap.length} > k = ${st.k}; pop the smallest first.`) : L(`堆積只有 ${st.heap.length} 個，沒有超過 k = ${st.k}。`, `The heap has only ${st.heap.length} ≤ k = ${st.k}.`)),
  hints: (st) => [L('堆積超過 k 個了嗎？超過就丟根，沒超過就放下一個數字。', 'Is the heap over k? If so pop the root, otherwise push the next number.'), L(`堆積 ${st.heap.length} 個，k = ${st.k}。`, `Heap size ${st.heap.length}, k = ${st.k}.`)],
  scene(st) {
    const done = kthLargestStream.isDone(st);
    const sm: Record<number, CellMark> = {};
    st.seq.forEach((_, j) => j < st.i && (sm[j] = 'done'));
    if (st.i < st.seq.length) sm[st.i] = 'focus';
    return [
      { kind: 'array', id: 'seq', label: L(`數字（前 ${st.init} 個是初始 nums，之後是 add）`, `numbers (first ${st.init} = initial nums, then adds)`), values: st.seq.length ? st.seq : ['·'], marks: sm, dragPrefix: done ? undefined : 'x', dragMask: st.seq.map((_, j) => j === st.i) },
      heapLayer(st.heap, { id: 'heap', label: L(`最小堆積（最多留 ${st.k} 個；根 = 第 ${st.k} 大）`, `min-heap (keep at most ${st.k}; root = ${st.k}-th largest)`), dragRoot: !done }),
      { kind: 'set', id: 'out', label: L('每次 add 的回傳值', 'value returned by each add'), items: st.out.map((v, j) => `${j + 1}: ${v}`) },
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
    instructions: L('把下一個數字拖到 ⬇ 放進堆積；堆積超過 k 個時，把根拖進 🗑️。', 'Drag the next number to ⬇; whenever the heap exceeds k, drag its root into 🗑️.'),
    moves: (st) => (st.heap.length > st.k ? [{ action: 'pop', from: 'h:0', to: 'trash' }] : [{ action: 'push', from: `x:${st.i}`, to: 'heap' }]),
    whyWrong(st, from, to) {
      if (from === 'h:0' && to === 'heap') return L('根已經在堆積裡了。', 'The root is already in the heap.');
      if (from.startsWith('x:') && to === 'trash') return L('新數字要先放進堆積，比較後才知道誰該丟。', 'Push the new number first; only then do you know which to drop.');
      return kthLargestStream.whyWrong(st, from.startsWith('x:') ? 'push' : 'pop') ?? L('', '');
    },
  },
  result: (st) => L(`每次 add 回傳：[${st.out.join(', ')}]`, `Returned per add: [${st.out.join(', ')}]`),
  code: `class KthLargest:
    def __init__(self, k: int, nums: List[int]):
        self.k, self.heap = k, []
        for n in nums:
            self.add(n)

    def add(self, val: int) -> int:
        heapq.heappush(self.heap, val)
        if len(self.heap) > self.k:
            heapq.heappop(self.heap)       # drop the smallest
        return self.heap[0]`,
  lineOf: { init: 3, push: 8, pop: 10 },
  answer: (st) => st.out,
  verify({ k, nums, adds }, ans) {
    const all = [...nums];
    const exp = adds.map((v) => {
      all.push(v);
      return [...all].sort((a, b) => b - a)[k - 1];
    });
    return JSON.stringify(ans) === JSON.stringify(exp);
  },
};
