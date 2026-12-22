import { L, type Layer, type Problem } from '../core/types';
import { err, isIntArray, isObj, isSorted } from './helpers';
import { fmtList, randSorted } from './listUtil';

type I = { list1: number[]; list2: number[] };
/** Node ids: list1 = 0..a-1, list2 = a..a+b-1. i / j = next unused index in each list. */
type S = { a: number[]; b: number[]; i: number; j: number; merged: number[] };

const val = (st: S, id: number) => (id < st.a.length ? st.a[id] : st.b[id - st.a.length]);

export const mergeTwoLists: Problem<I, S> = {
  id: 'merge-two-sorted-lists',
  number: 21,
  category: 'linked-list',
  difficulty: 'Easy',
  title: L('合併兩個有序鏈結串列', 'Merge Two Sorted Lists'),
  description: L('把兩個已排序的鏈結串列接成一個排序好的串列。', 'Splice two sorted linked lists into one sorted list.'),
  insight: L(
    '用一個 dummy 頭節點和 tail 指標。每次比較兩條串列的頭，把比較小的接到 tail 後面。其中一條用完時，另一條剩下的部分已經排好序，整段直接接上去。',
    'Use a dummy head and a tail pointer. Compare the two heads and attach the smaller one after tail. When one list runs out, the rest of the other is already sorted, so attach it whole.',
  ),
  complexity: {
    time: 'O(n + m)',
    space: 'O(1)',
    why: L('每個節點只被接一次，只是改指標，不建新節點。把值全部倒出來排序再重建是 O((n+m) log(n+m))。', 'Each node is attached once by rewiring pointers; no new nodes. Dumping all values, sorting and rebuilding is O((n+m) log(n+m)).'),
  },
  examples: [
    { list1: [1, 2, 4], list2: [1, 3, 4] },
    { list1: [], list2: [0] },
    { list1: [2, 5, 7], list2: [1, 3] },
  ],
  random: () => ({ list1: randSorted(1, 4), list2: randSorted(1, 4) }),
  validate(x) {
    if (!isObj(x) || !isIntArray(x.list1, 0, 8) || !isIntArray(x.list2, 0, 8)) return err('需要 {"list1": [...], "list2": [...]}，各最多 8 個', 'Expected {"list1": [...], "list2": [...]}, up to 8 each');
    if (!isSorted(x.list1) || !isSorted(x.list2)) return err('兩個串列都必須已排序', 'Both lists must be sorted');
    return null;
  },
  formatInput: (i) => `list1 = [${i.list1.join(', ')}], list2 = [${i.list2.join(', ')}]`,

  init: ({ list1, list2 }) => ({ a: list1, b: list2, i: 0, j: 0, merged: [] }),
  isDone: (st) => st.i >= st.a.length && st.j >= st.b.length,
  options: () => [
    { id: 'take1', label: L('接上 list1 的頭', "Attach list1's head") },
    { id: 'take2', label: L('接上 list2 的頭', "Attach list2's head") },
    { id: 'rest1', label: L('list1 剩下的整段接上', 'Attach the rest of list1') },
    { id: 'rest2', label: L('list2 剩下的整段接上', 'Attach the rest of list2') },
  ],
  correct(st) {
    const has1 = st.i < st.a.length;
    const has2 = st.j < st.b.length;
    if (!has2) return ['rest1'];
    if (!has1) return ['rest2'];
    const x = st.a[st.i];
    const y = st.b[st.j];
    return x < y ? ['take1'] : x > y ? ['take2'] : ['take2', 'take1'];
  },
  apply(st, act) {
    const off = st.a.length;
    if (act === 'take1') return { ...st, merged: [...st.merged, st.i], i: st.i + 1 };
    if (act === 'take2') return { ...st, merged: [...st.merged, off + st.j], j: st.j + 1 };
    if (act === 'rest1') return { ...st, merged: [...st.merged, ...st.a.slice(st.i).map((_, k) => st.i + k)], i: st.a.length };
    return { ...st, merged: [...st.merged, ...st.b.slice(st.j).map((_, k) => off + st.j + k)], j: st.b.length };
  },
  explain(st, act) {
    const x = st.a[st.i];
    const y = st.b[st.j];
    if (act === 'take1' || act === 'take2') {
      const [w, o] = act === 'take1' ? [x, y] : [y, x];
      return w === o ? L(`兩個頭一樣大（${w}），接哪一個都可以。`, `Both heads are ${w}; either works.`) : L(`${w} < ${o}，把 ${w} 接到 tail 後面。`, `${w} < ${o}: attach ${w} after tail.`);
    }
    const rest = act === 'rest1' ? st.a.slice(st.i) : st.b.slice(st.j);
    return L(`另一條用完了，剩下的 ${fmtList(rest)} 本來就排好序，整段接上。`, `The other list is empty; the rest ${fmtList(rest)} is already sorted, so attach it whole.`);
  },
  whyWrong(st, act) {
    const has1 = st.i < st.a.length;
    const has2 = st.j < st.b.length;
    if (!has1 || !has2) return L('其中一條已經用完了，把另一條剩下的整段接上。', 'One list is empty; attach the rest of the other.');
    const x = st.a[st.i];
    const y = st.b[st.j];
    if (act === 'take1') return L(`${x} 比 ${y} 大，先接比較小的 ${y}。`, `${x} is bigger than ${y}; attach the smaller ${y} first.`);
    if (act === 'take2') return L(`${y} 比 ${x} 大，先接比較小的 ${x}。`, `${y} is bigger than ${x}; attach the smaller ${x} first.`);
    return L('兩條都還有節點，要一個一個比。', 'Both lists still have nodes; compare them one at a time.');
  },
  hints: (st) => [
    L('比較兩條串列目前的頭，哪個比較小？', 'Which of the two current heads is smaller?'),
    L(`list1 的頭 ${st.i < st.a.length ? st.a[st.i] : '∅'}，list2 的頭 ${st.j < st.b.length ? st.b[st.j] : '∅'}。`, `list1 head ${st.i < st.a.length ? st.a[st.i] : '∅'}, list2 head ${st.j < st.b.length ? st.b[st.j] : '∅'}.`),
  ],
  scene(st): Layer[] {
    const { a, b, i, j, merged } = st;
    const off = a.length;
    const done = i >= a.length && j >= b.length;
    const mk = (ids: number[]) => {
      const next: Record<number, number | null> = {};
      ids.forEach((id, k) => (next[id] = k + 1 < ids.length ? ids[k + 1] : null));
      return next;
    };
    const ids1 = a.slice(i).map((_, k) => i + k);
    const ids2 = b.slice(j).map((_, k) => off + j + k);
    return [
      { kind: 'list', id: 'l1', label: L('list1（剩下的）', 'list1 (remaining)'), nodes: ids1.map((id) => ({ id, value: val(st, id) })), next: mk(ids1), nullSlot: !ids1.length, pointers: ids1.length ? [{ name: 'list1', node: ids1[0], color: 'a' }] : [], marks: ids1.length ? { [ids1[0]]: 'focus' } : {}, dragPrefix: done ? undefined : 'n', dragMask: Object.fromEntries(ids1.map((id, k) => [id, k === 0])) },
      { kind: 'list', id: 'l2', label: L('list2（剩下的）', 'list2 (remaining)'), nodes: ids2.map((id) => ({ id, value: val(st, id) })), next: mk(ids2), nullSlot: !ids2.length, pointers: ids2.length ? [{ name: 'list2', node: ids2[0], color: 'b' }] : [], marks: ids2.length ? { [ids2[0]]: 'focus' } : {}, dragPrefix: done ? undefined : 'n', dragMask: Object.fromEntries(ids2.map((id, k) => [id, k === 0])) },
      {
        kind: 'list',
        id: 'm',
        label: L('合併結果（拖到最後的 ∅ = 接在 tail 後面）', 'merged (drop on the ∅ at the end = attach after tail)'),
        nodes: merged.map((id) => ({ id, value: val(st, id) })),
        next: mk(merged),
        nullSlot: true,
        nullDropId: done ? undefined : 'tail',
        pointers: merged.length ? [{ name: 'tail', node: merged[merged.length - 1], color: 'c' }] : [],
        marks: done ? Object.fromEntries(merged.map((id) => [id, 'good' as const])) : {},
      },
    ];
  },
  drag: {
    instructions: L('比較 list1 和 list2 的頭，把比較小的那個頭拖到合併結果最後的 ∅（接在 tail 後面）。一條用完時，把另一條的頭拖過去，整段一起接上。', 'Compare the two heads and drag the smaller one onto the ∅ at the end of the merged list. When one list is empty, drag the other\'s head over to attach the whole rest.'),
    moves(st) {
      const off = st.a.length;
      return mergeTwoLists.correct(st).map((a) => ({ action: a, from: `n:${a === 'take1' || a === 'rest1' ? st.i : off + st.j}`, to: 'tail' }));
    },
    whyWrong(st, from) {
      const id = Number(from.split(':')[1]);
      const fromList1 = id < st.a.length;
      const has1 = st.i < st.a.length;
      const has2 = st.j < st.b.length;
      const act = fromList1 ? (has2 ? 'take1' : 'rest1') : has1 ? 'take2' : 'rest2';
      return mergeTwoLists.whyWrong(st, act) ?? L('這一步不對。', 'Not quite.');
    },
  },
  result: (st) => L(`合併結果：${fmtList(st.merged.map((id) => val(st, id)))}`, `Merged: ${fmtList(st.merged.map((id) => val(st, id)))}`),
  code: `def mergeTwoLists(self, list1, list2):
    dummy = tail = ListNode()
    while list1 and list2:
        if list1.val < list2.val:
            tail.next = list1
            list1 = list1.next
        else:
            tail.next = list2
            list2 = list2.next
        tail = tail.next
    tail.next = list1 or list2
    return dummy.next`,
  lineOf: { init: 2, take1: 5, take2: 8, rest1: 11, rest2: 11 },
  answer: (st) => st.merged.map((id) => val(st, id)),
  verify: ({ list1, list2 }, ans) => JSON.stringify(ans) === JSON.stringify([...list1, ...list2].sort((x, y) => x - y)),
};
