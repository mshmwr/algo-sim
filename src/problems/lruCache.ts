import { pick, randInt } from '../core/engine';
import { L, TAP, type CellMark, type L10n, type Problem } from '../core/types';
import { err, isObj } from './helpers';

type I = { capacity: number; ops: string[] };
/**
 * order = keys from most recent (front) to least recent (back); vals = key → value.
 * phase for put-overflow: after inserting, evict the back.
 */
type S = { cap: number; ops: string[]; i: number; order: number[]; vals: Record<number, number>; out: number[]; evict: boolean };

const parse = (op: string) => {
  const p = op.trim().split(/\s+/);
  return p[0] === 'put' ? { name: 'put' as const, key: Number(p[1]), val: Number(p[2]) } : { name: 'get' as const, key: Number(p[1]), val: 0 };
};

export const lruCache: Problem<I, S> = {
  id: 'lru-cache',
  number: 146,
  category: 'linked-list',
  difficulty: 'Medium',
  title: L('LRU 快取', 'LRU Cache'),
  description: L('設計一個容量有限的快取：get、put 都要 O(1)；滿了時，淘汰「最久沒被用到」的那個。', 'Design a fixed-capacity cache with O(1) get and put that evicts the least recently used key when full.'),
  insight: L(
    '雜湊表負責 O(1) 找到節點；雙向鏈結串列負責記錄使用順序：最前面是最近用過的，最後面是最久沒用的。每次 get 或 put 一個 key，就把它的節點移到最前面；容量超過時，把最後面那個刪掉。',
    'A hash map finds a node in O(1); a doubly linked list keeps usage order, most recent at the front and least recent at the back. Every get or put moves that key\'s node to the front; when over capacity, remove the back node.',
  ),
  complexity: {
    time: 'O(1)',
    space: 'O(capacity)',
    why: L('雜湊表找節點 O(1)，雙向串列搬移、刪除也是 O(1)（只改前後指標）。如果用陣列記順序，每次搬到最前面都要 O(n)。', 'The map finds the node in O(1), and moving or removing it in a doubly linked list is O(1) by rewiring neighbours. Tracking order in an array would make each move-to-front O(n).'),
  },
  examples: [
    { capacity: 2, ops: ['put 1 1', 'put 2 2', 'get 1', 'put 3 3', 'get 2', 'put 4 4', 'get 1', 'get 3', 'get 4'] },
    { capacity: 1, ops: ['put 2 1', 'get 2', 'put 3 2', 'get 2', 'get 3'] },
    { capacity: 3, ops: ['put 1 10', 'put 2 20', 'put 3 30', 'get 1', 'put 4 40', 'get 2', 'get 3'] },
  ],
  random() {
    const cap = randInt(2, 3);
    const ops: string[] = [];
    const n = randInt(6, 8);
    while (ops.length < n) ops.push(Math.random() < 0.55 ? `put ${randInt(1, 4)} ${randInt(1, 9)}` : `get ${pick([1, 2, 3, 4])}`);
    return { capacity: cap, ops };
  },
  validate(x) {
    if (!isObj(x) || typeof x.capacity !== 'number' || !Number.isInteger(x.capacity) || x.capacity < 1 || x.capacity > 4 || !Array.isArray(x.ops) || x.ops.length < 1 || x.ops.length > 12)
      return err('需要 {"capacity": 1–4, "ops": ["put k v", "get k", ...]}，1–12 個操作', 'Expected {"capacity": 1–4, "ops": ["put k v", "get k", ...]}, 1–12 ops');
    for (const op of x.ops) {
      const p = typeof op === 'string' ? op.trim().split(/\s+/) : [];
      const ok = (p[0] === 'put' && p.length === 3 && Number.isInteger(Number(p[1])) && Number.isInteger(Number(p[2]))) || (p[0] === 'get' && p.length === 2 && Number.isInteger(Number(p[1])));
      if (!ok) return err(`無法辨識的操作 "${op}"`, `Unknown op "${op}"`);
    }
    return null;
  },
  formatInput: (i) => `capacity = ${i.capacity}, ops = [${i.ops.map((o) => JSON.stringify(o)).join(', ')}]`,

  init: ({ capacity, ops }) => ({ cap: capacity, ops, i: 0, order: [], vals: {}, out: [], evict: false }),
  isDone: (st) => st.i >= st.ops.length && !st.evict,
  options: () => [
    { id: 'toFront', label: L('移到最前面', 'Move to the front') },
    { id: 'miss', label: L('不存在：回傳 -1', 'Missing: return -1') },
    { id: 'evict', label: L('淘汰最後面的', 'Evict the back') },
  ],
  correct(st) {
    if (st.evict) return ['evict'];
    const op = parse(st.ops[st.i]);
    if (op.name === 'get' && !(op.key in st.vals)) return ['miss'];
    return ['toFront'];
  },
  apply(st, a) {
    if (a === 'evict') {
      const last = st.order[st.order.length - 1];
      const vals = { ...st.vals };
      delete vals[last];
      return { ...st, order: st.order.slice(0, -1), vals, evict: false };
    }
    const op = parse(st.ops[st.i]);
    if (a === 'miss') return { ...st, out: [...st.out, -1], i: st.i + 1 };
    const order = [op.key, ...st.order.filter((k) => k !== op.key)];
    if (op.name === 'get') return { ...st, order, out: [...st.out, st.vals[op.key]], i: st.i + 1 };
    return { ...st, order, vals: { ...st.vals, [op.key]: op.val }, i: st.i + 1, evict: order.length > st.cap };
  },
  explain(st, a): L10n {
    if (a === 'evict') {
      const last = st.order[st.order.length - 1];
      return L(`超過容量 ${st.cap}，淘汰最後面（最久沒用）的 key ${last}，同時從雜湊表刪掉。`, `Over capacity ${st.cap}: evict the back (least recently used) key ${last} and delete it from the map.`);
    }
    const op = parse(st.ops[st.i]);
    if (a === 'miss') return L(`get(${op.key})：雜湊表裡沒有，回傳 -1。`, `get(${op.key}): not in the map, return -1.`);
    if (op.name === 'get') return L(`get(${op.key})：查表找到值 ${st.vals[op.key]}，剛剛用過，所以移到最前面。`, `get(${op.key}): found ${st.vals[op.key]} via the map; it was just used, so move it to the front.`);
    return op.key in st.vals
      ? L(`put(${op.key}, ${op.val})：key 已存在，更新值並移到最前面。`, `put(${op.key}, ${op.val}): the key exists; update it and move it to the front.`)
      : L(`put(${op.key}, ${op.val})：新的 key，放在最前面並記進雜湊表。`, `put(${op.key}, ${op.val}): a new key; insert it at the front and record it in the map.`);
  },
  whyWrong(st, a) {
    if (st.evict) return L(`現在有 ${st.order.length} 個，超過容量 ${st.cap}，要先淘汰最後面的。`, `There are ${st.order.length} keys, over capacity ${st.cap}; evict the back first.`);
    const op = parse(st.ops[st.i]);
    if (op.name === 'get' && !(op.key in st.vals)) return L(`key ${op.key} 不在快取裡。`, `Key ${op.key} isn't in the cache.`);
    if (a === 'miss') return L(`key ${op.key} 在快取裡。`, `Key ${op.key} is in the cache.`);
    if (a === 'evict') return L('還沒超過容量，不用淘汰。', "Not over capacity; nothing to evict.");
    return null;
  },
  hints(st) {
    if (st.evict) return [L('超過容量了：誰最久沒被用到？', 'Over capacity: which key was used least recently?'), L('在串列最後面。', 'It is at the back of the list.')];
    return [L('被 get 或 put 到的 key 都要移到最前面；get 不存在就回傳 -1。', 'Any key touched by get or put moves to the front; a missing get returns -1.'), L(`現在是 ${st.ops[st.i]}，快取裡有 {${st.order.join(', ')}}。`, `Now ${st.ops[st.i]}; the cache holds {${st.order.join(', ')}}.`)];
  },
  scene(st) {
    const { cap, ops, i, order, vals, out, evict } = st;
    const done = i >= ops.length && !evict;
    const opMarks: Record<number, CellMark> = {};
    ops.forEach((_, k) => k < i && (opMarks[k] = 'done'));
    if (!done && !evict) opMarks[i] = 'focus';
    const cur = !done && !evict ? parse(ops[i]) : null;
    const pending = cur && cur.name === 'put' && !(cur.key in vals);
    const lMarks: Record<number, CellMark> = {};
    if (evict) lMarks[order[order.length - 1]] = 'bad';
    return [
      {
        kind: 'array',
        id: 'ops',
        label: L('操作（put k v / get k）', 'ops (put k v / get k)'),
        values: ops.map((o) => {
          const p = parse(o);
          return p.name === 'put' ? `+${p.key}:${p.val}` : `?${p.key}`;
        }),
        marks: opMarks,
        pointers: done || evict ? [] : [{ name: '▶', index: i, color: 'a' }],
        dragPrefix: pending ? 'o' : undefined,
        dragMask: ops.map((_, k) => k === i),
      },
      {
        kind: 'list',
        id: 'lru',
        label: L(`使用順序（最前 = 最近用過；容量 ${cap}）`, `usage order (front = most recent; capacity ${cap})`),
        nodes: order.map((k) => ({ id: k, value: `${k}:${vals[k]}` })),
        next: Object.fromEntries(order.map((k, j) => [k, j + 1 < order.length ? order[j + 1] : null])),
        nullSlot: !order.length,
        marks: lMarks,
        dragPrefix: done ? undefined : 'k',
      },
      { kind: 'set', id: 'out', label: L('get 的輸出', 'get outputs'), items: out.map((v, k) => `${k + 1}: ${v}`) },
      {
        kind: 'zones',
        id: 'zones',
        zones: [
          { id: 'front', label: L('⬅ 放到最前面（最近用過）', '⬅ To the front (most recent)'), tone: 'info' },
          { id: 'trash', label: L('🗑️ 淘汰', '🗑️ Evict'), tone: 'trash' },
          { id: 'miss', label: L('✗ 沒有這個 key（-1）', "✗ Key not found (-1)"), tone: 'bad' },
        ],
      },
    ];
  },
  drag: {
    instructions: L('照順序執行：被 get 或 put 到的 key，把它的節點（新的 key 就拖操作方塊）拖到「放到最前面」。get 不存在就點 ✗。超過容量時，把最後面的節點拖進 🗑️。', 'Run the ops in order: drag the touched key\'s node (or, for a new key, the op tile) to "To the front". For a missing get, tap ✗. When over capacity, drag the back node into 🗑️.'),
    tapZones: ['miss'],
    moves(st) {
      const [a] = lruCache.correct(st);
      if (a === 'evict') return [{ action: a, from: `k:${st.order[st.order.length - 1]}`, to: 'trash' }];
      if (a === 'miss') return [{ action: a, from: TAP, to: 'miss' }];
      const op = parse(st.ops[st.i]);
      return [{ action: a, from: op.key in st.vals ? `k:${op.key}` : `o:${st.i}`, to: 'front' }];
    },
    whyWrong(st, from, to) {
      if (st.evict) return to === 'trash' ? L(`要淘汰的是最後面（最久沒用）的 key ${st.order[st.order.length - 1]}。`, `Evict the back (least recent) key ${st.order[st.order.length - 1]}.`) : (lruCache.whyWrong(st, 'toFront') ?? L('', ''));
      const op = parse(st.ops[st.i]);
      if (from === TAP) return lruCache.whyWrong(st, 'miss') ?? L('', '');
      if (to === 'trash') return lruCache.whyWrong(st, 'evict') ?? L('', '');
      if (to === 'miss') return lruCache.whyWrong(st, 'miss') ?? L('', '');
      if (op.name === 'get' && !(op.key in st.vals)) return lruCache.whyWrong(st, 'toFront') ?? L('', '');
      if (from.startsWith('k:') && Number(from.split(':')[1]) !== op.key) return L(`這次用到的是 key ${op.key}，不是 ${from.split(':')[1]}。`, `This op touches key ${op.key}, not ${from.split(':')[1]}.`);
      return L(`key ${op.key} ${op.key in st.vals ? '已經在快取裡，拖它的節點' : '是新的，拖操作方塊'}。`, `Key ${op.key} ${op.key in st.vals ? 'is already cached: drag its node' : 'is new: drag the op tile'}.`);
    },
  },
  result: (st) => L(`get 的輸出：[${st.out.join(', ')}]`, `get outputs: [${st.out.join(', ')}]`),
  code: `class LRUCache:
    def __init__(self, capacity: int):
        self.cap = capacity
        self.cache = OrderedDict()   # hash map + doubly linked list

    def get(self, key: int) -> int:
        if key not in self.cache:
            return -1
        self.cache.move_to_end(key, last=False)    # most recent at front
        return self.cache[key]

    def put(self, key: int, value: int) -> None:
        self.cache[key] = value
        self.cache.move_to_end(key, last=False)
        if len(self.cache) > self.cap:
            self.cache.popitem(last=True)          # evict the back`,
  lineOf: { init: 4, toFront: 9, miss: 8, evict: 16 },
  answer: (st) => st.out,
  verify({ capacity, ops }, ans) {
    const m = new Map<number, number>();
    const exp: number[] = [];
    for (const o of ops) {
      const p = parse(o);
      if (p.name === 'get') {
        if (!m.has(p.key)) exp.push(-1);
        else {
          const v = m.get(p.key)!;
          m.delete(p.key);
          m.set(p.key, v);
          exp.push(v);
        }
      } else {
        m.delete(p.key);
        m.set(p.key, p.val);
        if (m.size > capacity) m.delete(m.keys().next().value!);
      }
    }
    return JSON.stringify(ans) === JSON.stringify(exp);
  },
};
