import { randInt } from '../core/engine';
import { L, type CellMark, type Problem } from '../core/types';
import { err, isIntArray, isObj } from './helpers';
import { chain, fmtList, randList, walk, type NextMap } from './listUtil';

type I = { head: number[]; n: number };
/** Node -1 is the dummy. gap = how many steps R has taken alone; then L and R move together. */
type S = { vals: number[]; next: NextMap; n: number; left: number; right: number | null; gap: number; done: boolean };

const DUMMY = -1;
const name = (st: S, id: number | null) => (id === null ? '∅' : id === DUMMY ? 'dummy' : String(st.vals[id]));

export const removeNthFromEnd: Problem<I, S> = {
  id: 'remove-nth-node-from-end-of-list',
  number: 19,
  category: 'linked-list',
  difficulty: 'Medium',
  title: L('刪除鏈結串列的倒數第 N 個節點', 'Remove Nth Node From End of List'),
  description: L('只走一遍，刪掉倒數第 n 個節點。', 'Remove the n-th node from the end in one pass.'),
  insight: L(
    '讓 R 先走 n 步，L 和 R 之間就隔了 n 個節點。接著兩個一起走，R 走到 ∅ 時，L 剛好停在「要刪的節點的前一個」。從 dummy 開始走，連刪掉頭節點的情況都一樣處理。',
    'Let R go n steps ahead so L and R are n apart. Then move both; when R reaches ∅, L sits right before the node to delete. Starting from a dummy node handles deleting the head the same way.',
  ),
  complexity: {
    time: 'O(n)',
    space: 'O(1)',
    why: L('只走一遍，兩個指標。先走一遍算長度、再走第二遍刪除，也是 O(n)，但要兩遍。', 'One pass with two pointers. Counting the length first and deleting on a second pass is also O(n), but takes two passes.'),
  },
  examples: [
    { head: [1, 2, 3, 4, 5], n: 2 },
    { head: [1], n: 1 },
    { head: [1, 2, 3], n: 3 },
  ],
  random() {
    const head = randList(2, 6);
    return { head, n: randInt(1, head.length) };
  },
  validate(x) {
    if (!isObj(x) || !isIntArray(x.head, 1, 9) || typeof x.n !== 'number' || !Number.isInteger(x.n) || x.n < 1 || x.n > x.head.length)
      return err('需要 {"head": [...], "n": 1 到長度}，1–9 個節點', 'Expected {"head": [...], "n": 1..length}, 1–9 nodes');
    return null;
  },
  formatInput: (i) => `head = [${i.head.join(', ')}], n = ${i.n}`,

  init: ({ head, n }) => ({ vals: head, next: { [DUMMY]: 0, ...chain(head.length) }, n, left: DUMMY, right: 0, gap: 0, done: false }),
  isDone: (st) => st.done,
  options: () => [
    { id: 'ahead', label: L('R 先走一步', 'R steps ahead') },
    { id: 'both', label: L('L、R 一起走一步', 'Move L and R together') },
    { id: 'remove', label: L('刪掉 L 的下一個', "Remove L's next") },
  ],
  correct: (st) => [st.gap < st.n ? 'ahead' : st.right !== null ? 'both' : 'remove'],
  apply(st, a) {
    if (a === 'ahead') return { ...st, right: st.next[st.right!] ?? null, gap: st.gap + 1 };
    if (a === 'both') return { ...st, left: st.next[st.left] as number, right: st.next[st.right!] ?? null };
    const del = st.next[st.left] as number;
    return { ...st, next: { ...st.next, [st.left]: st.next[del] ?? null, [del]: null }, done: true };
  },
  explain(st, a) {
    if (a === 'ahead') return L(`R 先走第 ${st.gap + 1} 步（共 ${st.n} 步），到 ${name(st, st.next[st.right!] ?? null)}。`, `R takes step ${st.gap + 1} of ${st.n} to ${name(st, st.next[st.right!] ?? null)}.`);
    if (a === 'both') return L(`L、R 一起往前一步，距離維持 ${st.n}。`, `L and R move together, staying ${st.n} apart.`);
    const del = st.next[st.left] as number;
    return L(`R 到 ∅ 了，L 停在 ${name(st, st.left)}，它的下一個 ${name(st, del)} 就是倒數第 ${st.n} 個。把 L 的 next 跳過它，刪除。`, `R reached ∅ and L is on ${name(st, st.left)}; its next, ${name(st, del)}, is n-th from the end. Point L past it to delete it.`);
  },
  whyWrong(st, a) {
    if (st.gap < st.n) return L(`R 要先單獨走 ${st.n} 步，拉開距離（目前走了 ${st.gap} 步）。`, `R must first go ${st.n} steps alone to open the gap (${st.gap} so far).`);
    if (st.right !== null) return a === 'remove' ? L('R 還沒到 ∅，L 還沒到正確位置。', "R hasn't reached ∅; L isn't in position yet.") : L(`距離已經是 ${st.n} 了，現在 L、R 要一起走。`, `The gap is already ${st.n}; move L and R together now.`);
    return L(`R 已經到 ∅ 了，刪掉 L（${name(st, st.left)}）的下一個。`, `R is at ∅; remove the node after L (${name(st, st.left)}).`);
  },
  hints: (st) => [
    st.gap < st.n ? L(`R 要先走 ${st.n} 步。`, `R goes ${st.n} steps first.`) : st.right !== null ? L('L、R 一起走，直到 R 到 ∅。', 'Move L and R together until R hits ∅.') : L('要刪的是 L 的下一個節點。', "The node to delete is L's next."),
    L(`L 在 ${name(st, st.left)}，R 在 ${name(st, st.right)}，已拉開 ${st.gap} 步。`, `L on ${name(st, st.left)}, R on ${name(st, st.right)}, gap ${st.gap}.`),
  ],
  scene(st) {
    const { vals, next, left, right, done } = st;
    const want = removeNthFromEnd.correct(st)[0];
    const marks: Record<number, CellMark> = { [DUMMY]: 'done' };
    const live = walk(next, DUMMY);
    vals.forEach((_, i) => !live.includes(i) && (marks[i] = 'gone'));
    if (!done && want === 'remove') marks[next[left] as number] = 'bad';
    return [
      { kind: 'array', id: 'tok', label: L('拖動指標', 'drag a pointer'), values: ['L', 'R'], dragPrefix: done ? undefined : 't', dragLabels: ['L', 'R'] },
      {
        kind: 'list',
        id: 'list',
        label: L('鏈結串列（dummy 在最前面）', 'linked list (dummy at the front)'),
        nodes: [{ id: DUMMY, value: 'D' }, ...vals.map((v, i) => ({ id: i, value: v }))],
        next,
        nullSlot: true,
        nullDropId: done ? undefined : 'null',
        pointers: done ? [] : [
          { name: 'L', node: left, color: 'a' },
          { name: 'R', node: right, color: 'b' },
        ],
        marks,
        dragPrefix: done ? undefined : 'n',
        dragMask: Object.fromEntries(vals.map((_, i) => [i, true]).concat([[DUMMY, false]])),
        dropPrefix: done ? undefined : 'n',
      },
      { kind: 'vars', id: 'v', vars: [{ name: 'n', value: st.n }, { name: 'gap', value: st.gap, highlight: st.gap < st.n }] },
      { kind: 'zones', id: 'zones', zones: [{ id: 'trash', label: L('🗑️ 刪掉這個節點', '🗑️ Delete this node'), tone: 'trash' }] },
    ];
  },
  drag: {
    instructions: L('先把 R 拖往前 n 步（一次一格）。之後拖 R 往前一格時，L 會跟著走。R 走到 ∅ 後，把 L 的下一個節點拖進 🗑️ 刪掉。', 'First drag R forward n steps (one node at a time). After that, each time you move R one node, L follows. When R reaches ∅, drag the node after L into 🗑️.'),
    moves(st) {
      const [a] = removeNthFromEnd.correct(st);
      if (a === 'remove') return [{ action: a, from: `n:${st.next[st.left]}`, to: 'trash' }];
      const to = st.next[st.right!] ?? null;
      return [{ action: a, from: 't:1', to: to === null ? 'null' : `n:${to}` }];
    },
    whyWrong(st, from, to) {
      const want = removeNthFromEnd.correct(st)[0];
      if (to === 'trash') {
        if (want !== 'remove') return removeNthFromEnd.whyWrong(st, 'remove') ?? L('', '');
        return L(`要刪的是 L（${name(st, st.left)}）的下一個：${name(st, st.next[st.left] as number)}。`, `Delete the node after L (${name(st, st.left)}): ${name(st, st.next[st.left] as number)}.`);
      }
      if (want === 'remove') return removeNthFromEnd.whyWrong(st, 'both') ?? L('', '');
      if (from === 't:0') return L('只要拖 R：拉開距離時 L 不動，之後 L 會自動跟著 R 走。', 'Drag only R: L stays put while the gap opens, then follows R automatically.');
      if (from.startsWith('n:')) return L('要拖的是指標 R，不是節點。', 'Drag the pointer R, not a node.');
      return L(`R 一次只走一格：從 ${name(st, st.right)} 到 ${name(st, st.next[st.right!] ?? null)}。`, `R moves one node at a time: from ${name(st, st.right)} to ${name(st, st.next[st.right!] ?? null)}.`);
    },
  },
  result: (st) => L(`結果：${fmtList(walk(st.next, st.next[DUMMY] ?? null).map((i) => st.vals[i]))}`, `Result: ${fmtList(walk(st.next, st.next[DUMMY] ?? null).map((i) => st.vals[i]))}`),
  code: `def removeNthFromEnd(self, head, n):
    dummy = ListNode(0, head)
    left, right = dummy, head
    for _ in range(n):
        right = right.next
    while right:
        left = left.next
        right = right.next
    left.next = left.next.next
    return dummy.next`,
  lineOf: { init: 3, ahead: 5, both: 7, remove: 9 },
  answer: (st) => walk(st.next, st.next[DUMMY] ?? null).map((i) => st.vals[i]),
  verify: ({ head, n }, ans) => JSON.stringify(ans) === JSON.stringify(head.filter((_, i) => i !== head.length - n)),
};
