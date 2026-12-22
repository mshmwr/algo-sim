import { L, type Problem } from '../core/types';
import { cur, heightScene, hl, hr, initHeights, pickMoves, pickWhyWrong, stepUp, type HState } from './treeHeights';
import { fmtLevel, randTree, validLevel, type Level } from './treeUtil';

type I = { root: Level };

export const diameterTree: Problem<I, HState> = {
  id: 'diameter-of-binary-tree',
  number: 543,
  category: 'trees',
  difficulty: 'Easy',
  title: L('二元樹的直徑', 'Diameter of Binary Tree'),
  description: L('樹裡任兩個節點之間最長的路徑有幾條邊？這條路徑不一定經過根。', 'How many edges are on the longest path between any two nodes? It need not pass through the root.'),
  insight: L(
    '經過某個節點、往左右各走到底的最長路徑 = 左子樹高度 + 右子樹高度。後序遍歷算每個節點的高度，順便用「左高 + 右高」更新最大直徑。',
    'The longest path that bends at a node = left height + right height. Compute heights in post-order and update the best diameter with left + right at every node.',
  ),
  complexity: {
    time: 'O(n)',
    space: 'O(h)',
    why: L('一次後序遍歷同時算出高度和直徑。如果對每個節點都重新算一次左右高度，會變成 O(n²)。', 'One post-order pass yields heights and the diameter together. Recomputing heights separately for every node is O(n²).'),
  },
  examples: [{ root: [1, 2, 3, 4, 5] }, { root: [1, 2] }, { root: [1, 2, null, 3, 4, 5, null, null, 6] }],
  random: () => ({ root: randTree() }),
  validate: (x) => validLevel((x as I)?.root) ?? (((x as I).root?.length ?? 0) === 0 ? L('至少要有一個節點', 'At least one node is required') : null),
  formatInput: (i) => `root = ${fmtLevel(i.root)}`,
  init: ({ root }) => initHeights(root),
  isDone: (st) => st.done,
  options: () => [{ id: 'up', label: L('較高的子樹 +1', 'Taller child + 1') }],
  correct: () => ['up'],
  apply: (st) => stepUp(st, (s) => ({ best: Math.max(s.best, hl(s) + hr(s)) })),
  explain(st) {
    const p = cur(st);
    const v = st.t.vals[p];
    const through = hl(st) + hr(st);
    return L(`${v}：左高 ${hl(st)} + 右高 ${hr(st)} = 經過它的最長路徑 ${through} 條邊${through > st.best ? '，刷新直徑！' : '。'}它的高度 = 1 + ${Math.max(hl(st), hr(st))}。`, `${v}: left ${hl(st)} + right ${hr(st)} = a ${through}-edge path through it${through > st.best ? ', a new best!' : '.'} Its height = 1 + ${Math.max(hl(st), hr(st))}.`);
  },
  whyWrong: () => null,
  hints: (st) => [L('高度往上傳時取較高的子樹；直徑看「左高 + 右高」。', 'Height passes up the taller child; the diameter checks left + right.'), L(`左 ${hl(st)}、右 ${hr(st)}。`, `left ${hl(st)}, right ${hr(st)}.`)],
  scene: (st) => [
    ...heightScene(st, L('二元樹（h = 子樹高度）', 'binary tree (h = subtree height)')),
    { kind: 'vars', id: 'v', vars: [{ name: 'diameter', value: st.best, highlight: true }] },
  ],
  drag: {
    interchangeable: ['up'],
    instructions: L('照後序順序：把亮起來那個節點的子節點中 h 比較大的，拖到它身上。系統會同時用「左 h + 右 h」更新直徑。', 'In post-order: drag the highlighted node\'s child with the larger h onto it. The diameter updates with left h + right h.'),
    moves: (st) => pickMoves(st, 'up'),
    whyWrong: pickWhyWrong,
  },
  result: (st) => L(`直徑 = ${st.best} 條邊`, `Diameter = ${st.best} edges`),
  code: `def diameterOfBinaryTree(self, root: Optional[TreeNode]) -> int:
    res = 0
    def height(node):
        nonlocal res
        if not node:
            return 0
        left, right = height(node.left), height(node.right)
        res = max(res, left + right)
        return 1 + max(left, right)
    height(root)
    return res`,
  lineOf: { init: 2, up: 9 },
  answer: (st) => st.best,
  verify({ root }, ans) {
    const t = initHeights(root).t;
    let best = 0;
    const h = (id: number | null): number => {
      if (id === null) return 0;
      const a = h(t.left[id]);
      const b = h(t.right[id]);
      best = Math.max(best, a + b);
      return 1 + Math.max(a, b);
    };
    h(t.root);
    return ans === best;
  },
};
