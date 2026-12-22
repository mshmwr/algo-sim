import { randInt } from '../core/engine';
import { L, TAP, type CellMark, type Problem } from '../core/types';
import { fmtLevel, parseLevel, preorder, randTree, toLevel, treeLayer, validLevel, type Level, type Tree } from './treeUtil';

type I = { root: Level; subRoot: Level };
type S = { a: Tree; b: Tree; order: number[]; k: number; done: boolean; result: boolean | null };

const same = (a: Tree, b: Tree, x: number | null, y: number | null): boolean =>
  x === null || y === null ? x === y : a.vals[x] === b.vals[y] && same(a, b, a.left[x], b.left[y]) && same(a, b, a.right[x], b.right[y]);
const enc = (t: Tree, id: number | null): string => (id === null ? '#' : `(${t.vals[id]},${enc(t, t.left[id])},${enc(t, t.right[id])})`);

export const subtreeOfAnother: Problem<I, S> = {
  id: 'subtree-of-another-tree',
  number: 572,
  category: 'trees',
  difficulty: 'Easy',
  title: L('另一棵樹的子樹', 'Subtree of Another Tree'),
  description: L('判斷 subRoot 是不是 root 的某個子樹（從某個節點往下的整棵樹完全相同）。', "Decide whether subRoot equals the whole subtree hanging from some node of root."),
  insight: L('走訪 root 的每個節點，把它當成候選起點，用「相同的樹」的方法和 subRoot 比較。只要有一個完全相同就是。', 'Visit every node of root as a candidate start and compare it with subRoot using the Same Tree check. One exact match is enough.'),
  complexity: { time: 'O(m·n)', space: 'O(h)', why: L('m、n 是兩棵樹的大小，每個候選節點最多比較 n 個節點。把兩棵樹序列化後用字串搜尋（KMP）可以做到 O(m + n)。', 'm and n are the tree sizes; each candidate compares at most n nodes. Serializing both trees and string-searching (KMP) reaches O(m + n).') },
  examples: [
    { root: [3, 4, 5, 1, 2], subRoot: [4, 1, 2] },
    { root: [3, 4, 5, 1, 2, null, null, null, null, 0], subRoot: [4, 1, 2] },
    { root: [1, 2, 3, null, null, 2, null, 4], subRoot: [2, 4] },
  ],
  random() {
    const root = randTree(5, 8, 1, 4);
    const t = parseLevel(root);
    if (Math.random() < 0.5) {
      const ids = preorder(t);
      const pick = ids[randInt(0, ids.length - 1)];
      return { root, subRoot: toLevel({ ...t, root: pick }) };
    }
    return { root, subRoot: randTree(2, 3, 1, 4) };
  },
  validate: (x) => validLevel((x as I)?.root) ?? validLevel((x as I)?.subRoot),
  formatInput: (i) => `root = ${fmtLevel(i.root)}, subRoot = ${fmtLevel(i.subRoot)}`,
  init({ root, subRoot }) {
    const a = parseLevel(root);
    return { a, b: parseLevel(subRoot), order: preorder(a), k: 0, done: false, result: null };
  },
  isDone: (st) => st.done,
  options: () => [
    { id: 'skip', label: L('從這裡開始不相同', "Doesn't match from here") },
    { id: 'true', label: L('完全相同：回傳 True', 'Exact match: return True') },
    { id: 'false', label: L('都不是：回傳 False', 'None: return False') },
  ],
  correct: (st) => [st.k >= st.order.length ? 'false' : same(st.a, st.b, st.order[st.k], st.b.root) ? 'true' : 'skip'],
  apply: (st, a) => (a === 'skip' ? { ...st, k: st.k + 1 } : { ...st, done: true, result: a === 'true' }),
  explain(st, a) {
    if (a === 'false') return L('root 的每個節點都試過了，沒有和 subRoot 完全相同的子樹。', 'Every node of root was tried; none starts a subtree identical to subRoot.');
    const v = st.a.vals[st.order[st.k]];
    return a === 'true' ? L(`從 ${v} 開始往下的整棵子樹，和 subRoot 結構、值都完全相同！`, `The whole subtree from ${v} matches subRoot in shape and values!`) : L(`從 ${v} 開始的子樹和 subRoot 不完全相同，換下一個候選。`, `The subtree from ${v} doesn't match subRoot exactly; try the next candidate.`);
  },
  whyWrong(st, a) {
    if (st.k >= st.order.length) return L('全部候選都試過了。', 'Every candidate has been tried.');
    if (a === 'false') return L('還有候選節點沒試。', 'Some candidates are untried.');
    const id = st.order[st.k];
    return same(st.a, st.b, id, st.b.root)
      ? L(`從 ${st.a.vals[id]} 開始往下，和 subRoot 一模一樣喔。`, `From ${st.a.vals[id]} down it's identical to subRoot.`)
      : L(`從 ${st.a.vals[id]} 開始的子樹 ${enc(st.a, id)} 和 subRoot ${enc(st.b, st.b.root)} 不同（要整棵往下都一樣，包括哪裡是空的）。`, `The subtree ${enc(st.a, id)} differs from subRoot ${enc(st.b, st.b.root)} (it must match all the way down, empty spots included).`);
  },
  hints: (st) => [L('把亮起來的節點當起點，整棵往下和 subRoot 比較。', 'Treat the highlighted node as a start and compare everything below it with subRoot.'), L(`候選：${st.a.vals[st.order[st.k]] ?? '—'}`, `Candidate: ${st.a.vals[st.order[st.k]] ?? '—'}`)],
  scene(st) {
    const marks: Record<number, CellMark> = {};
    st.order.slice(0, st.k).forEach((id) => (marks[id] = 'done'));
    if (st.k < st.order.length) marks[st.order[st.k]] = st.done && st.result ? 'good' : 'focus';
    const live = !st.done;
    return [
      treeLayer(st.a, { id: 'root', label: L('root（照前序逐一當候選）', 'root (each node tried in pre-order)'), marks, dragPrefix: live ? 'n' : undefined }),
      treeLayer(st.b, { id: 'sub', label: L('subRoot', 'subRoot') }),
      {
        kind: 'zones',
        id: 'zones',
        zones: [
          { id: 'skip', label: L('⏭ 從這裡不相同', "⏭ No match from here"), tone: 'trash' },
          { id: 'match', label: L('🎯 完全相同', '🎯 Exact match'), tone: 'good' },
          { id: 'none', label: L('✗ 都不是', '✗ None'), tone: 'bad' },
        ],
      },
    ];
  },
  drag: {
    instructions: L('照前序把 root 的每個節點當起點：從它往下和 subRoot 完全相同，就拖到 🎯；不同就拖到 ⏭。全部試完都不是，點 ✗。', 'Try each node of root in pre-order: if the subtree from it equals subRoot, drag it to 🎯; otherwise to ⏭. If none match, tap ✗.'),
    tapZones: ['none'],
    moves(st) {
      const [a] = subtreeOfAnother.correct(st);
      if (a === 'false') return [{ action: a, from: TAP, to: 'none' }];
      return [{ action: a, from: `n:${st.order[st.k]}`, to: a === 'true' ? 'match' : 'skip' }];
    },
    whyWrong(st, from, to) {
      if (from !== TAP && st.k < st.order.length && Number(from.split(':')[1]) !== st.order[st.k]) return L(`照前序，現在的候選是 ${st.a.vals[st.order[st.k]]}。`, `In pre-order, the candidate now is ${st.a.vals[st.order[st.k]]}.`);
      return subtreeOfAnother.whyWrong(st, to === 'match' ? 'true' : to === 'skip' ? 'skip' : 'false') ?? L('', '');
    },
  },
  result: (st) => L(`回傳 ${st.result ? 'True' : 'False'}`, `Returned ${st.result ? 'True' : 'False'}`),
  code: `def isSubtree(self, root, subRoot) -> bool:
    if not root:
        return False
    if self.isSameTree(root, subRoot):
        return True
    return self.isSubtree(root.left, subRoot) or self.isSubtree(root.right, subRoot)`,
  lineOf: { init: 2, true: 5, skip: 6, false: 3 },
  answer: (st) => st.result,
  verify({ root, subRoot }, ans) {
    const a = parseLevel(root);
    const b = parseLevel(subRoot);
    return ans === preorder(a).some((id) => enc(a, id) === enc(b, b.root));
  },
};
