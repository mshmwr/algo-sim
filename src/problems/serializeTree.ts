import { L, type CellMark, type Problem } from '../core/types';
import { fmtLevel, parseLevel, randTree, treeLayer, validLevel, type Level, type Tree } from './treeUtil';

type I = { root: Level };
/** seq = pre-order with null markers (null entries are child slots, labelled by parent + side); k = next token. */
type S = { t: Tree; seq: (number | null)[]; k: number; out: string[] };

function preWithNulls(t: Tree, id: number | null, out: (number | null)[]) {
  out.push(id);
  if (id === null) return;
  preWithNulls(t, t.left[id], out);
  preWithNulls(t, t.right[id], out);
}

export const serializeTree: Problem<I, S> = {
  id: 'serialize-and-deserialize-binary-tree',
  number: 297,
  category: 'trees',
  difficulty: 'Hard',
  title: L('二元樹的序列化與反序列化', 'Serialize and Deserialize Binary Tree'),
  description: L('把二元樹轉成一個字串，之後還要能從字串完整還原同一棵樹。', 'Turn a binary tree into a string that can later be turned back into the exact same tree.'),
  insight: L('用前序走訪，遇到空的子節點也要寫下來（例如 N）。這樣每個位置都有記錄，反序列化時照同樣的前序順序讀：讀到數字就建節點、再遞迴建左右子樹；讀到 N 就是空的。', 'Write a pre-order walk that also records empty children (say N). Every spot is then accounted for, and deserializing reads in the same pre-order: a number creates a node and recurses into its left and right children; N means empty.'),
  complexity: { time: 'O(n)', space: 'O(n)', why: L('n 個節點加上 n+1 個空位置，各寫一次、讀一次。只記非空節點的前序沒辦法還原形狀（例如只有左子或只有右子會一樣）。', 'n nodes plus n+1 empty spots are each written and read once. A pre-order of non-empty nodes alone cannot recover the shape (a lone left child looks like a lone right child).') },
  examples: [{ root: [1, 2, 3, null, null, 4, 5] }, { root: [1, null, 2] }, { root: [5, 3, 8, 1] }],
  random: () => ({ root: randTree(3, 6) }),
  validate: (x) => validLevel((x as I)?.root),
  formatInput: (i) => `root = ${fmtLevel(i.root)}`,
  init: ({ root }) => {
    const t = parseLevel(root);
    const seq: (number | null)[] = [];
    preWithNulls(t, t.root, seq);
    return { t, seq, k: 0, out: [] };
  },
  isDone: (st) => st.k >= st.seq.length,
  options: () => [
    { id: 'node', label: L('寫下節點的值', "Write the node's value") },
    { id: 'null', label: L('寫下 N（空的）', 'Write N (empty)') },
  ],
  correct: (st) => [st.seq[st.k] === null ? 'null' : 'node'],
  apply: (st) => ({ ...st, out: [...st.out, st.seq[st.k] === null ? 'N' : String(st.t.vals[st.seq[st.k] as number])], k: st.k + 1 }),
  explain(st) {
    const id = st.seq[st.k];
    return id === null ? L('前序走到一個空的子節點，寫下 N，這樣還原時才知道這裡沒有東西。', 'Pre-order reaches an empty child: write N so deserializing knows nothing is here.') : L(`前序的下一個節點是 ${st.t.vals[id]}，寫下它，接著走它的左子樹。`, `The next pre-order node is ${st.t.vals[id]}: write it, then go into its left subtree.`);
  },
  whyWrong(st, a) {
    const id = st.seq[st.k];
    if (id === null) return L('前序現在走到的是空的位置，要寫 N。', 'Pre-order is at an empty spot now: write N.');
    return a === 'null' ? L(`這裡有節點 ${st.t.vals[id]}。`, `There is a node here: ${st.t.vals[id]}.`) : L(`照前序（根 → 左 → 右），下一個是 ${st.t.vals[id]}。`, `In pre-order (node → left → right), next is ${st.t.vals[id]}.`);
  },
  hints: (st) => [L('前序：自己 → 左子樹 → 右子樹；空的子節點也要寫 N。', 'Pre-order: node → left subtree → right subtree; empty children are written as N.'), L(`已寫 ${st.out.length} 個。`, `${st.out.length} written.`)],
  scene(st) {
    const done = st.k >= st.seq.length;
    const written = new Set(st.seq.slice(0, st.k).filter((x): x is number => x !== null));
    const marks: Record<number, CellMark> = {};
    written.forEach((id) => (marks[id] = 'done'));
    return [
      treeLayer(st.t, { label: L('二元樹（照前序拖進輸出；空的子節點拖 N）', 'binary tree (drag into the output in pre-order; N for empty children)'), marks, dragPrefix: done ? undefined : 'n', dragMask: Object.fromEntries(st.t.vals.map((_, id) => [id, !written.has(id)])) }),
      { kind: 'array', id: 'nTile', label: L('空的子節點', 'empty child'), values: ['N'], dragPrefix: done ? undefined : 'x' },
      { kind: 'array', id: 'out', label: L('序列化結果', 'serialized'), values: st.out.length ? st.out : ['·'] },
      { kind: 'zones', id: 'zones', zones: [{ id: 'out', label: L('✍ 寫到序列化結果後面', '✍ Append to the output'), tone: 'info' }] },
    ];
  },
  drag: {
    instructions: L('照前序（根 → 左 → 右）把節點一個一個拖到 ✍；走到空的子節點時，拖 N。', 'Drag nodes to ✍ in pre-order (node → left → right); when you reach an empty child, drag N.'),
    moves: (st) => [{ action: st.seq[st.k] === null ? 'null' : 'node', from: st.seq[st.k] === null ? 'x:0' : `n:${st.seq[st.k]}`, to: 'out' }],
    whyWrong(st, from) {
      if (from === 'x:0') return serializeTree.whyWrong(st, 'null') ?? L('', '');
      const id = Number(from.split(':')[1]);
      const want = st.seq[st.k];
      if (want === null) return serializeTree.whyWrong(st, 'node') ?? L('', '');
      return L(`照前序，下一個是 ${st.t.vals[want]}，不是 ${st.t.vals[id]}。`, `In pre-order the next is ${st.t.vals[want]}, not ${st.t.vals[id]}.`);
    },
  },
  result: (st) => L(`序列化："${st.out.join(',')}"，反序列化會照同樣的前序順序把樹建回來。`, `Serialized: "${st.out.join(',')}"; deserializing reads it back in the same pre-order.`),
  code: `def serialize(self, root):
    res = []
    def dfs(node):
        if not node:
            res.append("N")
            return
        res.append(str(node.val))
        dfs(node.left)
        dfs(node.right)
    dfs(root)
    return ",".join(res)

def deserialize(self, data):
    vals = iter(data.split(","))
    def dfs():
        v = next(vals)
        if v == "N":
            return None
        node = TreeNode(int(v))
        node.left = dfs()
        node.right = dfs()
        return node
    return dfs()`,
  lineOf: { init: 2, node: 7, null: 5 },
  answer: (st) => st.out.join(','),
  verify({ root }, ans) {
    const t = parseLevel(root);
    const enc = (id: number | null): string[] => (id === null ? ['N'] : [String(t.vals[id]), ...enc(t.left[id]), ...enc(t.right[id])]);
    return ans === enc(t.root).join(',');
  },
};
