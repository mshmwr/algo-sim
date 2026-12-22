import { randInt } from '../core/engine';
import { L, type CellMark, type Problem } from '../core/types';
import { err, isObj } from './helpers';
import { fmtLevel, parseLevel, preorder, randBST, treeLayer, validLevel, type Level, type Tree } from './treeUtil';

type I = { root: Level; p: number; q: number };
type S = { t: Tree; p: number; q: number; cur: number; done: boolean };

const isBST = (t: Tree) => {
  const ok = (id: number | null, lo: number, hi: number): boolean => id === null || (t.vals[id] > lo && t.vals[id] < hi && ok(t.left[id], lo, t.vals[id]) && ok(t.right[id], t.vals[id], hi));
  return ok(t.root, -Infinity, Infinity);
};
const dir = (st: S) => {
  const v = st.t.vals[st.cur];
  return st.p < v && st.q < v ? 'left' : st.p > v && st.q > v ? 'right' : 'found';
};

export const lcaBST: Problem<I, S> = {
  id: 'lowest-common-ancestor-of-a-binary-search-tree',
  number: 235,
  category: 'trees',
  difficulty: 'Medium',
  title: L('二元搜尋樹的最近公共祖先', 'Lowest Common Ancestor of a BST'),
  description: L('在二元搜尋樹裡，找 p、q 兩個節點最近（最深）的共同祖先。', 'In a BST, find the lowest (deepest) node that is an ancestor of both p and q.'),
  insight: L('利用 BST 的大小關係，從根往下走：p、q 都比目前節點小，答案在左邊；都比它大，答案在右邊；一個小一個大（或其中一個就是它），目前節點就是分岔點，也就是答案。', 'Use the BST ordering and walk down from the root: if p and q are both smaller, go left; both larger, go right; otherwise (they split here, or one is this node) the current node is the answer.'),
  complexity: { time: 'O(h)', space: 'O(1)', why: L('每一步往下一層，最多走樹高 h 步，平衡時是 O(log n)。迴圈寫法不用遞迴堆疊。一般二元樹的 LCA 要看整棵樹，是 O(n)。', 'Each step goes down one level, at most h steps: O(log n) when balanced. The loop needs no recursion stack. LCA in a general binary tree must scan everything: O(n).') },
  examples: [
    { root: [6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], p: 2, q: 8 },
    { root: [6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], p: 3, q: 5 },
    { root: [6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], p: 2, q: 4 },
  ],
  random() {
    const root = randBST(randInt(6, 9));
    const vals = parseLevel(root).vals;
    const p = vals[randInt(0, vals.length - 1)];
    let q = p;
    while (q === p) q = vals[randInt(0, vals.length - 1)];
    return { root, p, q };
  },
  validate(x) {
    const v = validLevel((x as I)?.root);
    if (v) return v;
    const i = x as I;
    if (!isObj(x) || typeof i.p !== 'number' || typeof i.q !== 'number' || i.p === i.q) return err('需要不同的 p、q', 'p and q must differ');
    const t = parseLevel(i.root);
    if (!isBST(t)) return err('root 必須是二元搜尋樹（值不重複）', 'root must be a BST with distinct values');
    if (!t.vals.includes(i.p) || !t.vals.includes(i.q)) return err('p、q 都要在樹裡', 'Both p and q must be in the tree');
    return null;
  },
  formatInput: (i) => `root = ${fmtLevel(i.root)}, p = ${i.p}, q = ${i.q}`,
  init: ({ root, p, q }) => {
    const t = parseLevel(root);
    return { t, p, q, cur: t.root!, done: false };
  },
  isDone: (st) => st.done,
  options: () => [
    { id: 'left', label: L('往左走', 'Go left') },
    { id: 'right', label: L('往右走', 'Go right') },
    { id: 'found', label: L('就是這個節點', 'This node is the LCA') },
  ],
  correct: (st) => [dir(st)],
  apply: (st, a) => (a === 'found' ? { ...st, done: true } : { ...st, cur: (a === 'left' ? st.t.left : st.t.right)[st.cur] as number }),
  explain(st, a) {
    const v = st.t.vals[st.cur];
    if (a === 'left') return L(`${st.p}、${st.q} 都比 ${v} 小，兩個都在左子樹，往左走。`, `${st.p} and ${st.q} are both below ${v}: both in the left subtree. Go left.`);
    if (a === 'right') return L(`${st.p}、${st.q} 都比 ${v} 大，兩個都在右子樹，往右走。`, `${st.p} and ${st.q} are both above ${v}: both in the right subtree. Go right.`);
    return L(`${st.p} 和 ${st.q} 在 ${v} 這裡分岔（或其中一個就是 ${v}），它就是最近公共祖先。`, `${st.p} and ${st.q} split at ${v} (or one of them is ${v}): it is the LCA.`);
  },
  whyWrong(st, a) {
    const v = st.t.vals[st.cur];
    const d = dir(st);
    if (d === 'found') return L(`${st.p}、${st.q} 一個 ≤ ${v}、一個 ≥ ${v}，在這裡分開了，再往下走會丟掉其中一個。`, `One of ${st.p}, ${st.q} is ≤ ${v} and the other ≥ ${v}; they split here, and going down would lose one.`);
    if (a === 'found') return L(`${st.p}、${st.q} 都在 ${d === 'left' ? '左' : '右'}邊，還有更深的共同祖先。`, `Both ${st.p} and ${st.q} are on the ${d} side; a deeper common ancestor exists.`);
    return L(`${st.p}、${st.q} 都比 ${v} ${d === 'left' ? '小' : '大'}，應該往${d === 'left' ? '左' : '右'}。`, `Both are ${d === 'left' ? 'smaller' : 'larger'} than ${v}; go ${d}.`);
  },
  hints: (st) => [L('拿 p、q 和目前節點比大小。', 'Compare p and q with the current node.'), L(`目前 ${st.t.vals[st.cur]}，p = ${st.p}，q = ${st.q}。`, `Current ${st.t.vals[st.cur]}, p = ${st.p}, q = ${st.q}.`)],
  scene(st) {
    const marks: Record<number, CellMark> = {};
    for (const id of preorder(st.t)) if (st.t.vals[id] === st.p || st.t.vals[id] === st.q) marks[id] = 'focus';
    if (st.done) marks[st.cur] = 'good';
    return [
      { kind: 'array', id: 'tok', label: L('拖動指標', 'drag the pointer'), values: ['cur'], dragPrefix: st.done ? undefined : 't', dragLabels: ['cur'] },
      treeLayer(st.t, { label: L(`BST（黃色是 p = ${st.p}、q = ${st.q}）`, `BST (yellow: p = ${st.p}, q = ${st.q})`), marks, pointers: [{ name: 'cur', node: st.cur, color: 'b' }], dropPrefix: st.done ? undefined : 'n' }),
      { kind: 'zones', id: 'zones', zones: [{ id: 'lca', label: L('🎯 cur 就是最近公共祖先', '🎯 cur is the LCA'), tone: 'good' }] },
    ];
  },
  drag: {
    instructions: L('把 cur 拖到它該去的子節點（p、q 都比較小就往左、都比較大就往右）；在這裡分岔時，把 cur 拖到 🎯。', 'Drag cur onto the child it should move to (left if p and q are both smaller, right if both larger); when they split here, drag cur to 🎯.'),
    moves(st) {
      const d = dir(st);
      if (d === 'found') return [{ action: d, from: 't:0', to: 'lca' }];
      return [{ action: d, from: 't:0', to: `n:${(d === 'left' ? st.t.left : st.t.right)[st.cur]}` }];
    },
    whyWrong(st, _from, to) {
      if (to === 'lca') return lcaBST.whyWrong(st, 'found') ?? L('', '');
      const id = Number(to.split(':')[1]);
      if (id === st.t.left[st.cur]) return lcaBST.whyWrong(st, 'left') ?? L('', '');
      if (id === st.t.right[st.cur]) return lcaBST.whyWrong(st, 'right') ?? L('', '');
      return L(`cur 一次只能往下走一層，到 ${st.t.vals[st.cur]} 的左或右子節點。`, `cur moves down one level at a time, to ${st.t.vals[st.cur]}'s left or right child.`);
    },
  },
  result: (st) => L(`最近公共祖先 = ${st.t.vals[st.cur]}`, `LCA = ${st.t.vals[st.cur]}`),
  code: `def lowestCommonAncestor(self, root, p, q):
    cur = root
    while cur:
        if p.val < cur.val and q.val < cur.val:
            cur = cur.left
        elif p.val > cur.val and q.val > cur.val:
            cur = cur.right
        else:
            return cur`,
  lineOf: { init: 2, left: 5, right: 7, found: 9 },
  answer: (st) => st.t.vals[st.cur],
  verify({ root, p, q }, ans) {
    const t = parseLevel(root);
    const path = (v: number) => {
      const out: number[] = [];
      let c = t.root;
      while (c !== null) {
        out.push(t.vals[c]);
        if (v === t.vals[c]) break;
        c = v < t.vals[c] ? t.left[c] : t.right[c];
      }
      return out;
    };
    const a = path(p);
    const b = path(q);
    let lca = a[0];
    for (let i = 0; i < Math.min(a.length, b.length) && a[i] === b[i]; i++) lca = a[i];
    return ans === lca;
  },
};
