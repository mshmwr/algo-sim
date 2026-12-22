import { randInt } from '../core/engine';
import { L, TAP, type ArrayLayer, type CellMark, type DragMove, type Layer, type Problem } from '../core/types';
import { heapLayer, hpop, hpush } from './heapUtil';
import { err, isIntArray, isObj } from './helpers';
import { makeScan } from './scanZones';

type Iv = [number, number];
const idx = (id: string) => Number(id.split(':')[1]);
const fmt = (v: Iv) => `${v[0]},${v[1]}`;
const show = (v: Iv) => `[${v[0]}, ${v[1]}]`;
const list = (vs: Iv[]) => `[${vs.map(show).join(', ')}]`;
const byStart = (vs: Iv[]) => [...vs].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const isIvList = (x: unknown, min: number, max: number): x is Iv[] => Array.isArray(x) && x.length >= min && x.length <= max && x.every((v) => isIntArray(v, 2, 2) && v[0] >= 0 && v[1] <= 99 && v[0] <= v[1]);
const randIvs = (n: number, span = 12): Iv[] =>
  Array.from({ length: n }, () => {
    const a = randInt(0, span - 2);
    return [a, a + randInt(1, 4)] as Iv;
  });
const notYet = (k: number, i: number) => L(`照順序一個一個看：現在是第 ${i} 個區間，不是第 ${k} 個。`, `One at a time in order: the current interval is #${i}, not #${k}.`);
/** Union of closed integer intervals, by sampling every half step (independent of the merge logic). */
function union(vs: Iv[]): Iv[] {
  const out: Iv[] = [];
  if (!vs.length) return out;
  const lo = Math.min(...vs.map((v) => v[0]));
  const hi = Math.max(...vs.map((v) => v[1]));
  let open: number | null = null;
  for (let x = lo; x <= hi + 0.5; x += 0.5) {
    const cov = vs.some(([a, b]) => a <= x && x <= b);
    if (cov && open === null) open = x;
    if (!cov && open !== null) {
      out.push([open, x - 0.5]);
      open = null;
    }
  }
  return out;
}
const ivArrayLayer = (id: string, label: ReturnType<typeof L>, vs: Iv[], marks: Record<number, CellMark>, drag: boolean, from = 0): ArrayLayer => ({
  kind: 'array',
  id,
  label,
  values: vs.map(fmt),
  marks,
  dragPrefix: drag ? 'i' : undefined,
  dragMask: vs.map((_, k) => k >= from),
});
const outLayer = (out: Iv[], label = L('結果', 'result')): Layer => ({ kind: 'array', id: 'out', label, values: out.length ? out.map(fmt) : ['—'] });

// ---------------------------------------------------------------- 56 Merge Intervals

type MgI = { intervals: Iv[] };
type MgS = { iv: Iv[]; i: number; out: Iv[] };
const lastOf = (st: { out: Iv[] }) => st.out[st.out.length - 1];
export const mergeIntervals = makeScan<MgI, MgS>({
  id: 'merge-intervals',
  number: 56,
  category: 'intervals',
  difficulty: 'Medium',
  title: L('合併區間', 'Merge Intervals'),
  description: L('把所有重疊的區間合併起來，回傳合併後的區間。', 'Merge all overlapping intervals and return the result.'),
  insight: L('先按開始時間排序，重疊的區間就會排在一起。依序看每個區間：開始時間 ≤ 結果裡最後一個區間的結束時間，就重疊了，把結束時間延長成兩者的最大值；否則它是新的一段。', 'Sort by start so overlapping intervals sit next to each other. For each interval: if its start ≤ the end of the last merged interval they overlap, so extend that end to the larger of the two; otherwise it starts a new piece.'),
  complexity: { time: 'O(n log n)', space: 'O(n)', why: L('排序 O(n log n)，合併只掃一次。兩兩比較反覆合併是 O(n²)。', 'Sorting is O(n log n); merging is one pass. Repeatedly comparing every pair is O(n²).') },
  examples: [{ intervals: [[1, 3], [2, 6], [8, 10], [15, 18]] }, { intervals: [[1, 4], [4, 5]] }, { intervals: [[5, 7], [1, 2], [6, 9], [2, 3]] }],
  random: () => ({ intervals: randIvs(randInt(4, 6)) }),
  validate: (x) => (!isObj(x) || !isIvList(x.intervals, 1, 8) ? err('需要 {"intervals": [[a, b], ...]}，1–8 個，0 ≤ a ≤ b ≤ 99', 'Expected {"intervals": [[a, b], ...]}, 1–8 of them, 0 ≤ a ≤ b ≤ 99') : null),
  formatInput: (i) => `intervals = ${list(i.intervals)}`,
  init: ({ intervals }) => {
    const iv = byStart(intervals);
    return { iv, i: 1, out: [iv[0]] };
  },
  isDone: (st) => st.i >= st.iv.length,
  scan: {
    tile: (st) => `i:${st.i}`,
    zones: (st) => [
      { id: 'merge', label: L(`🔗 重疊：併進 ${show(lastOf(st))}`, `🔗 Overlaps: merge into ${show(lastOf(st))}`), tone: 'good' },
      { id: 'new', label: L('➕ 不重疊：新的一段', '➕ No overlap: new piece'), tone: 'info' },
    ],
    correct: (st) => [st.iv[st.i][0] <= lastOf(st)[1] ? 'merge' : 'new'],
    apply(st, z) {
      const cur = st.iv[st.i];
      const last = lastOf(st);
      return { ...st, i: st.i + 1, out: z === 'merge' ? [...st.out.slice(0, -1), [last[0], Math.max(last[1], cur[1])]] : [...st.out, cur] };
    },
    explain(st, z) {
      const cur = st.iv[st.i];
      const last = lastOf(st);
      return z === 'merge' ? L(`${show(cur)} 從 ${cur[0]} 開始，≤ ${show(last)} 的結束 ${last[1]}：合併成 [${last[0]}, ${Math.max(last[1], cur[1])}]。`, `${show(cur)} starts at ${cur[0]} ≤ ${show(last)}’s end ${last[1]}: merge into [${last[0]}, ${Math.max(last[1], cur[1])}].`) : L(`${show(cur)} 從 ${cur[0]} 開始，在 ${last[1]} 之後：新的一段。`, `${show(cur)} starts at ${cur[0]}, after ${last[1]}: a new piece.`);
    },
    whyZone(st, z) {
      const cur = st.iv[st.i];
      const last = lastOf(st);
      return z === 'merge' ? L(`${cur[0]} > ${last[1]}：${show(cur)} 在 ${show(last)} 結束之後才開始，沒有重疊。`, `${cur[0]} > ${last[1]}: ${show(cur)} starts after ${show(last)} ends; no overlap.`) : L(`${cur[0]} ≤ ${last[1]}：${show(cur)} 在 ${show(last)} 結束前就開始了，重疊。`, `${cur[0]} ≤ ${last[1]}: ${show(cur)} starts before ${show(last)} ends, so they overlap.`);
    },
    wrongTile: (st, from) => notYet(idx(from), st.i),
    hints: (st) => [L('比較這個區間的開始，和結果裡最後一段的結束。', 'Compare this interval’s start with the end of the last merged piece.'), L(`開始 ${st.iv[st.i][0]}，最後一段結束 ${lastOf(st)[1]}`, `start ${st.iv[st.i][0]}, last end ${lastOf(st)[1]}`)],
    instructions: L('區間已經按開始時間排好。依序把每個區間拖到 🔗（和最後一段重疊）或 ➕（新的一段）。', 'Intervals are sorted by start. Drag each to 🔗 (overlaps the last piece) or ➕ (new piece).'),
    layers(st): Layer[] {
      const done = st.i >= st.iv.length;
      const marks: Record<number, CellMark> = {};
      for (let k = 0; k < st.i; k++) marks[k] = 'done';
      if (!done) marks[st.i] = 'focus';
      return [ivArrayLayer('iv', L('intervals（按開始時間排序）', 'intervals (sorted by start)'), st.iv, marks, !done, st.i), outLayer(st.out)];
    },
  },
  result: (st) => L(list(st.out), list(st.out)),
  code: `def merge(self, intervals: List[List[int]]) -> List[List[int]]:
    intervals.sort(key=lambda x: x[0])
    out = [intervals[0]]
    for start, end in intervals[1:]:
        if start <= out[-1][1]:                 # overlaps the last piece
            out[-1][1] = max(out[-1][1], end)
        else:
            out.append([start, end])
    return out`,
  lineOf: { init: 3, merge: 6, new: 8 },
  answer: (st) => list(st.out),
  verify: ({ intervals }, ans) => ans === list(union(intervals)),
});

// ---------------------------------------------------------------- 57 Insert Interval

type InI = { intervals: Iv[]; newInterval: Iv };
type InS = { iv: Iv[]; nw: Iv; i: number; out: Iv[]; placed: boolean };
const inCorrect = (st: InS) => (st.placed || st.iv[st.i][0] > st.nw[1] ? 'after' : st.iv[st.i][1] < st.nw[0] ? 'before' : 'overlap');
const inFinal = (st: InS) => (st.placed ? st.out : [...st.out, st.nw]);
export const insertInterval = makeScan<InI, InS>({
  id: 'insert-interval',
  number: 57,
  category: 'intervals',
  difficulty: 'Medium',
  title: L('插入區間', 'Insert Interval'),
  description: L('intervals 已經排好序、互不重疊。插入 newInterval，必要時合併，讓結果仍然排好序、互不重疊。', 'intervals is sorted and non-overlapping. Insert newInterval, merging where needed, so the result stays sorted and non-overlapping.'),
  insight: L('每個舊區間和 new 的關係只有三種：完全在 new 左邊（結束 < new 的開始）就照抄；完全在右邊（開始 > new 的結束）就先放 new、再照抄；其他情況就是重疊，把它併進 new（new 的範圍擴大成兩者的聯集）。', 'Each old interval relates to new in one of three ways: entirely left of it (end < new’s start), so copy it; entirely right (start > new’s end), so place new first, then copy; otherwise they overlap, so absorb it into new (new grows to the union).'),
  complexity: { time: 'O(n)', space: 'O(n)', why: L('已經排好序，掃一次就好。插入後重新排序再合併是 O(n log n)。', 'Already sorted, so one pass. Appending then re-sorting and merging is O(n log n).') },
  examples: [{ intervals: [[1, 3], [6, 9]], newInterval: [2, 5] }, { intervals: [[1, 2], [3, 5], [6, 7], [8, 10], [12, 16]], newInterval: [4, 8] }, { intervals: [[1, 5]], newInterval: [6, 8] }],
  random() {
    const pts = [...new Set(Array.from({ length: 6 }, () => randInt(0, 16)))].sort((a, b) => a - b);
    const intervals: Iv[] = [];
    for (let k = 0; k + 1 < pts.length; k += 2) intervals.push([pts[k], pts[k + 1]]);
    const a = randInt(0, 14);
    return { intervals: intervals.length ? intervals : [[1, 2]], newInterval: [a, a + randInt(1, 4)] as Iv };
  },
  validate(x) {
    if (!isObj(x) || !isIvList(x.intervals, 0, 7) || !isIvList([x.newInterval], 1, 1)) return err('需要 {"intervals": [[a, b], ...], "newInterval": [a, b]}，0 ≤ a ≤ b ≤ 99', 'Expected {"intervals": [[a, b], ...], "newInterval": [a, b]} with 0 ≤ a ≤ b ≤ 99');
    const ivs = x.intervals as Iv[];
    if (ivs.some((v, k) => k > 0 && v[0] <= ivs[k - 1][1])) return err('intervals 要排好序、互不重疊', 'intervals must be sorted and non-overlapping');
    return null;
  },
  formatInput: (i) => `intervals = ${list(i.intervals)}, newInterval = ${show(i.newInterval)}`,
  init: ({ intervals, newInterval }) => ({ iv: intervals, nw: newInterval, i: 0, out: [], placed: false }),
  isDone: (st) => st.i >= st.iv.length,
  scan: {
    tile: (st) => `i:${st.i}`,
    zones: (st) => [
      { id: 'before', label: L(`⬅ 完全在 new ${show(st.nw)} 左邊：照抄`, `⬅ Entirely left of new ${show(st.nw)}: copy`), tone: 'info' },
      { id: 'overlap', label: L('🔀 重疊：併進 new', '🔀 Overlaps: absorb into new'), tone: 'good' },
      { id: 'after', label: L(st.placed ? '➡ 在右邊：照抄' : '➡ 完全在右邊：先放 new，再照抄', st.placed ? '➡ To the right: copy' : '➡ Entirely right: place new, then copy'), tone: 'info' },
    ],
    correct: (st) => [inCorrect(st)],
    apply(st, z) {
      const cur = st.iv[st.i];
      if (z === 'before') return { ...st, i: st.i + 1, out: [...st.out, cur] };
      if (z === 'overlap') return { ...st, i: st.i + 1, nw: [Math.min(st.nw[0], cur[0]), Math.max(st.nw[1], cur[1])] };
      return { ...st, i: st.i + 1, out: [...st.out, ...(st.placed ? [] : [st.nw]), cur], placed: true };
    },
    explain(st, z) {
      const cur = st.iv[st.i];
      if (z === 'before') return L(`${show(cur)} 在 ${cur[1]} 結束，比 new 的開始 ${st.nw[0]} 早：照抄。`, `${show(cur)} ends at ${cur[1]}, before new starts at ${st.nw[0]}: copy it.`);
      if (z === 'overlap') return L(`${show(cur)} 和 new ${show(st.nw)} 重疊：new 變成 [${Math.min(st.nw[0], cur[0])}, ${Math.max(st.nw[1], cur[1])}]。`, `${show(cur)} overlaps new ${show(st.nw)}: new becomes [${Math.min(st.nw[0], cur[0])}, ${Math.max(st.nw[1], cur[1])}].`);
      return st.placed ? L(`new 已經放好了，${show(cur)} 照抄。`, `new is already placed; copy ${show(cur)}.`) : L(`${show(cur)} 從 ${cur[0]} 開始，在 new 結束 ${st.nw[1]} 之後：先放 new ${show(st.nw)}，再放它。`, `${show(cur)} starts at ${cur[0]}, after new ends at ${st.nw[1]}: place new ${show(st.nw)}, then it.`);
    },
    whyZone(st) {
      const cur = st.iv[st.i];
      const want = inCorrect(st);
      if (st.placed) return L('new 已經放好了，後面的區間都在它右邊，照抄就好。', 'new is placed; everything after is to its right, so just copy.');
      if (want === 'overlap') return L(`${show(cur)} 和 new ${show(st.nw)} 有重疊（${cur[0]} ≤ ${st.nw[1]} 而且 ${cur[1]} ≥ ${st.nw[0]}）。`, `${show(cur)} overlaps new ${show(st.nw)} (${cur[0]} ≤ ${st.nw[1]} and ${cur[1]} ≥ ${st.nw[0]}).`);
      if (want === 'before') return L(`${show(cur)} 在 ${cur[1]} 就結束了，比 new 的開始 ${st.nw[0]} 早，完全在左邊。`, `${show(cur)} ends at ${cur[1]}, before new starts at ${st.nw[0]}: entirely left.`);
      return L(`${show(cur)} 從 ${cur[0]} 開始，比 new 的結束 ${st.nw[1]} 晚，完全在右邊。`, `${show(cur)} starts at ${cur[0]}, after new ends at ${st.nw[1]}: entirely right.`);
    },
    wrongTile: (st, from) => notYet(idx(from), st.i),
    hints: (st) => [L('拿這個區間和 new 比：它的結束在 new 開始之前？它的開始在 new 結束之後？都不是就重疊。', 'Compare with new: does it end before new starts? Start after new ends? Neither means overlap.'), L(`${show(st.iv[st.i])} vs new ${show(st.nw)}`, `${show(st.iv[st.i])} vs new ${show(st.nw)}`)],
    instructions: L('依序把每個舊區間拖到 ⬅（在 new 左邊）、🔀（和 new 重疊）或 ➡（在 new 右邊）。', 'Drag each old interval to ⬅ (left of new), 🔀 (overlaps new) or ➡ (right of new).'),
    layers(st): Layer[] {
      const done = st.i >= st.iv.length;
      const marks: Record<number, CellMark> = {};
      for (let k = 0; k < st.i; k++) marks[k] = 'done';
      if (!done) marks[st.i] = 'focus';
      return [
        ivArrayLayer('iv', L('intervals', 'intervals'), st.iv.length ? st.iv : [], marks, !done, st.i),
        { kind: 'vars', id: 'v', vars: [{ name: 'new', value: show(st.nw), highlight: !st.placed }] },
        outLayer(done ? inFinal(st) : st.out),
      ];
    },
  },
  result: (st) => L(list(inFinal(st)), list(inFinal(st))),
  code: `def insert(self, intervals: List[List[int]], newInterval: List[int]) -> List[List[int]]:
    out = []
    for i, (s, e) in enumerate(intervals):
        if newInterval[1] < s:                 # entirely right of new
            out.append(newInterval)
            return out + intervals[i:]
        elif e < newInterval[0]:               # entirely left of new
            out.append([s, e])
        else:                                  # overlap: absorb it
            newInterval = [min(newInterval[0], s), max(newInterval[1], e)]
    out.append(newInterval)
    return out`,
  lineOf: { init: 2, after: 5, before: 8, overlap: 10 },
  answer: (st) => list(inFinal(st)),
  verify: ({ intervals, newInterval }, ans) => ans === list(union([...intervals, newInterval])),
});

// ---------------------------------------------------------------- 435 Non-overlapping Intervals

type NoI = { intervals: Iv[] };
type NoS = { iv: Iv[]; i: number; prev: number; removed: number[] };
const noCorrect = (st: NoS): string[] => {
  const [a, b] = st.iv[st.i];
  const pe = st.iv[st.prev][1];
  if (a >= pe) return ['keep'];
  return b < pe ? ['dropPrev'] : b > pe ? ['dropCur'] : ['dropPrev', 'dropCur'];
};
export const nonOverlapping = makeScan<NoI, NoS>({
  id: 'non-overlapping-intervals',
  number: 435,
  category: 'intervals',
  difficulty: 'Medium',
  title: L('無重疊區間', 'Non-overlapping Intervals'),
  description: L('最少要移除幾個區間，剩下的才會互不重疊？（只碰到端點不算重疊）', 'What is the fewest intervals to remove so the rest do not overlap? (Touching at an endpoint is fine.)'),
  insight: L('按開始時間排序，記住「上一個留下來的區間」。下一個區間如果在它結束之後才開始，兩個都留。重疊的話一定要丟一個：丟掉結束比較晚的那個，因為它佔用更多後面的空間，留下結束早的對之後最有利。', 'Sort by start and remember the last kept interval. If the next one starts after it ends, keep both. If they overlap, one must go: drop the one that ends later, since it blocks more of the future; keeping the earlier end is always at least as good.'),
  complexity: { time: 'O(n log n)', space: 'O(1)', why: L('排序 O(n log n)，之後掃一次。試每一種要留哪些的組合是 O(2ⁿ)。', 'Sorting is O(n log n), then one pass. Trying every subset to keep is O(2ⁿ).') },
  examples: [{ intervals: [[1, 2], [2, 3], [3, 4], [1, 3]] }, { intervals: [[1, 2], [1, 2], [1, 2]] }, { intervals: [[1, 10], [2, 3], [4, 5], [6, 7]] }],
  random: () => ({ intervals: randIvs(randInt(4, 6), 10) }),
  validate: (x) => (!isObj(x) || !isIvList(x.intervals, 1, 7) ? err('需要 {"intervals": [[a, b], ...]}，1–7 個', 'Expected {"intervals": [[a, b], ...]}, 1–7 of them') : null),
  formatInput: (i) => `intervals = ${list(i.intervals)}`,
  init: ({ intervals }) => ({ iv: byStart(intervals), i: 1, prev: 0, removed: [] }),
  isDone: (st) => st.i >= st.iv.length,
  scan: {
    tile: (st) => `i:${st.i}`,
    zones: (st) => [
      { id: 'keep', label: L('✅ 不重疊：留下', '✅ No overlap: keep'), tone: 'good' },
      { id: 'dropCur', label: L('🗑 重疊：丟掉這個', '🗑 Overlap: drop this one'), tone: 'trash' },
      { id: 'dropPrev', label: L(`🔄 重疊：丟掉上一個 ${show(st.iv[st.prev])}，留這個`, `🔄 Overlap: drop the previous ${show(st.iv[st.prev])}, keep this`), tone: 'info' },
    ],
    correct: noCorrect,
    apply(st, z) {
      if (z === 'keep') return { ...st, i: st.i + 1, prev: st.i };
      if (z === 'dropCur') return { ...st, i: st.i + 1, removed: [...st.removed, st.i] };
      return { ...st, i: st.i + 1, removed: [...st.removed, st.prev], prev: st.i };
    },
    explain(st, z) {
      const cur = st.iv[st.i];
      const p = st.iv[st.prev];
      if (z === 'keep') return L(`${show(cur)} 從 ${cur[0]} 開始，≥ ${show(p)} 的結束 ${p[1]}：不重疊，留下。`, `${show(cur)} starts at ${cur[0]} ≥ ${show(p)}’s end ${p[1]}: no overlap, keep it.`);
      if (cur[1] === p[1]) return L(`${show(cur)} 和 ${show(p)} 重疊，結束時間一樣，丟哪個都可以。`, `${show(cur)} overlaps ${show(p)} and they end together, so either can go.`);
      return z === 'dropCur' ? L(`${show(cur)} 和 ${show(p)} 重疊；它在 ${cur[1]} 才結束，比較晚：丟掉它。`, `${show(cur)} overlaps ${show(p)} and ends later (${cur[1]}): drop it.`) : L(`${show(cur)} 和 ${show(p)} 重疊；上一個在 ${p[1]} 才結束，比較晚：丟掉上一個，留下結束早的 ${show(cur)}。`, `${show(cur)} overlaps ${show(p)}, which ends later (${p[1]}): drop the previous one and keep ${show(cur)}.`);
    },
    whyZone(st, z) {
      const cur = st.iv[st.i];
      const p = st.iv[st.prev];
      if (cur[0] >= p[1]) return L(`${cur[0]} ≥ ${p[1]}：沒有重疊，兩個都可以留。`, `${cur[0]} ≥ ${p[1]}: no overlap, keep both.`);
      if (z === 'keep') return L(`${show(cur)} 在 ${p[1]} 之前就開始了，和 ${show(p)} 重疊，一定要丟一個。`, `${show(cur)} starts before ${p[1]}, overlapping ${show(p)}: one must go.`);
      return z === 'dropCur' ? L(`這個在 ${cur[1]} 結束，比上一個的 ${p[1]} 早；留下它對後面比較有利，應該丟上一個。`, `This ends at ${cur[1]}, earlier than ${p[1]}; it leaves more room later, so drop the previous one.`) : L(`上一個在 ${p[1]} 結束，比這個的 ${cur[1]} 早；應該丟掉結束比較晚的這個。`, `The previous one ends at ${p[1]}, earlier than ${cur[1]}; drop this later-ending one.`);
    },
    wrongTile: (st, from) => notYet(idx(from), st.i),
    hints: (st) => [L('先看有沒有重疊；重疊的話，丟掉結束比較晚的那個。', 'First check for overlap; if so, drop whichever ends later.'), L(`上一個留下的 ${show(st.iv[st.prev])}，現在 ${show(st.iv[st.i])}`, `last kept ${show(st.iv[st.prev])}, now ${show(st.iv[st.i])}`)],
    instructions: L('區間已經按開始排好。依序把每個區間拖到 ✅（不重疊）、🗑（重疊，丟這個）或 🔄（重疊，丟上一個）。', 'Sorted by start. Drag each interval to ✅ (no overlap), 🗑 (overlap: drop this) or 🔄 (overlap: drop the previous).'),
    layers(st): Layer[] {
      const done = st.i >= st.iv.length;
      const marks: Record<number, CellMark> = {};
      for (let k = 0; k < st.i; k++) marks[k] = st.removed.includes(k) ? 'gone' : 'good';
      if (!done) {
        marks[st.prev] = 'done';
        marks[st.i] = 'focus';
      }
      return [
        { ...ivArrayLayer('iv', L('intervals（按開始排序；灰 = 上一個留下的，劃掉 = 移除）', 'intervals (sorted by start; grey = last kept, crossed out = removed)'), st.iv, marks, !done, st.i), ...(done ? {} : { pointers: [{ name: 'prev', index: st.prev, color: 'a' as const }] }) },
        { kind: 'vars', id: 'v', vars: [{ name: 'removed', value: st.removed.length, highlight: true }] },
      ];
    },
  },
  result: (st) => L(`最少移除 ${st.removed.length} 個`, `Remove at least ${st.removed.length}`),
  code: `def eraseOverlapIntervals(self, intervals: List[List[int]]) -> int:
    intervals.sort()
    res, prev_end = 0, intervals[0][1]
    for start, end in intervals[1:]:
        if start >= prev_end:
            prev_end = end                      # no overlap: keep it
        else:
            res += 1                            # drop the later-ending one
            prev_end = min(prev_end, end)
    return res`,
  lineOf: { init: 3, keep: 6, dropCur: 8, dropPrev: 9 },
  answer: (st) => st.removed.length,
  verify({ intervals }, ans) {
    let best = 0;
    for (let m = 1; m < 1 << intervals.length; m++) {
      const kept = byStart(intervals.filter((_, k) => m & (1 << k)));
      if (kept.every((v, k) => k === 0 || v[0] >= kept[k - 1][1])) best = Math.max(best, kept.length);
    }
    return ans === intervals.length - best;
  },
});

// ---------------------------------------------------------------- 252 Meeting Rooms

type MrI = { intervals: Iv[] };
type MrS = { iv: Iv[]; i: number; clash: boolean };
export const meetingRooms = makeScan<MrI, MrS>({
  id: 'meeting-rooms',
  number: 252,
  category: 'intervals',
  difficulty: 'Easy',
  title: L('會議室', 'Meeting Rooms'),
  description: L('一個人能不能參加所有會議？（前一個結束的同時下一個開始沒問題）', 'Can one person attend every meeting? (One may start exactly when another ends.)'),
  insight: L('按開始時間排序後，只要檢查相鄰的兩個會議：下一個在上一個結束前就開始，就撞期了。排序後不相鄰的會議不可能撞期而相鄰的沒撞。', 'After sorting by start, only neighbours need checking: if a meeting starts before the previous one ends, they clash. If no neighbours clash, no other pair can.'),
  complexity: { time: 'O(n log n)', space: 'O(1)', why: L('排序 O(n log n)，檢查一次 O(n)。兩兩比較是 O(n²)。', 'Sorting O(n log n), one check pass O(n). Comparing every pair is O(n²).') },
  examples: [{ intervals: [[0, 30], [5, 10], [15, 20]] }, { intervals: [[7, 10], [2, 4]] }, { intervals: [[1, 5], [5, 8], [8, 9]] }],
  random: () => ({ intervals: randIvs(randInt(3, 5), 14) }),
  validate: (x) => (!isObj(x) || !isIvList(x.intervals, 1, 8) ? err('需要 {"intervals": [[a, b], ...]}，1–8 個', 'Expected {"intervals": [[a, b], ...]}, 1–8 of them') : null),
  formatInput: (i) => `intervals = ${list(i.intervals)}`,
  init: ({ intervals }) => ({ iv: byStart(intervals), i: 1, clash: false }),
  isDone: (st) => st.clash || st.i >= st.iv.length,
  scan: {
    tile: (st) => `i:${st.i}`,
    zones: () => [
      { id: 'ok', label: L('✅ 上一個結束後才開始', '✅ Starts after the previous ends'), tone: 'good' },
      { id: 'clash', label: L('💥 撞期', '💥 Clash'), tone: 'trash' },
    ],
    correct: (st) => [st.iv[st.i][0] < st.iv[st.i - 1][1] ? 'clash' : 'ok'],
    apply: (st, z) => ({ ...st, i: st.i + 1, clash: z === 'clash' }),
    explain: (st, z) => {
      const [c, p] = [st.iv[st.i], st.iv[st.i - 1]];
      return z === 'clash' ? L(`${show(c)} 在 ${c[0]} 開始，但 ${show(p)} 到 ${p[1]} 才結束：撞期，false。`, `${show(c)} starts at ${c[0]} but ${show(p)} runs until ${p[1]}: clash, false.`) : L(`${show(c)} 在 ${c[0]} 開始，≥ 上一個的結束 ${p[1]}：沒問題。`, `${show(c)} starts at ${c[0]} ≥ the previous end ${p[1]}: fine.`);
    },
    whyZone: (st, z) => {
      const [c, p] = [st.iv[st.i], st.iv[st.i - 1]];
      return z === 'clash' ? L(`${c[0]} ≥ ${p[1]}：上一個已經結束了。`, `${c[0]} ≥ ${p[1]}: the previous one is over.`) : L(`${c[0]} < ${p[1]}：上一個還沒結束。`, `${c[0]} < ${p[1]}: the previous one is still running.`);
    },
    wrongTile: (st, from) => notYet(idx(from), st.i),
    hints: (st) => [L('比較這個會議的開始和上一個會議的結束。', 'Compare this start with the previous end.'), L(`開始 ${st.iv[st.i][0]}，上一個結束 ${st.iv[st.i - 1][1]}`, `start ${st.iv[st.i][0]}, previous end ${st.iv[st.i - 1][1]}`)],
    instructions: L('會議已經按開始時間排好。依序把每個會議拖到 ✅ 或 💥。', 'Meetings are sorted by start. Drag each to ✅ or 💥.'),
    layers(st): Layer[] {
      const done = st.clash || st.i >= st.iv.length;
      const marks: Record<number, CellMark> = {};
      for (let k = 0; k < st.i; k++) marks[k] = 'done';
      if (st.clash) [marks[st.i - 2], marks[st.i - 1]] = ['bad', 'bad'];
      if (!done) marks[st.i] = 'focus';
      return [ivArrayLayer('iv', L('meetings（按開始時間排序）', 'meetings (sorted by start)'), st.iv, marks, !done, st.i)];
    },
  },
  result: (st) => L(st.clash ? 'false：會撞期' : 'true：都能參加', st.clash ? 'false: meetings clash' : 'true: all can be attended'),
  code: `def canAttendMeetings(self, intervals: List[List[int]]) -> bool:
    intervals.sort(key=lambda x: x[0])
    for i in range(1, len(intervals)):
        if intervals[i][0] < intervals[i - 1][1]:
            return False                 # starts before the previous ends
    return True`,
  lineOf: { init: 2, clash: 5, ok: 4 },
  answer: (st) => !st.clash,
  verify: ({ intervals }, ans) => ans === intervals.every((a, i) => intervals.every((b, j) => i === j || a[1] <= b[0] || b[1] <= a[0])),
});

// ---------------------------------------------------------------- 253 Meeting Rooms II

type M2S = { st: number[]; en: number[]; s: number; e: number; rooms: number; best: number };
const m2Open = (x: M2S) => x.st[x.s] < x.en[x.e];
export const meetingRoomsII = makeScan<MrI, M2S>({
  id: 'meeting-rooms-ii',
  number: 253,
  category: 'intervals',
  difficulty: 'Medium',
  title: L('會議室 II', 'Meeting Rooms II'),
  description: L('最少需要幾間會議室，才能開完所有會議？', 'What is the minimum number of rooms needed to hold every meeting?'),
  insight: L('把開始時間和結束時間分開各自排序，想成時間軸上的事件。用兩個指標照時間順序處理：下一個事件是「有會議開始」就要多一間，是「有會議結束」就空出一間。同一時間的話先處理結束（空出來的房間可以馬上用）。過程中同時在用的最大數量就是答案。', 'Sort start times and end times separately and treat them as events on a timeline. Walk them with two pointers in time order: a start needs one more room, an end frees one. On ties, handle the end first (the freed room is reused at once). The peak count is the answer.'),
  complexity: { time: 'O(n log n)', space: 'O(n)', why: L('兩次排序 O(n log n)，掃描 O(n)。對每個時間點數有幾個會議在進行是 O(n · T)。', 'Two sorts O(n log n), one sweep O(n). Counting overlaps at every time point is O(n · T).') },
  examples: [{ intervals: [[0, 30], [5, 10], [15, 20]] }, { intervals: [[7, 10], [2, 4]] }, { intervals: [[1, 5], [2, 6], [5, 9], [6, 8]] }],
  random: () => ({ intervals: randIvs(randInt(3, 5), 12) }),
  validate: (x) => (!isObj(x) || !isIvList(x.intervals, 1, 7) ? err('需要 {"intervals": [[a, b], ...]}，1–7 個', 'Expected {"intervals": [[a, b], ...]}, 1–7 of them') : null),
  formatInput: (i) => `intervals = ${list(i.intervals)}`,
  init: ({ intervals }) => ({ st: intervals.map((v) => v[0]).sort((a, b) => a - b), en: intervals.map((v) => v[1]).sort((a, b) => a - b), s: 0, e: 0, rooms: 0, best: 0 }),
  isDone: (x) => x.s >= x.st.length,
  scan: {
    tile: (x) => (m2Open(x) ? `s:${x.s}` : `e:${x.e}`),
    zones: (x) => [
      { id: 'open', label: L(`➕ 有會議開始：多用一間（現在 ${x.rooms}）`, `➕ A meeting starts: one more room (now ${x.rooms})`), tone: 'good' },
      { id: 'free', label: L('➖ 有會議結束：空出一間', '➖ A meeting ends: free a room'), tone: 'info' },
    ],
    correct: (x) => [m2Open(x) ? 'open' : 'free'],
    apply: (x, z) => (z === 'open' ? { ...x, s: x.s + 1, rooms: x.rooms + 1, best: Math.max(x.best, x.rooms + 1) } : { ...x, e: x.e + 1, rooms: x.rooms - 1 }),
    explain: (x, z) =>
      z === 'open'
        ? L(`下一個事件是時間 ${x.st[x.s]} 有會議開始（比最早的結束 ${x.en[x.e]} 早）：用 ${x.rooms + 1} 間${x.rooms + 1 > x.best ? '，新高' : ''}。`, `Next event: a meeting starts at ${x.st[x.s]} (before the earliest end ${x.en[x.e]}): ${x.rooms + 1} rooms in use${x.rooms + 1 > x.best ? ', a new peak' : ''}.`)
        : L(`時間 ${x.en[x.e]} 有會議結束（不晚於下一個開始 ${x.st[x.s]}）：空出一間，剩 ${x.rooms - 1} 間在用。`, `A meeting ends at ${x.en[x.e]} (no later than the next start ${x.st[x.s]}): free a room, ${x.rooms - 1} in use.`),
    whyZone: (_x, z) => (z === 'open' ? L(`這是結束時間：有會議結束，房間要空出來，不是多開一間。`, 'This is an end time: a meeting ends, so a room is freed, not opened.') : L('這是開始時間：有會議要開始，需要一間房。', 'This is a start time: a meeting begins and needs a room.')),
    wrongTile(x, from) {
      if (from === `s:${x.s}`) return L(`結束時間 ${x.en[x.e]} ≤ 開始時間 ${x.st[x.s]}：先處理比較早（或同時）的結束，空出的房間可以給這個會議用。`, `End ${x.en[x.e]} ≤ start ${x.st[x.s]}: handle the earlier (or simultaneous) end first; its room can host this meeting.`);
      if (from === `e:${x.e}`) return L(`開始時間 ${x.st[x.s]} < 結束時間 ${x.en[x.e]}：下一個發生的事件是有會議開始。`, `Start ${x.st[x.s]} < end ${x.en[x.e]}: the next event is a meeting starting.`);
      return L('照時間順序：只看兩個指標 s、e 指到的事件。', 'In time order: only the events at pointers s and e matter.');
    },
    hints: (x) => [L('比較下一個開始時間和下一個結束時間，哪個先發生？', 'Which happens first: the next start or the next end?'), L(`starts[s] = ${x.st[x.s]}，ends[e] = ${x.en[x.e]}`, `starts[s] = ${x.st[x.s]}, ends[e] = ${x.en[x.e]}`)],
    instructions: L('開始和結束時間各自排好序。每一步把比較早發生的那個事件拖到對的區塊：開始 → ➕，結束 → ➖（同時的話先處理結束）。', 'Start and end times are sorted separately. Each step, drag the earlier event to its zone: a start → ➕, an end → ➖ (on ties, the end first).'),
    layers(x): Layer[] {
      const done = x.s >= x.st.length;
      const sm: Record<number, CellMark> = {};
      const em: Record<number, CellMark> = {};
      for (let k = 0; k < x.s; k++) sm[k] = 'done';
      for (let k = 0; k < x.e; k++) em[k] = 'done';
      if (!done) (m2Open(x) ? sm : em)[m2Open(x) ? x.s : x.e] = 'focus';
      return [
        { kind: 'array', id: 's', label: L('starts（排好序）', 'starts (sorted)'), values: x.st, marks: sm, pointers: done ? [] : [{ name: 's', index: x.s, color: 'a' }], dragPrefix: done ? undefined : 's', dragMask: x.st.map((_, k) => k >= x.s) },
        { kind: 'array', id: 'e', label: L('ends（排好序）', 'ends (sorted)'), values: x.en, marks: em, pointers: done ? [] : [{ name: 'e', index: x.e, color: 'b' }], dragPrefix: done ? undefined : 'e', dragMask: x.en.map((_, k) => k >= x.e) },
        { kind: 'vars', id: 'v', vars: [{ name: 'rooms', value: x.rooms }, { name: 'peak', value: x.best, highlight: true }] },
      ];
    },
  },
  result: (x) => L(`最少 ${x.best} 間`, `At least ${x.best} rooms`),
  code: `def minMeetingRooms(self, intervals: List[List[int]]) -> int:
    start = sorted(i[0] for i in intervals)
    end = sorted(i[1] for i in intervals)
    res = count = s = e = 0
    while s < len(intervals):
        if start[s] < end[e]:
            s, count = s + 1, count + 1        # a meeting starts
        else:
            e, count = e + 1, count - 1        # a meeting ends first
        res = max(res, count)
    return res`,
  lineOf: { init: 4, open: 7, free: 9 },
  answer: (x) => x.best,
  verify({ intervals }, ans) {
    let best = 0;
    for (let t = 0; t <= 100; t += 0.5) best = Math.max(best, intervals.filter(([a, b]) => a <= t && t < b).length);
    return ans === best;
  },
});

// ---------------------------------------------------------------- 1851 Minimum Interval to Include Each Query

type MqI = { intervals: Iv[]; queries: number[] };
type HE = [number, number, number]; // size, left, right
type MqS = { iv: Iv[]; orig: number[]; qs: number[]; qi: number; ii: number; h: HE[]; res: Record<number, number> };
const heLess = (a: HE, b: HE) => a[0] < b[0] || (a[0] === b[0] && a[2] < b[2]);
const qOf = (st: MqS) => st.qs[st.qi];
const mqCorrect = (st: MqS) => (st.ii < st.iv.length && st.iv[st.ii][0] <= qOf(st) ? 'push' : st.h.length && st.h[0][2] < qOf(st) ? 'pop' : st.h.length ? 'answer' : 'none');
export const minIntervalQuery: Problem<MqI, MqS> = {
  id: 'minimum-interval-include-query',
  number: 1851,
  category: 'intervals',
  difficulty: 'Hard',
  title: L('包含每個查詢的最小區間', 'Minimum Interval to Include Each Query'),
  description: L('對每個查詢 q，找出包含 q 的區間裡最短的那個，回傳它的長度（右 − 左 + 1）；沒有就是 −1。', 'For each query q, find the shortest interval containing q and return its size (right − left + 1), or −1 if none.'),
  insight: L('把區間按左端、查詢由小到大排序後一起掃。對目前的 q：先把所有左端 ≤ q 的區間丟進最小堆積（依長度排序）；堆積頂端如果右端 < q，表示它已經結束、之後的 q 更大也用不到，直接丟掉；剩下的頂端就是包含 q 的最短區間。', 'Sort intervals by left end and queries ascending, then sweep together. For the current q: push every interval with left ≤ q into a min-heap by size; if the top’s right end is < q it is over, and larger queries cannot use it either, so pop it; the remaining top is the shortest interval containing q.'),
  complexity: { time: 'O((n + q) log n)', space: 'O(n + q)', why: L('排序加上每個區間最多進出堆積一次。對每個查詢掃全部區間是 O(n · q)。', 'Sorting plus at most one push and pop per interval. Scanning every interval for each query is O(n · q).') },
  examples: [{ intervals: [[1, 4], [2, 4], [3, 6], [4, 4]], queries: [2, 3, 4, 5] }, { intervals: [[2, 3], [2, 5], [1, 8], [20, 25]], queries: [2, 19, 5, 22] }, { intervals: [[1, 2]], queries: [3, 1] }],
  random: () => ({ intervals: randIvs(randInt(3, 4), 10), queries: [...new Set(Array.from({ length: 3 }, () => randInt(0, 11)))] }),
  validate(x) {
    if (!isObj(x) || !isIvList(x.intervals, 1, 6)) return err('intervals 需要 1–6 個 [a, b]', 'intervals needs 1–6 [a, b]');
    if (!isIntArray(x.queries, 1, 5) || x.queries.some((v) => v < 0 || v > 99)) return err('queries 需要 1–5 個 0–99 的整數', 'queries needs 1–5 ints in 0–99');
    return null;
  },
  formatInput: (i) => `intervals = ${list(i.intervals)}, queries = [${i.queries.join(', ')}]`,
  init: ({ intervals, queries }) => ({ iv: byStart(intervals), orig: queries, qs: [...new Set(queries)].sort((a, b) => a - b), qi: 0, ii: 0, h: [], res: {} }),
  isDone: (st) => st.qi >= st.qs.length,
  options: () => [
    { id: 'push', label: L('左端 ≤ q：放進堆積', 'left ≤ q: push') },
    { id: 'pop', label: L('頂端已經結束：丟掉', 'Top already ended: pop') },
    { id: 'answer', label: L('頂端就是答案', 'The top is the answer') },
    { id: 'none', label: L('堆積是空的：−1', 'Heap empty: −1') },
  ],
  correct: (st) => [mqCorrect(st)],
  apply(st, a) {
    const q = qOf(st);
    if (a === 'push') {
      const [l, r] = st.iv[st.ii];
      return { ...st, ii: st.ii + 1, h: hpush(st.h, [r - l + 1, l, r], heLess) };
    }
    if (a === 'pop') return { ...st, h: hpop(st.h, heLess) };
    return { ...st, qi: st.qi + 1, res: { ...st.res, [q]: a === 'answer' ? st.h[0][0] : -1 } };
  },
  explain(st, a) {
    const q = qOf(st);
    if (a === 'push') {
      const [l, r] = st.iv[st.ii];
      return L(`[${l}, ${r}] 的左端 ${l} ≤ q = ${q}：放進堆積（長度 ${r - l + 1}）。`, `[${l}, ${r}] has left ${l} ≤ q = ${q}: push it (size ${r - l + 1}).`);
    }
    const t = st.h[0];
    if (a === 'pop') return L(`頂端 [${t[1]}, ${t[2]}] 在 ${t[2]} 就結束了，< q = ${q}，之後更大的查詢也用不到：丟掉。`, `The top [${t[1]}, ${t[2]}] ends at ${t[2]} < q = ${q}, and larger queries cannot use it: pop.`);
    if (a === 'answer') return L(`頂端 [${t[1]}, ${t[2]}] 包含 q = ${q}，而且是最短的：答案 ${t[0]}。`, `The top [${t[1]}, ${t[2]}] contains q = ${q} and is the shortest: answer ${t[0]}.`);
    return L(`沒有區間包含 q = ${q}：−1。`, `No interval contains q = ${q}: −1.`);
  },
  whyWrong(st) {
    const want = mqCorrect(st);
    const q = qOf(st);
    if (want === 'push') return L(`還有左端 ≤ ${q} 的區間 ${show(st.iv[st.ii])} 沒放進堆積。`, `${show(st.iv[st.ii])} has left ≤ ${q} and is not in the heap yet.`);
    if (want === 'pop') return L(`頂端 [${st.h[0][1]}, ${st.h[0][2]}] 在 q = ${q} 之前就結束了，先丟掉。`, `The top [${st.h[0][1]}, ${st.h[0][2]}] ended before q = ${q}; pop it first.`);
    if (want === 'answer') return L(`頂端 [${st.h[0][1]}, ${st.h[0][2]}] 包含 q = ${q}，它就是答案。`, `The top [${st.h[0][1]}, ${st.h[0][2]}] contains q = ${q}; it is the answer.`);
    return L(`堆積是空的，沒有區間包含 ${q}。`, `The heap is empty; nothing contains ${q}.`);
  },
  hints: (st) => [L('順序：先放所有左端 ≤ q 的區間 → 丟掉已經結束的頂端 → 頂端就是答案。', 'Order: push every interval with left ≤ q → pop tops that already ended → the top is the answer.'), L(`q = ${qOf(st)}；下一個區間 ${st.ii < st.iv.length ? show(st.iv[st.ii]) : '—'}；頂端 ${st.h.length ? `[${st.h[0][1]}, ${st.h[0][2]}]` : '—'}`, `q = ${qOf(st)}; next interval ${st.ii < st.iv.length ? show(st.iv[st.ii]) : '—'}; top ${st.h.length ? `[${st.h[0][1]}, ${st.h[0][2]}]` : '—'}`)],
  scene(st): Layer[] {
    const done = st.qi >= st.qs.length;
    const marks: Record<number, CellMark> = {};
    for (let k = 0; k < st.ii; k++) marks[k] = 'done';
    if (!done && st.ii < st.iv.length) marks[st.ii] = 'focus';
    const qm: Record<number, CellMark> = {};
    for (let k = 0; k < st.qi; k++) qm[k] = 'done';
    if (!done) qm[st.qi] = 'focus';
    return [
      ivArrayLayer('iv', L('intervals（按左端排序）', 'intervals (sorted by left end)'), st.iv, marks, !done, st.ii),
      { kind: 'array', id: 'q', label: L('queries（由小到大）', 'queries (ascending)'), values: st.qs, marks: qm },
      { ...heapLayer(st.h.map((e) => e[0]), { id: 'heap', label: L('最小堆積（圈裡 = 長度，旁邊 = 區間；頂端 = 最短）', 'min-heap (circle = size, note = interval; top = shortest)'), dragRoot: !done, prefix: 'h' }), notes: Object.fromEntries(st.h.map((e, k) => [k, `${e[1]}-${e[2]}`])) },
      { kind: 'vars', id: 'v', vars: st.qs.map((q) => ({ name: `q=${q}`, value: q in st.res ? st.res[q] : '?', highlight: !done && q === qOf(st) })) },
      ...(done
        ? []
        : [{ kind: 'zones' as const, id: 'zones', zones: [
            { id: 'heap', label: L(`⬆ 放進堆積（左端 ≤ q = ${qOf(st)}）`, `⬆ Push (left ≤ q = ${qOf(st)})`), tone: 'info' as const },
            { id: 'trash', label: L('🗑 已經結束：丟掉', '🗑 Already ended: pop'), tone: 'trash' as const },
            { id: 'ans', label: L(`✅ q = ${qOf(st)} 的答案`, `✅ Answer for q = ${qOf(st)}`), tone: 'good' as const },
            { id: 'none', label: L('∅ 沒有區間：−1', '∅ No interval: −1'), tone: 'bad' as const },
          ] }]),
    ];
  },
  drag: {
    instructions: L('一個查詢一個查詢處理：把左端 ≤ q 的區間依序拖到 ⬆；堆積頂端如果在 q 之前就結束，拖到 🗑；剩下的頂端拖到 ✅。堆積空了就點 ∅。', 'Query by query: drag intervals with left ≤ q to ⬆ in order; if the heap top ends before q, drag it to 🗑; then drag the top to ✅. If the heap is empty, tap ∅.'),
    tapZones: ['none'],
    moves(st): DragMove[] {
      const want = mqCorrect(st);
      if (want === 'push') return [{ action: 'push', from: `i:${st.ii}`, to: 'heap' }];
      if (want === 'pop') return [{ action: 'pop', from: 'h:0', to: 'trash' }];
      if (want === 'answer') return [{ action: 'answer', from: 'h:0', to: 'ans' }];
      return [{ action: 'none', from: TAP, to: 'none' }];
    },
    whyWrong(st, from, to) {
      const want = mqCorrect(st);
      const q = qOf(st);
      if (from === TAP) return p1851Why(st);
      if (to === 'none') return L('沒有答案的話點一下 ∅ 就好。', 'If there is no answer, just tap ∅.');
      if (from.startsWith('i:')) {
        const k = idx(from);
        if (k !== st.ii) return L(`照左端的順序放：下一個是 ${st.ii < st.iv.length ? show(st.iv[st.ii]) : '（沒有了）'}。`, `Push in order of left end: next is ${st.ii < st.iv.length ? show(st.iv[st.ii]) : '(none left)'}.`);
        if (st.iv[k][0] > q) return L(`${show(st.iv[k])} 從 ${st.iv[k][0]} 才開始，還蓋不到 q = ${q}。`, `${show(st.iv[k])} starts at ${st.iv[k][0]}, after q = ${q}.`);
        return to === 'heap' ? p1851Why(st) : L('區間要先放進堆積（⬆）。', 'Intervals go into the heap first (⬆).');
      }
      // dragging the heap top
      if (want === 'push') return L(`還有左端 ≤ ${q} 的區間 ${show(st.iv[st.ii])} 沒放進堆積，先放完。`, `${show(st.iv[st.ii])} still has left ≤ ${q}; push it first.`);
      const t = st.h[0];
      if (to === 'heap') return L('它已經在堆積裡了。', 'It is already in the heap.');
      if (to === 'trash') return L(`[${t[1]}, ${t[2]}] 到 ${t[2]} 才結束，包含 q = ${q}，不能丟。`, `[${t[1]}, ${t[2]}] lasts until ${t[2]} and contains q = ${q}; keep it.`);
      return L(`[${t[1]}, ${t[2]}] 在 ${t[2]} 就結束了，不包含 q = ${q}，先丟掉。`, `[${t[1]}, ${t[2]}] ends at ${t[2]}, before q = ${q}; pop it first.`);
    },
  },
  result: (st) => L(`[${st.orig.map((q) => st.res[q]).join(', ')}]（照原本的查詢順序）`, `[${st.orig.map((q) => st.res[q]).join(', ')}] (in the original query order)`),
  code: `def minInterval(self, intervals: List[List[int]], queries: List[int]) -> List[int]:
    intervals.sort()
    heap, res, i = [], {}, 0
    for q in sorted(queries):
        while i < len(intervals) and intervals[i][0] <= q:
            l, r = intervals[i]
            heapq.heappush(heap, (r - l + 1, r))   # by size
            i += 1
        while heap and heap[0][1] < q:
            heapq.heappop(heap)                    # already ended
        res[q] = heap[0][0] if heap else -1
    return [res[q] for q in queries]`,
  lineOf: { init: 3, push: 7, pop: 10, answer: 11, none: 11 },
  answer: (st) => st.orig.map((q) => st.res[q]).join(','),
  verify({ intervals, queries }, ans) {
    const want = queries.map((q) => {
      const sizes = intervals.filter(([a, b]) => a <= q && q <= b).map(([a, b]) => b - a + 1);
      return sizes.length ? Math.min(...sizes) : -1;
    });
    return ans === want.join(',');
  },
};
function p1851Why(st: MqS) {
  return minIntervalQuery.whyWrong!(st, 'x') ?? L('', '');
}
