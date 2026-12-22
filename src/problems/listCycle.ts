import { randInt } from '../core/engine';
import { L, TAP, type CellMark, type Problem } from '../core/types';
import { err, isIntArray, isObj } from './helpers';
import { after, floydTargets } from './floyd';
import { chain, randList, type NextMap } from './listUtil';

type I = { head: number[]; pos: number };
type S = { vals: number[]; next: NextMap; slow: number | null; fast: number | null; phase: 'slow' | 'fast'; done: boolean; result: boolean | null; steps: number };

const name = (st: S, id: number | null) => (id === null ? '∅' : String(st.vals[id]));
const met = (st: S) => st.phase === 'slow' && st.slow !== null && st.slow === st.fast && st.steps > 0;

export const listCycle: Problem<I, S> = {
  id: 'linked-list-cycle',
  number: 141,
  category: 'linked-list',
  difficulty: 'Easy',
  title: L('環狀鏈結串列', 'Linked List Cycle'),
  description: L('判斷鏈結串列裡有沒有環（某個節點的 next 指回前面）。', "Decide whether the list has a cycle (some node's next points back to an earlier node)."),
  insight: L(
    '龜兔賽跑（Floyd）：slow 一次走一步、fast 一次走兩步。沒有環，fast 會先走到盡頭 ∅；有環，fast 會在環裡繞回來，從後面追上 slow，兩個停在同一個節點。',
    "Tortoise and hare (Floyd): slow takes one step, fast takes two. Without a cycle, fast reaches ∅ first; with one, fast loops around and catches slow from behind, landing on the same node.",
  ),
  complexity: {
    time: 'O(n)',
    space: 'O(1)',
    why: L('fast 每輪比 slow 多走一步，進環後最多 n 輪就追上。只用兩個指標。用 set 記住走過的節點也是 O(n) 時間，但要 O(n) 空間。', "Fast gains one step per round, so it catches slow within n rounds once both are in the cycle. Only two pointers are used. A visited set is also O(n) time but O(n) space."),
  },
  examples: [
    { head: [3, 2, 0, -4], pos: 1 },
    { head: [1, 2], pos: -1 },
    { head: [1, 2, 3, 4, 5, 6], pos: 2 },
  ],
  random() {
    const head = randList(3, 7);
    return { head, pos: Math.random() < 0.6 ? randInt(0, head.length - 1) : -1 };
  },
  validate(x) {
    if (!isObj(x) || !isIntArray(x.head, 1, 9) || typeof x.pos !== 'number' || !Number.isInteger(x.pos) || x.pos < -1 || x.pos >= x.head.length)
      return err('需要 {"head": [...], "pos": -1 或環的入口索引}，1–9 個節點', 'Expected {"head": [...], "pos": -1 or the cycle entry index}, 1–9 nodes');
    return null;
  },
  formatInput: (i) => `head = [${i.head.join(', ')}], pos = ${i.pos}`,

  init({ head, pos }) {
    const next = chain(head.length);
    if (pos >= 0) next[head.length - 1] = pos;
    return { vals: head, next, slow: 0, fast: 0, phase: 'slow', done: false, result: null, steps: 0 };
  },
  isDone: (st) => st.done,
  options: () => [
    { id: 'moveSlow', label: L('slow 走一步', 'slow: one step') },
    { id: 'moveFast', label: L('fast 走兩步', 'fast: two steps') },
    { id: 'cycle', label: L('相遇了：有環', 'They met: cycle') },
    { id: 'none', label: L('fast 到盡頭：沒有環', 'fast hit the end: no cycle') },
  ],
  correct(st) {
    if (met(st)) return ['cycle'];
    if (st.phase === 'fast') return ['moveFast'];
    if (st.fast === null || after(st.next, st.fast) === null) return ['none'];
    return ['moveSlow'];
  },
  apply(st, a) {
    const { slowTo, fastTo } = floydTargets(st.next, st);
    if (a === 'moveSlow') return { ...st, slow: slowTo, phase: 'fast' };
    if (a === 'moveFast') return { ...st, fast: fastTo, phase: 'slow', steps: st.steps + 1 };
    return { ...st, done: true, result: a === 'cycle' };
  },
  explain(st, a) {
    const { slowTo, fastTo } = floydTargets(st.next, st);
    if (a === 'moveSlow') return L(`🐢 slow 從 ${name(st, st.slow)} 走一步到 ${name(st, slowTo)}。`, `🐢 slow steps from ${name(st, st.slow)} to ${name(st, slowTo)}.`);
    if (a === 'moveFast') return L(`🐇 fast 從 ${name(st, st.fast)} 走兩步到 ${name(st, fastTo)}。`, `🐇 fast jumps two steps from ${name(st, st.fast)} to ${name(st, fastTo)}.`);
    if (a === 'cycle') return L(`slow 和 fast 停在同一個節點 ${name(st, st.slow)}：fast 繞了一圈追上來，有環！`, `slow and fast are both on ${name(st, st.slow)}: fast looped around and caught up. There is a cycle!`);
    return L('fast 走到盡頭（∅），代表這條串列有終點，沒有環。', 'fast reached the end (∅), so the list terminates: no cycle.');
  },
  whyWrong(st, a) {
    if (met(st)) return L('slow 和 fast 已經在同一個節點了！', 'slow and fast are on the same node!');
    if (st.phase === 'fast') return L('slow 走完了，換 fast 走兩步。', 'slow has moved; now fast takes two steps.');
    if (a === 'none') return L('fast 前面還有路，還不能下結論。', 'fast still has road ahead; no conclusion yet.');
    if (a === 'cycle') return L('還沒相遇。', "They haven't met yet.");
    if (st.fast === null || after(st.next, st.fast) === null) return L('fast（或 fast 的下一個）已經是 ∅ 了，走不下去。', 'fast (or the node after it) is ∅; it cannot continue.');
    return L('每一輪先走 slow，再走 fast。', 'Each round, slow moves first, then fast.');
  },
  hints: (st) => [
    L('slow 一次一步、fast 一次兩步；兩個停在同一格就有環，fast 碰到 ∅ 就沒有。', 'slow takes 1 step, fast takes 2; same node means a cycle, fast hitting ∅ means none.'),
    L(`slow 在 ${name(st, st.slow)}，fast 在 ${name(st, st.fast)}。`, `slow on ${name(st, st.slow)}, fast on ${name(st, st.fast)}.`),
  ],
  scene(st) {
    const { vals, next, slow, fast, done, result } = st;
    const marks: Record<number, CellMark> = {};
    if (done && result && slow !== null) marks[slow] = 'good';
    return [
      { kind: 'array', id: 'tok', label: L('拖動指標', 'drag a pointer'), values: ['🐢', '🐇'], dragPrefix: done ? undefined : 't', dragLabels: ['🐢', '🐇'], marks: done ? {} : { [st.phase === 'slow' ? 0 : 1]: 'focus' } },
      {
        kind: 'list',
        id: 'list',
        label: L('鏈結串列（把指標拖到它要去的節點）', 'linked list (drop a pointer on its destination)'),
        nodes: vals.map((v, i) => ({ id: i, value: v })),
        next,
        nullSlot: true,
        nullDropId: done ? undefined : 'null',
        pointers: [
          { name: '🐢', node: slow, color: 'a' },
          { name: '🐇', node: fast, color: 'b' },
        ],
        marks,
        dropPrefix: done ? undefined : 'n',
      },
      {
        kind: 'zones',
        id: 'zones',
        zones: [
          { id: 'cycle', label: L('🔁 相遇了：有環', '🔁 They met: cycle'), tone: 'bad' },
          { id: 'none', label: L('✓ fast 到盡頭：沒有環', '✓ fast hit the end: no cycle'), tone: 'good' },
        ],
      },
    ];
  },
  drag: {
    instructions: L('每一輪：先把 🐢 拖到它的下一個節點，再把 🐇 拖到「下下個」節點（走出去就拖到 ∅）。兩個停在同一個節點就點 🔁；fast 沒路可走就點 ✓。', 'Each round: drag 🐢 to its next node, then drag 🐇 two nodes ahead (onto ∅ if it runs off the end). If both land on the same node, tap 🔁; if fast cannot continue, tap ✓.'),
    tapZones: ['cycle', 'none'],
    moves(st) {
      const [a] = listCycle.correct(st);
      const { slowTo, fastTo } = floydTargets(st.next, st);
      if (a === 'moveSlow') return [{ action: a, from: 't:0', to: slowTo === null ? 'null' : `n:${slowTo}` }];
      if (a === 'moveFast') return [{ action: a, from: 't:1', to: fastTo === null ? 'null' : `n:${fastTo}` }];
      return [{ action: a, from: TAP, to: a }];
    },
    whyWrong(st, from, to) {
      if (from === TAP) return listCycle.whyWrong(st, to) ?? L('這一步不對。', 'Not quite.');
      const want = listCycle.correct(st)[0];
      if (want === 'cycle' || want === 'none') return listCycle.whyWrong(st, 'moveSlow') ?? L('這一步不對。', 'Not quite.');
      const isSlow = from === 't:0';
      if (isSlow && st.phase === 'fast') return L('slow 這一輪已經走過了，換 fast。', 'slow already moved this round; move fast.');
      if (!isSlow && st.phase === 'slow') return L('每一輪先走 slow。', 'slow moves first each round.');
      const { slowTo, fastTo } = floydTargets(st.next, st);
      return isSlow
        ? L(`slow 一次只走一步：從 ${name(st, st.slow)} 到 ${name(st, slowTo)}。`, `slow takes exactly one step: from ${name(st, st.slow)} to ${name(st, slowTo)}.`)
        : L(`fast 一次走兩步：從 ${name(st, st.fast)} 經過 ${name(st, after(st.next, st.fast))} 到 ${name(st, fastTo)}。`, `fast takes two steps: from ${name(st, st.fast)} via ${name(st, after(st.next, st.fast))} to ${name(st, fastTo)}.`);
    },
  },
  result: (st) => L(`回傳 ${st.result ? 'True' : 'False'}`, `Returned ${st.result ? 'True' : 'False'}`),
  code: `def hasCycle(self, head: Optional[ListNode]) -> bool:
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow == fast:
            return True
    return False`,
  lineOf: { init: 2, moveSlow: 4, moveFast: 5, cycle: 7, none: 8 },
  answer: (st) => st.result,
  verify: ({ pos }, ans) => ans === (pos >= 0),
};
