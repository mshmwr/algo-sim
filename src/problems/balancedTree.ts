import { L, type Problem } from '../core/types';
import { cur, heightScene, hl, hr, initHeights, pickMoves, pickWhyWrong, stepUp, type HState } from './treeHeights';
import { fmtLevel, randTree, validLevel, type Level } from './treeUtil';

type I = { root: Level };
type S = HState & { result: boolean | null };
const unbalanced = (st: S) => Math.abs(hl(st) - hr(st)) > 1;

export const balancedTree: Problem<I, S> = {
  id: 'balanced-binary-tree',
  number: 110,
  category: 'trees',
  difficulty: 'Easy',
  title: L('平衡二元樹', 'Balanced Binary Tree'),
  description: L('判斷是不是每個節點的左右子樹高度差都不超過 1。', 'Decide whether every node\'s two subtree heights differ by at most 1.'),
  insight: L(
    '後序遍歷：先拿到左右子樹的高度，如果差超過 1 就不平衡，直接回報；否則把自己的高度（1 + 較高的子樹）往上傳。',
    "Post-order: get both subtree heights; if they differ by more than 1, report unbalanced right away; otherwise pass up 1 + the taller height.",
  ),
  complexity: {
    time: 'O(n)',
    space: 'O(h)',
    why: L('每個節點只算一次高度，同時檢查平衡。對每個節點另外呼叫一次算高度的函式會變成 O(n²)。', 'Each node computes its height once while checking balance. Calling a separate height function at every node is O(n²).'),
  },
  examples: [{ root: [3, 9, 20, null, null, 15, 7] }, { root: [1, 2, 2, 3, 3, null, null, 4, 4] }, { root: [1, 2, 3, 4] }],
  random: () => ({ root: randTree() }),
  validate: (x) => validLevel((x as I)?.root) ?? (((x as I).root?.length ?? 0) === 0 ? L('至少要有一個節點', 'At least one node is required') : null),
  formatInput: (i) => `root = ${fmtLevel(i.root)}`,
  init: ({ root }) => {
    const st = initHeights(root);
    return { ...st, result: st.done ? true : null, done: false };
  },
  isDone: (st) => st.done,
  options: () => [
    { id: 'up', label: L('平衡：較高的子樹 +1', 'Balanced: taller child + 1') },
    { id: 'false', label: L('高度差 > 1：不平衡', 'Differs by > 1: unbalanced') },
    { id: 'true', label: L('全部檢查完：平衡', 'All checked: balanced') },
  ],
  correct: (st) => [st.k >= st.order.length ? 'true' : unbalanced(st) ? 'false' : 'up'],
  apply(st, a) {
    if (a === 'true') return { ...st, done: true, result: true };
    if (a === 'false') return { ...st, done: true, result: false, bad: cur(st) };
    const nx = stepUp(st) as S;
    return { ...nx, done: false };
  },
  explain(st, a) {
    if (a === 'true') return L('每個節點的左右高度差都 ≤ 1，是平衡的。', 'Every node\'s heights differ by at most 1: balanced.');
    const v = st.t.vals[cur(st)];
    if (a === 'false') return L(`${v}：左高 ${hl(st)}、右高 ${hr(st)}，差 ${Math.abs(hl(st) - hr(st))} > 1，不平衡！`, `${v}: left ${hl(st)}, right ${hr(st)}, a difference of ${Math.abs(hl(st) - hr(st))} > 1. Unbalanced!`);
    return L(`${v}：左高 ${hl(st)}、右高 ${hr(st)}，差 ≤ 1 沒問題。高度 = 1 + ${Math.max(hl(st), hr(st))}。`, `${v}: left ${hl(st)}, right ${hr(st)}, within 1. Height = 1 + ${Math.max(hl(st), hr(st))}.`);
  },
  whyWrong(st, a) {
    if (st.k >= st.order.length) return L('全部都檢查完了，沒有不平衡的節點。', 'Everything is checked with no unbalanced node.');
    if (a === 'true') return L('還有節點沒檢查。', 'Some nodes are unchecked.');
    return unbalanced(st) ? L(`左高 ${hl(st)}、右高 ${hr(st)}，差超過 1 了。`, `Left ${hl(st)}, right ${hr(st)}: they differ by more than 1.`) : L(`左高 ${hl(st)}、右高 ${hr(st)}，差沒有超過 1。`, `Left ${hl(st)}, right ${hr(st)}: within 1.`);
  },
  hints: (st) => (st.k >= st.order.length ? [L('還有沒檢查的節點嗎？', 'Any node left?'), L('沒有了。', 'None.')] : [L('先看左右高度差有沒有超過 1。', 'First check whether the heights differ by more than 1.'), L(`左 ${hl(st)}、右 ${hr(st)}。`, `left ${hl(st)}, right ${hr(st)}.`)]),
  scene: (st) =>
    heightScene({ ...st, done: st.done || st.k >= st.order.length }, L('二元樹（h = 子樹高度）', 'binary tree (h = subtree height)'), undefined, {
      kind: 'zones',
      id: 'zones',
      zones: [
        { id: 'no', label: L('✗ 這個節點不平衡', '✗ This node is unbalanced'), tone: 'bad' },
        { id: 'yes', label: L('✓ 全部平衡', '✓ All balanced'), tone: 'good' },
      ],
    }),
  drag: {
    interchangeable: ['up'],
    instructions: L('照後序順序檢查亮起來的節點：左右 h 差 ≤ 1，就把 h 較大的子節點拖到它身上；差 > 1，把它拖到 ✗。全部檢查完點 ✓。', 'Check the highlighted node in post-order: if its children\'s h differ by at most 1, drag the taller child onto it; if more, drag the node to ✗. When all are checked, tap ✓.'),
    tapZones: ['yes'],
    moves(st) {
      const [a] = balancedTree.correct(st);
      if (a === 'true') return [{ action: a, from: '@tap', to: 'yes' }];
      if (a === 'false') return [{ action: a, from: `n:${cur(st)}`, to: 'no' }];
      return pickMoves(st, 'up');
    },
    whyWrong(st, from, to) {
      if (to === 'yes' || to === 'no' || st.k >= st.order.length) {
        const act = to === 'yes' ? 'true' : to === 'no' ? 'false' : 'up';
        if (to === 'no' && from !== `n:${cur(st)}` && st.k < st.order.length) return L(`現在檢查的是 ${st.t.vals[cur(st)]}。`, `The node being checked is ${st.t.vals[cur(st)]}.`);
        return balancedTree.whyWrong(st, act) ?? L('', '');
      }
      if (unbalanced(st)) return L(`${st.t.vals[cur(st)]} 的左右高度差超過 1，把它拖到 ✗。`, `${st.t.vals[cur(st)]}'s heights differ by more than 1: drag it to ✗.`);
      return pickWhyWrong(st, from, to);
    },
  },
  result: (st) => L(`回傳 ${st.result ? 'True' : 'False'}`, `Returned ${st.result ? 'True' : 'False'}`),
  code: `def isBalanced(self, root: Optional[TreeNode]) -> bool:
    def dfs(node):                  # returns height, or -1 if unbalanced
        if not node:
            return 0
        left, right = dfs(node.left), dfs(node.right)
        if left == -1 or right == -1 or abs(left - right) > 1:
            return -1
        return 1 + max(left, right)
    return dfs(root) != -1`,
  lineOf: { init: 2, up: 8, false: 7, true: 9 },
  answer: (st) => st.result,
  verify({ root }, ans) {
    const t = initHeights(root).t;
    let ok = true;
    const h = (id: number | null): number => {
      if (id === null) return 0;
      const a = h(t.left[id]);
      const b = h(t.right[id]);
      if (Math.abs(a - b) > 1) ok = false;
      return 1 + Math.max(a, b);
    };
    h(t.root);
    return ans === ok;
  },
};
