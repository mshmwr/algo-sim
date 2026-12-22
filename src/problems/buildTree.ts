import { randInt } from '../core/engine';
import { L, type CellMark, type Problem } from '../core/types';
import { err, isIntArray, isObj } from './helpers';
import { inorder, parentOf, preorder, toLevel, treeLayer, type Tree } from './treeUtil';

type I = { preorder: number[]; inorder: number[] };
/** The target tree is known up front; nodes appear as ghosts until placed. Node id = position in preorder. */
type S = { pre: number[]; ino: number[]; t: Tree; i: number };

/** Build the tree from the two traversals (ids = preorder positions). */
function construct(pre: number[], ino: number[]): Tree {
  const left: Record<number, number | null> = {};
  const right: Record<number, number | null> = {};
  let p = 0;
  const pos = new Map(ino.map((v, k) => [v, k]));
  const go = (lo: number, hi: number): number | null => {
    if (lo > hi) return null;
    const id = p++;
    const mid = pos.get(pre[id])!;
    left[id] = go(lo, mid - 1);
    right[id] = go(mid + 1, hi);
    return id;
  };
  const root = go(0, ino.length - 1);
  return { vals: [...pre], left, right, root };
}

function randomTraversals() {
  const n = randInt(4, 7);
  const vals = new Set<number>();
  while (vals.size < n) vals.add(randInt(1, 20));
  const v = [...vals];
  // random shape: insert ids under random free slots
  const t: Tree = { vals: v, left: {}, right: {}, root: 0 };
  v.forEach((_, id) => {
    t.left[id] = null;
    t.right[id] = null;
  });
  for (let id = 1; id < n; id++) {
    let cur = 0;
    for (;;) {
      const side = Math.random() < 0.5 ? t.left : t.right;
      if (side[cur] === null) {
        side[cur] = id;
        break;
      }
      cur = side[cur] as number;
    }
  }
  return { preorder: preorder(t).map((id) => v[id]), inorder: inorder(t).map((id) => v[id]) };
}

export const buildTree: Problem<I, S> = {
  id: 'construct-binary-tree-from-preorder-and-inorder-traversal',
  number: 105,
  category: 'trees',
  difficulty: 'Medium',
  title: L('從前序與中序走訪序列建構二元樹', 'Construct Binary Tree from Preorder and Inorder Traversal'),
  description: L('給一棵樹的前序和中序走訪結果（值不重複），把樹建回來。', 'Given the preorder and inorder traversals of a tree with distinct values, rebuild the tree.'),
  insight: L('前序的第一個一定是根。在中序裡找到根，左邊那一段就是左子樹、右邊那一段是右子樹。前序接下來依序是左子樹的節點、再來是右子樹的節點，對兩邊遞迴做一樣的事。', 'The first preorder value is the root. Find it in the inorder list: everything left of it forms the left subtree, everything right of it the right subtree. The rest of preorder lists the left subtree first, then the right; recurse on both sides.'),
  complexity: { time: 'O(n)', space: 'O(n)', why: L('用雜湊表記下每個值在中序的位置，找根就是 O(1)，每個節點只建立一次。每次都在中序裡線性搜尋根的位置會變成 O(n²)。', 'A hash map from value to inorder index makes finding each root O(1), and each node is built once. Linearly searching inorder for every root is O(n²).') },
  examples: [
    { preorder: [3, 9, 20, 15, 7], inorder: [9, 3, 15, 20, 7] },
    { preorder: [1, 2, 4, 3], inorder: [4, 2, 1, 3] },
    { preorder: [5, 3, 1, 4, 8, 7], inorder: [1, 3, 4, 5, 7, 8] },
  ],
  random: randomTraversals,
  validate(x) {
    if (!isObj(x) || !isIntArray(x.preorder, 1, 10) || !isIntArray(x.inorder, 1, 10) || x.preorder.length !== x.inorder.length)
      return err('需要 {"preorder": [...], "inorder": [...]}，長度相同、1–10', 'Expected {"preorder": [...], "inorder": [...]} of equal length 1–10');
    if (new Set(x.preorder).size !== x.preorder.length || [...x.preorder].sort().join() !== [...x.inorder].sort().join()) return err('兩個序列要是同一組不重複的值', 'Both lists must hold the same distinct values');
    const t = construct(x.preorder, x.inorder);
    if (inorder(t).map((id) => t.vals[id]).join() !== x.inorder.join()) return err('這兩個序列對不起來（不是同一棵樹）', "These traversals don't describe one tree");
    return null;
  },
  formatInput: (i) => `preorder = [${i.preorder.join(', ')}], inorder = [${i.inorder.join(', ')}]`,
  init: ({ preorder: pre, inorder: ino }) => ({ pre, ino, t: construct(pre, ino), i: 0 }),
  isDone: (st) => st.i >= st.pre.length,
  options: () => [{ id: 'place', label: L('放到正確的位置', 'Place it in the right spot') }],
  correct: () => ['place'],
  apply: (st) => ({ ...st, i: st.i + 1 }),
  explain(st) {
    const v = st.pre[st.i];
    if (st.i === 0) return L(`前序的第一個 ${v} 是根。在中序裡，${v} 左邊的是左子樹、右邊的是右子樹。`, `The first preorder value ${v} is the root. In inorder, values left of ${v} form the left subtree and values right of it the right subtree.`);
    const par = parentOf(st.t, st.i)!;
    const side = st.t.left[par] === st.i ? L('左', 'left') : L('右', 'right');
    return L(`前序下一個是 ${v}。在中序裡它在 ${st.pre[par]} 的${side.zh}邊，而且是那一段裡前序最早出現的，所以是 ${st.pre[par]} 的${side.zh}子節點。`, `Next in preorder is ${v}. In inorder it lies to the ${side.en} of ${st.pre[par]} and appears first in preorder within that part, so it is ${st.pre[par]}'s ${side.en} child.`);
  },
  whyWrong: () => null,
  hints: (st) => [
    L('前序的值依序出現；在中序裡看它落在哪個已放好的節點的左邊或右邊。', 'Preorder gives the order; in inorder see whether it falls left or right of the placed nodes.'),
    st.i === 0 ? L('第一個就是根。', 'The first one is the root.') : L(`它的父節點是 ${st.pre[parentOf(st.t, st.i)!]}。`, `Its parent is ${st.pre[parentOf(st.t, st.i)!]}.`),
  ],
  scene(st) {
    const done = st.i >= st.pre.length;
    const ghost = new Set(st.pre.map((_, id) => id).filter((id) => id >= st.i));
    const marks: Record<number, CellMark> = {};
    if (done) st.pre.forEach((_, id) => (marks[id] = 'good'));
    const pm: Record<number, CellMark> = {};
    st.pre.forEach((_, k) => k < st.i && (pm[k] = 'done'));
    if (!done) pm[st.i] = 'focus';
    const im: Record<number, CellMark> = {};
    st.ino.forEach((v, k) => st.pre.indexOf(v) < st.i && (im[k] = 'done'));
    return [
      { kind: 'array', id: 'pre', label: L('preorder（依序拖進樹裡）', 'preorder (drag into the tree in order)'), values: st.pre, marks: pm, dragPrefix: done ? undefined : 'p', dragMask: st.pre.map((_, k) => k >= st.i) },
      { kind: 'array', id: 'ino', label: L('inorder（左子樹 | 根 | 右子樹）', 'inorder (left subtree | root | right subtree)'), values: st.ino, marks: im },
      treeLayer(st.t, { label: L('要建的樹（虛線 = 還沒放的位置）', 'the tree to build (dashed = unfilled spots)'), ghost, marks, dropPrefix: done ? undefined : 'n', dropMask: Object.fromEntries(st.pre.map((_, id) => [id, ghost.has(id)])) }),
    ];
  },
  drag: {
    instructions: L('照前序順序，把每個值拖到樹裡它該在的虛線位置：在中序裡，它在某個已放好節點的左邊就屬於左子樹，右邊就屬於右子樹。', 'In preorder, drag each value onto its dashed spot in the tree: in inorder, being left of a placed node means it belongs to that node\'s left subtree, right means the right subtree.'),
    moves: (st) => [{ action: 'place', from: `p:${st.i}`, to: `n:${st.i}` }],
    whyWrong(st, from, to) {
      const k = Number(from.split(':')[1]);
      if (k !== st.i) return L(`照前序順序，下一個是 ${st.pre[st.i]}。`, `In preorder order, next is ${st.pre[st.i]}.`);
      const spot = Number(to.split(':')[1]);
      const v = st.pre[st.i];
      if (st.i === 0) return L(`${v} 是前序第一個，它是根，要放在最上面。`, `${v} is first in preorder: it is the root, at the top.`);
      const par = parentOf(st.t, st.i)!;
      const iv = st.ino.indexOf(v);
      const ip = st.ino.indexOf(st.pre[par]);
      return L(
        `在中序裡 ${v} 在 ${st.pre[par]} 的${iv < ip ? '左' : '右'}邊，要放在 ${st.pre[par]} 的${iv < ip ? '左' : '右'}子節點${spot !== st.i ? '（那個虛線位置）' : ''}。`,
        `In inorder ${v} is to the ${iv < ip ? 'left' : 'right'} of ${st.pre[par]}, so it goes in ${st.pre[par]}'s ${iv < ip ? 'left' : 'right'} child spot.`,
      );
    },
  },
  result: (st) => L(`建好的樹：[${toLevel(st.t).map((v) => (v === null ? 'null' : v)).join(', ')}]`, `Built tree: [${toLevel(st.t).map((v) => (v === null ? 'null' : v)).join(', ')}]`),
  code: `def buildTree(self, preorder: List[int], inorder: List[int]) -> Optional[TreeNode]:
    idx = {v: i for i, v in enumerate(inorder)}
    pre = iter(preorder)
    def build(lo, hi):
        if lo > hi:
            return None
        root = TreeNode(next(pre))       # next preorder value is this subtree's root
        mid = idx[root.val]
        root.left = build(lo, mid - 1)
        root.right = build(mid + 1, hi)
        return root
    return build(0, len(inorder) - 1)`,
  lineOf: { init: 2, place: 7 },
  answer: (st) => toLevel(st.t),
  verify({ preorder: pre, inorder: ino }, ans) {
    const t = construct(pre, ino);
    return JSON.stringify(ans) === JSON.stringify(toLevel(t)) && preorder(t).map((id) => t.vals[id]).join() === pre.join();
  },
};
