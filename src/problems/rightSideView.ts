import { L, type CellMark, type Problem } from '../core/types';
import { fmtLevel, levels, parseLevel, randTree, treeLayer, validLevel, type Level, type Tree } from './treeUtil';

type I = { root: Level };
type S = { t: Tree; lv: number[][]; k: number; out: number[] };

export const rightSideView: Problem<I, S> = {
  id: 'binary-tree-right-side-view',
  number: 199,
  category: 'trees',
  difficulty: 'Medium',
  title: L('二元樹的右視圖', 'Binary Tree Right Side View'),
  description: L('站在樹的右邊往左看，從上到下看得到哪些節點？', 'Standing on the right of the tree, which nodes do you see from top to bottom?'),
  insight: L('每一層只看得到最右邊那一個。用 BFS 一層一層走，每層記下最後一個節點就好。注意：最右邊的節點不一定在右子樹裡。', 'Only the rightmost node of each level is visible. Walk level by level with BFS and keep the last node of each level. Careful: it is not always in the right subtree.'),
  complexity: { time: 'O(n)', space: 'O(n)', why: L('每個節點進出佇列一次；佇列最多放一層。也可以用 DFS 先走右邊，每層第一次到達的就是答案。', 'Each node enters and leaves the queue once; the queue holds one level. A right-first DFS that records the first node seen at each depth works too.') },
  examples: [{ root: [1, 2, 3, null, 5, null, 4] }, { root: [1, 2, 3, 4] }, { root: [1, null, 3] }],
  random: () => ({ root: randTree() }),
  validate: (x) => validLevel((x as I)?.root),
  formatInput: (i) => `root = ${fmtLevel(i.root)}`,
  init: ({ root }) => {
    const t = parseLevel(root);
    return { t, lv: levels(t), k: 0, out: [] };
  },
  isDone: (st) => st.k >= st.lv.length,
  options: () => [{ id: 'see', label: L('記下這一層最右邊的', 'Record the rightmost of this level') }],
  correct: () => ['see'],
  apply: (st) => ({ ...st, out: [...st.out, st.lv[st.k][st.lv[st.k].length - 1]], k: st.k + 1 }),
  explain(st) {
    const row = st.lv[st.k];
    return L(`第 ${st.k} 層是 ${row.map((id) => st.t.vals[id]).join(', ')}，最右邊的 ${st.t.vals[row[row.length - 1]]} 看得到。`, `Level ${st.k} is ${row.map((id) => st.t.vals[id]).join(', ')}; the rightmost, ${st.t.vals[row[row.length - 1]]}, is visible.`);
  },
  whyWrong: () => null,
  hints: (st) => [L('只看亮起來的這一層，哪一個在最右邊？', 'Look only at the highlighted level: which node is rightmost?'), L(`這一層：${st.lv[st.k].map((id) => st.t.vals[id]).join(', ')}`, `This level: ${st.lv[st.k].map((id) => st.t.vals[id]).join(', ')}`)],
  scene(st) {
    const done = st.k >= st.lv.length;
    const marks: Record<number, CellMark> = {};
    st.lv.slice(0, st.k).flat().forEach((id) => (marks[id] = 'done'));
    st.out.forEach((id) => (marks[id] = 'good'));
    if (!done) st.lv[st.k].forEach((id) => (marks[id] = 'focus'));
    return [
      treeLayer(st.t, { label: L('二元樹（黃色 = 目前這一層）', 'binary tree (yellow = current level)'), marks, dragPrefix: done ? undefined : 'n' }),
      { kind: 'set', id: 'out', label: L('看得到的節點', 'visible nodes'), items: st.out.map((id) => st.t.vals[id]) },
      { kind: 'zones', id: 'zones', zones: [{ id: 'view', label: L('👀 從右邊看得到', '👀 Visible from the right'), tone: 'good' }] },
    ];
  },
  drag: {
    instructions: L('從最上面一層開始：把亮起來這一層最右邊的節點拖到 👀。', 'From the top level down: drag the rightmost node of the highlighted level to 👀.'),
    moves: (st) => [{ action: 'see', from: `n:${st.lv[st.k][st.lv[st.k].length - 1]}`, to: 'view' }],
    whyWrong(st, from) {
      const id = Number(from.split(':')[1]);
      const row = st.lv[st.k];
      if (!row.includes(id)) return L(`一層一層來，現在是第 ${st.k} 層（亮起來的那些）。`, `Go level by level: level ${st.k} (highlighted) is next.`);
      return L(`${st.t.vals[id]} 右邊還有 ${st.t.vals[row[row.length - 1]]} 擋著，從右邊看不到它。`, `${st.t.vals[row[row.length - 1]]} blocks ${st.t.vals[id]} from the right.`);
    },
  },
  result: (st) => L(`右視圖：[${st.out.map((id) => st.t.vals[id]).join(', ')}]`, `Right side view: [${st.out.map((id) => st.t.vals[id]).join(', ')}]`),
  code: `def rightSideView(self, root: Optional[TreeNode]) -> List[int]:
    res, q = [], collections.deque([root] if root else [])
    while q:
        rightmost = None
        for _ in range(len(q)):
            node = q.popleft()
            rightmost = node
            if node.left: q.append(node.left)
            if node.right: q.append(node.right)
        res.append(rightmost.val)
    return res`,
  lineOf: { init: 2, see: 10 },
  answer: (st) => st.out.map((id) => st.t.vals[id]),
  verify: ({ root }, ans) => {
    const t = parseLevel(root);
    return JSON.stringify(ans) === JSON.stringify(levels(t).map((r) => t.vals[r[r.length - 1]]));
  },
};
