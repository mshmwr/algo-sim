import { randInt } from '../core/engine';
import { L, type CellMark, type Problem } from '../core/types';
import { err, isObj } from './helpers';
import { fmtLevel, inorder, parseLevel, randBST, treeLayer, validLevel, type Level, type Tree } from './treeUtil';

type I = { root: Level; k: number };
type S = { t: Tree; k: number; seq: number[]; got: number[] };

export const kthSmallestBST: Problem<I, S> = {
  id: 'kth-smallest-element-in-a-bst',
  number: 230,
  category: 'trees',
  difficulty: 'Medium',
  title: L('二元搜尋樹中第 K 小的元素', 'Kth Smallest Element in a BST'),
  description: L('找出 BST 裡第 k 小的值。', 'Find the k-th smallest value in a BST.'),
  insight: L('BST 的中序走訪（左 → 根 → 右）剛好由小到大。先一路往左走到底，那就是最小的；拿完一個節點，再去它的右子樹找下一個。數到第 k 個就停。', 'An in-order walk (left → node → right) of a BST visits values in increasing order. Go left as far as possible for the smallest; after taking a node, continue into its right subtree for the next. Stop at the k-th.'),
  complexity: { time: 'O(h + k)', space: 'O(h)', why: L('先往左走 h 步到最小值，之後每拿一個平均只多走幾步；用堆疊模擬遞迴，堆疊最多 h 層。把整棵樹排序是 O(n log n)。', 'Walk h steps left to the minimum, then a few steps per value taken; the explicit stack holds at most h nodes. Sorting all values is O(n log n).') },
  examples: [
    { root: [3, 1, 4, null, 2], k: 1 },
    { root: [5, 3, 6, 2, 4, null, null, 1], k: 3 },
    { root: [8, 4, 12, 2, 6, 10, 14], k: 5 },
  ],
  random() {
    const root = randBST(randInt(5, 8));
    return { root, k: randInt(1, parseLevel(root).vals.length) };
  },
  validate(x) {
    const v = validLevel((x as I)?.root);
    if (v) return v;
    const i = x as I;
    const n = parseLevel(i.root).vals.length;
    if (!isObj(x) || !Number.isInteger(i.k) || i.k < 1 || i.k > n) return err('k 要在 1 到節點數之間', 'k must be between 1 and the number of nodes');
    const vals = inorder(parseLevel(i.root)).map((id) => parseLevel(i.root).vals[id]);
    if (!vals.every((val, j) => j === 0 || vals[j - 1] < val)) return err('root 必須是二元搜尋樹（值不重複）', 'root must be a BST with distinct values');
    return null;
  },
  formatInput: (i) => `root = ${fmtLevel(i.root)}, k = ${i.k}`,
  init: ({ root, k }) => {
    const t = parseLevel(root);
    return { t, k, seq: inorder(t), got: [] };
  },
  isDone: (st) => st.got.length >= st.k,
  options: () => [{ id: 'take', label: L('拿下一個中序節點', 'Take the next in-order node') }],
  correct: () => ['take'],
  apply: (st) => ({ ...st, got: [...st.got, st.seq[st.got.length]] }),
  explain(st) {
    const id = st.seq[st.got.length];
    return L(`中序的下一個是 ${st.t.vals[id]}（還沒拿過的節點裡最小的），這是第 ${st.got.length + 1} 小。`, `The next in-order node is ${st.t.vals[id]} (the smallest not yet taken): number ${st.got.length + 1}.`);
  },
  whyWrong: () => null,
  hints: (st) => [L('中序：還沒拿過的節點裡，一路往左走到底的那個。', 'In-order: among nodes not yet taken, go as far left as possible.'), L(`已經拿了 ${st.got.length} 個，要拿到第 ${st.k} 個。`, `${st.got.length} taken; stop at ${st.k}.`)],
  scene(st) {
    const done = st.got.length >= st.k;
    const marks: Record<number, CellMark> = {};
    st.got.forEach((id) => (marks[id] = 'done'));
    if (done) marks[st.got[st.got.length - 1]] = 'good';
    return [
      treeLayer(st.t, { label: L('BST（照由小到大的順序拿）', 'BST (take values smallest first)'), marks, dragPrefix: done ? undefined : 'n', dragMask: Object.fromEntries(st.t.vals.map((_, id) => [id, !st.got.includes(id)])) }),
      { kind: 'array', id: 'out', label: L(`拿到的順序（要第 ${st.k} 個）`, `order taken (need #${st.k})`), values: st.got.length ? st.got.map((id) => st.t.vals[id]) : ['·'] },
      { kind: 'zones', id: 'zones', zones: [{ id: 'take', label: L('📥 這是下一個最小的', '📥 The next smallest'), tone: 'good' }] },
    ];
  },
  drag: {
    instructions: L('照中序（由小到大）一個一個把節點拖到 📥，拿到第 k 個為止。', 'Drag nodes to 📥 in in-order (smallest first) until you reach the k-th.'),
    moves: (st) => [{ action: 'take', from: `n:${st.seq[st.got.length]}`, to: 'take' }],
    whyWrong(st, from) {
      const id = Number(from.split(':')[1]);
      const want = st.seq[st.got.length];
      return st.t.vals[id] > st.t.vals[want]
        ? L(`${st.t.vals[id]} 還不是最小的；還有 ${st.t.vals[want]} 沒拿。中序要先走到左邊最深處。`, `${st.t.vals[id]} isn't the smallest yet; ${st.t.vals[want]} remains. In-order goes deepest left first.`)
        : L('這一步不對。', 'Not quite.');
    },
  },
  result: (st) => L(`第 ${st.k} 小的是 ${st.t.vals[st.got[st.got.length - 1]]}`, `The ${st.k}-th smallest is ${st.t.vals[st.got[st.got.length - 1]]}`),
  code: `def kthSmallest(self, root: Optional[TreeNode], k: int) -> int:
    stack, cur = [], root
    while True:
        while cur:              # go left as far as possible
            stack.append(cur)
            cur = cur.left
        cur = stack.pop()       # next smallest
        k -= 1
        if k == 0:
            return cur.val
        cur = cur.right`,
  lineOf: { init: 2, take: 7 },
  answer: (st) => st.t.vals[st.got[st.got.length - 1]],
  verify: ({ root, k }, ans) => ans === [...parseLevel(root).vals].sort((a, b) => a - b)[k - 1],
};
