import { L, TAP, type CellMark, type Layer, type Problem } from '../core/types';
import { err, isIntArray, isObj } from './helpers';
import { chain, fmtList, randList, walk, type NextMap } from './listUtil';

type I = { head: number[] };
/**
 * stage split → reverse the second half (prev / curr flips) → weave the two halves (take first, then second, …).
 * m = length of the first half.
 */
type S = { vals: number[]; m: number; stage: 'split' | 'reverse' | 'weave' | 'done'; next: NextMap; prev: number | null; curr: number | null; a: number[]; b: number[]; out: number[] };

const mk = (ids: number[]) => {
  const next: NextMap = {};
  ids.forEach((id, k) => (next[id] = k + 1 < ids.length ? ids[k + 1] : null));
  return next;
};
const nm = (st: S, id: number | null) => (id === null ? '∅' : String(st.vals[id]));

export const reorderList: Problem<I, S> = {
  id: 'reorder-list',
  number: 143,
  category: 'linked-list',
  difficulty: 'Medium',
  title: L('重排鏈結串列', 'Reorder List'),
  description: L('把 L0 → L1 → … → Ln 重排成 L0 → Ln → L1 → Ln-1 → …（只能改指標，不能改值）。', 'Reorder L0 → L1 → … → Ln into L0 → Ln → L1 → Ln-1 → … by relinking nodes, not changing values.'),
  insight: L(
    '分三步：① 用快慢指標找到中間，切成前後兩半；② 把後半段原地反轉；③ 前半、後半輪流各拿一個交錯接起來。',
    'Three steps: ① find the middle with fast/slow pointers and cut into two halves; ② reverse the second half in place; ③ weave them, alternating one node from each.',
  ),
  complexity: {
    time: 'O(n)',
    space: 'O(1)',
    why: L('找中點、反轉、交錯各走一遍，都只改指標。把節點放進陣列再用索引重接很直覺，但要 O(n) 空間。', 'Finding the middle, reversing and weaving are one pass each, only rewiring pointers. Copying nodes into an array and relinking by index is simpler but costs O(n) space.'),
  },
  examples: [{ head: [1, 2, 3, 4] }, { head: [1, 2, 3, 4, 5] }, { head: [10, 20, 30, 40, 50, 60] }],
  random: () => ({ head: randList(3, 7) }),
  validate(x) {
    if (!isObj(x) || !isIntArray(x.head, 1, 9)) return err('需要 {"head": [...]}，1–9 個', 'Expected {"head": [...]}, 1–9 nodes');
    return null;
  },
  formatInput: (i) => `head = [${i.head.join(', ')}]`,

  init: ({ head }) => {
    const m = Math.ceil(head.length / 2);
    return { vals: head, m, stage: 'split', next: chain(head.length), prev: null, curr: m < head.length ? m : null, a: [], b: [], out: [] };
  },
  isDone: (st) => st.stage === 'done',
  options: () => [
    { id: 'split', label: L('從中間切開', 'Cut at the middle') },
    { id: 'flip', label: L('後半：curr 指向 prev', 'Second half: curr → prev') },
    { id: 'takeA', label: L('接上前半的頭', "Attach the first half's head") },
    { id: 'takeB', label: L('接上後半的頭', "Attach the second half's head") },
  ],
  correct(st) {
    if (st.stage === 'split') return ['split'];
    if (st.stage === 'reverse') return ['flip'];
    if (st.out.length % 2 === 0 ? st.a.length > 0 : st.b.length === 0) return ['takeA'];
    return ['takeB'];
  },
  apply(st, act) {
    if (act === 'split') {
      const next = { ...st.next, [st.m - 1]: null };
      return st.curr === null ? { ...st, next, stage: 'weave', a: walk(next, 0), b: [] } : { ...st, next, stage: 'reverse' };
    }
    if (act === 'flip') {
      const c = st.curr!;
      const nxt = st.next[c];
      const next = { ...st.next, [c]: st.prev };
      if (nxt === null) return { ...st, next, prev: c, curr: null, stage: 'weave', a: walk(next, 0), b: walk(next, c) };
      return { ...st, next, prev: c, curr: nxt };
    }
    const fromA = act === 'takeA';
    const a = fromA ? st.a.slice(1) : st.a;
    const b = fromA ? st.b : st.b.slice(1);
    const out = [...st.out, fromA ? st.a[0] : st.b[0]];
    return { ...st, a, b, out, stage: a.length || b.length ? 'weave' : 'done' };
  },
  explain(st, act) {
    if (act === 'split') return L(`快慢指標找到中間：前半 ${fmtList(st.vals.slice(0, st.m))}，後半 ${fmtList(st.vals.slice(st.m))}。把前半最後一個的 next 設成 ∅，切開。`, `Fast/slow pointers find the middle: first half ${fmtList(st.vals.slice(0, st.m))}, second half ${fmtList(st.vals.slice(st.m))}. Set the first half's last next to ∅ to cut.`);
    if (act === 'flip') return L(`反轉後半段：${nm(st, st.curr)} 的箭頭轉向 ${nm(st, st.prev)}。`, `Reverse the second half: point ${nm(st, st.curr)} at ${nm(st, st.prev)}.`);
    const v = act === 'takeA' ? st.a[0] : st.b[0];
    return act === 'takeA' ? L(`輪到前半：接上 ${st.vals[v]}。`, `First half's turn: attach ${st.vals[v]}.`) : L(`輪到後半（已反轉）：接上 ${st.vals[v]}。`, `Second half's turn (reversed): attach ${st.vals[v]}.`);
  },
  whyWrong(st, act) {
    if (st.stage === 'split') return L('第一步：先從中間切開。', 'Step one: cut at the middle.');
    if (st.stage === 'reverse') return L('第二步：先把後半段反轉完。', 'Step two: finish reversing the second half.');
    return act === 'takeA' ? L('剛接過前半，這次輪到後半。', 'The first half just went; now the second half.') : L('剛接過後半，這次輪到前半。', 'The second half just went; now the first half.');
  },
  hints: (st) =>
    st.stage === 'reverse'
      ? [L('和「反轉鏈結串列」一樣：curr 的箭頭轉向 prev。', 'Same as Reverse Linked List: point curr at prev.'), L(`curr = ${nm(st, st.curr)}，prev = ${nm(st, st.prev)}。`, `curr = ${nm(st, st.curr)}, prev = ${nm(st, st.prev)}.`)]
      : st.stage === 'weave'
        ? [L('前半、後半輪流，一次拿一個。', 'Alternate: one from the first half, one from the second.'), L(`已經接了 ${st.out.length} 個。`, `${st.out.length} attached so far.`)]
        : [L('先找中間把串列切成兩半。', 'Find the middle and cut the list in two.'), L(`前半有 ${st.m} 個。`, `The first half has ${st.m} nodes.`)],
  scene(st): Layer[] {
    const { vals, stage, next, prev, curr, a, b, out, m } = st;
    const nodes = (ids: number[]) => ids.map((id) => ({ id, value: vals[id] }));
    if (stage === 'split' || stage === 'reverse') {
      const marks: Record<number, CellMark> = {};
      if (stage === 'split') marks[m - 1] = 'focus';
      if (curr !== null && stage === 'reverse') marks[curr] = 'focus';
      return [
        {
          kind: 'list',
          id: 'list',
          label: L(stage === 'split' ? '① 找中間、切開' : '② 反轉後半段（拖 curr 到它要指向的地方）', stage === 'split' ? '① find the middle and cut' : '② reverse the second half (drag curr to its new target)'),
          nodes: nodes(vals.map((_, i) => i)),
          next,
          nullSlot: true,
          nullDropId: stage === 'reverse' ? 'null' : undefined,
          pointers: stage === 'reverse' ? [{ name: 'prev', node: prev, color: 'a' }, { name: 'curr', node: curr, color: 'b' }] : [{ name: 'mid', node: m - 1, color: 'c' }],
          marks,
          dragPrefix: stage === 'reverse' ? 'n' : undefined,
          dragMask: Object.fromEntries(vals.map((_, i) => [i, i >= m])),
          dropPrefix: stage === 'reverse' ? 'n' : undefined,
          dropMask: Object.fromEntries(vals.map((_, i) => [i, i >= m])),
        },
        { kind: 'zones', id: 'zones', zones: [{ id: 'split', label: L('✂ 從中間切開', '✂ Cut at the middle'), tone: 'info' }] },
      ];
    }
    const done = stage === 'done';
    return [
      { kind: 'list', id: 'a', label: L('前半', 'first half'), nodes: nodes(a), next: mk(a), nullSlot: !a.length, marks: a.length ? { [a[0]]: 'focus' } : {}, dragPrefix: done ? undefined : 'n', dragMask: Object.fromEntries(a.map((id, k) => [id, k === 0])) },
      { kind: 'list', id: 'b', label: L('後半（已反轉）', 'second half (reversed)'), nodes: nodes(b), next: mk(b), nullSlot: !b.length, marks: b.length ? { [b[0]]: 'focus' } : {}, dragPrefix: done ? undefined : 'n', dragMask: Object.fromEntries(b.map((id, k) => [id, k === 0])) },
      { kind: 'list', id: 'out', label: L('③ 交錯接起來（拖到最後的 ∅）', '③ weave (drop on the ∅ at the end)'), nodes: nodes(out), next: mk(out), nullSlot: true, nullDropId: done ? undefined : 'tail', marks: done ? Object.fromEntries(out.map((id) => [id, 'good' as const])) : {} },
    ];
  },
  drag: {
    instructions: L('① 點 ✂ 從中間切開。② 反轉後半段：把 curr 拖到 prev（沒有 prev 時是 ∅）。③ 前半、後半輪流把頭拖到結果最後的 ∅。', '① Tap ✂ to cut at the middle. ② Reverse the second half: drag curr onto prev (∅ if none). ③ Alternate dragging the head of each half onto the ∅ at the end of the result.'),
    tapZones: ['split'],
    moves(st) {
      const [act] = reorderList.correct(st);
      if (act === 'split') return [{ action: act, from: TAP, to: 'split' }];
      if (act === 'flip') return [{ action: act, from: `n:${st.curr}`, to: st.prev === null ? 'null' : `n:${st.prev}` }];
      return [{ action: act, from: `n:${act === 'takeA' ? st.a[0] : st.b[0]}`, to: 'tail' }];
    },
    whyWrong(st, from, to) {
      if (st.stage === 'split') return reorderList.whyWrong(st, 'flip') ?? L('', '');
      if (st.stage === 'reverse') {
        if (to === 'split') return L('已經切開了。', 'Already cut.');
        const k = Number(from.split(':')[1]);
        if (k !== st.curr) return L(`現在要轉的是 curr（${nm(st, st.curr)}）。`, `Turn curr (${nm(st, st.curr)}) now.`);
        return L(`curr 要指向 prev（${nm(st, st.prev)}）。`, `curr should point at prev (${nm(st, st.prev)}).`);
      }
      const id = Number(from.split(':')[1]);
      return reorderList.whyWrong(st, st.a.includes(id) ? 'takeA' : 'takeB') ?? L('', '');
    },
  },
  result: (st) => L(`結果：${fmtList(st.out.map((id) => st.vals[id]))}`, `Result: ${fmtList(st.out.map((id) => st.vals[id]))}`),
  code: `def reorderList(self, head: Optional[ListNode]) -> None:
    slow, fast = head, head.next          # find the middle
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
    second = slow.next
    prev = slow.next = None               # cut
    while second:                         # reverse second half
        nxt = second.next
        second.next = prev
        prev, second = second, nxt
    first, second = head, prev            # weave
    while second:
        n1, n2 = first.next, second.next
        first.next = second
        second.next = n1
        first, second = n1, n2`,
  lineOf: { init: 2, split: 6, flip: 9, takeA: 15, takeB: 14 },
  answer: (st) => st.out.map((id) => st.vals[id]),
  verify({ head }, ans) {
    const exp: number[] = [];
    let i = 0;
    let j = head.length - 1;
    while (i <= j) {
      exp.push(head[i++]);
      if (i <= j) exp.push(head[j--]);
    }
    return JSON.stringify(ans) === JSON.stringify(exp);
  },
};
