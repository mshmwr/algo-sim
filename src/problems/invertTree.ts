import { L, type CellMark, type Problem } from '../core/types';
import { children, fmtLevel, parseLevel, preorder, randTree, toLevel, treeLayer, validLevel, type Level, type Tree } from './treeUtil';

type I = { root: Level };
/** order = nodes with at least one child, in pre-order; k = next to swap. */
type S = { t: Tree; order: number[]; k: number };

export const invertTree: Problem<I, S> = {
  id: 'invert-binary-tree',
  number: 226,
  category: 'trees',
  difficulty: 'Easy',
  title: L('翻轉二元樹', 'Invert Binary Tree'),
  description: L('把二元樹左右鏡像翻轉：每個節點的左右子樹互換。', 'Mirror the tree: swap the left and right subtrees of every node.'),
  insight: L(
    '對每個節點做同一件事：把左右子節點交換，然後對兩個子樹遞迴做一樣的事。用前序（先處理自己、再處理子樹）就可以，葉子沒有東西好換。',
    'Do the same thing at every node: swap its two children, then recurse into both subtrees. Pre-order (the node first, then its subtrees) works; leaves have nothing to swap.',
  ),
  complexity: {
    time: 'O(n)',
    space: 'O(h)',
    why: L('每個節點交換一次。遞迴堆疊的深度等於樹高 h；也可以用佇列做 BFS，一樣 O(n)。', 'Each node is swapped once. The recursion stack is as deep as the height h; a BFS with a queue is also O(n).'),
  },
  examples: [{ root: [4, 2, 7, 1, 3, 6, 9] }, { root: [2, 1, 3] }, { root: [1, 2, null, 3, null, 4] }],
  random: () => ({ root: randTree() }),
  validate: (x) => validLevel((x as I)?.root),
  formatInput: (i) => `root = ${fmtLevel(i.root)}`,
  init: ({ root }) => {
    const t = parseLevel(root);
    return { t, order: preorder(t).filter((id) => children(t, id).length > 0), k: 0 };
  },
  isDone: (st) => st.k >= st.order.length,
  options: () => [{ id: 'swap', label: L('交換左右子樹', 'Swap the two subtrees') }],
  correct: () => ['swap'],
  apply(st) {
    const p = st.order[st.k];
    const { left, right } = st.t;
    return { ...st, t: { ...st.t, left: { ...left, [p]: right[p] }, right: { ...right, [p]: left[p] } }, k: st.k + 1 };
  },
  explain(st) {
    const p = st.order[st.k];
    const v = (id: number | null | undefined) => (id === null || id === undefined ? '∅' : st.t.vals[id]);
    return L(`${st.t.vals[p]}：左邊 ${v(st.t.left[p])} 和右邊 ${v(st.t.right[p])} 互換。`, `${st.t.vals[p]}: swap left ${v(st.t.left[p])} with right ${v(st.t.right[p])}.`);
  },
  whyWrong: () => null,
  hints: (st) => [L('照前序順序（根 → 左 → 右）一個一個交換。', 'Swap in pre-order (node → left → right).'), L(`下一個是 ${st.t.vals[st.order[st.k]]}。`, `Next is ${st.t.vals[st.order[st.k]]}.`)],
  scene(st) {
    const done = st.k >= st.order.length;
    const marks: Record<number, CellMark> = {};
    st.order.slice(0, st.k).forEach((id) => (marks[id] = 'done'));
    if (!done) marks[st.order[st.k]] = 'focus';
    return [
      treeLayer(st.t, { label: L('二元樹（照前序把節點拖到 ⇄）', 'binary tree (drag nodes to ⇄ in pre-order)'), marks, dragPrefix: done ? undefined : 'n', dragMask: Object.fromEntries(st.t.vals.map((_, id) => [id, children(st.t, id).length > 0])) }),
      { kind: 'zones', id: 'zones', zones: [{ id: 'swap', label: L('⇄ 交換它的左右子樹', '⇄ Swap its subtrees'), tone: 'info' }] },
    ];
  },
  drag: {
    instructions: L('照前序順序（根 → 左子樹 → 右子樹），把有子節點的節點一個一個拖到 ⇄，交換它的左右子樹。', 'In pre-order (node → left subtree → right subtree), drag each node that has children onto ⇄ to swap its subtrees.'),
    moves: (st) => [{ action: 'swap', from: `n:${st.order[st.k]}`, to: 'swap' }],
    whyWrong(st, from) {
      const id = Number(from.split(':')[1]);
      const p = st.order[st.k];
      if (st.order.slice(0, st.k).includes(id)) return L(`${st.t.vals[id]} 已經換過了。`, `${st.t.vals[id]} is already swapped.`);
      return L(`照前序順序，現在輪到 ${st.t.vals[p]}（${st.t.vals[id]} 還沒輪到）。`, `In pre-order it's ${st.t.vals[p]}'s turn (${st.t.vals[id]} comes later).`);
    },
  },
  result: (st) => L(`翻轉後：${fmtLevel(toLevel(st.t))}`, `Inverted: ${fmtLevel(toLevel(st.t))}`),
  code: `def invertTree(self, root: Optional[TreeNode]) -> Optional[TreeNode]:
    if not root:
        return None
    root.left, root.right = root.right, root.left
    self.invertTree(root.left)
    self.invertTree(root.right)
    return root`,
  lineOf: { init: 2, swap: 4 },
  answer: (st) => toLevel(st.t),
  verify({ root }, ans) {
    const t = parseLevel(root);
    const mirror = (id: number | null): void => {
      if (id === null) return;
      [t.left[id], t.right[id]] = [t.right[id], t.left[id]];
      mirror(t.left[id]);
      mirror(t.right[id]);
    };
    mirror(t.root);
    return JSON.stringify(ans) === JSON.stringify(toLevel(t));
  },
};
