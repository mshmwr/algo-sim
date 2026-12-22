import { L, TAP, type CellMark, type Problem } from '../core/types';
import { fmtLevel, parseLevel, randTree, treeLayer, validLevel, type Level, type Tree } from './treeUtil';

type I = { p: Level; q: Level };
/** pairs = simultaneous pre-order walk of both trees; k = next pair to compare. */
type S = { a: Tree; b: Tree; pairs: [number | null, number | null][]; k: number; done: boolean; result: boolean | null };

function walkPairs(a: Tree, b: Tree, x: number | null, y: number | null, out: [number | null, number | null][]) {
  if (x === null && y === null) return;
  out.push([x, y]);
  if (x === null || y === null || a.vals[x] !== b.vals[y]) return;
  walkPairs(a, b, a.left[x], b.left[y], out);
  walkPairs(a, b, a.right[x], b.right[y], out);
}
const pairOk = (st: S, [x, y]: [number | null, number | null]) => x !== null && y !== null && st.a.vals[x] === st.b.vals[y];

export const sameTree: Problem<I, S> = {
  id: 'same-tree',
  number: 100,
  category: 'trees',
  difficulty: 'Easy',
  title: L('相同的樹', 'Same Tree'),
  description: L('判斷兩棵二元樹的結構和每個節點的值是不是完全一樣。', 'Decide whether two binary trees have identical structure and values.'),
  insight: L('兩棵樹同時往下走：對應位置都是空就相同；一邊空一邊有、或值不同，就不同；否則繼續比較左子樹和右子樹。', 'Walk both trees together: if both spots are empty they match; if only one is empty or the values differ, they differ; otherwise compare the left subtrees and the right subtrees.'),
  complexity: { time: 'O(n)', space: 'O(h)', why: L('每對節點最多比一次，遇到不同可以提早停。遞迴深度是樹高。把兩棵樹各自序列化再比字串也是 O(n)，但要額外空間。', 'Each pair is compared at most once, stopping early on a mismatch. Recursion depth is the height. Serializing both trees and comparing strings is also O(n) but needs extra space.') },
  examples: [
    { p: [1, 2, 3], q: [1, 2, 3] },
    { p: [1, 2], q: [1, null, 2] },
    { p: [1, 2, 1], q: [1, 1, 2] },
  ],
  random() {
    const p = randTree(3, 6, 1, 4);
    if (Math.random() < 0.5) return { p, q: [...p] };
    const q = [...p];
    const i = Math.floor(Math.random() * q.length);
    if (q[i] !== null) q[i] = (q[i] as number) % 4 + 1;
    return { p, q };
  },
  validate: (x) => validLevel((x as I)?.p) ?? validLevel((x as I)?.q),
  formatInput: (i) => `p = ${fmtLevel(i.p)}, q = ${fmtLevel(i.q)}`,
  init({ p, q }) {
    const a = parseLevel(p);
    const b = parseLevel(q);
    const pairs: [number | null, number | null][] = [];
    walkPairs(a, b, a.root, b.root, pairs);
    return { a, b, pairs, k: 0, done: false, result: null };
  },
  isDone: (st) => st.done,
  options: () => [
    { id: 'match', label: L('這一對相同', 'This pair matches') },
    { id: 'false', label: L('不同：回傳 False', 'Different: return False') },
    { id: 'true', label: L('全部相同：回傳 True', 'All match: return True') },
  ],
  correct: (st) => [st.k >= st.pairs.length ? 'true' : pairOk(st, st.pairs[st.k]) ? 'match' : 'false'],
  apply: (st, a) => (a === 'match' ? { ...st, k: st.k + 1 } : { ...st, done: true, result: a === 'true' }),
  explain(st, a) {
    if (a === 'true') return L('每一對都相同，兩棵樹一模一樣。', 'Every pair matched: the trees are identical.');
    const [x, y] = st.pairs[st.k];
    if (a === 'match') return L(`p 的 ${st.a.vals[x!]} 和 q 的 ${st.b.vals[y!]} 一樣，繼續比左、右子樹。`, `p's ${st.a.vals[x!]} equals q's ${st.b.vals[y!]}; go on to the left and right subtrees.`);
    if (x === null || y === null) return L(`這個位置一邊有節點（${x === null ? st.b.vals[y!] : st.a.vals[x]}）、一邊是空的，結構不同。`, `At this spot one tree has a node (${x === null ? st.b.vals[y!] : st.a.vals[x]}) and the other is empty: different shapes.`);
    return L(`p 的 ${st.a.vals[x]} ≠ q 的 ${st.b.vals[y]}，值不同。`, `p's ${st.a.vals[x]} ≠ q's ${st.b.vals[y]}: different values.`);
  },
  whyWrong(st, a) {
    if (st.k >= st.pairs.length) return L('全部都比完了，每一對都相同。', 'All pairs are compared and match.');
    if (a === 'true') return L('還有沒比到的節點。', 'Some nodes are not compared yet.');
    const [x, y] = st.pairs[st.k];
    if (pairOk(st, [x, y])) return L(`兩邊都是 ${st.a.vals[x!]}，是相同的。`, `Both are ${st.a.vals[x!]}: they match.`);
    return x === null || y === null ? L('這個位置一邊是空的。', 'One side is empty at this spot.') : L(`${st.a.vals[x]} 和 ${st.b.vals[y]} 不一樣。`, `${st.a.vals[x]} and ${st.b.vals[y]} differ.`);
  },
  hints: (st) => [L('比較兩棵樹同一個位置的節點：都有、而且值一樣嗎？', 'Compare the two trees at the same spot: both present with equal values?'), L(`第 ${st.k + 1} 對。`, `Pair ${st.k + 1}.`)],
  scene(st) {
    const cur = st.k < st.pairs.length ? st.pairs[st.k] : [null, null];
    const mk = (side: 0 | 1): Record<number, CellMark> => {
      const m: Record<number, CellMark> = {};
      st.pairs.slice(0, st.k).forEach((pr) => pr[side] !== null && (m[pr[side] as number] = 'good'));
      if (cur[side] !== null) m[cur[side] as number] = st.done && st.result === false ? 'bad' : 'focus';
      return m;
    };
    const live = !st.done;
    return [
      treeLayer(st.a, { id: 'p', label: L('p', 'p'), marks: mk(0), dragPrefix: live ? 'p' : undefined }),
      treeLayer(st.b, { id: 'q', label: L('q', 'q'), marks: mk(1), dropPrefix: live ? 'q' : undefined, dragPrefix: live ? 'q' : undefined }),
      {
        kind: 'zones',
        id: 'zones',
        zones: [
          { id: 'no', label: L('✗ 不同', '✗ Different'), tone: 'bad' },
          { id: 'yes', label: L('✓ 全部相同', '✓ All match'), tone: 'good' },
        ],
      },
    ];
  },
  drag: {
    interchangeable: ['false', 'true'],
    instructions: L('照前序順序比較亮起來的那一對：相同就把 p 的節點拖到 q 對應的節點上；不同（或一邊是空的）就把有的那個節點拖到 ✗。全部相同點 ✓。', 'Compare the highlighted pair in pre-order: if they match, drag p\'s node onto q\'s; if they differ (or one side is empty), drag the existing node to ✗. If all match, tap ✓.'),
    tapZones: ['yes'],
    moves(st) {
      const [a] = sameTree.correct(st);
      if (a === 'true') return [{ action: a, from: TAP, to: 'yes' }];
      const [x, y] = st.pairs[st.k];
      if (a === 'match') return [{ action: a, from: `p:${x}`, to: `q:${y}` }];
      return [...(x !== null ? [{ action: a, from: `p:${x}`, to: 'no' }] : []), ...(y !== null ? [{ action: a, from: `q:${y}`, to: 'no' }] : [])];
    },
    whyWrong(st, from, to) {
      if (from === TAP || st.k >= st.pairs.length) return sameTree.whyWrong(st, to === 'yes' ? 'true' : 'match') ?? L('', '');
      const [x, y] = st.pairs[st.k];
      const id = Number(from.split(':')[1]);
      const side = from.startsWith('p') ? x : y;
      if (id !== side) return L('照前序順序，現在比較的是亮起來的那一對。', 'In pre-order, compare the highlighted pair now.');
      if (to === 'no') return sameTree.whyWrong(st, 'false') ?? L('', '');
      if (to.startsWith('q:') && Number(to.split(':')[1]) !== y) return L('要拖到 q 裡對應位置的節點。', "Drop it on q's node at the same spot.");
      return sameTree.whyWrong(st, 'match') ?? L('', '');
    },
  },
  result: (st) => L(`回傳 ${st.result ? 'True' : 'False'}`, `Returned ${st.result ? 'True' : 'False'}`),
  code: `def isSameTree(self, p: Optional[TreeNode], q: Optional[TreeNode]) -> bool:
    if not p and not q:
        return True
    if not p or not q or p.val != q.val:
        return False
    return self.isSameTree(p.left, q.left) and self.isSameTree(p.right, q.right)`,
  lineOf: { init: 2, match: 6, false: 5, true: 3 },
  answer: (st) => st.result,
  verify: ({ p, q }, ans) => ans === (encode(p) === encode(q)),
};
function encode(a: Level) {
  const t = parseLevel(a);
  const enc = (id: number | null): string => (id === null ? '#' : `(${t.vals[id]},${enc(t.left[id])},${enc(t.right[id])})`);
  return enc(t.root);
}
