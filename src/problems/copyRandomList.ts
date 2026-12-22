import { randInt } from '../core/engine';
import { L, type CellMark, type Problem } from '../core/types';
import { err, isObj } from './helpers';
import { chain } from './listUtil';

type I = { nodes: [number, number | null][] };
/**
 * Pass 1 copies each node (old → new map). Pass 2 wires each copy: first next, then random.
 * Copy of node i has id 100 + i.
 */
type S = { vals: number[]; rnd: (number | null)[]; pass: 1 | 2; i: number; part: 'next' | 'random'; cNext: Record<number, number | null>; cRand: Record<number, number | null> };

const C = 100;

export const copyRandomList: Problem<I, S> = {
  id: 'copy-list-with-random-pointer',
  number: 138,
  category: 'linked-list',
  difficulty: 'Medium',
  title: L('複製帶隨機指標的鏈結串列', 'Copy List with Random Pointer'),
  description: L('每個節點除了 next，還有一個可能指向任何節點（或 null）的 random。做出一份完全獨立的深拷貝。', 'Each node has next plus a random pointer to any node (or null). Build a fully independent deep copy.'),
  insight: L(
    '難點是 random 可能指向「還沒複製」的節點。所以分兩遍：第一遍只複製節點，用雜湊表記住「舊節點 → 新節點」；第二遍再查表，把每個新節點的 next 和 random 接到對應的新節點。',
    "The catch is that random may point to a node not copied yet. So use two passes: first copy every node and record old → new in a hash map; then look up the map to wire each copy's next and random to the matching copies.",
  ),
  complexity: {
    time: 'O(n)',
    space: 'O(n)',
    why: L('兩遍各 O(n)，雜湊表存 n 組對應。把新節點交錯插在舊節點後面的寫法可以做到 O(1) 額外空間，但比較難懂。', 'Two O(n) passes; the map stores n pairs. Interleaving copies right after the originals reaches O(1) extra space, at the cost of clarity.'),
  },
  examples: [
    { nodes: [[7, null], [13, 0], [11, 4], [10, 2], [1, 0]] },
    { nodes: [[1, 1], [2, 1]] },
    { nodes: [[3, null], [3, 0], [3, null]] },
  ],
  random() {
    const n = randInt(2, 5);
    return { nodes: Array.from({ length: n }, () => [randInt(1, 9), Math.random() < 0.3 ? null : randInt(0, n - 1)] as [number, number | null]) };
  },
  validate(x) {
    if (!isObj(x) || !Array.isArray(x.nodes) || x.nodes.length < 1 || x.nodes.length > 7) return err('需要 {"nodes": [[值, random 索引或 null], ...]}，1–7 個', 'Expected {"nodes": [[val, randomIndex or null], ...]}, 1–7 nodes');
    const n = x.nodes.length;
    if (!x.nodes.every((p) => Array.isArray(p) && p.length === 2 && Number.isInteger(p[0]) && (p[1] === null || (Number.isInteger(p[1]) && p[1] >= 0 && p[1] < n))))
      return err('每個節點是 [整數, null 或 0..n-1]', 'Each node is [int, null or 0..n-1]');
    return null;
  },
  formatInput: (i) => `head = ${JSON.stringify(i.nodes)}`,

  init: ({ nodes }) => ({ vals: nodes.map(([v]) => v), rnd: nodes.map(([, r]) => r), pass: 1, i: 0, part: 'next', cNext: {}, cRand: {} }),
  isDone: (st) => st.pass === 2 && st.i >= st.vals.length,
  options: () => [
    { id: 'copy', label: L('複製這個節點', 'Copy this node') },
    { id: 'wireNext', label: L('接上 copy 的 next', "Wire the copy's next") },
    { id: 'wireRandom', label: L('接上 copy 的 random', "Wire the copy's random") },
  ],
  correct: (st) => [st.pass === 1 ? 'copy' : st.part === 'next' ? 'wireNext' : 'wireRandom'],
  apply(st, a) {
    const n = st.vals.length;
    if (a === 'copy') return st.i + 1 >= n ? { ...st, pass: 2, i: 0, part: 'next' } : { ...st, i: st.i + 1 };
    if (a === 'wireNext') return { ...st, cNext: { ...st.cNext, [C + st.i]: st.i + 1 < n ? C + st.i + 1 : null }, part: 'random' };
    const r = st.rnd[st.i];
    return { ...st, cRand: { ...st.cRand, [C + st.i]: r === null ? null : C + r }, part: 'next', i: st.i + 1 };
  },
  explain(st, a) {
    const v = st.vals[st.i];
    if (a === 'copy') return L(`第一遍：複製節點 ${v}，並在表裡記下「舊 ${v} → 新 ${v}′」。`, `Pass 1: copy node ${v} and record old ${v} → new ${v}′ in the map.`);
    if (a === 'wireNext') {
      const nx = st.i + 1 < st.vals.length ? st.vals[st.i + 1] : null;
      return L(`第二遍：舊 ${v} 的 next 是 ${nx ?? '∅'}，所以 ${v}′ 的 next 接到 ${nx === null ? '∅' : `${nx}′`}。`, `Pass 2: old ${v}'s next is ${nx ?? '∅'}, so ${v}′.next → ${nx === null ? '∅' : `${nx}′`}.`);
    }
    const r = st.rnd[st.i];
    return L(`舊 ${v} 的 random 指向 ${r === null ? '∅' : `第 ${r} 個（${st.vals[r]}）`}，查表得到新節點，${v}′ 的 random 接到 ${r === null ? '∅' : `${st.vals[r]}′`}。`, `Old ${v}'s random points to ${r === null ? '∅' : `node ${r} (${st.vals[r]})`}; look up its copy and set ${v}′.random → ${r === null ? '∅' : `${st.vals[r]}′`}.`);
  },
  whyWrong(st) {
    if (st.pass === 1) return L('第一遍只複製節點，先把所有節點都複製完，才知道每個 random 要接到哪個新節點。', "Pass 1 only copies nodes; finish copying all of them first so every random target exists.");
    return st.part === 'next' ? L('每個 copy 先接 next，再接 random。', "Wire each copy's next first, then its random.") : L('這個 copy 的 next 接好了，現在接 random。', "This copy's next is done; wire its random now.");
  },
  hints: (st) =>
    st.pass === 1
      ? [L('第一遍：一個一個複製節點。', 'Pass 1: copy the nodes one by one.'), L(`下一個是第 ${st.i} 個（${st.vals[st.i]}）。`, `Next is node ${st.i} (${st.vals[st.i]}).`)]
      : [
          L(`看舊節點的 ${st.part}，接到對應的新節點。`, `Look at the old node's ${st.part} and wire the matching copy.`),
          st.part === 'next' ? L(`舊 ${st.vals[st.i]} 的 next 是第 ${st.i + 1} 個。`, `Old ${st.vals[st.i]}'s next is node ${st.i + 1}.`) : L(`舊 ${st.vals[st.i]} 的 random 是 ${st.rnd[st.i] === null ? '∅' : `第 ${st.rnd[st.i]} 個`}。`, `Old ${st.vals[st.i]}'s random is ${st.rnd[st.i] === null ? '∅' : `node ${st.rnd[st.i]}`}.`),
        ],
  scene(st) {
    const { vals, rnd, pass, i, cNext, cRand } = st;
    const n = vals.length;
    const done = pass === 2 && i >= n;
    const oMarks: Record<number, CellMark> = {};
    if (!done) oMarks[i] = 'focus';
    const copies = pass === 1 ? vals.slice(0, i) : vals;
    const cMarks: Record<number, CellMark> = {};
    if (pass === 2 && !done) cMarks[C + i] = 'focus';
    if (done) copies.forEach((_, k) => (cMarks[C + k] = 'good'));
    return [
      {
        kind: 'list',
        id: 'orig',
        label: L('原本的串列（虛線是 random）', 'original list (dashed = random)'),
        nodes: vals.map((v, k) => ({ id: k, value: v })),
        next: chain(n),
        extra: Object.fromEntries(rnd.map((r, k) => [k, r])),
        nullSlot: true,
        marks: oMarks,
        dragPrefix: pass === 1 && !done ? 'o' : undefined,
        dragMask: Object.fromEntries(vals.map((_, k) => [k, k === i])),
      },
      {
        kind: 'list',
        id: 'copy',
        label: L(pass === 1 ? '複製出來的節點（拖原節點到「複製」）' : `複製品：把 ${vals[i] ?? ''}′ 拖到它的 ${st.part} 該指向的新節點`, pass === 1 ? 'copies (drag the original to "Copy")' : `copies: drag ${vals[i] ?? ''}′ onto the copy its ${st.part} should point to`),
        nodes: copies.map((v, k) => ({ id: C + k, value: `${v}′` })),
        next: cNext,
        extra: cRand,
        nullSlot: pass === 2,
        nullDropId: pass === 2 && !done ? 'null' : undefined,
        marks: cMarks,
        dragPrefix: pass === 2 && !done ? 'c' : undefined,
        dragMask: Object.fromEntries(copies.map((_, k) => [C + k, k === i])),
        dropPrefix: pass === 2 && !done ? 'c' : undefined,
      },
      { kind: 'set', id: 'map', label: L('雜湊表（舊 → 新）', 'hash map (old → new)'), items: copies.map((v, k) => `#${k}:${v}→${v}′`) },
      ...(pass === 1
        ? [{ kind: 'zones' as const, id: 'zones', zones: [{ id: 'copy', label: L('📋 複製這個節點', '📋 Copy this node'), tone: 'info' as const }] }]
        : done
          ? []
          : [{ kind: 'zones' as const, id: 'zones', zones: [{ id: 'self', label: L('↺ 指向自己', '↺ Points to itself'), tone: 'info' as const }] }]),
    ];
  },
  drag: {
    instructions: L('第一遍：把原本的節點依序拖到 📋 複製。第二遍：對每個新節點，先把它拖到 next 該指向的新節點（最後一個拖到 ∅），再拖到 random 該指向的新節點（指向自己就拖到 ↺）。', 'Pass 1: drag each original node to 📋 in order. Pass 2: for each copy, drag it onto the copy its next should point to (∅ for the last), then onto the copy its random should point to (↺ if it points to itself).'),
    moves(st) {
      const [a] = copyRandomList.correct(st);
      if (a === 'copy') return [{ action: a, from: `o:${st.i}`, to: 'copy' }];
      const target = a === 'wireNext' ? (st.i + 1 < st.vals.length ? st.i + 1 : null) : st.rnd[st.i];
      return [{ action: a, from: `c:${C + st.i}`, to: target === null ? 'null' : target === st.i ? 'self' : `c:${C + target}` }];
    },
    whyWrong(st, from, to) {
      if (st.pass === 1) return Number(from.split(':')[1]) !== st.i ? L('照順序一個一個複製。', 'Copy them in order.') : L('拖到 📋 複製。', 'Drag it to 📋.');
      const k = Number(from.split(':')[1]);
      if (k !== C + st.i) return L(`現在處理的是 ${st.vals[st.i]}′。`, `Wire ${st.vals[st.i]}′ now.`);
      const want = st.part === 'next' ? (st.i + 1 < st.vals.length ? st.i + 1 : null) : st.rnd[st.i];
      const got = to === 'null' ? null : to === 'self' ? st.i : Number(to.split(':')[1]) - C;
      if (want === st.i && to !== 'self') return L(`舊 ${st.vals[st.i]} 的 ${st.part} 指向自己，拖到 ↺。`, `Old ${st.vals[st.i]}'s ${st.part} points to itself: drop on ↺.`);
      const wantName = want === null ? '∅' : `${st.vals[want]}′（第 ${want} 個）`;
      const wantEn = want === null ? '∅' : `${st.vals[want]}′ (node ${want})`;
      return L(
        `${st.part === 'next' ? 'next' : 'random'} 要照著舊節點：舊 ${st.vals[st.i]} 的 ${st.part} 是 ${want === null ? '∅' : `第 ${want} 個`}，所以要接到 ${wantName}${got !== null && got !== want ? `，不是第 ${got} 個` : ''}。`,
        `Mirror the original: old ${st.vals[st.i]}'s ${st.part} is ${want === null ? '∅' : `node ${want}`}, so wire it to ${wantEn}${got !== null && got !== want ? `, not node ${got}` : ''}.`,
      );
    },
  },
  result: (st) => L(`深拷貝完成：${st.vals.map((v, k) => `[${v}′, random→${st.rnd[k] === null ? '∅' : st.vals[st.rnd[k]!] + '′'}]`).join(' ')}`, `Deep copy done: ${st.vals.map((v, k) => `[${v}′, random→${st.rnd[k] === null ? '∅' : st.vals[st.rnd[k]!] + '′'}]`).join(' ')}`),
  code: `def copyRandomList(self, head: 'Optional[Node]') -> 'Optional[Node]':
    oldToCopy = {None: None}
    cur = head
    while cur:                      # pass 1: copy nodes
        oldToCopy[cur] = Node(cur.val)
        cur = cur.next
    cur = head
    while cur:                      # pass 2: wire pointers
        copy = oldToCopy[cur]
        copy.next = oldToCopy[cur.next]
        copy.random = oldToCopy[cur.random]
        cur = cur.next
    return oldToCopy[head]`,
  lineOf: { init: 2, copy: 5, wireNext: 10, wireRandom: 11 },
  answer: (st) => st.vals.map((v, k) => [v, st.cRand[C + k] === null ? null : (st.cRand[C + k] as number) - C, st.cNext[C + k] === null ? null : (st.cNext[C + k] as number) - C]),
  verify({ nodes }, ans) {
    const exp = nodes.map(([v, r], k) => [v, r, k + 1 < nodes.length ? k + 1 : null]);
    return JSON.stringify(ans) === JSON.stringify(exp);
  },
};
