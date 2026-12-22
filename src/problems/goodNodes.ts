import { L, type CellMark, type Problem } from '../core/types';
import { fmtLevel, parseLevel, preorder, randTree, treeLayer, validLevel, type Level, type Tree } from './treeUtil';

type I = { root: Level };
type S = { t: Tree; order: number[]; k: number; maxAbove: Record<number, number>; good: number[] };

function maxes(t: Tree) {
  const m: Record<number, number> = {};
  const go = (id: number | null, mx: number) => {
    if (id === null) return;
    m[id] = mx;
    go(t.left[id], Math.max(mx, t.vals[id]));
    go(t.right[id], Math.max(mx, t.vals[id]));
  };
  go(t.root, -Infinity);
  return m;
}
const isGood = (st: S, id: number) => st.t.vals[id] >= st.maxAbove[id];
const fmt = (v: number) => (v === -Infinity ? '−∞' : String(v));

export const goodNodes: Problem<I, S> = {
  id: 'count-good-nodes-in-binary-tree',
  number: 1448,
  category: 'trees',
  difficulty: 'Medium',
  title: L('統計二元樹中好節點的數目', 'Count Good Nodes in Binary Tree'),
  description: L('從根走到某個節點的路上，如果沒有任何節點比它大，它就是「好節點」。數一數有幾個。', 'A node is good if no node on the path from the root to it is larger. Count the good nodes.'),
  insight: L('前序遍歷時，把「路上目前看過的最大值」往下帶。到一個節點時，它 ≥ 這個最大值就是好節點；再用 max(最大值, 自己) 繼續往下傳。', 'In pre-order, carry the largest value seen on the path so far. A node is good if it is ≥ that max; then pass max(max, itself) down.'),
  complexity: { time: 'O(n)', space: 'O(h)', why: L('每個節點看一次；遞迴深度是樹高。如果每到一個節點都回頭掃整條路徑，會變成 O(n·h)。', 'Each node is visited once; recursion depth is the height. Rescanning the whole path at every node would be O(n·h).') },
  examples: [{ root: [3, 1, 4, 3, null, 1, 5] }, { root: [3, 3, null, 4, 2] }, { root: [2, 4, 1, 3, 6, null, 5] }],
  random: () => ({ root: randTree(4, 8, 1, 6) }),
  validate: (x) => validLevel((x as I)?.root),
  formatInput: (i) => `root = ${fmtLevel(i.root)}`,
  init: ({ root }) => {
    const t = parseLevel(root);
    return { t, order: preorder(t), k: 0, maxAbove: maxes(t), good: [] };
  },
  isDone: (st) => st.k >= st.order.length,
  options: () => [
    { id: 'good', label: L('是好節點', 'Good node') },
    { id: 'notGood', label: L('不是', 'Not good') },
  ],
  correct: (st) => [isGood(st, st.order[st.k]) ? 'good' : 'notGood'],
  apply: (st, a) => ({ ...st, good: a === 'good' ? [...st.good, st.order[st.k]] : st.good, k: st.k + 1 }),
  explain(st, a) {
    const id = st.order[st.k];
    const v = st.t.vals[id];
    const mx = st.maxAbove[id];
    return a === 'good'
      ? L(`${v} ≥ 路上最大值 ${fmt(mx)}，沒有人比它大，是好節點。往下傳的最大值變成 ${Math.max(v, mx)}。`, `${v} ≥ the path max ${fmt(mx)}; nothing above beats it: good. The max passed down becomes ${Math.max(v, mx)}.`)
      : L(`${v} < 路上最大值 ${fmt(mx)}，路上有比它大的，不是好節點。`, `${v} < the path max ${fmt(mx)}; something above is larger: not good.`);
  },
  whyWrong(st) {
    const id = st.order[st.k];
    return isGood(st, id) ? L(`${st.t.vals[id]} ≥ 路上最大值 ${fmt(st.maxAbove[id])}，是好節點。`, `${st.t.vals[id]} ≥ path max ${fmt(st.maxAbove[id])}: good.`) : L(`路上已經出現過 ${st.maxAbove[id]}，比 ${st.t.vals[id]} 大。`, `${st.maxAbove[id]} appears above and is larger than ${st.t.vals[id]}.`);
  },
  hints: (st) => [L('把這個節點和「從根到它的路上的最大值」比較。', 'Compare the node with the largest value on the path from the root.'), L(`路上最大值 = ${fmt(st.maxAbove[st.order[st.k]])}`, `Path max = ${fmt(st.maxAbove[st.order[st.k]])}`)],
  scene(st) {
    const done = st.k >= st.order.length;
    const marks: Record<number, CellMark> = {};
    st.order.slice(0, st.k).forEach((id) => (marks[id] = st.good.includes(id) ? 'good' : 'done'));
    const notes: Record<number, string> = {};
    if (!done) {
      marks[st.order[st.k]] = 'focus';
      notes[st.order[st.k]] = `max=${fmt(st.maxAbove[st.order[st.k]])}`;
    }
    return [
      treeLayer(st.t, { label: L('二元樹（綠色 = 好節點；max = 路上最大值）', 'binary tree (green = good; max = path max)'), marks, notes, dragPrefix: done ? undefined : 'n' }),
      { kind: 'vars', id: 'v', vars: [{ name: 'good', value: st.good.length, highlight: true }] },
      {
        kind: 'zones',
        id: 'zones',
        zones: [
          { id: 'good', label: L('👍 好節點', '👍 Good'), tone: 'good' },
          { id: 'not', label: L('✗ 不是', '✗ Not good'), tone: 'trash' },
        ],
      },
    ];
  },
  drag: {
    instructions: L('照前序順序，把亮起來的節點拖到 👍（它 ≥ 路上最大值）或 ✗。', 'In pre-order, drag the highlighted node to 👍 (≥ the path max) or ✗.'),
    moves: (st) => [{ action: goodNodes.correct(st)[0], from: `n:${st.order[st.k]}`, to: goodNodes.correct(st)[0] === 'good' ? 'good' : 'not' }],
    whyWrong(st, from) {
      if (Number(from.split(':')[1]) !== st.order[st.k]) return L(`照前序，現在是 ${st.t.vals[st.order[st.k]]}。`, `In pre-order it's ${st.t.vals[st.order[st.k]]} now.`);
      return goodNodes.whyWrong(st, '') ?? L('', '');
    },
  },
  result: (st) => L(`好節點有 ${st.good.length} 個`, `${st.good.length} good nodes`),
  code: `def goodNodes(self, root: TreeNode) -> int:
    def dfs(node, maxVal):
        if not node:
            return 0
        res = 1 if node.val >= maxVal else 0
        maxVal = max(maxVal, node.val)
        res += dfs(node.left, maxVal)
        res += dfs(node.right, maxVal)
        return res
    return dfs(root, root.val)`,
  lineOf: { init: 10, good: 5, notGood: 5 },
  answer: (st) => st.good.length,
  verify({ root }, ans) {
    const t = parseLevel(root);
    const m = maxes(t);
    return ans === preorder(t).filter((id) => t.vals[id] >= m[id]).length;
  },
};
