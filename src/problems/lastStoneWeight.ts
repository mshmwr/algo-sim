import { randInt } from '../core/engine';
import { L, TAP, type Problem } from '../core/types';
import { err, isIntArray, isObj } from './helpers';
import { heapify, heapLayer, hpop, hpush, maxCmp } from './heapUtil';

type I = { stones: number[] };
/** picked = stones taken out this round (up to two); diff waits to be pushed back. */
type S = { heap: number[]; picked: number[]; diff: number | null; done: boolean };

export const lastStoneWeight: Problem<I, S> = {
  id: 'last-stone-weight',
  number: 1046,
  category: 'heap',
  difficulty: 'Easy',
  title: L('最後一塊石頭的重量', 'Last Stone Weight'),
  description: L('每回合拿最重的兩顆石頭互撞：一樣重就都碎掉；不一樣重，剩下的重量是兩者相減。最後剩下的石頭有多重（沒有就是 0）？', 'Each round, smash the two heaviest stones: equal weights both break; otherwise one remains with the difference. What does the last stone weigh (0 if none)?'),
  insight: L('「每次都要拿最重的」就是最大堆積的工作：pop 兩次拿到最重的兩顆，差值不是 0 就 push 回去，直到剩不到兩顆。', '"Always take the heaviest" is a max-heap job: pop twice for the two heaviest, push the difference back if it isn\'t 0, until fewer than two stones remain.'),
  complexity: { time: 'O(n log n)', space: 'O(n)', why: L('最多 n 回合，每回合幾次 push/pop，各 O(log n)。每回合重新排序是 O(n² log n)。', 'At most n rounds of a few O(log n) heap operations. Re-sorting every round is O(n² log n).') },
  examples: [{ stones: [2, 7, 4, 1, 8, 1] }, { stones: [1] }, { stones: [3, 7, 2] }],
  random: () => ({ stones: Array.from({ length: randInt(3, 6) }, () => randInt(1, 9)) }),
  validate(x) {
    if (!isObj(x) || !isIntArray(x.stones, 1, 10) || x.stones.some((v) => v < 1 || v > 30)) return err('需要 {"stones": [1–30 的整數...]}，1–10 顆', 'Expected {"stones": [ints 1–30]}, 1–10 stones');
    return null;
  },
  formatInput: (i) => `stones = [${i.stones.join(', ')}]`,

  init: ({ stones }) => ({ heap: heapify(stones, maxCmp), picked: [], diff: null, done: false }),
  isDone: (st) => st.done,
  options: () => [
    { id: 'take', label: L('拿出最重的', 'Take the heaviest') },
    { id: 'pushBack', label: L('剩下的放回去', 'Push the remainder back') },
    { id: 'finish', label: L('剩不到兩顆：結束', 'Fewer than two: finish') },
  ],
  correct(st) {
    if (st.diff !== null) return ['pushBack'];
    if (st.picked.length === 0 && st.heap.length < 2) return ['finish'];
    return ['take'];
  },
  apply(st, a) {
    if (a === 'finish') return { ...st, done: true };
    if (a === 'pushBack') return { ...st, heap: hpush(st.heap, st.diff!, maxCmp), diff: null };
    const picked = [...st.picked, st.heap[0]];
    const heap = hpop(st.heap, maxCmp);
    if (picked.length < 2) return { ...st, heap, picked };
    const d = picked[0] - picked[1];
    return { ...st, heap, picked: [], diff: d > 0 ? d : null };
  },
  explain(st, a) {
    if (a === 'finish') return L(st.heap.length ? `只剩一顆 ${st.heap[0]}，就是答案。` : '石頭都碎光了，答案是 0。', st.heap.length ? `Only ${st.heap[0]} is left: that's the answer.` : 'Every stone broke: the answer is 0.');
    if (a === 'pushBack') return L(`把剩下的 ${st.diff} 放回最大堆積。`, `Push the remaining ${st.diff} back into the max-heap.`);
    if (st.picked.length === 0) return L(`拿出最重的 ${st.heap[0]}。`, `Take out the heaviest, ${st.heap[0]}.`);
    const y = st.picked[0];
    const x = st.heap[0];
    return y === x ? L(`再拿出 ${x}。${y} 和 ${x} 一樣重，兩顆都碎掉。`, `Take out ${x}. ${y} and ${x} weigh the same: both break.`) : L(`再拿出 ${x}。${y} 撞 ${x}，剩下 ${y} − ${x} = ${y - x}。`, `Take out ${x}. ${y} smashes ${x}, leaving ${y} − ${x} = ${y - x}.`);
  },
  whyWrong(st, a) {
    if (st.diff !== null) return L(`還有剩下的 ${st.diff} 要放回去。`, `The remainder ${st.diff} must go back first.`);
    if (a === 'finish') return L(`還有 ${st.heap.length + st.picked.length} 顆，可以再撞。`, `${st.heap.length + st.picked.length} stones remain; keep smashing.`);
    if (a === 'pushBack') return L('沒有剩下的石頭要放回去。', 'There is no remainder to push back.');
    return L('剩不到兩顆了，結束。', 'Fewer than two remain: finish.');
  },
  hints: (st) => [L('每回合：拿最重的兩顆（堆積的根，拿兩次），不一樣重就把差值放回去。', 'Each round: take the two heaviest (the root, twice); if they differ, push the difference back.'), L(`堆積：[${st.heap.join(', ')}]`, `heap: [${st.heap.join(', ')}]`)],
  scene(st) {
    return [
      heapLayer(st.heap, { id: 'heap', label: L('最大堆積（根 = 最重的石頭）', 'max-heap (root = heaviest stone)'), dragRoot: !st.done && st.diff === null }),
      { kind: 'array', id: 'diff', label: L('撞完剩下的石頭', 'remaining stone after a smash'), values: st.diff !== null ? [st.diff] : ['·'], dragPrefix: st.diff !== null ? 'd' : undefined },
      { kind: 'set', id: 'picked', label: L('這回合拿出來的', 'taken this round'), items: st.picked },
      {
        kind: 'zones',
        id: 'zones',
        zones: [
          { id: 'smash', label: L('💥 拿出來撞', '💥 Take out to smash'), tone: 'trash' },
          { id: 'heap', label: L('⬇ 放回堆積', '⬇ Push back'), tone: 'info' },
          { id: 'end', label: L('🏁 剩不到兩顆', '🏁 Fewer than two left'), tone: 'good' },
        ],
      },
    ];
  },
  drag: {
    instructions: L('每回合把堆積的根（最重的）拖到 💥 兩次；兩顆不一樣重，就把剩下的石頭拖回 ⬇。剩不到兩顆時點 🏁。', 'Each round, drag the heap root (heaviest) to 💥 twice; if they differed, drag the remaining stone back to ⬇. When fewer than two are left, tap 🏁.'),
    tapZones: ['end'],
    moves(st) {
      const [a] = lastStoneWeight.correct(st);
      if (a === 'finish') return [{ action: a, from: TAP, to: 'end' }];
      if (a === 'pushBack') return [{ action: a, from: 'd:0', to: 'heap' }];
      return [{ action: a, from: 'h:0', to: 'smash' }];
    },
    whyWrong(st, from, to) {
      if (from === TAP) return lastStoneWeight.whyWrong(st, 'finish') ?? L('', '');
      if (from === 'h:0' && to === 'heap') return L('根已經在堆積裡了。', 'The root is already in the heap.');
      if (from === 'd:0' && to !== 'heap') return L('剩下的石頭要放回堆積。', 'The remaining stone goes back into the heap.');
      return lastStoneWeight.whyWrong(st, from === 'd:0' ? 'pushBack' : 'take') ?? L('', '');
    },
  },
  result: (st) => L(`最後剩下 ${st.heap[0] ?? 0}`, `Last stone: ${st.heap[0] ?? 0}`),
  code: `def lastStoneWeight(self, stones: List[int]) -> int:
    heap = [-s for s in stones]      # max-heap via negatives
    heapq.heapify(heap)
    while len(heap) > 1:
        y = -heapq.heappop(heap)     # heaviest
        x = -heapq.heappop(heap)     # second heaviest
        if y != x:
            heapq.heappush(heap, -(y - x))
    return -heap[0] if heap else 0`,
  lineOf: { init: 3, take: 5, pushBack: 8, finish: 9 },
  answer: (st) => st.heap[0] ?? 0,
  verify({ stones }, ans) {
    const a = [...stones];
    while (a.length > 1) {
      a.sort((p, q) => q - p);
      const [y, x] = a.splice(0, 2);
      if (y !== x) a.push(y - x);
    }
    return ans === (a[0] ?? 0);
  },
};
