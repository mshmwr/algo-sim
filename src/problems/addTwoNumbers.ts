import { randInt } from '../core/engine';
import { L, type CellMark, type Layer, type Problem } from '../core/types';
import { err, isObj } from './helpers';
import { fmtList } from './listUtil';

type I = { l1: number[]; l2: number[] };
type S = { a: number[]; b: number[]; i: number; carry: number; out: number[] };

const digits = (x: unknown): x is number[] =>
  Array.isArray(x) && x.length >= 1 && x.length <= 6 && x.every((d) => Number.isInteger(d) && d >= 0 && d <= 9) && (x.length === 1 || x[x.length - 1] !== 0);
/** A random number as ones-first digits, with no leading zero. */
const randDigits = () => {
  const d = Array.from({ length: randInt(1, 4) }, () => randInt(0, 9));
  if (d.length > 1 && d[d.length - 1] === 0) d[d.length - 1] = randInt(1, 9);
  return d;
};
const sumAt = (st: S) => (st.a[st.i] ?? 0) + (st.b[st.i] ?? 0) + st.carry;
const finished = (st: S) => st.i >= st.a.length && st.i >= st.b.length && st.carry === 0;
const toNum = (d: number[]) => [...d].reverse().join('');

export const addTwoNumbers: Problem<I, S> = {
  id: 'add-two-numbers',
  number: 2,
  category: 'linked-list',
  difficulty: 'Medium',
  title: L('兩數相加', 'Add Two Numbers'),
  description: L('兩個非負整數以「個位數在前」的鏈結串列表示，把它們相加，結果也用同樣格式回傳。', 'Two non-negative integers are stored as linked lists with the ones digit first. Add them and return the sum in the same form.'),
  insight: L(
    '就像直式加法，只是從串列的頭（個位數）開始。每一位：兩個數字加上進位，個位數接到結果後面，十位數變成下一位的進位。兩條串列都走完、而且沒有進位時才結束。',
    "Just like column addition, starting from the heads (the ones digits). Each place: add both digits plus the carry, attach the ones digit of that sum, carry the tens digit. Stop when both lists are done and no carry is left.",
  ),
  complexity: {
    time: 'O(max(m, n))',
    space: 'O(1)',
    why: L('每一位只算一次；除了輸出串列，只用一個進位變數。先轉成整數再相加，數字很長時會溢位。', 'Each digit is processed once; besides the output, only a carry is kept. Converting to integers first overflows for long numbers.'),
  },
  examples: [
    { l1: [2, 4, 3], l2: [5, 6, 4] },
    { l1: [9, 9, 9], l2: [1] },
    { l1: [0], l2: [7, 3] },
  ],
  random: () => ({ l1: randDigits(), l2: randDigits() }),
  validate(x) {
    if (!isObj(x) || !digits(x.l1) || !digits(x.l2)) return err('需要 {"l1": [0–9...], "l2": [0–9...]}，各 1–6 位、最高位不能是 0', 'Expected {"l1": [0–9…], "l2": [0–9…]}, 1–6 digits each, no leading zero');
    return null;
  },
  formatInput: (i) => `l1 = [${i.l1.join(', ')}], l2 = [${i.l2.join(', ')}]`,

  init: ({ l1, l2 }) => ({ a: l1, b: l2, i: 0, carry: 0, out: [] }),
  isDone: finished,
  options: () => Array.from({ length: 10 }, (_, d) => ({ id: `d${d}`, label: L(`寫下 ${d}`, `Write ${d}`) })),
  correct: (st) => [`d${sumAt(st) % 10}`],
  apply(st) {
    const s = sumAt(st);
    return { ...st, out: [...st.out, s % 10], carry: Math.floor(s / 10), i: st.i + 1 };
  },
  explain(st) {
    const x = st.a[st.i] ?? 0;
    const y = st.b[st.i] ?? 0;
    const s = sumAt(st);
    return L(`第 ${st.i} 位：${x} + ${y} + 進位 ${st.carry} = ${s}，寫下 ${s % 10}，進位 ${Math.floor(s / 10)}。`, `Place ${st.i}: ${x} + ${y} + carry ${st.carry} = ${s}; write ${s % 10}, carry ${Math.floor(s / 10)}.`);
  },
  whyWrong(st, act) {
    const x = st.a[st.i] ?? 0;
    const y = st.b[st.i] ?? 0;
    const s = sumAt(st);
    const d = Number(act.slice(1));
    if (d === s) return L(`${s} 是兩位數，只寫個位數 ${s % 10}，十位數 ${Math.floor(s / 10)} 進位到下一位。`, `${s} has two digits: write only the ones digit ${s % 10} and carry ${Math.floor(s / 10)}.`);
    return L(`${x} + ${y} + 進位 ${st.carry} = ${s}，個位數是 ${s % 10}，不是 ${d}。`, `${x} + ${y} + carry ${st.carry} = ${s}; the ones digit is ${s % 10}, not ${d}.`);
  },
  hints: (st) => [
    L('這一位：兩個數字 + 進位，寫下個位數。（某一條用完了就當 0）', 'This place: both digits + carry; write the ones digit. (A finished list counts as 0.)'),
    L(`${st.a[st.i] ?? 0} + ${st.b[st.i] ?? 0} + ${st.carry} = ${sumAt(st)}`, `${st.a[st.i] ?? 0} + ${st.b[st.i] ?? 0} + ${st.carry} = ${sumAt(st)}`),
  ],
  scene(st): Layer[] {
    const { a, b, i, carry, out } = st;
    const done = finished(st);
    const lst = (id: string, label: [string, string], ds: number[], off: number, name: string) => ({
      kind: 'list' as const,
      id,
      label: L(label[0], label[1]),
      nodes: ds.map((v, k) => ({ id: off + k, value: v })),
      next: Object.fromEntries(ds.map((_, k) => [off + k, k + 1 < ds.length ? off + k + 1 : null])),
      nullSlot: true,
      pointers: done ? [] : [{ name, node: i < ds.length ? off + i : null, color: 'a' as const }],
      marks: ((): Record<number, CellMark> => {
        const m: Record<number, CellMark> = {};
        ds.forEach((_, k) => {
          if (k < i) m[off + k] = 'done';
          else if (k === i) m[off + k] = 'focus';
        });
        return m;
      })(),
    });
    return [
      lst('a', [`l1（個位在前，代表 ${toNum(a)}）`, `l1 (ones first, i.e. ${toNum(a)})`], a, 0, 'l1'),
      lst('b', [`l2（代表 ${toNum(b)}）`, `l2 (i.e. ${toNum(b)})`], b, 100, 'l2'),
      { kind: 'array', id: 'digits', label: L('數字方塊（拖對的那一個）', 'digit tiles (drag the right one)'), values: Array.from({ length: 10 }, (_, d) => d), dragPrefix: done ? undefined : 'd' },
      {
        kind: 'list',
        id: 'out',
        label: L('結果（拖到最後的 ∅）', 'result (drop on the ∅ at the end)'),
        nodes: out.map((v, k) => ({ id: 200 + k, value: v })),
        next: Object.fromEntries(out.map((_, k) => [200 + k, k + 1 < out.length ? 200 + k + 1 : null])),
        nullSlot: true,
        nullDropId: done ? undefined : 'tail',
        marks: done ? Object.fromEntries(out.map((_, k) => [200 + k, 'good' as const])) : {},
      },
      { kind: 'vars', id: 'v', vars: [{ name: 'carry', value: carry, highlight: carry > 0 }] },
    ];
  },
  drag: {
    instructions: L('從個位數開始：把「兩個數字 + 進位」的個位數，從數字方塊拖到結果最後的 ∅。最後如果還有進位，也要寫下來。', 'From the ones place: drag the ones digit of "both digits + carry" from the tiles onto the ∅ at the end of the result. If a carry remains at the end, write it too.'),
    moves: (st) => [{ action: `d${sumAt(st) % 10}`, from: `d:${sumAt(st) % 10}`, to: 'tail' }],
    whyWrong: (st, from) => addTwoNumbers.whyWrong(st, `d${from.split(':')[1]}`) ?? L('這一步不對。', 'Not quite.'),
  },
  result: (st) => L(`結果 ${fmtList(st.out)}（代表 ${toNum(st.out)}）`, `Result ${fmtList(st.out)} (i.e. ${toNum(st.out)})`),
  code: `def addTwoNumbers(self, l1, l2):
    dummy = tail = ListNode()
    carry = 0
    while l1 or l2 or carry:
        v1 = l1.val if l1 else 0
        v2 = l2.val if l2 else 0
        val = v1 + v2 + carry
        carry = val // 10
        tail.next = ListNode(val % 10)
        tail = tail.next
        l1 = l1.next if l1 else None
        l2 = l2.next if l2 else None
    return dummy.next`,
  lineOf: Object.fromEntries([['init', 2], ...Array.from({ length: 10 }, (_, d) => [`d${d}`, 9])]),
  answer: (st) => st.out,
  verify({ l1, l2 }, ans) {
    const s = (BigInt(toNum(l1)) + BigInt(toNum(l2))).toString();
    return JSON.stringify(ans) === JSON.stringify([...s].reverse().map(Number));
  },
};
