import { L, type CellMark, type Problem } from '../core/types';
import { err, isIntArray, isObj } from './helpers';
import { chain, fmtList, randList, walk, type NextMap } from './listUtil';

type I = { head: number[] };
type S = { vals: number[]; next: NextMap; prev: number | null; curr: number | null };

export const reverseList: Problem<I, S> = {
  id: 'reverse-linked-list',
  number: 206,
  category: 'linked-list',
  difficulty: 'Easy',
  title: L('反轉鏈結串列', 'Reverse Linked List'),
  description: L('把單向鏈結串列整個反過來，回傳新的頭。', 'Reverse a singly linked list and return the new head.'),
  insight: L(
    '用 prev、curr 兩個指標往前走。每一步先記住 curr 的下一個，再把 curr 的箭頭轉向 prev，然後 prev、curr 各往前一格。走完時 prev 就是新的頭。',
    "Walk with prev and curr. Each step, remember curr's next, turn curr's arrow to point at prev, then advance both. When curr runs off the end, prev is the new head.",
  ),
  complexity: {
    time: 'O(n)',
    space: 'O(1)',
    why: L('每個節點只轉一次箭頭，只用 prev、curr、nxt 三個變數。遞迴版也是 O(n) 時間，但要 O(n) 的呼叫堆疊；把值倒進陣列再重建要 O(n) 空間。', 'Each node has its arrow turned once, using only prev, curr and nxt. The recursive version is O(n) time but O(n) call stack; copying values into an array and rebuilding costs O(n) space.'),
  },
  examples: [{ head: [1, 2, 3, 4, 5] }, { head: [1, 2] }, { head: [7] }],
  random: () => ({ head: randList(2, 6) }),
  validate(x) {
    if (!isObj(x) || !isIntArray(x.head, 0, 10)) return err('需要 {"head": [整數...]}，最多 10 個', 'Expected {"head": [ints]}, up to 10');
    return null;
  },
  formatInput: (i) => `head = [${i.head.join(', ')}]`,

  init: ({ head }) => ({ vals: head, next: chain(head.length), prev: null, curr: head.length ? 0 : null }),
  isDone: (st) => st.curr === null,
  options: () => [{ id: 'flip', label: L('curr 的箭頭轉向 prev', "Point curr's arrow at prev") }],
  correct: () => ['flip'],
  apply(st) {
    const c = st.curr!;
    const nxt = st.next[c];
    return { ...st, next: { ...st.next, [c]: st.prev }, prev: c, curr: nxt };
  },
  explain({ vals, next, prev, curr }) {
    const c = curr!;
    const nxt = next[c];
    return L(
      `先記住 curr(${vals[c]}) 的下一個是 ${nxt === null ? '∅' : vals[nxt]}；把 ${vals[c]} 的箭頭轉向 ${prev === null ? '∅' : vals[prev]}；prev、curr 各往前一格。`,
      `Remember curr(${vals[c]})'s next is ${nxt === null ? '∅' : vals[nxt]}; turn ${vals[c]}'s arrow to ${prev === null ? '∅' : vals[prev]}; advance prev and curr.`,
    );
  },
  whyWrong: () => null,
  hints: ({ vals, prev, curr }) => [
    L('curr 的箭頭要指向誰？（已經反轉好的那一段的頭）', "Where should curr's arrow point? (the head of the part already reversed)"),
    L(`curr = ${curr === null ? '∅' : vals[curr]}，prev = ${prev === null ? '∅' : vals[prev]}。`, `curr = ${curr === null ? '∅' : vals[curr]}, prev = ${prev === null ? '∅' : vals[prev]}.`),
  ],
  scene({ vals, next, prev, curr }) {
    const done = curr === null;
    const marks: Record<number, CellMark> = {};
    vals.forEach((_, i) => {
      if (curr !== null && i < curr) marks[i] = 'done';
    });
    if (curr !== null) marks[curr] = 'focus';
    if (done) vals.forEach((_, i) => (marks[i] = 'good'));
    const nodes = vals.map((v, i) => ({ id: i, value: v }));
    return [
      {
        kind: 'list',
        id: 'list',
        label: L('鏈結串列（拖 curr 到它應該指向的節點）', 'linked list (drag curr onto the node it should point to)'),
        nodes,
        next,
        nullSlot: true,
        pointers: [
          { name: 'prev', node: prev, color: 'a' },
          ...(done ? [] : [{ name: 'curr', node: curr, color: 'b' as const }]),
          ...(!done && next[curr!] !== undefined ? [{ name: 'nxt', node: next[curr!], color: 'c' as const }] : []),
        ],
        marks,
        dragPrefix: done ? undefined : 'n',
        dropPrefix: done ? undefined : 'n',
        nullDropId: done ? undefined : 'null',
      },
      { kind: 'vars', id: 'v', vars: [{ name: 'reversed', value: fmtList(walk(next, prev).map((i) => vals[i])) }] },
    ];
  },
  drag: {
    instructions: L('把 curr 節點拖到它應該指向的地方：prev（還沒有 prev 時是 ∅）。系統會把箭頭轉過去，並讓 prev、curr 往前走。', "Drag the curr node onto where its arrow should point: prev (or ∅ when there is no prev yet). The arrow flips and prev / curr advance."),
    moves: (st) => [{ action: 'flip', from: `n:${st.curr}`, to: st.prev === null ? 'null' : `n:${st.prev}` }],
    whyWrong({ vals, next, prev, curr }, from, to) {
      const k = Number(from.split(':')[1]);
      if (k !== curr) return L(`現在要轉的是 curr（${vals[curr!]}）的箭頭。`, `It's curr (${vals[curr!]}) whose arrow turns now.`);
      const target = to === 'null' ? null : Number(to.split(':')[1]);
      if (target === next[curr!]) return L(`${vals[curr!]} 本來就指向 ${target === null ? '∅' : vals[target]}，要把它轉向前一個 prev。`, `${vals[curr!]} already points at ${target === null ? '∅' : vals[target]}; turn it toward prev.`);
      if (target === curr) return L('節點不能指向自己。', "A node can't point at itself.");
      return L(`要指向 prev（${prev === null ? '∅' : vals[prev]}），也就是已經反轉好那一段的頭。`, `Point it at prev (${prev === null ? '∅' : vals[prev]}), the head of the reversed part.`);
    },
  },
  result: ({ vals, next, prev }) => L(`新的頭是 ${prev === null ? '∅' : vals[prev]}：${fmtList(walk(next, prev).map((i) => vals[i]))}`, `New head ${prev === null ? '∅' : vals[prev]}: ${fmtList(walk(next, prev).map((i) => vals[i]))}`),
  code: `def reverseList(self, head: Optional[ListNode]) -> Optional[ListNode]:
    prev, curr = None, head
    while curr:
        nxt = curr.next
        curr.next = prev
        prev = curr
        curr = nxt
    return prev`,
  lineOf: { init: 2, flip: 5 },
  answer: ({ vals, next, prev }) => walk(next, prev).map((i) => vals[i]),
  verify: ({ head }, ans) => JSON.stringify(ans) === JSON.stringify([...head].reverse()),
};
