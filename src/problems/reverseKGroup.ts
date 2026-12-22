import { randInt } from '../core/engine';
import { L, TAP, type CellMark, type Problem } from '../core/types';
import { err, isIntArray, isObj } from './helpers';
import { chain, fmtList, randList, walk, type NextMap } from './listUtil';

type I = { head: number[]; k: number };
/**
 * Node -1 is the dummy. For the group starting after groupPrev:
 * prev starts at the node after the group (groupNext), curr at the group's first node; k flips, then reconnect.
 */
type S = { vals: number[]; k: number; next: NextMap; groupPrev: number; prev: number | null; curr: number | null; left: number; phase: 'flip' | 'connect' | 'end'; done: boolean };

const DUMMY = -1;
const nm = (st: S, id: number | null) => (id === null ? '∅' : id === DUMMY ? 'dummy' : String(st.vals[id]));

/** k-th node after `from`, or null if the list is shorter. */
function kth(next: NextMap, from: number, k: number): number | null {
  let cur: number | null = from;
  for (let i = 0; i < k && cur !== null; i++) cur = next[cur] ?? null;
  return cur;
}

/** Set up the next group starting after gp, or mark done when fewer than k nodes remain. */
function startGroup(st: Omit<S, 'prev' | 'curr' | 'left' | 'phase'> & Partial<S>): S {
  const end = kth(st.next, st.groupPrev, st.k);
  if (end === null) return { ...(st as S), prev: null, curr: null, left: 0, phase: 'end', done: false };
  return { ...(st as S), prev: st.next[end] ?? null, curr: st.next[st.groupPrev] ?? null, left: st.k, phase: 'flip', done: false };
}

export const reverseKGroup: Problem<I, S> = {
  id: 'reverse-nodes-in-k-group',
  number: 25,
  category: 'linked-list',
  difficulty: 'Hard',
  title: L('K 個一組翻轉鏈結串列', 'Reverse Nodes in k-Group'),
  description: L('每 k 個節點一組翻轉；最後不滿 k 個的保持原樣。', 'Reverse the nodes k at a time; a final group of fewer than k stays as is.'),
  insight: L(
    '一組一組處理：先確認還有 k 個節點，再用「反轉鏈結串列」的方法翻轉這一組，但 prev 的起點不是 ∅，而是「這一組後面的那個節點」，翻完自然接回去。最後把上一組的尾巴接到這一組新的頭。',
    "Handle one group at a time: check that k nodes remain, then reverse them as in Reverse Linked List, except prev starts at the node after the group instead of ∅, so the reversed group reconnects by itself. Finally hook the previous group's tail to this group's new head.",
  ),
  complexity: {
    time: 'O(n)',
    space: 'O(1)',
    why: L('每個節點被檢查一次、翻轉一次，只用幾個指標。遞迴寫法要 O(n / k) 的呼叫堆疊；放進陣列再重接要 O(n) 空間。', 'Each node is checked once and flipped once with a few pointers. A recursive version uses O(n / k) stack; copying into an array costs O(n) space.'),
  },
  examples: [
    { head: [1, 2, 3, 4, 5], k: 2 },
    { head: [1, 2, 3, 4, 5], k: 3 },
    { head: [1, 2, 3, 4, 5, 6], k: 3 },
  ],
  random() {
    const head = randList(4, 7);
    return { head, k: randInt(2, 3) };
  },
  validate(x) {
    if (!isObj(x) || !isIntArray(x.head, 1, 9) || typeof x.k !== 'number' || !Number.isInteger(x.k) || x.k < 1 || x.k > x.head.length)
      return err('需要 {"head": [...], "k": 1 到長度}，1–9 個節點', 'Expected {"head": [...], "k": 1..length}, 1–9 nodes');
    return null;
  },
  formatInput: (i) => `head = [${i.head.join(', ')}], k = ${i.k}`,

  init: ({ head, k }) => startGroup({ vals: head, k, next: { [DUMMY]: head.length ? 0 : null, ...chain(head.length) }, groupPrev: DUMMY, done: false }),
  isDone: (st) => st.done,
  options: () => [
    { id: 'flip', label: L('curr 的箭頭轉向 prev', "Point curr's arrow at prev") },
    { id: 'connect', label: L('把上一組接到這組新的頭', "Hook the previous group to this group's new head") },
    { id: 'finish', label: L('剩不到 k 個：結束', 'Fewer than k left: finish') },
  ],
  correct: (st) => [st.phase === 'flip' ? 'flip' : st.phase === 'connect' ? 'connect' : 'finish'],
  apply(st, a) {
    if (a === 'flip') {
      const c = st.curr!;
      const nxt = st.next[c] ?? null;
      return { ...st, next: { ...st.next, [c]: st.prev }, prev: c, curr: st.left > 1 ? nxt : null, left: st.left - 1, phase: st.left > 1 ? 'flip' : 'connect' };
    }
    if (a === 'connect') {
      const oldFirst = st.next[st.groupPrev] as number;
      const next = { ...st.next, [st.groupPrev]: st.prev };
      return startGroup({ ...st, next, groupPrev: oldFirst });
    }
    return { ...st, done: true };
  },
  explain(st, a) {
    if (a === 'flip')
      return L(`這一組還要翻 ${st.left} 個：${nm(st, st.curr)} 的箭頭轉向 ${nm(st, st.prev)}。`, `${st.left} left in this group: point ${nm(st, st.curr)} at ${nm(st, st.prev)}.`);
    if (a === 'connect') {
      const oldFirst = st.next[st.groupPrev] as number;
      return L(`這一組翻完了，新的頭是 ${nm(st, st.prev)}。把 ${nm(st, st.groupPrev)} 的箭頭接過去；原本的第一個 ${nm(st, oldFirst)} 變成這組的尾巴，也是下一組的前一個。`, `Group done; its new head is ${nm(st, st.prev)}. Point ${nm(st, st.groupPrev)} at it; the old first node ${nm(st, oldFirst)} is now the tail and the next group's predecessor.`);
    }
    return L(`${nm(st, st.groupPrev)} 後面剩不到 ${st.k} 個節點，保持原樣，結束。`, `Fewer than ${st.k} nodes remain after ${nm(st, st.groupPrev)}; leave them and finish.`);
  },
  whyWrong(st, a) {
    const want = reverseKGroup.correct(st)[0];
    if (want === 'flip') return L(`這一組還有 ${st.left} 個要翻。`, `${st.left} node(s) in this group still need flipping.`);
    if (want === 'connect') return a === 'flip' ? L(`這一組的 ${st.k} 個都翻完了，先把上一組接到新的頭。`, `All ${st.k} in this group are flipped; hook up the previous group first.`) : L('還有完整的一組沒處理。', 'A full group remains.');
    return L(`剩下的不到 ${st.k} 個，不用翻了。`, `Fewer than ${st.k} remain; no more flipping.`);
  },
  hints: (st) => [
    st.left > 0 ? L('和反轉鏈結串列一樣：curr 指向 prev。注意 prev 一開始是「這一組後面那個節點」。', 'Like Reverse Linked List: point curr at prev. Note prev starts at the node after the group.') : L('這一組翻完了嗎？還剩幾個節點？', 'Is this group done? How many nodes remain?'),
    L(`curr = ${nm(st, st.curr)}，prev = ${nm(st, st.prev)}，這組還要翻 ${st.left} 個。`, `curr = ${nm(st, st.curr)}, prev = ${nm(st, st.prev)}, ${st.left} left to flip.`),
  ],
  scene(st) {
    const { vals, next, groupPrev, prev, curr, left, done } = st;
    const want = done ? null : reverseKGroup.correct(st)[0];
    const marks: Record<number, CellMark> = { [DUMMY]: 'done' };
    if (curr !== null && left > 0) marks[curr] = 'focus';
    if (want === 'connect') marks[groupPrev] = 'focus';
    if (done) vals.forEach((_, i) => (marks[i] = 'good'));
    return [
      {
        kind: 'list',
        id: 'list',
        label: L('鏈結串列（dummy 在最前面）', 'linked list (dummy at the front)'),
        nodes: [{ id: DUMMY, value: 'D' }, ...vals.map((v, i) => ({ id: i, value: v }))],
        next,
        nullSlot: true,
        nullDropId: done ? undefined : 'null',
        pointers: done
          ? []
          : [{ name: 'gp', node: groupPrev, color: 'c' }, ...(left > 0 ? [{ name: 'prev', node: prev, color: 'a' as const }, { name: 'curr', node: curr, color: 'b' as const }] : want === 'connect' ? [{ name: 'newHead', node: prev, color: 'a' as const }] : [])],
        marks,
        dragPrefix: done ? undefined : 'n',
        dropPrefix: done ? undefined : 'n',
      },
      { kind: 'vars', id: 'v', vars: [{ name: 'k', value: st.k }, { name: 'left in group', value: left }, { name: 'list', value: fmtList(walk(next, next[DUMMY] ?? null).map((i) => vals[i])) }] },
      { kind: 'zones', id: 'zones', zones: [{ id: 'finish', label: L('🏁 剩不到 k 個：結束', '🏁 Fewer than k left: finish'), tone: 'good' }] },
    ];
  },
  drag: {
    instructions: L('翻轉時：把 curr 拖到 prev（一開始是這一組後面的節點）。一組翻完後：把 gp（上一組的尾巴）拖到這組新的頭。剩不到 k 個時點 🏁。', "While flipping: drag curr onto prev (which starts at the node after the group). After a group: drag gp (the previous group's tail) onto this group's new head. When fewer than k remain, tap 🏁."),
    tapZones: ['finish'],
    moves(st) {
      const [a] = reverseKGroup.correct(st);
      if (a === 'finish') return [{ action: a, from: TAP, to: 'finish' }];
      if (a === 'flip') return [{ action: a, from: `n:${st.curr}`, to: st.prev === null ? 'null' : `n:${st.prev}` }];
      return [{ action: a, from: `n:${st.groupPrev}`, to: `n:${st.prev}` }];
    },
    whyWrong(st, from) {
      const want = reverseKGroup.correct(st)[0];
      if (from === TAP) return reverseKGroup.whyWrong(st, 'finish') ?? L('', '');
      if (want === 'finish') return reverseKGroup.whyWrong(st, 'flip') ?? L('', '');
      const k = Number(from.split(':')[1]);
      if (want === 'flip') {
        if (k !== st.curr) return L(`現在要轉的是 curr（${nm(st, st.curr)}）。`, `Turn curr (${nm(st, st.curr)}) now.`);
        return L(`curr 要指向 prev（${nm(st, st.prev)}）。`, `curr should point at prev (${nm(st, st.prev)}).`);
      }
      if (k !== st.groupPrev) return L(`這一組翻完了：要拖的是 gp（${nm(st, st.groupPrev)}），把它接到新的頭。`, `Group done: drag gp (${nm(st, st.groupPrev)}) onto the new head.`);
      return L(`gp 要接到這一組新的頭：${nm(st, st.prev)}。`, `gp should point at this group's new head: ${nm(st, st.prev)}.`);
    },
  },
  result: (st) => L(`結果：${fmtList(walk(st.next, st.next[DUMMY] ?? null).map((i) => st.vals[i]))}`, `Result: ${fmtList(walk(st.next, st.next[DUMMY] ?? null).map((i) => st.vals[i]))}`),
  code: `def reverseKGroup(self, head, k):
    dummy = ListNode(0, head)
    groupPrev = dummy
    while True:
        kth = self.getKth(groupPrev, k)
        if not kth:
            break
        groupNext = kth.next
        prev, curr = groupNext, groupPrev.next   # reverse the group
        while curr != groupNext:
            nxt = curr.next
            curr.next = prev
            prev, curr = curr, nxt
        first = groupPrev.next
        groupPrev.next = kth                     # reconnect
        groupPrev = first
    return dummy.next`,
  lineOf: { init: 3, flip: 12, connect: 15, finish: 7 },
  answer: (st) => walk(st.next, st.next[DUMMY] ?? null).map((i) => st.vals[i]),
  verify({ head, k }, ans) {
    const out: number[] = [];
    for (let i = 0; i < head.length; i += k) {
      const g = head.slice(i, i + k);
      out.push(...(g.length === k ? g.reverse() : g));
    }
    return JSON.stringify(ans) === JSON.stringify(out);
  },
};
