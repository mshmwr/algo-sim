import { pick, randInt } from '../core/engine';
import { L, type Layer } from '../core/types';
import { makeDp, showVal, type Term, type Val } from './dpTable';
import { err, isIntArray, isObj } from './helpers';

const num = (v: Val) => v as number;
const cellOf = (src: string) => Number(src.split(':')[1]);
const rowOf = (src: string) => (src.startsWith('x') ? -1 : Number(src.slice(1, src.indexOf(':'))));
const notDp = L('上面那一列是輸入資料；DP 的值要從 dp 格子拖。', 'The top row is the input; DP values come from dp cells.');

// ---------------------------------------------------------------- 70 Climbing Stairs

type CsI = { n: number };
export const climbingStairs = makeDp<CsI, CsI>({
  id: 'climbing-stairs',
  number: 70,
  category: 'dp-1d',
  difficulty: 'Easy',
  title: L('爬樓梯', 'Climbing Stairs'),
  description: L('每次可以爬 1 階或 2 階，爬到第 n 階有幾種不同的方法？', 'Each move climbs 1 or 2 steps. How many distinct ways reach step n?'),
  insight: L('走到第 i 階的最後一步，不是從 i − 1 跨 1 階，就是從 i − 2 跨 2 階，所以 dp[i] = dp[i − 1] + dp[i − 2]。從小到大填表，每個子問題只算一次。', 'The last move onto step i comes from i − 1 (one step) or i − 2 (two steps), so dp[i] = dp[i − 1] + dp[i − 2]. Fill the table bottom-up so each subproblem is solved once.'),
  complexity: { time: 'O(n)', space: 'O(1)', why: L('每一格算一次；其實只需要記前兩格，空間 O(1)。直接遞迴不記錄會重複計算，O(2ⁿ)。', 'Each cell once; only the last two are needed, so O(1) space. Plain recursion recomputes subproblems: O(2ⁿ).') },
  examples: [{ n: 5 }, { n: 2 }, { n: 7 }],
  random: () => ({ n: randInt(3, 8) }),
  validate: (x) => (!isObj(x) || typeof x.n !== 'number' || !Number.isInteger(x.n) || x.n < 1 || x.n > 10 ? err('n 需要 1–10', 'n must be 1–10') : null),
  formatInput: (i) => `n = ${i.n}`,
  toCtx: (i) => i,
  spec: {
    rows: (c) => [{ label: L('dp[i] = 走到第 i 階的方法數', 'dp[i] = ways to reach step i'), cols: c.n + 1 }],
    base: (c) => [[0, 0, 1], ...(c.n >= 1 ? [[0, 1, 1] as [number, number, number]] : [])],
    order: (c) => Array.from({ length: Math.max(0, c.n - 1) }, (_, k) => [0, k + 2] as [number, number]),
    combine: 'sum',
    terms: (_c, v, _r, i): Term[] => [
      { src: `d0:${i - 1}`, value: num(v[0][i - 1]), why: L(`從第 ${i - 1} 階跨 1 階：dp[${i - 1}] = ${showVal(v[0][i - 1])}`, `one step from ${i - 1}: dp[${i - 1}] = ${showVal(v[0][i - 1])}`) },
      { src: `d0:${i - 2}`, value: num(v[0][i - 2]), why: L(`從第 ${i - 2} 階跨 2 階：dp[${i - 2}] = ${showVal(v[0][i - 2])}`, `two steps from ${i - 2}: dp[${i - 2}] = ${showVal(v[0][i - 2])}`) },
    ],
    empty: { zone: 'zero', label: L('0 種', '0 ways'), value: 0, why: () => L('一定有來源。', 'There are always sources.') },
    whyNotTerm: (_c, _v, _r, i) => L(`最後一步只能跨 1 或 2 階：dp[${i}] 只來自 dp[${i - 1}] 和 dp[${i - 2}]。`, `The last move is 1 or 2 steps: dp[${i}] comes only from dp[${i - 1}] and dp[${i - 2}].`),
    cellName: (_c, _r, i) => `dp[${i}]`,
  },
  result: (st) => L(`共 ${showVal(st.vals[0][st.ctx.n])} 種`, `${showVal(st.vals[0][st.ctx.n])} ways`),
  code: `def climbStairs(self, n: int) -> int:
    dp = [0] * (n + 1)
    dp[0] = dp[1] = 1
    for i in range(2, n + 1):
        dp[i] = dp[i - 1] + dp[i - 2]     # last move: 1 step or 2 steps
    return dp[n]`,
  lineOf: { init: 3, use: 5 },
  answer: (st) => st.vals[0][st.ctx.n],
  verify: ({ n }, ans) => {
    const f = (k: number): number => (k <= 1 ? 1 : f(k - 1) + f(k - 2));
    return ans === f(n);
  },
});

// ---------------------------------------------------------------- 746 Min Cost Climbing Stairs

type McsI = { cost: number[] };
export const minCostStairs = makeDp<McsI, McsI>({
  id: 'min-cost-climbing-stairs',
  number: 746,
  category: 'dp-1d',
  difficulty: 'Easy',
  title: L('使用最小花費爬樓梯', 'Min Cost Climbing Stairs'),
  description: L('站上第 i 階要付 cost[i]，付完可以爬 1 或 2 階。可以從第 0 或第 1 階開始，爬到頂樓（第 n 階）最少花多少？', 'Stepping on step i costs cost[i], then you climb 1 or 2 steps. Starting from step 0 or 1, what is the cheapest way to reach the top (step n)?'),
  insight: L('dp[i] = 到達第 i 階的最低花費。到第 i 階的最後一步，是從 i − 1（付 cost[i − 1]）或從 i − 2（付 cost[i − 2]）上來，取比較便宜的：dp[i] = min(dp[i − 1] + cost[i − 1], dp[i − 2] + cost[i − 2])。', 'dp[i] = cheapest cost to arrive at step i. The last move comes from i − 1 (paying cost[i − 1]) or i − 2 (paying cost[i − 2]); take the cheaper: dp[i] = min(dp[i − 1] + cost[i − 1], dp[i − 2] + cost[i − 2]).'),
  complexity: { time: 'O(n)', space: 'O(1)', why: L('每格算一次，只需要前兩格。遞迴試所有走法是 O(2ⁿ)。', 'Each cell once, needing only the last two. Trying every path recursively is O(2ⁿ).') },
  examples: [{ cost: [10, 15, 20] }, { cost: [1, 100, 1, 1, 1, 100, 1, 1, 100, 1] }, { cost: [5, 2, 4, 1] }],
  random: () => ({ cost: Array.from({ length: randInt(3, 7) }, () => randInt(1, 9)) }),
  validate: (x) => (!isObj(x) || !isIntArray(x.cost, 2, 10) || x.cost.some((v) => v < 0 || v > 999) ? err('需要 {"cost": [...]}，2–10 個 0–999 的整數', 'Expected {"cost": [...]}, 2–10 ints in 0–999') : null),
  formatInput: (i) => `cost = [${i.cost.join(', ')}]`,
  toCtx: (i) => i,
  spec: {
    input: (c) => ({ label: L('cost', 'cost'), values: c.cost }),
    rows: (c) => [{ label: L('dp[i] = 到達第 i 階的最低花費（第 n 格 = 頂樓）', 'dp[i] = cheapest cost to arrive at step i (cell n = the top)'), cols: c.cost.length + 1 }],
    base: () => [[0, 0, 0], [0, 1, 0]],
    order: (c) => Array.from({ length: c.cost.length - 1 }, (_, k) => [0, k + 2] as [number, number]),
    combine: 'min',
    terms: (c, v, _r, i): Term[] => [1, 2].map((s) => ({
      src: `d0:${i - s}`,
      value: num(v[0][i - s]) + c.cost[i - s],
      why: L(`從第 ${i - s} 階上來：dp[${i - s}] + cost[${i - s}] = ${showVal(v[0][i - s])} + ${c.cost[i - s]} = ${num(v[0][i - s]) + c.cost[i - s]}`, `from step ${i - s}: dp[${i - s}] + cost[${i - s}] = ${showVal(v[0][i - s])} + ${c.cost[i - s]} = ${num(v[0][i - s]) + c.cost[i - s]}`),
    })),
    empty: { zone: 'none', label: L('沒有來源', 'no source'), value: 0, why: () => L('一定有來源。', 'There are always sources.') },
    whyNotTerm: (_c, _v, _r, i, src) => (src.startsWith('x') ? notDp : L(`只能從第 ${i - 1} 或第 ${i - 2} 階上來。`, `You can only arrive from step ${i - 1} or ${i - 2}.`)),
    cellName: (_c, _r, i) => `dp[${i}]`,
  },
  result: (st) => L(`最低花費 ${showVal(st.vals[0][st.ctx.cost.length])}`, `Minimum cost ${showVal(st.vals[0][st.ctx.cost.length])}`),
  code: `def minCostClimbingStairs(self, cost: List[int]) -> int:
    n = len(cost)
    dp = [0] * (n + 1)                   # dp[0] = dp[1] = 0: free start
    for i in range(2, n + 1):
        dp[i] = min(dp[i - 1] + cost[i - 1], dp[i - 2] + cost[i - 2])
    return dp[n]`,
  lineOf: { init: 3, pick: 5 },
  answer: (st) => st.vals[0][st.ctx.cost.length],
  verify({ cost }, ans) {
    const n = cost.length;
    const f = (i: number): number => (i <= 1 ? 0 : Math.min(f(i - 1) + cost[i - 1], f(i - 2) + cost[i - 2]));
    return ans === f(n);
  },
});

// ---------------------------------------------------------------- 198 / 213 House Robber

const robTerms = (nums: number[], off: number, v: Val[][], r: number, i: number): Term[] => {
  const h = off + i - 1;
  return [
    { src: `d${r}:${i - 1}`, value: num(v[r][i - 1]), why: L(`不搶第 ${h} 間：沿用 dp[${i - 1}] = ${showVal(v[r][i - 1])}`, `skip house ${h}: keep dp[${i - 1}] = ${showVal(v[r][i - 1])}`) },
    { src: `d${r}:${i - 2}`, value: num(v[r][i - 2]) + nums[h], why: L(`搶第 ${h} 間（${nums[h]}）：dp[${i - 2}] + ${nums[h]} = ${num(v[r][i - 2]) + nums[h]}`, `rob house ${h} (${nums[h]}): dp[${i - 2}] + ${nums[h]} = ${num(v[r][i - 2]) + nums[h]}`) },
  ];
};
const robWhy = (i: number, src: string, r: number) =>
  src.startsWith('x')
    ? notDp
    : rowOf(src) !== r
      ? L('另一列是另一種情況，不能混用。', 'The other row is a separate case; do not mix them.')
      : L(`dp[${i}] 只能從 dp[${i - 1}]（不搶這間）或 dp[${i - 2}]（搶這間，所以前一間不能搶）來。`, `dp[${i}] comes only from dp[${i - 1}] (skip this house) or dp[${i - 2}] (rob it, so not the previous one).`);
const bruteRob = (a: number[]) => {
  let best = 0;
  for (let m = 0; m < 1 << a.length; m++) if (!(m & (m >> 1))) best = Math.max(best, a.reduce((s, v, k) => s + (m & (1 << k) ? v : 0), 0));
  return best;
};

type HrI = { nums: number[] };
export const houseRobber = makeDp<HrI, HrI>({
  id: 'house-robber',
  number: 198,
  category: 'dp-1d',
  difficulty: 'Medium',
  title: L('打家劫舍', 'House Robber'),
  description: L('一排房子各有一些錢，不能搶相鄰的兩間。最多能搶多少？', 'Houses in a row hold some money; you cannot rob two adjacent houses. What is the most you can rob?'),
  insight: L('dp[i] = 只看前 i 間房子時最多能搶多少。第 i 間（索引 i − 1）只有兩種選擇：不搶，答案是 dp[i − 1]；搶，那前一間就不能搶，答案是 dp[i − 2] + 這間的錢。取比較大的。', 'dp[i] = the most from the first i houses. House i (index i − 1) is either skipped, giving dp[i − 1], or robbed, which forbids the previous house and gives dp[i − 2] + its money. Take the larger.'),
  complexity: { time: 'O(n)', space: 'O(1)', why: L('每格算一次，只需要前兩格。試所有不相鄰的組合是 O(2ⁿ)。', 'Each cell once, needing only the last two. Trying every non-adjacent subset is O(2ⁿ).') },
  examples: [{ nums: [2, 7, 9, 3, 1] }, { nums: [1, 2, 3, 1] }, { nums: [5, 1, 1, 5] }],
  random: () => ({ nums: Array.from({ length: randInt(3, 7) }, () => randInt(1, 9)) }),
  validate: (x) => (!isObj(x) || !isIntArray(x.nums, 1, 8) || x.nums.some((v) => v < 0 || v > 99) ? err('需要 {"nums": [...]}，1–8 個 0–99 的整數', 'Expected {"nums": [...]}, 1–8 ints in 0–99') : null),
  formatInput: (i) => `nums = [${i.nums.join(', ')}]`,
  toCtx: (i) => i,
  spec: {
    input: (c) => ({ label: L('nums（每間房子的錢）', 'nums (money per house)'), values: c.nums }),
    rows: (c) => [{ label: L('dp[i] = 前 i 間房子最多能搶多少', 'dp[i] = most from the first i houses'), cols: c.nums.length + 1 }],
    base: (c) => [[0, 0, 0], [0, 1, c.nums[0]]],
    order: (c) => Array.from({ length: c.nums.length - 1 }, (_, k) => [0, k + 2] as [number, number]),
    combine: 'max',
    terms: (c, v, r, i) => robTerms(c.nums, 0, v, r, i),
    empty: { zone: 'none', label: L('沒有來源', 'no source'), value: 0, why: () => L('一定有來源。', 'There are always sources.') },
    whyNotTerm: (_c, _v, r, i, src) => robWhy(i, src, r),
    cellName: (_c, _r, i) => `dp[${i}]`,
  },
  result: (st) => L(`最多搶 ${showVal(st.vals[0][st.ctx.nums.length])}`, `At most ${showVal(st.vals[0][st.ctx.nums.length])}`),
  code: `def rob(self, nums: List[int]) -> int:
    n = len(nums)
    dp = [0] * (n + 1)
    dp[1] = nums[0]
    for i in range(2, n + 1):
        dp[i] = max(dp[i - 1],                  # skip house i-1
                    dp[i - 2] + nums[i - 1])    # rob it
    return dp[n]`,
  lineOf: { init: 4, pick: 6 },
  answer: (st) => st.vals[0][st.ctx.nums.length],
  verify: ({ nums }, ans) => ans === bruteRob(nums),
});

export const houseRobberII = makeDp<HrI, HrI>({
  id: 'house-robber-ii',
  number: 213,
  category: 'dp-1d',
  difficulty: 'Medium',
  title: L('打家劫舍 II', 'House Robber II'),
  description: L('房子圍成一圈（第一間和最後一間相鄰），不能搶相鄰的兩間。最多能搶多少？', 'The houses form a circle (the first and last are adjacent); no two adjacent houses can be robbed. What is the most you can rob?'),
  insight: L('第一間和最後一間不能同時搶，所以拆成兩個「一排」的情況：不搶最後一間（只看 nums[0..n−2]），或不搶第一間（只看 nums[1..n−1]）。兩個都用打家劫舍 I 的 DP，答案取比較大的。', 'The first and last houses cannot both be robbed, so split into two straight-line cases: skip the last house (nums[0..n−2]) or skip the first (nums[1..n−1]). Run House Robber I on each and take the larger.'),
  complexity: { time: 'O(n)', space: 'O(1)', why: L('兩次線性 DP。試所有組合是 O(2ⁿ)。', 'Two linear DP passes. Trying every subset is O(2ⁿ).') },
  examples: [{ nums: [2, 3, 2] }, { nums: [1, 2, 3, 1] }, { nums: [4, 1, 2, 7, 5, 3, 1] }],
  random: () => ({ nums: Array.from({ length: randInt(3, 6) }, () => randInt(1, 9)) }),
  validate: (x) => (!isObj(x) || !isIntArray(x.nums, 3, 8) || x.nums.some((v) => v < 0 || v > 99) ? err('需要 {"nums": [...]}，3–8 個 0–99 的整數', 'Expected {"nums": [...]}, 3–8 ints in 0–99') : null),
  formatInput: (i) => `nums = [${i.nums.join(', ')}]`,
  toCtx: (i) => i,
  spec: {
    input: (c) => ({ label: L('nums（圍成一圈）', 'nums (in a circle)'), values: c.nums }),
    rows: (c) => [
      { label: L(`情況 A：不搶最後一間，只看 nums[0..${c.nums.length - 2}]`, `case A: skip the last house, nums[0..${c.nums.length - 2}]`), cols: c.nums.length },
      { label: L(`情況 B：不搶第一間，只看 nums[1..${c.nums.length - 1}]`, `case B: skip the first house, nums[1..${c.nums.length - 1}]`), cols: c.nums.length },
    ],
    base: (c) => [[0, 0, 0], [0, 1, c.nums[0]], [1, 0, 0], [1, 1, c.nums[1]]],
    order: (c) => [0, 1].flatMap((r) => Array.from({ length: c.nums.length - 2 }, (_, k) => [r, k + 2] as [number, number])),
    combine: 'max',
    terms: (c, v, r, i) => robTerms(c.nums, r, v, r, i),
    empty: { zone: 'none', label: L('沒有來源', 'no source'), value: 0, why: () => L('一定有來源。', 'There are always sources.') },
    whyNotTerm: (_c, _v, r, i, src) => robWhy(i, src, r),
    cellName: (_c, r, i) => `${r === 0 ? 'A' : 'B'}[${i}]`,
  },
  result: (st) => {
    const n = st.ctx.nums.length;
    return L(`max(A[${n - 1}], B[${n - 1}]) = ${Math.max(num(st.vals[0][n - 1]), num(st.vals[1][n - 1]))}`, `max(A[${n - 1}], B[${n - 1}]) = ${Math.max(num(st.vals[0][n - 1]), num(st.vals[1][n - 1]))}`);
  },
  code: `def rob(self, nums: List[int]) -> int:
    def line(houses):
        dp = [0] * (len(houses) + 1)
        dp[1] = houses[0]
        for i in range(2, len(houses) + 1):
            dp[i] = max(dp[i - 1], dp[i - 2] + houses[i - 1])
        return dp[-1]
    # first and last are neighbours: never take both
    return max(line(nums[:-1]), line(nums[1:]))`,
  lineOf: { init: 4, pick: 6 },
  answer: (st) => {
    const n = st.ctx.nums.length;
    return Math.max(num(st.vals[0][n - 1]), num(st.vals[1][n - 1]));
  },
  verify: ({ nums }, ans) => ans === Math.max(bruteRob(nums.slice(0, -1)), bruteRob(nums.slice(1))),
});

// ---------------------------------------------------------------- 91 Decode Ways

type DwI = { s: string };
export const decodeWays = makeDp<DwI, DwI>({
  id: 'decode-ways',
  number: 91,
  category: 'dp-1d',
  difficulty: 'Medium',
  title: L('解碼方法', 'Decode Ways'),
  description: L('A–Z 編碼成 1–26。給一串數字，有幾種解碼方法？（"06" 這種有前導 0 的不算）', 'A–Z are encoded as 1–26. How many ways can a digit string be decoded? (Codes with a leading 0, like "06", are invalid.)'),
  insight: L('dp[i] = 前 i 個字元的解碼方法數。最後一個字母不是用最後 1 個數字（不能是 0），就是用最後 2 個數字（要在 10–26）。兩種情況加起來：dp[i] = （可以的話）dp[i − 1] + （可以的話）dp[i − 2]。', 'dp[i] = ways to decode the first i characters. The last letter uses either the last digit (not 0) or the last two digits (10–26). Add both cases: dp[i] = dp[i − 1] (if valid) + dp[i − 2] (if valid).'),
  complexity: { time: 'O(n)', space: 'O(1)', why: L('每格算一次，只需要前兩格。遞迴列舉所有切法是 O(2ⁿ)。', 'Each cell once, needing only the last two. Enumerating every split recursively is O(2ⁿ).') },
  examples: [{ s: '226' }, { s: '12' }, { s: '2101' }],
  random: () => ({ s: Array.from({ length: randInt(3, 6) }, () => pick('1122260')).join('').replace(/^0/, '1') }),
  validate: (x) => (!isObj(x) || typeof x.s !== 'string' || !/^\d{1,8}$/.test(x.s) ? err('需要 {"s": "1–8 個數字"}', 'Expected {"s": "1–8 digits"}') : null),
  formatInput: (i) => `s = "${i.s}"`,
  toCtx: (i) => i,
  spec: {
    input: (c) => ({ label: L('s（第 i 格 dp 對應前 i 個字元）', 's (dp cell i = the first i characters)'), values: [...c.s] }),
    rows: (c) => [{ label: L('dp[i] = 前 i 個字元的解碼方法數', 'dp[i] = ways to decode the first i characters'), cols: c.s.length + 1 }],
    base: () => [[0, 0, 1]],
    order: (c) => Array.from({ length: c.s.length }, (_, k) => [0, k + 1] as [number, number]),
    combine: 'sum',
    terms(c, v, _r, i) {
      const out: Term[] = [];
      if (c.s[i - 1] !== '0') out.push({ src: `d0:${i - 1}`, value: num(v[0][i - 1]), why: L(`最後一個 '${c.s[i - 1]}' 單獨當一個字母：dp[${i - 1}] = ${showVal(v[0][i - 1])}`, `the last '${c.s[i - 1]}' alone as a letter: dp[${i - 1}] = ${showVal(v[0][i - 1])}`) });
      const two = c.s.slice(i - 2, i);
      if (i >= 2 && Number(two) >= 10 && Number(two) <= 26) out.push({ src: `d0:${i - 2}`, value: num(v[0][i - 2]), why: L(`最後兩個 "${two}" 合起來當一個字母：dp[${i - 2}] = ${showVal(v[0][i - 2])}`, `the last two "${two}" together as one letter: dp[${i - 2}] = ${showVal(v[0][i - 2])}`) });
      return out;
    },
    empty: {
      zone: 'zero',
      label: L('0 種：接不上', '0 ways: nothing fits'),
      value: 0,
      why: (c, _r, i) => L(`'${c.s[i - 1]}' 不能單獨解碼${i >= 2 ? `，"${c.s.slice(i - 2, i)}" 也不在 10–26` : ''}：dp[${i}] = 0。`, `'${c.s[i - 1]}' cannot stand alone${i >= 2 ? ` and "${c.s.slice(i - 2, i)}" is not in 10–26` : ''}: dp[${i}] = 0.`),
    },
    whyNotTerm(c, _v, _r, i, src) {
      if (src.startsWith('x')) return notDp;
      const j = cellOf(src);
      if (j === i - 1) return L(`'0' 不能單獨當一個字母。`, `'0' cannot be a letter on its own.`);
      if (j === i - 2) return L(`"${c.s.slice(i - 2, i)}" 不在 10–26，不能合成一個字母。`, `"${c.s.slice(i - 2, i)}" is not in 10–26, so it is not one letter.`);
      return L(`最後一個字母只會用掉最後 1 或 2 個數字：來源只有 dp[${i - 1}] 和 dp[${i - 2}]。`, `The last letter uses the last 1 or 2 digits: sources are only dp[${i - 1}] and dp[${i - 2}].`);
    },
    cellName: (_c, _r, i) => `dp[${i}]`,
  },
  result: (st) => L(`共 ${showVal(st.vals[0][st.ctx.s.length])} 種`, `${showVal(st.vals[0][st.ctx.s.length])} ways`),
  code: `def numDecodings(self, s: str) -> int:
    n = len(s)
    dp = [0] * (n + 1)
    dp[0] = 1
    for i in range(1, n + 1):
        if s[i - 1] != "0":
            dp[i] += dp[i - 1]                  # last digit alone
        if i >= 2 and 10 <= int(s[i - 2:i]) <= 26:
            dp[i] += dp[i - 2]                  # last two digits
    return dp[n]`,
  lineOf: { init: 4, use: 7, empty: 9 },
  answer: (st) => st.vals[0][st.ctx.s.length],
  verify({ s }, ans) {
    const f = (i: number): number => (i === s.length ? 1 : s[i] === '0' ? 0 : f(i + 1) + (i + 1 < s.length && Number(s.slice(i, i + 2)) <= 26 ? f(i + 2) : 0));
    return ans === f(0);
  },
});

// ---------------------------------------------------------------- 322 Coin Change

type CcI = { coins: number[]; amount: number };
export const coinChange = makeDp<CcI, CcI>({
  id: 'coin-change',
  number: 322,
  category: 'dp-1d',
  difficulty: 'Medium',
  title: L('零錢兌換', 'Coin Change'),
  description: L('用面額 coins 的硬幣（每種無限多）湊出 amount，最少要幾枚？湊不出來回傳 −1。', 'Using unlimited coins of the given denominations, what is the fewest coins that make amount? Return −1 if impossible.'),
  insight: L('dp[i] = 湊出金額 i 最少要幾枚。最後一枚不論是哪一種面額 c，前面都要先湊出 i − c：dp[i] = min(dp[i − c] + 1)。貪心（先拿最大的）不一定對，例如 coins = [1, 3, 4]、amount = 6。', 'dp[i] = fewest coins for amount i. Whatever the last coin c is, i − c must be made first: dp[i] = min(dp[i − c] + 1). Greedy (largest first) can fail, e.g. coins = [1, 3, 4], amount = 6.'),
  complexity: { time: 'O(amount · k)', space: 'O(amount)', why: L('amount 格，每格試 k 種面額。遞迴列舉所有組合是指數級。', 'amount cells, each trying k coins. Enumerating combinations recursively is exponential.') },
  examples: [{ coins: [1, 3, 4], amount: 6 }, { coins: [2], amount: 3 }, { coins: [1, 2, 5], amount: 11 }],
  random: () => ({ coins: [...new Set([randInt(1, 3), randInt(2, 5), randInt(3, 6)])].sort((a, b) => a - b), amount: randInt(4, 10) }),
  validate(x) {
    if (!isObj(x) || !isIntArray(x.coins, 1, 4) || x.coins.some((v) => v < 1 || v > 12) || new Set(x.coins).size !== x.coins.length) return err('coins 需要 1–4 個不重複的 1–12 整數', 'coins needs 1–4 distinct ints in 1–12');
    if (typeof x.amount !== 'number' || !Number.isInteger(x.amount) || x.amount < 0 || x.amount > 12) return err('amount 需要 0–12', 'amount must be 0–12');
    return null;
  },
  formatInput: (i) => `coins = [${i.coins.join(', ')}], amount = ${i.amount}`,
  toCtx: (i) => i,
  spec: {
    input: (c) => ({ label: L('coins（面額）', 'coins'), values: c.coins }),
    rows: (c) => [{ label: L('dp[i] = 湊出 i 最少要幾枚（∞ = 湊不出來）', 'dp[i] = fewest coins for i (∞ = impossible)'), cols: c.amount + 1 }],
    base: () => [[0, 0, 0]],
    order: (c) => Array.from({ length: c.amount }, (_, k) => [0, k + 1] as [number, number]),
    combine: 'min',
    terms: (c, v, _r, i) =>
      c.coins
        .filter((cn) => cn <= i && v[0][i - cn] !== Infinity)
        .map((cn) => ({ src: `d0:${i - cn}`, value: num(v[0][i - cn]) + 1, why: L(`最後放一枚 ${cn}：dp[${i - cn}] + 1 = ${num(v[0][i - cn]) + 1}`, `last coin ${cn}: dp[${i - cn}] + 1 = ${num(v[0][i - cn]) + 1}`) })),
    empty: { zone: 'inf', label: L('∞ 湊不出來', '∞ impossible'), value: Infinity, why: (_c, _r, i) => L(`每一種面額接上去，剩下的 i − c 都湊不出來（或面額比 ${i} 大）：dp[${i}] = ∞。`, `For every coin, the rest (i − c) is impossible or the coin exceeds ${i}: dp[${i}] = ∞.`) },
    whyNotTerm(c, v, _r, i, src) {
      if (src.startsWith('x')) return L('面額只是參考；要拖的是 dp[i − 面額] 那一格。', 'Coins are just denominations; drag the cell dp[i − coin].');
      const j = cellOf(src);
      if (j >= i) return L(`dp[${j}] 還沒算，或不比 ${i} 小。`, `dp[${j}] is not smaller than ${i}.`);
      if (!c.coins.includes(i - j)) return L(`${i} − ${j} = ${i - j} 不是任何一種面額。`, `${i} − ${j} = ${i - j} is not a coin.`);
      if (v[0][j] === Infinity) return L(`dp[${j}] 是 ∞：${j} 本身就湊不出來。`, `dp[${j}] is ∞: ${j} itself is impossible.`);
      return L('', '');
    },
    cellName: (_c, _r, i) => `dp[${i}]`,
  },
  result: (st) => (st.vals[0][st.ctx.amount] === Infinity ? L('湊不出來：−1', 'Impossible: −1') : L(`最少 ${showVal(st.vals[0][st.ctx.amount])} 枚`, `Fewest: ${showVal(st.vals[0][st.ctx.amount])} coins`)),
  code: `def coinChange(self, coins: List[int], amount: int) -> int:
    dp = [inf] * (amount + 1)
    dp[0] = 0
    for i in range(1, amount + 1):
        for c in coins:
            if c <= i:
                dp[i] = min(dp[i], dp[i - c] + 1)   # last coin is c
    return dp[amount] if dp[amount] != inf else -1`,
  lineOf: { init: 3, pick: 7, empty: 7 },
  answer: (st) => (st.vals[0][st.ctx.amount] === Infinity ? -1 : st.vals[0][st.ctx.amount]),
  verify({ coins, amount }, ans) {
    // BFS over amounts
    const dist = new Map([[0, 0]]);
    const q = [0];
    while (q.length) {
      const a = q.shift()!;
      for (const c of coins) if (a + c <= amount && !dist.has(a + c)) (dist.set(a + c, dist.get(a)! + 1), q.push(a + c));
    }
    return ans === (dist.get(amount) ?? -1);
  },
});

// ---------------------------------------------------------------- 152 Maximum Product Subarray

type MpI = { nums: number[] };
export const maxProductSubarray = makeDp<MpI, MpI>({
  id: 'maximum-product-subarray',
  number: 152,
  category: 'dp-1d',
  difficulty: 'Medium',
  title: L('乘積最大子陣列', 'Maximum Product Subarray'),
  description: L('找出乘積最大的連續子陣列，回傳那個乘積。', 'Find the contiguous subarray with the largest product and return that product.'),
  insight: L('負數會讓最大變最小、最小變最大，所以每個位置同時記「以這裡結尾的最大乘積」和「最小乘積」。新的最大值是三選一：只取 nums[i]、nums[i] × 前一個最大、nums[i] × 前一個最小（負負得正）；最小值也一樣。', 'A negative number flips the largest into the smallest and vice versa, so track both the largest and smallest product ending at each index. The new max is the best of nums[i], nums[i] × previous max, and nums[i] × previous min (negative × negative); the new min likewise.'),
  complexity: { time: 'O(n)', space: 'O(1)', why: L('每個位置算兩個值，只需要前一格。試所有子陣列是 O(n²)。', 'Two values per index, needing only the previous one. Trying every subarray is O(n²).') },
  examples: [{ nums: [2, 3, -2, 4] }, { nums: [-2, 0, -1] }, { nums: [-2, 3, -4] }],
  random: () => ({ nums: Array.from({ length: randInt(3, 6) }, () => randInt(-4, 4)) }),
  validate: (x) => (!isObj(x) || !isIntArray(x.nums, 1, 7) || x.nums.some((v) => Math.abs(v) > 9) ? err('需要 {"nums": [...]}，1–7 個 −9 到 9 的整數', 'Expected {"nums": [...]}, 1–7 ints in −9..9') : null),
  formatInput: (i) => `nums = [${i.nums.join(', ')}]`,
  toCtx: (i) => i,
  spec: {
    input: (c) => ({ label: L('nums', 'nums'), values: c.nums }),
    rows: (c) => [
      { label: L('hi[i] = 以 nums[i] 結尾的最大乘積', 'hi[i] = largest product ending at nums[i]'), cols: c.nums.length },
      { label: L('lo[i] = 以 nums[i] 結尾的最小乘積', 'lo[i] = smallest product ending at nums[i]'), cols: c.nums.length },
    ],
    base: (c) => [[0, 0, c.nums[0]], [1, 0, c.nums[0]]],
    order: (c) => Array.from({ length: c.nums.length - 1 }, (_, k) => [[0, k + 1], [1, k + 1]] as [number, number][]).flat(),
    combine: (r) => (r === 0 ? 'max' : 'min'),
    terms(c, v, _r, i) {
      const n = c.nums[i];
      const z = (x: number) => (Object.is(x, -0) ? 0 : x);
      return [
        { src: `x:${i}`, value: n, why: L(`只取 nums[${i}] 自己 = ${n}`, `nums[${i}] alone = ${n}`) },
        { src: `d0:${i - 1}`, value: z(n * num(v[0][i - 1])), why: L(`nums[${i}] × hi[${i - 1}] = ${n} × ${showVal(v[0][i - 1])} = ${z(n * num(v[0][i - 1]))}`, `nums[${i}] × hi[${i - 1}] = ${n} × ${showVal(v[0][i - 1])} = ${z(n * num(v[0][i - 1]))}`) },
        { src: `d1:${i - 1}`, value: z(n * num(v[1][i - 1])), why: L(`nums[${i}] × lo[${i - 1}] = ${n} × ${showVal(v[1][i - 1])} = ${z(n * num(v[1][i - 1]))}`, `nums[${i}] × lo[${i - 1}] = ${n} × ${showVal(v[1][i - 1])} = ${z(n * num(v[1][i - 1]))}`) },
      ];
    },
    empty: { zone: 'none', label: L('沒有來源', 'no source'), value: 0, why: () => L('一定有來源。', 'There are always sources.') },
    whyNotTerm: (_c, _v, _r, i) => L(`來源只有三個：nums[${i}] 自己、hi[${i - 1}]、lo[${i - 1}]（子陣列要連續，只能接在前一格後面）。`, `Only three sources: nums[${i}] itself, hi[${i - 1}], lo[${i - 1}] (a contiguous subarray can only extend the previous index).`),
    cellName: (_c, r, i) => `${r === 0 ? 'hi' : 'lo'}[${i}]`,
  },
  result: (st) => L(`最大乘積 ${Math.max(...st.vals[0].map(num))}`, `Largest product ${Math.max(...st.vals[0].map(num))}`),
  code: `def maxProduct(self, nums: List[int]) -> int:
    hi = lo = best = nums[0]
    for n in nums[1:]:
        cands = (n, n * hi, n * lo)      # a negative n swaps hi and lo
        hi, lo = max(cands), min(cands)
        best = max(best, hi)
    return best`,
  lineOf: { init: 2, pick: 5 },
  answer: (st) => Math.max(...st.vals[0].map(num)),
  verify({ nums }, ans) {
    let best = -Infinity;
    for (let i = 0; i < nums.length; i++) {
      let p = 1;
      for (let j = i; j < nums.length; j++) best = Math.max(best, (p *= nums[j]));
    }
    return ans === best;
  },
});

// ---------------------------------------------------------------- 139 Word Break

type WbI = { s: string; wordDict: string[] };
export const wordBreak = makeDp<WbI, WbI>({
  id: 'word-break',
  number: 139,
  category: 'dp-1d',
  difficulty: 'Medium',
  title: L('單字拆分', 'Word Break'),
  description: L('字串 s 能不能切成好幾段，每一段都是字典裡的單字（單字可以重複用）？', 'Can s be split into pieces that are all dictionary words (words may repeat)?'),
  insight: L('dp[i] = 前 i 個字元能不能切好。看「最後一段」：如果某個單字 w 剛好是 s 在位置 i 結尾的那一段，而且前面 dp[i − len(w)] 切得開，dp[i] 就是 T。', 'dp[i] = whether the first i characters can be split. Look at the last piece: if some word w ends exactly at i and dp[i − len(w)] is splittable, dp[i] is T.'),
  complexity: { time: 'O(n · m · k)', space: 'O(n)', why: L('n 格，每格試 m 個單字、比對長度最多 k。遞迴試所有切法（沒有記錄）最壞是指數級。', 'n cells, each trying m words compared in up to k characters. Recursion over every split without memo is exponential.') },
  examples: [{ s: 'leetcode', wordDict: ['leet', 'code'] }, { s: 'catsandog', wordDict: ['cats', 'dog', 'sand', 'and', 'cat'] }, { s: 'applepen', wordDict: ['apple', 'pen'] }],
  random() {
    const dict = pick([['ab', 'b', 'abc', 'cd'], ['go', 'od', 'g', 'ood'], ['an', 'a', 'na', 'ban']]);
    const s = Array.from({ length: randInt(2, 3) }, () => pick(dict)).join('').slice(0, 8);
    return { s: Math.random() < 0.25 ? s + 'x' : s, wordDict: dict };
  },
  validate(x) {
    if (!isObj(x) || typeof x.s !== 'string' || !/^[a-z]{1,9}$/.test(x.s)) return err('s 需要 1–9 個小寫字母', 's needs 1–9 lowercase letters');
    if (!Array.isArray(x.wordDict) || x.wordDict.length < 1 || x.wordDict.length > 6 || !x.wordDict.every((w) => typeof w === 'string' && /^[a-z]{1,6}$/.test(w)) || new Set(x.wordDict).size !== x.wordDict.length) return err('wordDict 需要 1–6 個不重複的小寫單字', 'wordDict needs 1–6 distinct lowercase words');
    return null;
  },
  formatInput: (i) => `s = "${i.s}", wordDict = ${JSON.stringify(i.wordDict)}`,
  toCtx: (i) => i,
  spec: {
    input: (c) => ({ label: L('s（dp 第 i 格 = 前 i 個字元）', 's (dp cell i = the first i characters)'), values: [...c.s] }),
    rows: (c) => [{ label: L('dp[i] = 前 i 個字元能不能切好', 'dp[i] = can the first i characters be split'), cols: c.s.length + 1 }],
    base: () => [[0, 0, true]],
    order: (c) => Array.from({ length: c.s.length }, (_, k) => [0, k + 1] as [number, number]),
    combine: 'or',
    terms(c, v, _r, i) {
      const seen = new Set<number>();
      const out: Term[] = [];
      for (const w of c.wordDict) {
        const j = i - w.length;
        if (j < 0 || c.s.slice(j, i) !== w || seen.has(j)) continue;
        seen.add(j);
        out.push({ src: `d0:${j}`, value: v[0][j] === true, why: L(`最後一段是 "${w}"：dp[${j}] = ${showVal(v[0][j])}`, `last piece "${w}": dp[${j}] = ${showVal(v[0][j])}`) });
      }
      return out;
    },
    empty: {
      zone: 'false',
      label: L('F：切不開', 'F: cannot split'),
      value: false,
      why: (_c, _r, i) => L(`沒有單字剛好在位置 ${i} 結尾、而且前面切得開：dp[${i}] = F。`, `No word ends exactly at ${i} with a splittable prefix: dp[${i}] = F.`),
    },
    whyNotTerm(c, _v, _r, i, src) {
      if (src.startsWith('x')) return notDp;
      const j = cellOf(src);
      if (j >= i) return L(`最後一段至少要有一個字元：來源要在 dp[${i}] 左邊。`, `The last piece needs at least one character: the source must be left of dp[${i}].`);
      return L(`s[${j}..${i}) = "${c.s.slice(j, i)}" 不在字典裡。`, `s[${j}..${i}) = "${c.s.slice(j, i)}" is not in the dictionary.`);
    },
    cellName: (_c, _r, i) => `dp[${i}]`,
  },
  result: (st) => L(st.vals[0][st.ctx.s.length] ? 'true：切得開' : 'false：切不開', st.vals[0][st.ctx.s.length] ? 'true: it can be split' : 'false: it cannot'),
  code: `def wordBreak(self, s: str, wordDict: List[str]) -> bool:
    dp = [False] * (len(s) + 1)
    dp[0] = True                          # empty prefix
    for i in range(1, len(s) + 1):
        for w in wordDict:
            j = i - len(w)
            if j >= 0 and s[j:i] == w and dp[j]:
                dp[i] = True              # last piece is w
                break
    return dp[len(s)]`,
  lineOf: { init: 3, pick: 8, empty: 9 },
  answer: (st) => st.vals[0][st.ctx.s.length],
  verify({ s, wordDict }, ans) {
    const f = (i: number): boolean => i === s.length || wordDict.some((w) => s.startsWith(w, i) && f(i + w.length));
    return ans === f(0);
  },
});

// ---------------------------------------------------------------- 300 Longest Increasing Subsequence

type LisI = { nums: number[] };
export const lis = makeDp<LisI, LisI>({
  id: 'longest-increasing-subsequence',
  number: 300,
  category: 'dp-1d',
  difficulty: 'Medium',
  title: L('最長遞增子序列', 'Longest Increasing Subsequence'),
  description: L('找出最長的嚴格遞增子序列（不用連續）的長度。', 'Return the length of the longest strictly increasing subsequence (not necessarily contiguous).'),
  insight: L('dp[i] = 以 nums[i] 結尾的最長遞增子序列長度。nums[i] 可以接在任何「比它小」的 nums[j]（j < i）後面，所以 dp[i] = max(dp[j] + 1)；前面沒有比它小的就只有自己，dp[i] = 1。答案是所有 dp 的最大值。', 'dp[i] = the longest increasing subsequence ending at nums[i]. nums[i] can extend any smaller nums[j] with j < i, so dp[i] = max(dp[j] + 1); if none is smaller, dp[i] = 1. The answer is the largest dp.'),
  complexity: { time: 'O(n²)', space: 'O(n)', why: L('每格看前面所有格子。列舉所有子序列是 O(2ⁿ)。用「耐心排序」加二分搜尋可以做到 O(n log n)。', 'Each cell scans everything before it. Enumerating subsequences is O(2ⁿ). Patience sorting with binary search achieves O(n log n).') },
  examples: [{ nums: [10, 9, 2, 5, 3, 7, 101, 18] }, { nums: [0, 1, 0, 3, 2, 3] }, { nums: [7, 7, 7] }],
  random: () => ({ nums: Array.from({ length: randInt(4, 7) }, () => randInt(1, 9)) }),
  validate: (x) => (!isObj(x) || !isIntArray(x.nums, 1, 8) || x.nums.some((v) => Math.abs(v) > 999) ? err('需要 {"nums": [...]}，1–8 個整數', 'Expected {"nums": [...]}, 1–8 ints') : null),
  formatInput: (i) => `nums = [${i.nums.join(', ')}]`,
  toCtx: (i) => i,
  spec: {
    input: (c) => ({ label: L('nums', 'nums'), values: c.nums }),
    rows: (c) => [{ label: L('dp[i] = 以 nums[i] 結尾的最長遞增子序列長度', 'dp[i] = longest increasing subsequence ending at nums[i]'), cols: c.nums.length }],
    base: () => [[0, 0, 1]],
    order: (c) => Array.from({ length: c.nums.length - 1 }, (_, k) => [0, k + 1] as [number, number]),
    combine: 'max',
    terms: (c, v, _r, i) =>
      c.nums.slice(0, i).flatMap((x, j) => (x < c.nums[i] ? [{ src: `d0:${j}`, value: num(v[0][j]) + 1, why: L(`接在 nums[${j}] = ${x} 後面：dp[${j}] + 1 = ${num(v[0][j]) + 1}`, `extend nums[${j}] = ${x}: dp[${j}] + 1 = ${num(v[0][j]) + 1}`) }] : [])),
    empty: { zone: 'one', label: L('1：只有自己', '1: just itself'), value: 1, why: (c, _r, i) => L(`前面沒有比 ${c.nums[i]} 小的數字，只能自己開始：dp[${i}] = 1。`, `Nothing before is smaller than ${c.nums[i]}, so it starts alone: dp[${i}] = 1.`) },
    whyNotTerm(c, _v, _r, i, src) {
      if (src.startsWith('x')) return notDp;
      const j = cellOf(src);
      if (j >= i) return L('只能接在前面的數字後面。', 'It can only extend an earlier number.');
      return L(`nums[${j}] = ${c.nums[j]} 不比 nums[${i}] = ${c.nums[i]} 小，接上去就不是嚴格遞增。`, `nums[${j}] = ${c.nums[j]} is not smaller than nums[${i}] = ${c.nums[i]}: not strictly increasing.`);
    },
    cellName: (_c, _r, i) => `dp[${i}]`,
  },
  result: (st) => L(`最長 ${Math.max(...st.vals[0].map(num))}`, `Longest: ${Math.max(...st.vals[0].map(num))}`),
  code: `def lengthOfLIS(self, nums: List[int]) -> int:
    dp = [1] * len(nums)                  # each number alone
    for i in range(1, len(nums)):
        for j in range(i):
            if nums[j] < nums[i]:
                dp[i] = max(dp[i], dp[j] + 1)   # extend nums[j]
    return max(dp)`,
  lineOf: { init: 2, pick: 6, empty: 2 },
  answer: (st) => Math.max(...st.vals[0].map(num)),
  verify({ nums }, ans) {
    let best = 0;
    for (let m = 1; m < 1 << nums.length; m++) {
      const sub = nums.filter((_, k) => m & (1 << k));
      if (sub.every((v, k) => k === 0 || sub[k - 1] < v)) best = Math.max(best, sub.length);
    }
    return ans === best;
  },
});

// ---------------------------------------------------------------- 416 Partition Equal Subset Sum

type PsI = { nums: number[] };
type PsC = { nums: number[]; target: number; odd: boolean };
export const partitionEqual = makeDp<PsI, PsC>({
  id: 'partition-equal-subset-sum',
  number: 416,
  category: 'dp-1d',
  difficulty: 'Medium',
  title: L('分割等和子集', 'Partition Equal Subset Sum'),
  description: L('能不能把陣列分成兩組，兩組的總和一樣？', 'Can the array be split into two groups with equal sums?'),
  insight: L('總和是奇數就不可能。否則問題變成：能不能選出一些數字，加起來剛好是總和的一半 target？dp[k][s] = 只用前 k 個數字能不能湊出 s。第 k 個數字 x 只有兩種：不選，看 dp[k − 1][s]；選，看 dp[k − 1][s − x]。', 'An odd total is impossible. Otherwise: can some numbers add up to target = total / 2? dp[k][s] = whether the first k numbers can make s. The k-th number x is skipped (dp[k − 1][s]) or taken (dp[k − 1][s − x]).'),
  complexity: { time: 'O(n · target)', space: 'O(target)', why: L('n 列、每列 target + 1 格；其實只需要上一列，可以壓成一維。試所有子集是 O(2ⁿ)。', 'n rows of target + 1 cells; only the previous row is needed, so it compresses to 1-D. Trying every subset is O(2ⁿ).') },
  examples: [{ nums: [2, 3, 5] }, { nums: [1, 2, 5] }, { nums: [3, 1, 2] }],
  random: () => ({ nums: Array.from({ length: 3 }, () => randInt(1, 5)) }),
  validate: (x) => (!isObj(x) || !isIntArray(x.nums, 1, 4) || x.nums.some((v) => v < 1 || v > 9) || x.nums.reduce((a, b) => a + b, 0) > 16 ? err('需要 {"nums": [...]}，1–4 個 1–9 的整數，總和 ≤ 16', 'Expected {"nums": [...]}, 1–4 ints in 1–9 with total ≤ 16') : null),
  formatInput: (i) => `nums = [${i.nums.join(', ')}]`,
  toCtx({ nums }) {
    const tot = nums.reduce((a, b) => a + b, 0);
    return { nums, target: Math.floor(tot / 2), odd: tot % 2 === 1 };
  },
  spec: {
    input: (c) => ({ label: L(`nums（總和 ${c.nums.reduce((a, b) => a + b, 0)}${c.odd ? '，奇數：不可能' : `，target = ${c.target}`}）`, `nums (total ${c.nums.reduce((a, b) => a + b, 0)}${c.odd ? ', odd: impossible' : `, target = ${c.target}`})`), values: c.nums }),
    rows: (c) => (c.odd ? [{ label: L('總和是奇數，不用填表', 'odd total: no table needed'), cols: 1 }] : Array.from({ length: c.nums.length + 1 }, (_, k) => ({ label: k === 0 ? L('k = 0（什麼都不選）：dp[0][s]，s = 0…target', 'k = 0 (nothing chosen): dp[0][s], s = 0…target') : L(`k = ${k}（多了 nums[${k - 1}] = ${c.nums[k - 1]}）`, `k = ${k} (adds nums[${k - 1}] = ${c.nums[k - 1]})`), cols: c.target + 1 }))),
    base: (c) => (c.odd ? [[0, 0, false]] : Array.from({ length: c.target + 1 }, (_, s) => [0, s, s === 0] as [number, number, boolean])),
    order: (c) => (c.odd ? [] : Array.from({ length: c.nums.length }, (_, k) => Array.from({ length: c.target + 1 }, (_, s) => [k + 1, s] as [number, number])).flat()),
    combine: 'or',
    terms(c, v, r, s) {
      const x = c.nums[r - 1];
      const out: Term[] = [{ src: `d${r - 1}:${s}`, value: v[r - 1][s] === true, why: L(`不選 ${x}：dp[${r - 1}][${s}] = ${showVal(v[r - 1][s])}`, `skip ${x}: dp[${r - 1}][${s}] = ${showVal(v[r - 1][s])}`) }];
      if (s >= x) out.push({ src: `d${r - 1}:${s - x}`, value: v[r - 1][s - x] === true, why: L(`選 ${x}：dp[${r - 1}][${s - x}] = ${showVal(v[r - 1][s - x])}`, `take ${x}: dp[${r - 1}][${s - x}] = ${showVal(v[r - 1][s - x])}`) });
      return out;
    },
    empty: { zone: 'false', label: L('F：湊不出來', 'F: impossible'), value: false, why: (c, r, s) => L(`不選 ${c.nums[r - 1]} 湊不出 ${s}，選了${s >= c.nums[r - 1] ? `剩下的 ${s - c.nums[r - 1]} 也湊不出來` : '又超過'}：F。`, `Skipping ${c.nums[r - 1]} cannot make ${s}, and taking it ${s >= c.nums[r - 1] ? `leaves ${s - c.nums[r - 1]}, also impossible` : 'overshoots'}: F.`) },
    whyNotTerm(c, _v, r, s, src) {
      if (src.startsWith('x')) return notDp;
      const x = c.nums[r - 1];
      if (rowOf(src) !== r - 1) return L(`只能看上一列（k = ${r - 1}）：每個數字只能用一次。`, `Only the previous row (k = ${r - 1}) counts: each number is used once.`);
      return L(`只有兩個來源：dp[${r - 1}][${s}]（不選 ${x}）和 dp[${r - 1}][${s} − ${x}]（選 ${x}）。`, `Only two sources: dp[${r - 1}][${s}] (skip ${x}) and dp[${r - 1}][${s} − ${x}] (take ${x}).`);
    },
    cellName: (_c, r, s) => `dp[${r}][${s}]`,
    extraLayers: (st): Layer[] => [{ kind: 'vars', id: 'v', vars: [{ name: 'target', value: st.ctx.odd ? '—' : st.ctx.target, highlight: true }] }],
  },
  result: (st) => {
    const ok = !st.ctx.odd && st.vals[st.ctx.nums.length][st.ctx.target] === true;
    return L(ok ? 'true：分得成兩組' : 'false：分不成', ok ? 'true: it can be split' : 'false: it cannot');
  },
  code: `def canPartition(self, nums: List[int]) -> bool:
    total = sum(nums)
    if total % 2:
        return False
    target = total // 2
    dp = [[False] * (target + 1) for _ in range(len(nums) + 1)]
    dp[0][0] = True
    for k in range(1, len(nums) + 1):
        x = nums[k - 1]
        for s in range(target + 1):
            dp[k][s] = dp[k - 1][s] or (s >= x and dp[k - 1][s - x])
    return dp[len(nums)][target]`,
  lineOf: { init: 7, pick: 11, empty: 11 },
  answer: (st) => !st.ctx.odd && st.vals[st.ctx.nums.length][st.ctx.target] === true,
  verify({ nums }, ans) {
    const tot = nums.reduce((a, b) => a + b, 0);
    let ok = false;
    for (let m = 0; m < 1 << nums.length; m++) if (2 * nums.reduce((s, v, k) => s + (m & (1 << k) ? v : 0), 0) === tot) ok = true;
    return ans === ok;
  },
});

