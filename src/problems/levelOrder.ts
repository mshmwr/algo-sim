import { L, type CellMark, type Layer, type Problem } from '../core/types';
import { children, fmtLevel, levels, parseLevel, randTree, treeLayer, validLevel, type Level, type Tree } from './treeUtil';

type I = { root: Level };
/** queue holds node ids; levelLeft = how many in the queue still belong to the current level. */
type S = { t: Tree; queue: number[]; levelLeft: number; fresh: boolean; out: number[][] };

export const levelOrder: Problem<I, S> = {
  id: 'binary-tree-level-order-traversal',
  number: 102,
  category: 'trees',
  difficulty: 'Medium',
  title: L('二元樹的層序走訪', 'Binary Tree Level Order Traversal'),
  description: L('一層一層、由左到右列出每個節點的值。', 'List the values level by level, left to right.'),
  insight: L('BFS：用佇列（queue）。開始處理一層時，佇列裡剛好是這一層的所有節點；一個一個拿出來記錄，同時把它的左右子節點放到佇列後面，它們就是下一層。', "BFS with a queue. When a level starts, the queue holds exactly that level's nodes; take them out one by one, record each, and push its children to the back: they form the next level."),
  complexity: { time: 'O(n)', space: 'O(n)', why: L('每個節點進出佇列各一次。佇列最多同時放一整層，最寬的一層可能接近 n/2。', 'Each node enters and leaves the queue once. The queue holds up to one full level, which can approach n/2.') },
  examples: [{ root: [3, 9, 20, null, null, 15, 7] }, { root: [1] }, { root: [1, 2, 3, 4, null, null, 5] }],
  random: () => ({ root: randTree() }),
  validate: (x) => validLevel((x as I)?.root),
  formatInput: (i) => `root = ${fmtLevel(i.root)}`,
  init: ({ root }) => {
    const t = parseLevel(root);
    const queue = t.root === null ? [] : [t.root];
    return { t, queue, levelLeft: queue.length, fresh: true, out: [] };
  },
  isDone: (st) => st.queue.length === 0,
  options: () => [{ id: 'pop', label: L('拿出佇列最前面的節點', 'Pop the front of the queue') }],
  correct: () => ['pop'],
  apply(st) {
    const [id, ...rest] = st.queue;
    const queue = [...rest, ...children(st.t, id)];
    const out = st.fresh ? [...st.out, [id]] : [...st.out.slice(0, -1), [...st.out[st.out.length - 1], id]];
    const left = st.levelLeft - 1;
    return { ...st, queue, out, levelLeft: left === 0 ? queue.length : left, fresh: left === 0 };
  },
  explain(st) {
    const id = st.queue[0];
    const kids = children(st.t, id).map((c) => st.t.vals[c]);
    const starting = st.fresh;
    const lv = starting ? st.out.length : st.out.length - 1;
    return L(
      `${starting ? `第 ${lv} 層開始（佇列裡的 ${st.levelLeft} 個就是這一層）。` : ''}拿出 ${st.t.vals[id]} 記到第 ${lv} 層${kids.length ? `，把它的子節點 ${kids.join('、')} 放到佇列後面` : ''}。`,
      `${starting ? `Level ${lv} starts (the ${st.levelLeft} queued nodes are this level). ` : ''}Pop ${st.t.vals[id]} into level ${lv}${kids.length ? ` and push its children ${kids.join(', ')}` : ''}.`,
    );
  },
  whyWrong: () => null,
  hints: (st) => [L('佇列是先進先出：只能拿最前面的。', 'A queue is first-in first-out: take only the front.'), L(`最前面是 ${st.t.vals[st.queue[0]]}。`, `The front is ${st.t.vals[st.queue[0]]}.`)],
  scene(st): Layer[] {
    const done = st.queue.length === 0;
    const marks: Record<number, CellMark> = {};
    st.out.flat().forEach((id) => (marks[id] = 'done'));
    st.queue.slice(0, st.levelLeft).forEach((id) => (marks[id] = 'focus'));
    return [
      treeLayer(st.t, { label: L('二元樹（黃色 = 目前這一層還在佇列裡的）', 'binary tree (yellow = current level still queued)'), marks }),
      { kind: 'array', id: 'queue', label: L('queue（前 ← → 後）', 'queue (front ← → back)'), values: st.queue.length ? st.queue.map((id) => st.t.vals[id]) : ['·'], dragPrefix: done ? undefined : 'q', dragMask: st.queue.map((_, k) => k === 0), marks: (st.queue.length ? { 0: 'focus' } : {}) as Record<number, CellMark> },
      { kind: 'set', id: 'out', label: L('res（每一層）', 'res (per level)'), items: st.out.map((lv, k) => `L${k}: [${lv.map((id) => st.t.vals[id]).join(', ')}]`) },
      { kind: 'zones', id: 'zones', zones: [{ id: 'out', label: L('📥 拿出來記到目前這一層', '📥 Pop into the current level'), tone: 'good' }] },
    ];
  },
  drag: {
    instructions: L('一直把佇列最前面的節點拖到 📥。系統會記到目前這一層，並把它的子節點放到佇列後面；這一層拿完就自動換下一層。', 'Keep dragging the front of the queue into 📥. It is recorded in the current level and its children join the back of the queue; when a level runs out, the next begins.'),
    moves: () => [{ action: 'pop', from: 'q:0', to: 'out' }],
    whyWrong: (st) => L(`佇列只能從最前面拿，最前面是 ${st.t.vals[st.queue[0]]}。`, `A queue only gives up its front: ${st.t.vals[st.queue[0]]}.`),
  },
  result: (st) => L(`res = [${st.out.map((lv) => `[${lv.map((id) => st.t.vals[id]).join(', ')}]`).join(', ')}]`, `res = [${st.out.map((lv) => `[${lv.map((id) => st.t.vals[id]).join(', ')}]`).join(', ')}]`),
  code: `def levelOrder(self, root: Optional[TreeNode]) -> List[List[int]]:
    res, q = [], collections.deque([root] if root else [])
    while q:
        level = []
        for _ in range(len(q)):        # exactly this level's nodes
            node = q.popleft()
            level.append(node.val)
            if node.left: q.append(node.left)
            if node.right: q.append(node.right)
        res.append(level)
    return res`,
  lineOf: { init: 2, pop: 6 },
  answer: (st) => st.out.map((lv) => lv.map((id) => st.t.vals[id])),
  verify: ({ root }, ans) => {
    const t = parseLevel(root);
    return JSON.stringify(ans) === JSON.stringify(levels(t).map((lv) => lv.map((id) => t.vals[id])));
  },
};
