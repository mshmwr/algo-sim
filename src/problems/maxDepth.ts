import { L, type Problem } from '../core/types';
import { err } from './helpers';
import { cur, heightScene, hl, hr, initHeights, pickMoves, pickWhyWrong, stepUp, type HState } from './treeHeights';
import { fmtLevel, randTree, validLevel, type Level } from './treeUtil';

type I = { root: Level };

export const maxDepth: Problem<I, HState> = {
  id: 'maximum-depth-of-binary-tree',
  number: 104,
  category: 'trees',
  difficulty: 'Easy',
  title: L('二元樹的最大深度', 'Maximum Depth of Binary Tree'),
  description: L('從根走到最遠的葉子，經過幾個節點？', 'How many nodes lie on the longest path from the root to a leaf?'),
  insight: L(
    '一個節點的深度 = 1 + 左右子樹中比較深的那一個。用後序遍歷（先算完兩個子樹，再算自己），把答案一路往上傳。葉子的深度是 1。',
    "A node's depth = 1 + the deeper of its two subtrees. Use post-order (finish both children, then the node) to pass answers upward. A leaf has depth 1.",
  ),
  complexity: {
    time: 'O(n)',
    space: 'O(h)',
    why: L('每個節點算一次。遞迴堆疊的深度等於樹高 h，最壞（一條鏈）是 O(n)，平衡樹是 O(log n)。用 BFS 一層一層數也是 O(n)。', 'Each node is computed once. The recursion stack is as deep as the tree height h: O(n) for a chain, O(log n) when balanced. Counting levels with BFS is also O(n).'),
  },
  examples: [{ root: [3, 9, 20, null, null, 15, 7] }, { root: [1, null, 2] }, { root: [1, 2, 3, 4, 5, null, 6, 7] }],
  random: () => ({ root: randTree() }),
  validate: (x) => {
    const v = validLevel((x as I)?.root);
    return v ?? (((x as I).root?.length ?? 0) === 0 ? err('至少要有一個節點', 'At least one node is required') : null);
  },
  formatInput: (i) => `root = ${fmtLevel(i.root)}`,
  init: ({ root }) => initHeights(root),
  isDone: (st) => st.done,
  options: () => [{ id: 'up', label: L('較深的子樹 +1', 'Deeper child + 1') }],
  correct: () => ['up'],
  apply: (st) => stepUp(st),
  explain(st) {
    const p = cur(st);
    const v = st.t.vals[p];
    return L(`${v}：左邊深度 ${hl(st)}、右邊深度 ${hr(st)}，取較深的 ${Math.max(hl(st), hr(st))}，加上自己 = ${1 + Math.max(hl(st), hr(st))}。`, `${v}: left depth ${hl(st)}, right depth ${hr(st)}; take the deeper ${Math.max(hl(st), hr(st))} and add itself = ${1 + Math.max(hl(st), hr(st))}.`);
  },
  whyWrong: () => null,
  hints: (st) => [L('後序：比較這個節點兩個子樹的深度，較深的那個拖到它身上。', "Post-order: compare this node's two subtree depths and drag the deeper child onto it."), L(`左 ${hl(st)}、右 ${hr(st)}。`, `left ${hl(st)}, right ${hr(st)}.`)],
  scene: (st) => heightScene(st, L('二元樹（h = 這個子樹的深度）', 'binary tree (h = depth of that subtree)')),
  drag: {
    interchangeable: ['up'],
    instructions: L('照後序順序（亮起來的節點）：把它兩個子節點中 h 比較大的那個，拖到它身上，它的 h 就是那個 + 1。葉子已經是 h=1。', "In post-order (the highlighted node): drag whichever child has the larger h onto it; its h becomes that + 1. Leaves start at h=1."),
    moves: (st) => pickMoves(st, 'up'),
    whyWrong: pickWhyWrong,
  },
  result: (st) => L(`最大深度 = ${st.t.root === null ? 0 : st.h[st.t.root]}`, `Max depth = ${st.t.root === null ? 0 : st.h[st.t.root]}`),
  code: `def maxDepth(self, root: Optional[TreeNode]) -> int:
    if not root:
        return 0
    left = self.maxDepth(root.left)
    right = self.maxDepth(root.right)
    return 1 + max(left, right)`,
  lineOf: { init: 2, up: 6 },
  answer: (st) => (st.t.root === null ? 0 : st.h[st.t.root]),
  verify({ root }, ans) {
    const t = initHeights(root).t;
    const d = (id: number | null): number => (id === null ? 0 : 1 + Math.max(d(t.left[id]), d(t.right[id])));
    return ans === d(t.root);
  },
};
