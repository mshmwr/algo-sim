import { L, TAP, type CellMark, type Problem } from '../core/types';
import { fmtLevel, parseLevel, preorder, randBST, randTree, treeLayer, validLevel, type Level, type Tree } from './treeUtil';

type I = { root: Level };
type S = { t: Tree; order: number[]; k: number; lo: Record<number, number>; hi: Record<number, number>; done: boolean; result: boolean | null };

function bounds(t: Tree) {
  const lo: Record<number, number> = {};
  const hi: Record<number, number> = {};
  const go = (id: number | null, a: number, b: number) => {
    if (id === null) return;
    lo[id] = a;
    hi[id] = b;
    go(t.left[id], a, t.vals[id]);
    go(t.right[id], t.vals[id], b);
  };
  go(t.root, -Infinity, Infinity);
  return { lo, hi };
}
const fmt = (v: number) => (v === Infinity ? '+∞' : v === -Infinity ? '−∞' : String(v));
const inRange = (st: S, id: number) => st.lo[id] < st.t.vals[id] && st.t.vals[id] < st.hi[id];

export const validateBST: Problem<I, S> = {
  id: 'validate-binary-search-tree',
  number: 98,
  category: 'trees',
  difficulty: 'Medium',
  title: L('驗證二元搜尋樹', 'Validate Binary Search Tree'),
  description: L('判斷這棵樹是不是合法的二元搜尋樹：每個節點左子樹的值都比它小、右子樹的值都比它大。', 'Decide whether the tree is a valid BST: everything in a node\'s left subtree is smaller and everything in its right subtree is larger.'),
  insight: L('只比父子是不夠的，整個子樹都要符合。前序遍歷時帶著一個合法範圍 (lo, hi) 往下：往左走時上界變成目前的值，往右走時下界變成目前的值。任何節點跑出範圍就不是 BST。', 'Checking parent and child is not enough; whole subtrees must obey. Carry an allowed range (lo, hi) down in pre-order: going left tightens the upper bound to the current value, going right tightens the lower bound. Any node outside its range breaks the BST.'),
  complexity: { time: 'O(n)', space: 'O(h)', why: L('每個節點檢查一次範圍；遞迴深度是樹高。中序走訪後檢查是否嚴格遞增，也是 O(n)。', 'Each node checks its range once; recursion depth is the height. An in-order walk checking for strictly increasing values is also O(n).') },
  examples: [{ root: [2, 1, 3] }, { root: [5, 1, 4, null, null, 3, 6] }, { root: [5, 4, 6, null, null, 3, 7] }],
  random: () => ({ root: Math.random() < 0.5 ? randBST() : randTree(4, 7, 1, 12) }),
  validate: (x) => validLevel((x as I)?.root),
  formatInput: (i) => `root = ${fmtLevel(i.root)}`,
  init: ({ root }) => {
    const t = parseLevel(root);
    return { t, order: preorder(t), k: 0, ...bounds(t), done: false, result: null };
  },
  isDone: (st) => st.done,
  options: () => [
    { id: 'ok', label: L('在範圍內', 'Within range') },
    { id: 'false', label: L('超出範圍：不是 BST', 'Out of range: not a BST') },
    { id: 'true', label: L('全部合法：是 BST', 'All valid: a BST') },
  ],
  correct: (st) => [st.k >= st.order.length ? 'true' : inRange(st, st.order[st.k]) ? 'ok' : 'false'],
  apply: (st, a) => (a === 'ok' ? { ...st, k: st.k + 1 } : { ...st, done: true, result: a === 'true' }),
  explain(st, a) {
    if (a === 'true') return L('每個節點都在自己的範圍內，是合法的 BST。', 'Every node is within its range: a valid BST.');
    const id = st.order[st.k];
    const v = st.t.vals[id];
    return a === 'ok'
      ? L(`${v} 在範圍 (${fmt(st.lo[id])}, ${fmt(st.hi[id])}) 內。往左子樹傳 (${fmt(st.lo[id])}, ${v})，往右子樹傳 (${v}, ${fmt(st.hi[id])})。`, `${v} is within (${fmt(st.lo[id])}, ${fmt(st.hi[id])}). Pass (${fmt(st.lo[id])}, ${v}) to the left subtree and (${v}, ${fmt(st.hi[id])}) to the right.`)
      : L(`${v} 不在範圍 (${fmt(st.lo[id])}, ${fmt(st.hi[id])}) 內，不是 BST。`, `${v} is outside (${fmt(st.lo[id])}, ${fmt(st.hi[id])}): not a BST.`);
  },
  whyWrong(st, a) {
    if (st.k >= st.order.length) return L('全部節點都檢查過了，都在範圍內。', 'All nodes are checked and within range.');
    if (a === 'true') return L('還有節點沒檢查。', 'Some nodes are unchecked.');
    const id = st.order[st.k];
    return inRange(st, id)
      ? L(`${st.t.vals[id]} 在 (${fmt(st.lo[id])}, ${fmt(st.hi[id])}) 之內，沒問題。`, `${st.t.vals[id]} is within (${fmt(st.lo[id])}, ${fmt(st.hi[id])}).`)
      : L(`${st.t.vals[id]} 不在 (${fmt(st.lo[id])}, ${fmt(st.hi[id])}) 之內。只和父節點比不夠，祖先的限制也要遵守。`, `${st.t.vals[id]} is outside (${fmt(st.lo[id])}, ${fmt(st.hi[id])}). Comparing with the parent isn't enough; ancestors' limits apply too.`);
  },
  hints: (st) => (st.k >= st.order.length ? [L('還有沒檢查的嗎？', 'Anything left?'), L('沒有了。', 'None.')] : [L('看節點下面寫的範圍：值要嚴格在範圍內。', 'Check the range under the node: the value must be strictly inside.'), L(`(${fmt(st.lo[st.order[st.k]])}, ${fmt(st.hi[st.order[st.k]])})`, `(${fmt(st.lo[st.order[st.k]])}, ${fmt(st.hi[st.order[st.k]])})`)]),
  scene(st) {
    const live = !st.done;
    const marks: Record<number, CellMark> = {};
    st.order.slice(0, st.k).forEach((id) => (marks[id] = 'good'));
    const notes: Record<number, string> = {};
    if (st.k < st.order.length) {
      const id = st.order[st.k];
      marks[id] = st.done ? 'bad' : 'focus';
      notes[id] = `(${fmt(st.lo[id])},${fmt(st.hi[id])})`;
    }
    return [
      treeLayer(st.t, { label: L('二元樹（括號 = 這個節點的合法範圍）', 'binary tree (brackets = allowed range)'), marks, notes, dragPrefix: live ? 'n' : undefined }),
      {
        kind: 'zones',
        id: 'zones',
        zones: [
          { id: 'ok', label: L('✓ 在範圍內', '✓ Within range'), tone: 'info' },
          { id: 'no', label: L('✗ 超出範圍', '✗ Out of range'), tone: 'bad' },
          { id: 'yes', label: L('🏁 全部合法', '🏁 All valid'), tone: 'good' },
        ],
      },
    ];
  },
  drag: {
    instructions: L('照前序順序檢查亮起來的節點：值嚴格在括號範圍內就拖到 ✓，否則拖到 ✗。全部合法點 🏁。', 'Check the highlighted node in pre-order: drag it to ✓ if its value is strictly inside the range, otherwise to ✗. If all are valid, tap 🏁.'),
    tapZones: ['yes'],
    moves(st) {
      const [a] = validateBST.correct(st);
      if (a === 'true') return [{ action: a, from: TAP, to: 'yes' }];
      return [{ action: a, from: `n:${st.order[st.k]}`, to: a === 'ok' ? 'ok' : 'no' }];
    },
    whyWrong(st, from, to) {
      if (from !== TAP && st.k < st.order.length && Number(from.split(':')[1]) !== st.order[st.k]) return L(`照前序，現在是 ${st.t.vals[st.order[st.k]]}。`, `In pre-order it's ${st.t.vals[st.order[st.k]]} now.`);
      return validateBST.whyWrong(st, to === 'ok' ? 'ok' : to === 'no' ? 'false' : 'true') ?? L('', '');
    },
  },
  result: (st) => L(`回傳 ${st.result ? 'True' : 'False'}`, `Returned ${st.result ? 'True' : 'False'}`),
  code: `def isValidBST(self, root: Optional[TreeNode]) -> bool:
    def valid(node, lo, hi):
        if not node:
            return True
        if not (lo < node.val < hi):
            return False
        return valid(node.left, lo, node.val) and valid(node.right, node.val, hi)
    return valid(root, float("-inf"), float("inf"))`,
  lineOf: { init: 8, ok: 7, false: 6, true: 4 },
  answer: (st) => st.result,
  verify({ root }, ans) {
    const t = parseLevel(root);
    const b = bounds(t);
    return ans === preorder(t).every((id) => b.lo[id] < t.vals[id] && t.vals[id] < b.hi[id]);
  },
};
