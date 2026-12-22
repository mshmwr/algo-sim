import { L, type CellMark, type DragMove, type Problem } from '../core/types';
import { children, fmtLevel, parseLevel, postorder, randTree, treeLayer, validLevel, type Level, type Tree } from './treeUtil';

type I = { root: Level };
/** g[id] = best downward gain starting at id (val + max(0, best child gain)). Leaves start with g = val. */
type S = { t: Tree; order: number[]; k: number; g: Record<number, number>; best: number };

const gainOf = (st: S, id: number | null | undefined) => (id === null || id === undefined ? 0 : Math.max(0, st.g[id]));

export const maxPathSum: Problem<I, S> = {
  id: 'binary-tree-maximum-path-sum',
  number: 124,
  category: 'trees',
  difficulty: 'Hard',
  title: L('二元樹中的最大路徑和', 'Binary Tree Maximum Path Sum'),
  description: L('路徑可以從任何節點開始、在任何節點結束（不能重複經過節點）。找出節點值總和最大的路徑。', 'A path may start and end at any nodes (no node twice). Find the largest possible sum of node values on a path.'),
  insight: L('後序遍歷。每個節點往上回報「從我往下走一條路的最大收益」= 自己 + 較好的那個子樹收益（負的就不要，當 0）。同時，經過這個節點、往左右各彎一邊的路徑和 = 自己 + 左收益 + 右收益，用它更新答案。', "Post-order. Each node reports its best downward gain = its value + the better child gain (drop negatives as 0). Meanwhile the path that bends at this node, through both sides, sums to value + left gain + right gain; use it to update the answer."),
  complexity: { time: 'O(n)', space: 'O(h)', why: L('每個節點只算一次收益；遞迴深度是樹高。列出所有節點對之間的路徑是 O(n²) 以上。', 'Each node computes its gain once; recursion depth is the height. Enumerating paths between all node pairs is O(n²) or worse.') },
  examples: [{ root: [1, 2, 3] }, { root: [-10, 9, 20, null, null, 15, 7] }, { root: [2, -1, -3, 4, null, null, -5] }],
  random: () => ({ root: randTree(4, 7, -6, 9) }),
  validate: (x) => validLevel((x as I)?.root) ?? (((x as I).root?.length ?? 0) === 0 ? L('至少要有一個節點', 'At least one node is required') : null),
  formatInput: (i) => `root = ${fmtLevel(i.root)}`,
  init: ({ root }) => {
    const t = parseLevel(root);
    const g: Record<number, number> = {};
    const order: number[] = [];
    let best = -Infinity;
    for (const id of postorder(t)) {
      if (children(t, id).length === 0) {
        g[id] = t.vals[id];
        best = Math.max(best, t.vals[id]);
      } else order.push(id);
    }
    return { t, order, k: 0, g, best };
  },
  isDone: (st) => st.k >= st.order.length,
  options: () => [{ id: 'up', label: L('選較好的正收益往上傳', 'Pass up the better positive gain') }],
  correct: () => ['up'],
  apply(st) {
    const p = st.order[st.k];
    const l = gainOf(st, st.t.left[p]);
    const r = gainOf(st, st.t.right[p]);
    const v = st.t.vals[p];
    return { ...st, g: { ...st.g, [p]: v + Math.max(l, r) }, best: Math.max(st.best, v + l + r), k: st.k + 1 };
  },
  explain(st) {
    const p = st.order[st.k];
    const v = st.t.vals[p];
    const l = gainOf(st, st.t.left[p]);
    const r = gainOf(st, st.t.right[p]);
    const through = v + l + r;
    return L(
      `${v}：左收益 ${l}、右收益 ${r}（負的當 0）。經過它的路徑和 ${v} + ${l} + ${r} = ${through}${through > st.best ? '，刷新答案！' : '。'}往上回報 ${v} + ${Math.max(l, r)} = ${v + Math.max(l, r)}。`,
      `${v}: left gain ${l}, right gain ${r} (negatives count as 0). The path bending here sums to ${v} + ${l} + ${r} = ${through}${through > st.best ? ', a new best!' : '.'} Report up ${v} + ${Math.max(l, r)} = ${v + Math.max(l, r)}.`,
    );
  },
  whyWrong: () => null,
  hints: (st) => {
    const p = st.order[st.k];
    return [L('往上只能帶一條路：選收益比較大的那個子節點；兩個都 ≤ 0，就只用自己。', 'Only one branch can go up: pick the child with the larger gain; if both are ≤ 0, use the node alone.'), L(`左 ${gainOf(st, st.t.left[p])}、右 ${gainOf(st, st.t.right[p])}`, `left ${gainOf(st, st.t.left[p])}, right ${gainOf(st, st.t.right[p])}`)];
  },
  scene(st) {
    const done = st.k >= st.order.length;
    const marks: Record<number, CellMark> = {};
    for (const id of Object.keys(st.g).map(Number)) marks[id] = 'done';
    if (!done) marks[st.order[st.k]] = 'focus';
    const notes: Record<number, string> = {};
    for (const [id, v] of Object.entries(st.g)) notes[Number(id)] = `g=${v}`;
    return [
      treeLayer(st.t, { label: L('二元樹（g = 從這裡往下的最大收益）', 'binary tree (g = best downward gain from here)'), marks, notes, dragPrefix: done ? undefined : 'n', dropPrefix: done ? undefined : 'n' }),
      { kind: 'vars', id: 'v', vars: [{ name: 'best', value: st.best, highlight: true }] },
      { kind: 'zones', id: 'zones', zones: [{ id: 'alone', label: L('🙅 子樹收益都 ≤ 0：只用自己', '🙅 Both gains ≤ 0: the node alone'), tone: 'trash' }] },
    ];
  },
  drag: {
    interchangeable: ['up'],
    instructions: L('照後序順序處理亮起來的節點：把 g 比較大、而且 > 0 的那個子節點拖到它身上；兩個子節點的 g 都 ≤ 0，就把它自己拖到 🙅。系統會順便用「自己 + 左 + 右」更新 best。', 'In post-order, for the highlighted node: drag the child with the larger positive g onto it; if both children have g ≤ 0, drag the node itself to 🙅. best updates with node + left + right.'),
    moves(st) {
      const p = st.order[st.k];
      const cs = children(st.t, p);
      const m = Math.max(...cs.map((c) => st.g[c]));
      if (m <= 0) return [{ action: 'up', from: `n:${p}`, to: 'alone' }];
      return cs.filter((c) => st.g[c] === m).map((c): DragMove => ({ action: 'up', from: `n:${c}`, to: `n:${p}` }));
    },
    whyWrong(st, from, to) {
      const p = st.order[st.k];
      const v = (id: number) => st.t.vals[id];
      const id = Number(from.split(':')[1]);
      const cs = children(st.t, p);
      const m = Math.max(...cs.map((c) => st.g[c]));
      if (to === 'alone') {
        if (id !== p) return L(`要拖到 🙅 的是目前的節點 ${v(p)}。`, `Drag the current node ${v(p)} to 🙅.`);
        return L(`有子節點的收益是 ${m} > 0，帶上它會更大。`, `A child has gain ${m} > 0; taking it is better.`);
      }
      if (Number(to.split(':')[1]) !== p) return L(`照後序，現在處理的是 ${v(p)}。`, `In post-order it's ${v(p)}'s turn.`);
      if (!cs.includes(id)) return L(`${v(id)} 不是 ${v(p)} 的子節點。`, `${v(id)} isn't a child of ${v(p)}.`);
      if (m <= 0) return L(`兩個子節點的收益都 ≤ 0，帶上只會變小。把 ${v(p)} 拖到 🙅。`, `Both children have gain ≤ 0; taking one only lowers the sum. Drag ${v(p)} to 🙅.`);
      return L(`${v(id)} 的收益 ${st.g[id]} 比另一邊的 ${m} 小。往上只能帶一條，要選大的。`, `${v(id)}'s gain ${st.g[id]} is below the other side's ${m}. Only one branch goes up: pick the larger.`);
    },
  },
  result: (st) => L(`最大路徑和 = ${st.best}`, `Max path sum = ${st.best}`),
  code: `def maxPathSum(self, root: Optional[TreeNode]) -> int:
    res = root.val
    def gain(node):
        nonlocal res
        if not node:
            return 0
        left = max(gain(node.left), 0)
        right = max(gain(node.right), 0)
        res = max(res, node.val + left + right)    # path bending here
        return node.val + max(left, right)         # one branch goes up
    gain(root)
    return res`,
  lineOf: { init: 2, up: 10 },
  answer: (st) => st.best,
  verify({ root }, ans) {
    const t = parseLevel(root);
    let best = -Infinity;
    const g = (id: number | null): number => {
      if (id === null) return 0;
      const l = Math.max(0, g(t.left[id]));
      const r = Math.max(0, g(t.right[id]));
      best = Math.max(best, t.vals[id] + l + r);
      return t.vals[id] + Math.max(l, r);
    };
    g(t.root);
    return ans === best;
  },
};
