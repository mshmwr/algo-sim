import { randInt } from '../core/engine';
import { L, TAP, type CellMark, type DragMove, type Layer, type Problem } from '../core/types';
import { makeDp, showVal, type Term } from './dpTable';
import { err, isIntArray, isObj } from './helpers';
import { makeScan } from './scanZones';

const bin = (v: number, w: number) => v.toString(2).padStart(w, '0');
const bitsOf = (v: number, w: number) => [...bin(v, w)].map(Number);
const idx = (id: string) => Number(id.split(':')[1]);

// ---------------------------------------------------------------- 136 Single Number

type SnI = { nums: number[] };
type SnS = { a: number[]; i: number; acc: number };
const seenBefore = (st: SnS) => st.a.slice(0, st.i).includes(st.a[st.i]);
export const singleNumber = makeScan<SnI, SnS>({
  id: 'single-number',
  number: 136,
  category: 'bit-manipulation',
  difficulty: 'Easy',
  title: L('只出現一次的數字', 'Single Number'),
  description: L('除了一個數字只出現一次，其他每個數字都剛好出現兩次。找出那個數字（O(1) 額外空間）。', 'Every number appears twice except one. Find that one, using O(1) extra space.'),
  insight: L('XOR 有兩個性質：x ⊕ x = 0（同一個數字互相抵消），x ⊕ 0 = x，而且順序不影響結果。所以把全部數字 XOR 起來，成對的都消掉，剩下的就是只出現一次的那個。', 'XOR has two properties: x ⊕ x = 0 (a number cancels itself) and x ⊕ 0 = x, and order does not matter. XOR everything together: pairs cancel, and the single number is what remains.'),
  complexity: { time: 'O(n)', space: 'O(1)', why: L('掃一次，只記一個 acc。用雜湊表計數也是 O(n) 時間，但要 O(n) 空間。', 'One pass with a single acc. Counting with a hash map is also O(n) time but O(n) space.') },
  examples: [{ nums: [4, 1, 2, 1, 2] }, { nums: [2, 2, 1] }, { nums: [5, 3, 6, 3, 5] }],
  random() {
    const pairs = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => Math.random() - 0.5).slice(0, randInt(2, 3));
    const single = randInt(10, 15);
    return { nums: [...pairs, ...pairs, single].sort(() => Math.random() - 0.5) };
  },
  validate(x) {
    if (!isObj(x) || !isIntArray(x.nums, 1, 11) || x.nums.some((v) => v < 0 || v > 63)) return err('需要 {"nums": [...]}，1–11 個 0–63 的整數', 'Expected {"nums": [...]}, 1–11 ints in 0–63');
    const c = new Map<number, number>();
    x.nums.forEach((v) => c.set(v, (c.get(v) ?? 0) + 1));
    const counts = [...c.values()];
    return counts.filter((k) => k === 1).length !== 1 || counts.some((k) => k > 2) ? err('剛好一個數字出現一次，其他都出現兩次', 'Exactly one number appears once; the rest twice') : null;
  },
  formatInput: (i) => `nums = [${i.nums.join(', ')}]`,
  init: ({ nums }) => ({ a: nums, i: 0, acc: 0 }),
  isDone: (st) => st.i >= st.a.length,
  scan: {
    tile: (st) => `n:${st.i}`,
    zones: () => [
      { id: 'first', label: L('➕ 第一次出現：XOR 進 acc', '➕ First time: XOR it into acc'), tone: 'info' },
      { id: 'cancel', label: L('✖ 第二次出現：XOR 之後抵消', '✖ Second time: XOR cancels it'), tone: 'good' },
    ],
    correct: (st) => [seenBefore(st) ? 'cancel' : 'first'],
    apply: (st) => ({ ...st, i: st.i + 1, acc: st.acc ^ st.a[st.i] }),
    explain(st, z) {
      const x = st.a[st.i];
      const r = st.acc ^ x;
      return z === 'cancel' ? L(`${x} 之前出現過：acc ${bin(st.acc, 6)} ⊕ ${bin(x, 6)} = ${bin(r, 6)}，${x} 的位元被抵消了。`, `${x} appeared before: acc ${bin(st.acc, 6)} ⊕ ${bin(x, 6)} = ${bin(r, 6)}, cancelling ${x}’s bits.`) : L(`${x} 第一次出現：acc ${bin(st.acc, 6)} ⊕ ${bin(x, 6)} = ${bin(r, 6)}。`, `${x} is new: acc ${bin(st.acc, 6)} ⊕ ${bin(x, 6)} = ${bin(r, 6)}.`);
    },
    whyZone: (st, z) => (z === 'cancel' ? L(`${st.a[st.i]} 前面還沒出現過。`, `${st.a[st.i]} has not appeared yet.`) : L(`${st.a[st.i]} 前面出現過了，這次 XOR 會把它抵消。`, `${st.a[st.i]} appeared earlier; this XOR cancels it.`)),
    wrongTile: (st, from) => L(`照順序：現在是第 ${st.i} 個，不是第 ${idx(from)} 個。`, `In order: the current number is #${st.i}, not #${idx(from)}.`),
    hints: (st) => [L('這個數字前面出現過嗎？', 'Has this number appeared before?'), L(`${st.a[st.i]}；前面有：${st.a.slice(0, st.i).join(', ') || '（沒有）'}`, `${st.a[st.i]}; before it: ${st.a.slice(0, st.i).join(', ') || '(none)'}`)],
    instructions: L('照順序把每個數字拖進 acc：第一次出現拖到 ➕，第二次出現拖到 ✖（XOR 會把它抵消）。', 'Drag each number into acc in order: first time → ➕, second time → ✖ (XOR cancels it).'),
    layers(st): Layer[] {
      const done = st.i >= st.a.length;
      const marks: Record<number, CellMark> = {};
      for (let k = 0; k < st.i; k++) marks[k] = st.a.indexOf(st.a[k]) !== k || st.a.slice(k + 1, st.i).includes(st.a[k]) ? 'gone' : 'done';
      if (!done) marks[st.i] = 'focus';
      return [
        { kind: 'array', id: 'n', label: L('nums（劃掉 = 已經成對抵消）', 'nums (crossed out = cancelled in pairs)'), values: st.a, marks, dragPrefix: done ? undefined : 'n', dragMask: st.a.map((_, k) => k >= st.i) },
        { kind: 'array', id: 'acc', label: L(`acc = ${st.acc}（二進位）`, `acc = ${st.acc} (binary)`), values: bitsOf(st.acc, 6) },
      ];
    },
  },
  result: (st) => L(`只出現一次的是 ${st.acc}`, `The single number is ${st.acc}`),
  code: `def singleNumber(self, nums: List[int]) -> int:
    acc = 0
    for x in nums:
        acc ^= x                 # pairs cancel: x ^ x = 0
    return acc`,
  lineOf: { init: 2, first: 4, cancel: 4 },
  answer: (st) => st.acc,
  verify: ({ nums }, ans) => ans === nums.find((v) => nums.indexOf(v) === nums.lastIndexOf(v)),
});

// ---------------------------------------------------------------- 191 Number of 1 Bits

type HwI = { n: number };
type HwS = { n0: number; n: number; count: number };
const W8 = 8;
const lowBit = (n: number) => Math.log2(n & -n);
export const numberOf1Bits: Problem<HwI, HwS> = {
  id: 'number-of-1-bits',
  number: 191,
  category: 'bit-manipulation',
  difficulty: 'Easy',
  title: L('位元 1 的個數', 'Number of 1 Bits'),
  description: L('一個正整數的二進位裡有幾個 1？', 'How many 1 bits are in the binary form of a positive integer?'),
  insight: L('n & (n − 1) 會剛好把 n 最低位的那個 1 變成 0：減 1 會把最低位的 1 變 0、它右邊的 0 都變 1，再 AND 回去就只少了那個 1。所以一直做到 n 變 0，做了幾次就有幾個 1，不用一位一位看。', 'n & (n − 1) clears exactly the lowest 1 bit of n: subtracting 1 turns that 1 into 0 and the zeros to its right into 1s, so AND-ing removes just that bit. Repeat until n is 0; the number of rounds is the number of 1s, without checking every bit.'),
  complexity: { time: 'O(k)', space: 'O(1)', why: L('k = 1 的個數，每次消掉一個。一位一位檢查要看全部 32 位。', 'k = number of 1s, one cleared per round. Checking bit by bit always looks at all 32.') },
  examples: [{ n: 11 }, { n: 128 }, { n: 45 }],
  random: () => ({ n: randInt(1, 255) }),
  validate: (x) => (!isObj(x) || typeof x.n !== 'number' || !Number.isInteger(x.n) || x.n < 1 || x.n > 255 ? err('n 需要 1–255（這裡用 8 位元示範）', 'n must be 1–255 (shown with 8 bits)') : null),
  formatInput: (i) => `n = ${i.n}`,
  init: ({ n }) => ({ n0: n, n, count: 0 }),
  isDone: (st) => st.n === 0,
  options: () => [{ id: 'clear', label: L('n & (n − 1)：消掉最低位的 1', 'n & (n − 1): clear the lowest 1') }],
  correct: () => ['clear'],
  apply: (st) => ({ ...st, n: st.n & (st.n - 1), count: st.count + 1 }),
  explain: (st) => L(`n = ${bin(st.n, W8)}，n − 1 = ${bin(st.n - 1, W8)}，AND 之後 = ${bin(st.n & (st.n - 1), W8)}：最低位的 1（第 ${lowBit(st.n)} 位）消失，count = ${st.count + 1}。`, `n = ${bin(st.n, W8)}, n − 1 = ${bin(st.n - 1, W8)}, AND = ${bin(st.n & (st.n - 1), W8)}: the lowest 1 (bit ${lowBit(st.n)}) is gone, count = ${st.count + 1}.`),
  whyWrong: () => L('n & (n − 1) 只會消掉「最低位」的那個 1（最右邊的 1）。', 'n & (n − 1) clears only the lowest 1 bit (the rightmost 1).'),
  hints: (st) => [L('n − 1 會改變哪些位元？只有最右邊那個 1 以及它右邊的 0。', 'Which bits does n − 1 change? Only the rightmost 1 and the zeros to its right.'), L(`最右邊的 1 在第 ${lowBit(st.n)} 位`, `The rightmost 1 is bit ${lowBit(st.n)}`)],
  scene(st): Layer[] {
    const done = st.n === 0;
    const marks: Record<number, CellMark> = {};
    bitsOf(st.n0, W8).forEach((b, k) => b && !((st.n >> (W8 - 1 - k)) & 1) && (marks[k] = 'gone'));
    if (!done) marks[W8 - 1 - lowBit(st.n)] = 'focus';
    return [
      { kind: 'array', id: 'b', label: L(`n = ${st.n}（二進位，最右邊是第 0 位；劃掉 = 已經消掉的 1）`, `n = ${st.n} (binary, rightmost is bit 0; crossed out = cleared 1s)`), values: bitsOf(st.n, W8), marks, dragPrefix: done ? undefined : 'b', dragMask: bitsOf(st.n, W8).map((b) => b === 1) },
      ...(done ? [] : [{ kind: 'array' as const, id: 'm', label: L(`n − 1 = ${st.n - 1}`, `n − 1 = ${st.n - 1}`), values: bitsOf(st.n - 1, W8) }]),
      { kind: 'vars', id: 'v', vars: [{ name: 'count', value: st.count, highlight: true }] },
      ...(done ? [] : [{ kind: 'zones' as const, id: 'zones', zones: [{ id: 'clear', label: L('n &= n − 1：消掉這個 1', 'n &= n − 1: clear this 1'), tone: 'trash' as const }] }]),
    ];
  },
  drag: {
    instructions: L('每一輪 n &= n − 1 會消掉一個 1：把「會被消掉的那個 1」拖到下面。n 變 0 就結束。', 'Each round n &= n − 1 clears one 1: drag the 1 that gets cleared to the zone. Stop when n is 0.'),
    moves: (st): DragMove[] => [{ action: 'clear', from: `b:${W8 - 1 - lowBit(st.n)}`, to: 'clear' }],
    whyWrong(st, from) {
      const k = W8 - 1 - idx(from);
      return L(`第 ${k} 位不是最低位的 1。比較 n 和 n − 1：只有第 ${lowBit(st.n)} 位（含）以下會變，AND 之後只有第 ${lowBit(st.n)} 位的 1 消失。`, `Bit ${k} is not the lowest 1. Compare n with n − 1: only bits ${lowBit(st.n)} and below change, so the AND clears just bit ${lowBit(st.n)}.`);
    },
  },
  result: (st) => L(`${st.n0} 有 ${st.count} 個 1`, `${st.n0} has ${st.count} ones`),
  code: `def hammingWeight(self, n: int) -> int:
    count = 0
    while n:
        n &= n - 1               # clear the lowest 1 bit
        count += 1
    return count`,
  lineOf: { init: 2, clear: 4 },
  answer: (st) => st.count,
  verify: ({ n }, ans) => ans === [...n.toString(2)].filter((c) => c === '1').length,
};

// ---------------------------------------------------------------- 338 Counting Bits

type CbI = { n: number };
export const countingBits = makeDp<CbI, CbI>({
  id: 'counting-bits',
  number: 338,
  category: 'bit-manipulation',
  difficulty: 'Easy',
  title: L('比特位計數', 'Counting Bits'),
  description: L('對 0 到 n 的每個數字 i，算出它二進位裡有幾個 1。', 'For every i from 0 to n, count the 1 bits in i.'),
  insight: L('i >> 1 是 i 去掉最低位（除以 2），它比 i 小，答案已經算好了。i 的 1 的個數 = (i >> 1) 的個數 + 最低位是不是 1（i & 1）。所以 dp[i] = dp[i >> 1] + (i & 1)，從小填到大。', 'i >> 1 is i without its lowest bit (i / 2), which is smaller, so its answer is ready. The 1s of i = the 1s of i >> 1 plus whether the lowest bit is 1 (i & 1). So dp[i] = dp[i >> 1] + (i & 1), filled from small to large.'),
  complexity: { time: 'O(n)', space: 'O(n)', why: L('每個數字 O(1)。每個數字各自數位元是 O(n log n)。', 'O(1) per number. Counting each number’s bits separately is O(n log n).') },
  examples: [{ n: 5 }, { n: 2 }, { n: 8 }],
  random: () => ({ n: randInt(4, 10) }),
  validate: (x) => (!isObj(x) || typeof x.n !== 'number' || !Number.isInteger(x.n) || x.n < 0 || x.n > 15 ? err('n 需要 0–15', 'n must be 0–15') : null),
  formatInput: (i) => `n = ${i.n}`,
  toCtx: (i) => i,
  spec: {
    input: (c) => ({ label: L('i 的二進位（最右邊 = 最低位；拖它表示「加上 i & 1」）', 'i in binary (rightmost = lowest bit; drag it for "+ i & 1")'), values: Array.from({ length: c.n + 1 }, (_, i) => i.toString(2)) }),
    rows: (c) => [{ label: L('dp[i] = i 的二進位有幾個 1', 'dp[i] = number of 1s in i'), cols: c.n + 1 }],
    base: () => [[0, 0, 0]],
    order: (c) => Array.from({ length: c.n }, (_, k) => [0, k + 1] as [number, number]),
    combine: 'sum',
    skipZero: true,
    terms(_c, v, _r, i): Term[] {
      const h = i >> 1;
      return [
        { src: `d0:${h}`, value: v[0][h] as number, why: L(`去掉最低位：dp[${i} >> 1] = dp[${h}] = ${showVal(v[0][h])}`, `drop the lowest bit: dp[${i} >> 1] = dp[${h}] = ${showVal(v[0][h])}`) },
        { src: `x:${i}`, value: i & 1, why: L(`最低位 ${i} & 1 = ${i & 1}`, `lowest bit ${i} & 1 = ${i & 1}`) },
      ];
    },
    empty: { zone: 'none', label: L('0', '0'), value: 0, why: (_c, _r, i) => L(`dp[${i >> 1}] = 0，最低位也是 0：dp[${i}] = 0。`, `dp[${i >> 1}] = 0 and the lowest bit is 0: dp[${i}] = 0.`) },
    whyNotTerm(_c, _v, _r, i, src) {
      if (src.startsWith('x')) return L(`只看 ${i} 自己的最低位，不是 ${idx(src)}。`, `Only ${i}’s own lowest bit counts, not ${idx(src)}’s.`);
      return L(`${i} >> 1 = ${i >> 1}（${i.toString(2)} 去掉最右邊一位 = ${(i >> 1).toString(2) || '0'}）：來源是 dp[${i >> 1}]。`, `${i} >> 1 = ${i >> 1} (${i.toString(2)} without its last bit = ${(i >> 1).toString(2) || '0'}): the source is dp[${i >> 1}].`);
    },
    cellName: (_c, _r, i) => `dp[${i}]`,
  },
  result: (st) => L(`[${st.vals[0].join(', ')}]`, `[${st.vals[0].join(', ')}]`),
  code: `def countBits(self, n: int) -> List[int]:
    dp = [0] * (n + 1)
    for i in range(1, n + 1):
        dp[i] = dp[i >> 1] + (i & 1)     # drop the last bit, add it back
    return dp`,
  lineOf: { init: 2, use: 4, empty: 4 },
  answer: (st) => st.vals[0].join(','),
  verify: ({ n }, ans) => ans === Array.from({ length: n + 1 }, (_, i) => [...i.toString(2)].filter((c) => c === '1').length).join(','),
});

// ---------------------------------------------------------------- 190 Reverse Bits

type RbI = { n: number };
type RbS = { n: number; i: number; res: number };
export const reverseBits: Problem<RbI, RbS> = {
  id: 'reverse-bits',
  number: 190,
  category: 'bit-manipulation',
  difficulty: 'Easy',
  title: L('顛倒二進位位', 'Reverse Bits'),
  description: L('把一個無號整數的二進位位元整個左右顛倒。（LeetCode 是 32 位元；這裡用 8 位元示範，作法完全一樣。）', 'Reverse the bits of an unsigned integer. (LeetCode uses 32 bits; this demo uses 8, with exactly the same method.)'),
  insight: L('從最低位開始一位一位取出來：(n >> i) & 1 是第 i 位，它在結果裡要放到第 W − 1 − i 位。等價的寫法是 res 每次左移一格、把 n 的最低位接上去、n 右移一格。', 'Take bits from the lowest: (n >> i) & 1 is bit i, and it belongs at bit W − 1 − i of the result. Equivalently, shift res left, append n’s lowest bit, and shift n right, W times.'),
  complexity: { time: 'O(W)', space: 'O(1)', why: L('W = 位元數（32），固定次數，所以是 O(1)。轉成字串反轉再轉回來也可以，但要額外字串。', 'W = bit width (32), a fixed count, so effectively O(1). Reversing a string form also works but builds extra strings.') },
  examples: [{ n: 13 }, { n: 1 }, { n: 150 }],
  random: () => ({ n: randInt(1, 255) }),
  validate: (x) => (!isObj(x) || typeof x.n !== 'number' || !Number.isInteger(x.n) || x.n < 0 || x.n > 255 ? err('n 需要 0–255（8 位元）', 'n must be 0–255 (8 bits)') : null),
  formatInput: (i) => `n = ${i.n}  (8-bit: ${bin(i.n, W8)})`,
  init: ({ n }) => ({ n, i: 0, res: 0 }),
  isDone: (st) => st.i >= W8,
  options: () => [{ id: 'place', label: L('第 i 位放到第 W − 1 − i 位', 'Put bit i at bit W − 1 − i') }],
  correct: () => ['place'],
  apply: (st) => ({ ...st, res: st.res | (((st.n >> st.i) & 1) << (W8 - 1 - st.i)), i: st.i + 1 }),
  explain: (st) => L(`n 的第 ${st.i} 位是 ${(st.n >> st.i) & 1}，放到結果的第 ${W8 - 1 - st.i} 位。`, `Bit ${st.i} of n is ${(st.n >> st.i) & 1}; it goes to bit ${W8 - 1 - st.i} of the result.`),
  whyWrong: (st) => L(`第 ${st.i} 位要放到第 ${W8 - 1} − ${st.i} = ${W8 - 1 - st.i} 位。`, `Bit ${st.i} goes to bit ${W8 - 1} − ${st.i} = ${W8 - 1 - st.i}.`),
  hints: (st) => [L('顛倒 = 第 i 位和第 W − 1 − i 位對調位置。', 'Reversing sends bit i to bit W − 1 − i.'), L(`第 ${st.i} 位 → 第 ${W8 - 1 - st.i} 位（從右邊數）`, `bit ${st.i} → bit ${W8 - 1 - st.i} (counting from the right)`)],
  scene(st): Layer[] {
    const done = st.i >= W8;
    const nm: Record<number, CellMark> = {};
    const rm: Record<number, CellMark> = {};
    for (let k = 0; k < st.i; k++) {
      nm[W8 - 1 - k] = 'done';
      rm[k] = 'good';
    }
    if (!done) nm[W8 - 1 - st.i] = 'focus';
    return [
      { kind: 'array', id: 'n', label: L(`n = ${st.n}（最右邊是第 0 位）`, `n = ${st.n} (rightmost is bit 0)`), values: bitsOf(st.n, W8), marks: nm, dragPrefix: done ? undefined : 'n', dragMask: bitsOf(st.n, W8).map((_, k) => k <= W8 - 1 - st.i) },
      { kind: 'array', id: 'r', label: L(`res = ${st.res}`, `res = ${st.res}`), values: bitsOf(st.res, W8).map((b, k) => (k < st.i ? b : '·')), marks: rm, dropPrefix: done ? undefined : 'r' },
    ];
  },
  drag: {
    instructions: L('從 n 的最右邊（第 0 位）開始，把每一位拖到 res 裡顛倒後的位置：第 i 位 → 第 W − 1 − i 位（也就是左右鏡像）。', 'From n’s rightmost bit (bit 0), drag each bit to its mirrored place in res: bit i → bit W − 1 − i.'),
    moves: (st): DragMove[] => [{ action: 'place', from: `n:${W8 - 1 - st.i}`, to: `r:${st.i}` }],
    whyWrong(st, from, to) {
      const k = W8 - 1 - idx(from);
      if (k !== st.i) return L(`從最低位往高位處理：現在是第 ${st.i} 位，不是第 ${k} 位。`, `Go from the lowest bit up: the current one is bit ${st.i}, not bit ${k}.`);
      const t = W8 - 1 - idx(to);
      return L(`放在第 ${t} 位不對：第 ${st.i} 位顛倒後是第 ${W8 - 1 - st.i} 位（從左邊數第 ${st.i} 格）。`, `Bit ${t} is wrong: bit ${st.i} reversed is bit ${W8 - 1 - st.i} (cell ${st.i} from the left).`);
    },
  },
  result: (st) => L(`${bin(st.res, W8)} = ${st.res}`, `${bin(st.res, W8)} = ${st.res}`),
  code: `def reverseBits(self, n: int) -> int:
    res = 0
    for i in range(32):
        bit = (n >> i) & 1
        res |= bit << (31 - i)           # bit i goes to bit 31 - i
    return res`,
  lineOf: { init: 2, place: 5 },
  answer: (st) => st.res,
  verify: ({ n }, ans) => ans === parseInt([...bin(n, W8)].reverse().join(''), 2),
};

// ---------------------------------------------------------------- 268 Missing Number

type MnI = { nums: number[] };
type MnS = { a: number[]; k: number };
export const missingNumber: Problem<MnI, MnS> = {
  id: 'missing-number',
  number: 268,
  category: 'bit-manipulation',
  difficulty: 'Easy',
  title: L('遺失的數字', 'Missing Number'),
  description: L('nums 有 n 個不重複的數字，都在 0 到 n 之間，剛好少了一個。找出少的那個。', 'nums holds n distinct numbers from 0 to n, with exactly one missing. Find it.'),
  insight: L('把 0…n 的每個索引和 nums 的每個數字全部 XOR 起來：每個出現在 nums 裡的數字都會和同一個索引配對抵消（x ⊕ x = 0），最後只剩沒有被配對的那個索引，就是少的數字。也可以用 0 + 1 + … + n 減掉 nums 的總和。', 'XOR every index 0…n with every number in nums: each number present pairs with the equal index and cancels (x ⊕ x = 0), leaving only the unmatched index, the missing number. Alternatively subtract sum(nums) from 0 + 1 + … + n.'),
  complexity: { time: 'O(n)', space: 'O(1)', why: L('掃一次。排序再找是 O(n log n)；用集合是 O(n) 空間。', 'One pass. Sorting first is O(n log n); a set costs O(n) space.') },
  examples: [{ nums: [3, 0, 1] }, { nums: [0, 1] }, { nums: [9, 6, 4, 2, 3, 5, 7, 0, 1] }],
  random() {
    const n = randInt(3, 7);
    const miss = randInt(0, n);
    return { nums: Array.from({ length: n + 1 }, (_, k) => k).filter((v) => v !== miss).sort(() => Math.random() - 0.5) };
  },
  validate(x) {
    if (!isObj(x) || !isIntArray(x.nums, 1, 10)) return err('需要 {"nums": [...]}，1–10 個整數', 'Expected {"nums": [...]}, 1–10 ints');
    const n = x.nums.length;
    return x.nums.some((v) => v < 0 || v > n) || new Set(x.nums).size !== n ? err('數字要不重複，而且都在 0 到 n 之間', 'Numbers must be distinct and within 0..n') : null;
  },
  formatInput: (i) => `nums = [${i.nums.join(', ')}]`,
  init: ({ nums }) => ({ a: nums, k: 0 }),
  isDone: (st) => st.k >= st.a.length,
  options: () => [{ id: 'pair', label: L('和相同的索引配對抵消', 'Pair it with the equal index') }],
  correct: () => ['pair'],
  apply: (st) => ({ ...st, k: st.k + 1 }),
  explain: (st) => {
    const left = Array.from({ length: st.a.length + 1 }, (_, i) => i).filter((i) => !st.a.slice(0, st.k + 1).includes(i));
    return L(`${st.a[st.k]} ⊕ 索引 ${st.a[st.k]} = 0，抵消。${left.length === 1 ? `只剩索引 ${left[0]} 沒配到：答案是 ${left[0]}。` : ''}`, `${st.a[st.k]} ⊕ index ${st.a[st.k]} = 0: cancelled.${left.length === 1 ? ` Only index ${left[0]} is unmatched: the answer is ${left[0]}.` : ''}`);
  },
  whyWrong: (st) => L(`${st.a[st.k]} 要和索引 ${st.a[st.k]} 配對（x ⊕ x = 0）。`, `${st.a[st.k]} pairs with index ${st.a[st.k]} (x ⊕ x = 0).`),
  hints: (st) => [L('同一個數字 XOR 兩次會變 0。', 'XOR-ing a number twice gives 0.'), L(`把 ${st.a[st.k]} 拖到索引 ${st.a[st.k]}`, `Drag ${st.a[st.k]} onto index ${st.a[st.k]}`)],
  scene(st): Layer[] {
    const done = st.k >= st.a.length;
    const n = st.a.length;
    const used = new Set(st.a.slice(0, st.k));
    const nm: Record<number, CellMark> = {};
    for (let k = 0; k < st.k; k++) nm[k] = 'gone';
    if (!done) nm[st.k] = 'focus';
    const im: Record<number, CellMark> = {};
    for (let i = 0; i <= n; i++) if (used.has(i)) im[i] = 'gone';
    if (done) for (let i = 0; i <= n; i++) if (!used.has(i)) im[i] = 'good';
    return [
      { kind: 'array', id: 'x', label: L('nums（照順序拿出來）', 'nums (take them in order)'), values: st.a, marks: nm, dragPrefix: done ? undefined : 'x', dragMask: st.a.map((_, k) => k >= st.k) },
      { kind: 'array', id: 'i', label: L(`索引 0…${n}（劃掉 = 已經被配對抵消）`, `indices 0…${n} (crossed out = cancelled by a pair)`), values: Array.from({ length: n + 1 }, (_, i) => i), marks: im, dropPrefix: done ? undefined : 'i', dropMask: Array.from({ length: n + 1 }, (_, i) => !used.has(i)) },
    ];
  },
  drag: {
    instructions: L('把 nums 的每個數字照順序拖到「一樣的索引」上，兩個 XOR 起來抵消。最後沒被配對的索引就是答案。', 'Drag each number of nums, in order, onto the equal index so the two cancel under XOR. The index left unmatched is the answer.'),
    moves: (st): DragMove[] => [{ action: 'pair', from: `x:${st.k}`, to: `i:${st.a[st.k]}` }],
    whyWrong(st, from, to) {
      if (idx(from) !== st.k) return L(`照順序：現在是 nums[${st.k}] = ${st.a[st.k]}。`, `In order: the current number is nums[${st.k}] = ${st.a[st.k]}.`);
      return L(`${st.a[st.k]} ⊕ ${idx(to)} ≠ 0；要和一樣的索引 ${st.a[st.k]} 配對才會抵消。`, `${st.a[st.k]} ⊕ ${idx(to)} ≠ 0; only the equal index ${st.a[st.k]} cancels it.`);
    },
  },
  result: (st) => {
    const miss = Array.from({ length: st.a.length + 1 }, (_, i) => i).find((i) => !st.a.includes(i));
    return L(`少的是 ${miss}`, `The missing number is ${miss}`);
  },
  code: `def missingNumber(self, nums: List[int]) -> int:
    res = len(nums)                      # index n has no partner in range
    for i, x in enumerate(nums):
        res ^= i ^ x                     # matching index and number cancel
    return res`,
  lineOf: { init: 2, pair: 4 },
  answer: (st) => st.a.reduce((r, x, i) => r ^ i ^ x, st.a.length),
  verify: ({ nums }, ans) => ans === (nums.length * (nums.length + 1)) / 2 - nums.reduce((s, v) => s + v, 0),
};

// ---------------------------------------------------------------- 371 Sum of Two Integers

type StI = { a: number; b: number };
type StS = { a0: number; b0: number; a: number; b: number; carry: number; rounds: number };
const W6 = 6;
const pending = (st: StS) => Array.from({ length: W6 - 1 }, (_, i) => i).filter((i) => ((st.a & st.b) >> i) & 1 && !((st.carry >> (i + 1)) & 1));
export const sumTwoIntegers: Problem<StI, StS> = {
  id: 'sum-of-two-integers',
  number: 371,
  category: 'bit-manipulation',
  difficulty: 'Medium',
  title: L('兩整數之和', 'Sum of Two Integers'),
  description: L('不用 + 和 −，算出 a + b。（LeetCode 也有負數，要處理 32 位元補數；這裡用 0–31 的非負數示範核心作法。）', 'Compute a + b without + or −. (LeetCode also has negatives, needing 32-bit two’s complement; this demo uses non-negative 0–31 to show the core idea.)'),
  insight: L('二進位加法拆成兩部分：不考慮進位的和是 a ⊕ b（1+0 = 1、1+1 = 0）；進位發生在兩個都是 1 的位置，要往左送一格，也就是 (a & b) << 1。把這兩個當成新的 a、b 再加一次，直到沒有進位為止。', 'Split binary addition in two: the sum without carries is a ⊕ b (1+0 = 1, 1+1 = 0); carries happen where both bits are 1 and move one place left, i.e. (a & b) << 1. Treat those two as the new a and b and repeat until no carry is left.'),
  complexity: { time: 'O(W)', space: 'O(1)', why: L('每一輪進位至少往左移一格，最多 W 輪（32 位元是常數）。', 'Each round moves the carry left at least one place, so at most W rounds (constant for 32 bits).') },
  examples: [{ a: 5, b: 3 }, { a: 1, b: 2 }, { a: 11, b: 15 }],
  random: () => ({ a: randInt(1, 15), b: randInt(1, 15) }),
  validate: (x) => (!isObj(x) || ![x.a, x.b].every((v) => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 31) ? err('a、b 需要 0–31', 'a and b must be 0–31') : null),
  formatInput: (i) => `a = ${i.a}, b = ${i.b}`,
  init: ({ a, b }) => ({ a0: a, b0: b, a, b, carry: 0, rounds: 0 }),
  isDone: (st) => st.b === 0,
  options: () => [
    { id: 'carry', label: L('兩個都是 1：進位送到左邊一格', 'Both 1: carry one place left') },
    { id: 'xor', label: L('沒有進位了：a ⊕ b 就是答案', 'No carry left: a ⊕ b is the answer') },
  ],
  correct: (st) => (pending(st).length ? pending(st).map((i) => `carry@${i}`) : ['xor']),
  apply(st, a) {
    if (a === 'xor') return { ...st, a: st.a ^ st.b, b: st.carry, carry: 0, rounds: st.rounds + 1 };
    const i = Number(a.split('@')[1]);
    const carry = st.carry | (1 << (i + 1));
    // every carry of this round placed → next round starts: a = a ^ b, b = carry
    return pending({ ...st, carry }).length ? { ...st, carry } : { ...st, a: st.a ^ st.b, b: carry, carry: 0, rounds: st.rounds + 1 };
  },
  explain(st, a) {
    if (a === 'xor') return L(`a & b = 0，沒有任何進位：a ⊕ b = ${bin(st.a, W6)} ⊕ ${bin(st.b, W6)} = ${st.a ^ st.b}，b 變成 0，結束。`, `a & b = 0, so no carries: a ⊕ b = ${bin(st.a, W6)} ⊕ ${bin(st.b, W6)} = ${st.a ^ st.b}, and b becomes 0: done.`);
    const i = Number(a.split('@')[1]);
    const carry = st.carry | (1 << (i + 1));
    const last = !pending({ ...st, carry }).length;
    return L(`第 ${i} 位兩個都是 1：1 + 1 = 10₂，這一位留 0、進位 1 送到第 ${i + 1} 位。${last ? `這一輪的進位都放好了：新的 a = a ⊕ b = ${st.a ^ st.b}，新的 b = 進位 = ${carry}。` : ''}`, `Bit ${i} is 1 in both: 1 + 1 = 10₂, leaving 0 here and carrying 1 to bit ${i + 1}.${last ? ` All carries placed: new a = a ⊕ b = ${st.a ^ st.b}, new b = carry = ${carry}.` : ''}`);
  },
  whyWrong: (_st, a) => (a === 'xor' ? L('還有位置兩個都是 1，要先進位。', 'Some bit is 1 in both; carry it first.') : L('a & b = 0，沒有進位了。', 'a & b = 0: no carries left.')),
  hints: (st) => [L('進位只發生在 a 和 b 都是 1 的位置（a & b），而且送到左邊一格。', 'Carries happen only where a and b are both 1 (a & b), moving one place left.'), pending(st).length ? L(`第 ${pending(st)[0]} 位兩個都是 1`, `Bit ${pending(st)[0]} is 1 in both`) : L('a & b = 0', 'a & b = 0')],
  scene(st): Layer[] {
    const done = st.b === 0;
    const col = (i: number) => W6 - 1 - i;
    const both: Record<number, CellMark> = {};
    for (let i = 0; i < W6; i++) if (((st.a & st.b) >> i) & 1) both[col(i)] = (st.carry >> (i + 1)) & 1 ? 'done' : 'focus';
    return [
      { kind: 'array', id: 'a', label: L(`a = ${st.a}`, `a = ${st.a}`), values: bitsOf(st.a, W6), marks: done ? {} : both },
      { kind: 'array', id: 'b', label: L(`b = ${st.b}（拖「兩個都是 1」的位元）`, `b = ${st.b} (drag bits where both are 1)`), values: bitsOf(st.b, W6), marks: done ? {} : both, dragPrefix: done ? undefined : 'b' },
      ...(done ? [] : [{ kind: 'array' as const, id: 'x', label: L(`a ⊕ b = ${st.a ^ st.b}（不含進位的和）`, `a ⊕ b = ${st.a ^ st.b} (sum without carries)`), values: bitsOf(st.a ^ st.b, W6) }]),
      ...(done ? [] : [{ kind: 'array' as const, id: 'c', label: L('進位 (a & b) << 1（把進位放到左邊一格）', 'carry (a & b) << 1 (drop each carry one place left)'), values: bitsOf(st.carry, W6), dropPrefix: 'c' }]),
      { kind: 'vars', id: 'v', vars: [{ name: 'round', value: st.rounds }, { name: 'a + b', value: done ? st.a : '?', highlight: done }] },
      ...(done ? [] : [{ kind: 'zones' as const, id: 'zones', zones: [{ id: 'nocarry', label: L('✅ 沒有兩個都是 1 的位置：a ⊕ b 就是答案', '✅ No bit is 1 in both: a ⊕ b is the answer'), tone: 'good' as const }] }]),
    ];
  },
  drag: {
    instructions: L('每一輪：把 b 裡「a、b 兩個都是 1」的位元拖到進位列的左邊一格。這一輪的進位都放好，a 變成 a ⊕ b、b 變成進位，再來一輪。沒有兩個都是 1 的位置時，點 ✅。', 'Each round: drag every bit of b where a and b are both 1 onto the carry row, one place to the left. When the round’s carries are placed, a becomes a ⊕ b and b the carry; repeat. When no bit is 1 in both, tap ✅.'),
    tapZones: ['nocarry'],
    moves: (st): DragMove[] => (pending(st).length ? pending(st).map((i) => ({ action: `carry@${i}`, from: `b:${W6 - 1 - i}`, to: `c:${W6 - 2 - i}` })) : [{ action: 'xor', from: TAP, to: 'nocarry' }]),
    whyWrong(st, from, to) {
      if (from === TAP) return L('還有位置 a、b 兩個都是 1，要先進位。', 'Some bit is 1 in both a and b; carry it first.');
      const i = W6 - 1 - idx(from);
      if (to === 'nocarry') return L('點一下 ✅ 就好，不用拖。', 'Just tap ✅; no need to drag.');
      if (!(((st.a & st.b) >> i) & 1)) return L(`第 ${i} 位不是兩個都是 1（a = ${(st.a >> i) & 1}、b = ${(st.b >> i) & 1}），不會進位。`, `Bit ${i} is not 1 in both (a = ${(st.a >> i) & 1}, b = ${(st.b >> i) & 1}), so no carry.`);
      if ((st.carry >> (i + 1)) & 1) return L(`第 ${i} 位的進位已經放好了。`, `Bit ${i}’s carry is already placed.`);
      const j = W6 - 1 - idx(to);
      return L(`進位要送到左邊一格：第 ${i} 位 → 第 ${i + 1} 位，不是第 ${j} 位。`, `A carry moves one place left: bit ${i} → bit ${i + 1}, not bit ${j}.`);
    },
  },
  result: (st) => L(`${st.a0} + ${st.b0} = ${st.a}（${st.rounds} 輪）`, `${st.a0} + ${st.b0} = ${st.a} (${st.rounds} rounds)`),
  code: `def getSum(self, a: int, b: int) -> int:
    # (non-negative version; LeetCode adds a 32-bit mask for negatives)
    while b:
        carry = (a & b) << 1     # where both are 1, carry one place left
        a = a ^ b                # sum without carries
        b = carry
    return a`,
  lineOf: { carry: 4, xor: 5 },
  answer: (st) => st.a,
  verify: ({ a, b }, ans) => ans === a + b,
};

// ---------------------------------------------------------------- 7 Reverse Integer

type RiI = { x: number };
type RiS = { x: number; rest: number; res: number; done: boolean; over: boolean };
const LIM = 2 ** 31;
const limitOf = (st: RiS) => (st.x < 0 ? LIM : LIM - 1);
const riCorrect = (st: RiS) => (st.res * 10 + (st.rest % 10) > limitOf(st) ? 'overflow' : 'push');
export const reverseInteger = makeScan<RiI, RiS>({
  id: 'reverse-integer',
  number: 7,
  category: 'bit-manipulation',
  difficulty: 'Medium',
  title: L('整數反轉', 'Reverse Integer'),
  description: L('把 32 位元有號整數的數字反過來。反轉後超出 [−2³¹, 2³¹ − 1] 就回傳 0（不能用 64 位元整數）。', 'Reverse the digits of a signed 32-bit integer. Return 0 if the result leaves [−2³¹, 2³¹ − 1] (no 64-bit integers allowed).'),
  insight: L('一次拿出最後一位 d = x % 10，接到 res 後面：res = res × 10 + d，x 去掉最後一位。關鍵是「接上去之前」先檢查會不會超出範圍：res × 10 + d 超過上限（正數 2147483647、負數 2147483648）就直接回傳 0。符號先記下來，最後再加回去。', 'Pop the last digit d = x % 10 and append it: res = res × 10 + d, then drop it from x. The key is checking before appending: if res × 10 + d would exceed the limit (2147483647 for positives, 2147483648 for negatives), return 0. Remember the sign and restore it at the end.'),
  complexity: { time: 'O(log x)', space: 'O(1)', why: L('x 有 log₁₀ x 位數，每位一次。轉成字串反轉也可以，但溢位檢查還是要自己做。', 'x has log₁₀ x digits, one step each. Reversing a string also works, but the overflow check is still needed.') },
  examples: [{ x: 123 }, { x: -120 }, { x: 1534236469 }],
  random: () => ({ x: (Math.random() < 0.3 ? -1 : 1) * randInt(10, 99999) }),
  validate: (x) => (!isObj(x) || typeof x.x !== 'number' || !Number.isInteger(x.x) || x.x < -LIM || x.x > LIM - 1 ? err('x 需要是 32 位元有號整數', 'x must be a signed 32-bit integer') : null),
  formatInput: (i) => `x = ${i.x}`,
  init: ({ x }) => ({ x, rest: Math.abs(x), res: 0, done: x === 0, over: false }),
  isDone: (st) => st.done,
  scan: {
    tile: (st) => `d:${String(st.rest).length - 1}`,
    zones: () => [
      { id: 'push', label: L('➕ res = res × 10 + d', '➕ res = res × 10 + d'), tone: 'good' },
      { id: 'overflow', label: L('⚠ 會超出 32 位元：回傳 0', '⚠ Would overflow 32 bits: return 0'), tone: 'trash' },
    ],
    correct: (st) => [riCorrect(st)],
    apply(st, z) {
      if (z === 'overflow') return { ...st, done: true, over: true };
      const res = st.res * 10 + (st.rest % 10);
      const rest = Math.floor(st.rest / 10);
      return { ...st, res, rest, done: rest === 0 };
    },
    explain(st, z) {
      const d = st.rest % 10;
      const nr = st.res * 10 + d;
      return z === 'overflow' ? L(`${st.res} × 10 + ${d} = ${nr} > ${limitOf(st)}：超出 32 位元，回傳 0。`, `${st.res} × 10 + ${d} = ${nr} > ${limitOf(st)}: out of 32-bit range, return 0.`) : L(`拿出最後一位 ${d}：res = ${st.res} × 10 + ${d} = ${nr} ≤ ${limitOf(st)}。`, `Pop ${d}: res = ${st.res} × 10 + ${d} = ${nr} ≤ ${limitOf(st)}.`);
    },
    whyZone: (st, z) => (z === 'overflow' ? L(`${st.res} × 10 + ${st.rest % 10} = ${st.res * 10 + (st.rest % 10)}，還在範圍內。`, `${st.res} × 10 + ${st.rest % 10} = ${st.res * 10 + (st.rest % 10)} is still in range.`) : L(`${st.res} × 10 + ${st.rest % 10} = ${st.res * 10 + (st.rest % 10)} 會超過 ${limitOf(st)}。`, `${st.res} × 10 + ${st.rest % 10} = ${st.res * 10 + (st.rest % 10)} would exceed ${limitOf(st)}.`)),
    wrongTile: () => L('每次拿的是最後一位（x % 10），也就是最右邊的數字。', 'Always pop the last digit (x % 10), the rightmost one.'),
    hints: (st) => [L('接上去之前，先算 res × 10 + d 會不會超過上限。', 'Before appending, check whether res × 10 + d exceeds the limit.'), L(`res = ${st.res}，d = ${st.rest % 10}，上限 ${limitOf(st)}`, `res = ${st.res}, d = ${st.rest % 10}, limit ${limitOf(st)}`)],
    instructions: L('把 x 的最後一位拖到 ➕ 接到 res 後面；如果接上去會超出 32 位元範圍，拖到 ⚠。', 'Drag x’s last digit to ➕ to append it to res; if appending would overflow 32 bits, drag it to ⚠.'),
    layers(st): Layer[] {
      const digits = st.rest ? [...String(st.rest)] : ['—'];
      return [
        { kind: 'array', id: 'd', label: L(`|x| 還沒處理的位數${st.x < 0 ? '（符號最後加回去：−）' : ''}`, `remaining digits of |x|${st.x < 0 ? ' (sign restored at the end: −)' : ''}`), values: digits, marks: st.done ? {} : { [digits.length - 1]: 'focus' }, dragPrefix: st.done ? undefined : 'd' },
        { kind: 'vars', id: 'v', vars: [{ name: 'res', value: st.over ? 0 : (st.x < 0 && st.done ? -st.res : st.res), highlight: true }, { name: 'limit', value: limitOf(st) }] },
      ];
    },
  },
  result: (st) => (st.over ? L('超出範圍：0', 'Out of range: 0') : L(`${st.x < 0 ? -st.res : st.res}`, `${st.x < 0 ? -st.res : st.res}`)),
  code: `def reverse(self, x: int) -> int:
    sign = -1 if x < 0 else 1
    x, res = abs(x), 0
    limit = 2**31 if sign < 0 else 2**31 - 1
    while x:
        d = x % 10
        if res > (limit - d) // 10:      # res * 10 + d would overflow
            return 0
        res = res * 10 + d
        x //= 10
    return sign * res`,
  lineOf: { init: 3, overflow: 8, push: 9 },
  answer: (st) => (st.over ? 0 : st.x < 0 ? -st.res : st.res),
  verify({ x }, ans) {
    const r = Number([...String(Math.abs(x))].reverse().join('')) * Math.sign(x || 1);
    return ans === (r < -LIM || r > LIM - 1 ? 0 : r || 0);
  },
});
