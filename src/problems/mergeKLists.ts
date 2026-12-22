import { randInt } from '../core/engine';
import { L, type Layer, type Problem } from '../core/types';
import { err, isObj, isSorted } from './helpers';
import { fmtList, randSorted } from './listUtil';

type I = { lists: number[][] };
/** pos[k] = next unused index in list k; merged = [listIndex, position] pairs. */
type S = { lists: number[][]; pos: number[]; merged: [number, number][] };

const heads = (st: S) => st.lists.map((l, k) => (st.pos[k] < l.length ? l[st.pos[k]] : null));
const minHead = (st: S) => {
  const hs = heads(st).filter((v): v is number => v !== null);
  return hs.length ? Math.min(...hs) : null;
};
const nodeId = (k: number, p: number) => k * 100 + p;

export const mergeKLists: Problem<I, S> = {
  id: 'merge-k-sorted-lists',
  number: 23,
  category: 'linked-list',
  difficulty: 'Hard',
  title: L('合併 K 個有序鏈結串列', 'Merge k Sorted Lists'),
  description: L('把 k 條已排序的鏈結串列合併成一條排序好的串列。', 'Merge k sorted linked lists into one sorted list.'),
  insight: L(
    '下一個要接的一定是「所有串列的頭」裡最小的那個。用最小堆積（min-heap）放每條串列的頭，每次彈出最小的接上去，再把它的下一個節點放回堆積。',
    'The next node is always the smallest among all list heads. Keep the heads in a min-heap: pop the smallest, attach it, and push its successor.',
  ),
  complexity: {
    time: 'O(N log k)',
    space: 'O(k)',
    why: L('N 是節點總數。每個節點進出堆積一次，每次 O(log k)；堆積最多放 k 個頭。每次都掃一遍 k 個頭找最小是 O(N·k)；兩兩合併、像合併排序那樣分治也是 O(N log k)。', 'N is the total node count. Each node enters and leaves the heap once at O(log k); the heap holds at most k heads. Scanning all k heads every time is O(N·k); merging in pairs, divide-and-conquer style, is also O(N log k).'),
  },
  examples: [
    { lists: [[1, 4, 5], [1, 3, 4], [2, 6]] },
    { lists: [[2], [], [-1]] },
    { lists: [[1, 7], [3, 4, 9], [2, 8]] },
  ],
  random: () => ({ lists: Array.from({ length: randInt(2, 3) }, () => randSorted(1, 3)) }),
  validate(x) {
    if (!isObj(x) || !Array.isArray(x.lists) || x.lists.length < 1 || x.lists.length > 4 || !x.lists.every((l) => Array.isArray(l) && l.length <= 5 && l.every(Number.isInteger)))
      return err('需要 {"lists": [[...], ...]}，1–4 條、每條最多 5 個', 'Expected {"lists": [[...], ...]}, 1–4 lists of up to 5');
    if (!(x.lists as number[][]).every(isSorted)) return err('每條串列都必須已排序', 'Every list must be sorted');
    return null;
  },
  formatInput: (i) => `lists = ${JSON.stringify(i.lists)}`,

  init: ({ lists }) => ({ lists, pos: lists.map(() => 0), merged: [] }),
  isDone: (st) => minHead(st) === null,
  options: (st) => st.lists.map((_, k) => ({ id: `take${k}`, label: L(`接上第 ${k + 1} 條的頭`, `Attach list ${k + 1}'s head`) })),
  correct(st) {
    const m = minHead(st);
    return heads(st).flatMap((v, k) => (v === m ? [`take${k}`] : []));
  },
  apply(st, act) {
    const k = Number(act.slice(4));
    const pos = [...st.pos];
    const p = pos[k]++;
    return { ...st, pos, merged: [...st.merged, [k, p]] };
  },
  explain(st, act) {
    const k = Number(act.slice(4));
    const hs = heads(st).filter((v): v is number => v !== null);
    return L(`目前的頭是 {${hs.join(', ')}}，最小的是 ${st.lists[k][st.pos[k]]}（第 ${k + 1} 條），接上去；它的下一個變成第 ${k + 1} 條的新頭。`, `Current heads {${hs.join(', ')}}: the smallest is ${st.lists[k][st.pos[k]]} (list ${k + 1}). Attach it; its successor becomes list ${k + 1}'s new head.`);
  },
  whyWrong(st, act) {
    const k = Number(act.slice(4));
    const v = heads(st)[k];
    if (v === null) return L(`第 ${k + 1} 條已經空了。`, `List ${k + 1} is empty.`);
    return L(`${v} 不是最小的頭；最小的是 ${minHead(st)}。`, `${v} isn't the smallest head; the smallest is ${minHead(st)}.`);
  },
  hints: (st) => [L('看所有串列的頭，哪一個最小？', 'Among all list heads, which is smallest?'), L(`頭：${heads(st).map((v) => (v === null ? '∅' : v)).join(', ')}`, `heads: ${heads(st).map((v) => (v === null ? '∅' : v)).join(', ')}`)],
  scene(st): Layer[] {
    const { lists, pos, merged } = st;
    const done = minHead(st) === null;
    const layers: Layer[] = lists.map((l, k) => {
      const ids = l.slice(pos[k]).map((_, j) => nodeId(k, pos[k] + j));
      return {
        kind: 'list',
        id: `l${k}`,
        label: L(`第 ${k + 1} 條（剩下的）`, `list ${k + 1} (remaining)`),
        nodes: ids.map((id) => ({ id, value: l[id % 100] })),
        next: Object.fromEntries(ids.map((id, j) => [id, j + 1 < ids.length ? ids[j + 1] : null])),
        nullSlot: !ids.length,
        marks: ids.length ? { [ids[0]]: 'focus' } : {},
        dragPrefix: done ? undefined : 'n',
        dragMask: Object.fromEntries(ids.map((id, j) => [id, j === 0])),
      };
    });
    const mids = merged.map(([k, p]) => 1000 + nodeId(k, p));
    layers.push({
      kind: 'list',
      id: 'm',
      label: L('合併結果（拖到最後的 ∅）', 'merged (drop on the ∅ at the end)'),
      nodes: merged.map(([k, p], j) => ({ id: mids[j], value: lists[k][p] })),
      next: Object.fromEntries(mids.map((id, j) => [id, j + 1 < mids.length ? mids[j + 1] : null])),
      nullSlot: true,
      nullDropId: done ? undefined : 'tail',
      marks: done ? Object.fromEntries(mids.map((id) => [id, 'good' as const])) : {},
    });
    return layers;
  },
  drag: {
    instructions: L('每次從所有串列的頭裡挑最小的，拖到合併結果最後的 ∅。', "Each time, pick the smallest of all the list heads and drag it onto the ∅ at the end of the merged list."),
    moves: (st) => mergeKLists.correct(st).map((a) => {
      const k = Number(a.slice(4));
      return { action: a, from: `n:${nodeId(k, st.pos[k])}`, to: 'tail' };
    }),
    whyWrong: (st, from) => mergeKLists.whyWrong(st, `take${Math.floor(Number(from.split(':')[1]) / 100)}`) ?? L('這一步不對。', 'Not quite.'),
  },
  result: (st) => L(`合併結果：${fmtList(st.merged.map(([k, p]) => st.lists[k][p]))}`, `Merged: ${fmtList(st.merged.map(([k, p]) => st.lists[k][p]))}`),
  code: `def mergeKLists(self, lists: List[Optional[ListNode]]) -> Optional[ListNode]:
    heap = [(node.val, i, node) for i, node in enumerate(lists) if node]
    heapq.heapify(heap)
    dummy = tail = ListNode()
    while heap:
        val, i, node = heapq.heappop(heap)   # smallest head
        tail.next = node
        tail = node
        if node.next:
            heapq.heappush(heap, (node.next.val, i, node.next))
    return dummy.next`,
  lineOf: { init: 2, ...Object.fromEntries(Array.from({ length: 4 }, (_, k) => [`take${k}`, 7])) },
  answer: (st) => st.merged.map(([k, p]) => st.lists[k][p]),
  verify: ({ lists }, ans) => JSON.stringify(ans) === JSON.stringify(lists.flat().sort((a, b) => a - b)),
};
