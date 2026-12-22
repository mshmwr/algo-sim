import { randInt } from '../core/engine';
import { L, type CellMark, type Problem } from '../core/types';
import { err, isObj } from './helpers';
import { heapLayer, hpop, hpush, maxCmp, minCmp } from './heapUtil';

type I = { ops: string[] };
/** small = max-heap (lower half), large = min-heap (upper half); pushed = current add's number already in small. */
type S = { ops: string[]; i: number; small: number[]; large: number[]; pushed: boolean; out: number[] };

const parse = (op: string) => {
  const p = op.trim().split(/\s+/);
  return p[0] === 'add' ? { name: 'add' as const, v: Number(p[1]) } : { name: 'median' as const, v: 0 };
};
/** The fix-up move the add still needs, if any. */
function need(st: S): 'toLarge' | 'toSmall' | null {
  if (st.small.length && st.large.length && st.small[0] > st.large[0]) return 'toLarge';
  if (st.small.length > st.large.length + 1) return 'toLarge';
  if (st.large.length > st.small.length + 1) return 'toSmall';
  return null;
}
const median = (st: S) => (st.small.length > st.large.length ? st.small[0] : st.large.length > st.small.length ? st.large[0] : (st.small[0] + st.large[0]) / 2);
/** After a step of an add, finish the op when no fix-up is left. */
const settle = (st: S): S => (st.pushed && need(st) === null ? { ...st, pushed: false, i: st.i + 1 } : st);

export const medianStream: Problem<I, S> = {
  id: 'find-median-from-data-stream',
  number: 295,
  category: 'heap',
  difficulty: 'Hard',
  title: L('資料流的中位數', 'Find Median from Data Stream'),
  description: L('數字一個一個加入，隨時都要能回傳目前所有數字的中位數。', 'Numbers are added one at a time; at any moment return the median of everything so far.'),
  insight: L('用兩個堆積把數字切成兩半：small 是最大堆積，放比較小的一半；large 是最小堆積，放比較大的一半。保持 small 的根 ≤ large 的根，而且兩邊數量最多差 1。中位數就在兩個根上。', 'Split the numbers into halves with two heaps: small, a max-heap of the lower half, and large, a min-heap of the upper half. Keep small\'s root ≤ large\'s root and the sizes within 1. The median sits at the roots.'),
  complexity: { time: 'O(log n)', space: 'O(n)', why: L('addNum 是幾次 push/pop，各 O(log n)；findMedian 只看兩個根，O(1)。每次把數字插進排序好的陣列是 O(n)。', 'addNum is a few O(log n) pushes and pops; findMedian only reads two roots, O(1). Inserting into a sorted array each time is O(n).') },
  examples: [
    { ops: ['add 1', 'add 2', 'median', 'add 3', 'median'] },
    { ops: ['add 5', 'add 15', 'add 1', 'median', 'add 3', 'median'] },
    { ops: ['add 6', 'median', 'add 10', 'median', 'add 2', 'add 6', 'median'] },
  ],
  random() {
    const ops: string[] = [];
    let added = 0;
    const n = randInt(5, 7);
    while (ops.length < n) {
      if (added < 1 || Math.random() < 0.6) {
        ops.push(`add ${randInt(1, 20)}`);
        added++;
      } else ops.push('median');
    }
    if (ops[ops.length - 1] !== 'median') ops.push('median');
    return { ops };
  },
  validate(x) {
    if (!isObj(x) || !Array.isArray(x.ops) || x.ops.length < 1 || x.ops.length > 12) return err('需要 {"ops": ["add 5", "median", ...]}，1–12 個', 'Expected {"ops": ["add 5", "median", ...]}, 1–12 ops');
    let added = 0;
    for (const op of x.ops) {
      const p = typeof op === 'string' ? op.trim().split(/\s+/) : [];
      if (p[0] === 'add' && p.length === 2 && Number.isInteger(Number(p[1]))) added++;
      else if (p[0] === 'median' && p.length === 1) {
        if (!added) return err('median 之前至少要加一個數字', 'Add a number before asking for the median');
      } else return err(`無法辨識的操作 "${op}"`, `Unknown op "${op}"`);
    }
    return null;
  },
  formatInput: (i) => `ops = [${i.ops.map((o) => JSON.stringify(o)).join(', ')}]`,
  init: ({ ops }) => ({ ops, i: 0, small: [], large: [], pushed: false, out: [] }),
  isDone: (st) => st.i >= st.ops.length,
  options: () => [
    { id: 'push', label: L('新數字放進 small', 'Push the new number into small') },
    { id: 'toLarge', label: L('small 的根移到 large', "Move small's root to large") },
    { id: 'toSmall', label: L('large 的根移到 small', "Move large's root to small") },
    { id: 'median', label: L('從根算中位數', 'Median from the roots') },
  ],
  correct(st) {
    const op = parse(st.ops[st.i]);
    if (op.name === 'median') return ['median'];
    if (!st.pushed) return ['push'];
    return [need(st)!];
  },
  apply(st, a) {
    if (a === 'median') return { ...st, out: [...st.out, median(st)], i: st.i + 1 };
    if (a === 'push') return settle({ ...st, small: hpush(st.small, parse(st.ops[st.i]).v, maxCmp), pushed: true });
    if (a === 'toLarge') return settle({ ...st, small: hpop(st.small, maxCmp), large: hpush(st.large, st.small[0], minCmp) });
    return settle({ ...st, large: hpop(st.large, minCmp), small: hpush(st.small, st.large[0], maxCmp) });
  },
  explain(st, a) {
    if (a === 'median') {
      const m = median(st);
      return st.small.length === st.large.length
        ? L(`兩邊一樣多，中位數 = (small 的根 ${st.small[0]} + large 的根 ${st.large[0]}) / 2 = ${m}。`, `Equal sizes: median = (small root ${st.small[0]} + large root ${st.large[0]}) / 2 = ${m}.`)
        : L(`${st.small.length > st.large.length ? 'small' : 'large'} 多一個，中位數就是它的根 ${m}。`, `${st.small.length > st.large.length ? 'small' : 'large'} has one extra, so the median is its root, ${m}.`);
    }
    if (a === 'push') return L(`addNum(${parse(st.ops[st.i]).v})：先放進 small。`, `addNum(${parse(st.ops[st.i]).v}): push it into small first.`);
    if (a === 'toLarge')
      return st.small.length && st.large.length && st.small[0] > st.large[0]
        ? L(`small 的根 ${st.small[0]} 比 large 的根 ${st.large[0]} 大，放錯半邊了，移到 large。`, `small's root ${st.small[0]} exceeds large's root ${st.large[0]}: wrong half, move it to large.`)
        : L(`small 比 large 多了 ${st.small.length - st.large.length} 個，把 small 的根移過去平衡。`, `small has ${st.small.length - st.large.length} more than large; move small's root over to rebalance.`);
    return L(`large 比 small 多了 ${st.large.length - st.small.length} 個，把 large 的根移過去平衡。`, `large has ${st.large.length - st.small.length} more than small; move large's root over to rebalance.`);
  },
  whyWrong(st, a) {
    const op = parse(st.ops[st.i]);
    if (op.name === 'median') return L('這一步是 findMedian，從兩個根算出中位數。', 'This op is findMedian: read it off the roots.');
    if (!st.pushed) return L(`先把 ${op.v} 放進 small。`, `Push ${op.v} into small first.`);
    const n = need(st);
    if (n === 'toLarge') return st.small[0] > (st.large[0] ?? Infinity) ? L(`small 的根 ${st.small[0]} 比 large 的根大，要移到 large。`, `small's root ${st.small[0]} is larger than large's root; move it to large.`) : L(`small 多太多了（${st.small.length} vs ${st.large.length}），要移一個到 large。`, `small is too big (${st.small.length} vs ${st.large.length}); move one to large.`);
    void a;
    return L(`large 多太多了（${st.large.length} vs ${st.small.length}），要移一個到 small。`, `large is too big (${st.large.length} vs ${st.small.length}); move one to small.`);
  },
  hints(st) {
    const op = parse(st.ops[st.i]);
    if (op.name === 'median') return [L('哪一邊比較多？一樣多就取兩個根的平均。', 'Which heap is bigger? If equal, average the two roots.'), L(`small ${st.small.length} 個、large ${st.large.length} 個。`, `small ${st.small.length}, large ${st.large.length}.`)];
    return [L('先放進 small；再檢查 small 的根 ≤ large 的根、兩邊數量差 ≤ 1。', "Push into small; then check small's root ≤ large's root and sizes within 1."), L(`small 根 ${st.small[0] ?? '—'}、large 根 ${st.large[0] ?? '—'}；${st.small.length} vs ${st.large.length}`, `small root ${st.small[0] ?? '—'}, large root ${st.large[0] ?? '—'}; ${st.small.length} vs ${st.large.length}`)];
  },
  scene(st) {
    const done = st.i >= st.ops.length;
    const op = done ? null : parse(st.ops[st.i]);
    const om: Record<number, CellMark> = {};
    st.ops.forEach((_, k) => k < st.i && (om[k] = 'done'));
    if (!done) om[st.i] = 'focus';
    return [
      { kind: 'array', id: 'ops', label: L('操作（+x = addNum，? = findMedian）', 'ops (+x = addNum, ? = findMedian)'), values: st.ops.map((o) => (parse(o).name === 'add' ? `+${parse(o).v}` : '?')), marks: om, dragPrefix: op?.name === 'add' && !st.pushed ? 'o' : undefined, dragMask: st.ops.map((_, k) => k === st.i) },
      heapLayer(st.small, { id: 'small', label: L('small：較小的一半（最大堆積）', 'small: lower half (max-heap)'), dragRoot: !done, prefix: 's' }),
      heapLayer(st.large, { id: 'large', label: L('large：較大的一半（最小堆積）', 'large: upper half (min-heap)'), dragRoot: !done, prefix: 'l' }),
      { kind: 'set', id: 'out', label: L('findMedian 的結果', 'findMedian results'), items: st.out.map((v, k) => `${k + 1}: ${v}`) },
      {
        kind: 'zones',
        id: 'zones',
        zones: [
          { id: 'small', label: L('⬇ 放進 small', '⬇ Into small'), tone: 'info' },
          { id: 'large', label: L('⬇ 放進 large', '⬇ Into large'), tone: 'info' },
          { id: 'median', label: L('📏 中位數', '📏 Median'), tone: 'good' },
        ],
      },
    ];
  },
  drag: {
    interchangeable: ['median'],
    instructions: L('addNum：先把數字拖到 small；如果 small 的根比 large 的根大，或某邊多了 2 個以上，就把那邊的根拖到另一邊。findMedian：把比較多的那個堆積的根拖到 📏（一樣多就拖任一個根）。', "addNum: drag the number into small; if small's root exceeds large's root, or one side has 2+ extra, drag that side's root to the other. findMedian: drag the root of the bigger heap to 📏 (either root if equal)."),
    moves(st) {
      const [a] = medianStream.correct(st);
      if (a === 'push') return [{ action: a, from: `o:${st.i}`, to: 'small' }];
      if (a === 'toLarge') return [{ action: a, from: 's:0', to: 'large' }];
      if (a === 'toSmall') return [{ action: a, from: 'l:0', to: 'small' }];
      if (st.small.length > st.large.length) return [{ action: a, from: 's:0', to: 'median' }];
      if (st.large.length > st.small.length) return [{ action: a, from: 'l:0', to: 'median' }];
      return [
        { action: a, from: 's:0', to: 'median' },
        { action: a, from: 'l:0', to: 'median' },
      ];
    },
    whyWrong(st, from, to) {
      const op = parse(st.ops[st.i]);
      if (op.name === 'median') return to === 'median' ? L(`${st.small.length > st.large.length ? 'small' : 'large'} 比較多，中位數是它的根。`, `${st.small.length > st.large.length ? 'small' : 'large'} is bigger: the median is its root.`) : (medianStream.whyWrong(st, '') ?? L('', ''));
      if (from.startsWith('o:') && to === 'large') return L('照這個做法，新數字一律先放進 small，再調整。', 'In this approach every new number goes into small first, then gets adjusted.');
      return medianStream.whyWrong(st, '') ?? L('', '');
    },
  },
  result: (st) => L(`中位數：[${st.out.join(', ')}]`, `Medians: [${st.out.join(', ')}]`),
  code: `class MedianFinder:
    def __init__(self):
        self.small, self.large = [], []    # max-heap (negated), min-heap

    def addNum(self, num: int) -> None:
        heapq.heappush(self.small, -num)
        if self.small and self.large and -self.small[0] > self.large[0]:
            heapq.heappush(self.large, -heapq.heappop(self.small))
        if len(self.small) > len(self.large) + 1:
            heapq.heappush(self.large, -heapq.heappop(self.small))
        if len(self.large) > len(self.small) + 1:
            heapq.heappush(self.small, -heapq.heappop(self.large))

    def findMedian(self) -> float:
        if len(self.small) > len(self.large):
            return -self.small[0]
        if len(self.large) > len(self.small):
            return self.large[0]
        return (-self.small[0] + self.large[0]) / 2`,
  lineOf: { init: 3, push: 6, toLarge: 8, toSmall: 12, median: 15 },
  answer: (st) => st.out,
  verify({ ops }, ans) {
    const all: number[] = [];
    const exp: number[] = [];
    for (const o of ops) {
      const p = parse(o);
      if (p.name === 'add') all.push(p.v);
      else {
        const s = [...all].sort((a, b) => a - b);
        const n = s.length;
        exp.push(n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2);
      }
    }
    return JSON.stringify(ans) === JSON.stringify(exp);
  },
};
