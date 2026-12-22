import { pick, randInt } from '../core/engine';
import { L, type CellMark, type L10n, type Layer } from '../core/types';
import { makeDp, showVal, type Term, type Val } from './dpTable';
import { err, isIntArray, isObj } from './helpers';

const num = (v: Val) => v as number;
const rowOf = (src: string) => (src.startsWith('x') ? -1 : Number(src.slice(1, src.indexOf(':'))));
const colOf = (src: string) => Number(src.split(':')[1]);
const notInput = L('上面那一列是輸入資料；DP 的值要從表格裡拖。', 'The top row is the input; DP values come from the table.');
const isStr = (x: unknown, re: RegExp) => typeof x === 'string' && re.test(x);
const range = (n: number) => Array.from({ length: n }, (_, k) => k);
const strHeads = (a: string, b: string) => ({ rowHeads: ['∅', ...a], colHeads: ['∅', ...b] });
/** Row-major order over rows r0..r1, cols c0..c1. */
const cells = (r0: number, r1: number, c0: number, c1: number) => range(r1 - r0 + 1).flatMap((r) => range(c1 - c0 + 1).map((c) => [r + r0, c + c0] as [number, number]));
const t = (src: string, value: number | boolean, why: L10n): Term => ({ src, value, why });

// ---------------------------------------------------------------- 62 Unique Paths

type UpI = { m: number; n: number };
export const uniquePaths = makeDp<UpI, UpI>({
  id: 'unique-paths',
  number: 62,
  category: 'dp-2d',
  difficulty: 'Medium',
  title: L('不同路徑', 'Unique Paths'),
  description: L('機器人在 m × n 網格的左上角，每次只能往右或往下走一格。走到右下角有幾條不同的路？', 'A robot starts at the top-left of an m × n grid and moves only right or down. How many distinct paths reach the bottom-right?'),
  insight: L('走到 (r, c) 的最後一步，不是從上面 (r − 1, c) 下來，就是從左邊 (r, c − 1) 過來，所以 dp[r][c] = dp[r − 1][c] + dp[r][c − 1]。第一列和第一欄都只有 1 條路（一直往右或一直往下）。', 'The last move into (r, c) comes from above (r − 1, c) or from the left (r, c − 1), so dp[r][c] = dp[r − 1][c] + dp[r][c − 1]. The first row and column have exactly 1 path each (straight right or straight down).'),
  complexity: { time: 'O(m · n)', space: 'O(n)', why: L('每格算一次；只需要上一列，可以壓成一維。列舉每條路徑是指數級（共 C(m+n−2, m−1) 條）。', 'Each cell once; only the previous row is needed, so one row suffices. Enumerating paths is exponential (C(m+n−2, m−1) of them).') },
  examples: [{ m: 3, n: 7 }, { m: 3, n: 2 }, { m: 3, n: 3 }],
  random: () => ({ m: randInt(2, 4), n: randInt(2, 5) }),
  validate: (x) => (!isObj(x) || ![x.m, x.n].every((v) => typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 7) ? err('m、n 需要 1–7', 'm and n must be 1–7') : null),
  formatInput: (i) => `m = ${i.m}, n = ${i.n}`,
  toCtx: (i) => i,
  spec: {
    grid: (c) => ({ label: L('dp[r][c] = 走到 (r, c) 的路徑數（列 = r，欄 = c）', 'dp[r][c] = paths to (r, c) (row = r, column = c)'), rowHeads: range(c.m).map(String), colHeads: range(c.n).map(String) }),
    rows: (c) => range(c.m).map(() => ({ label: L('', ''), cols: c.n })),
    base: (c) => [...range(c.n).map((j) => [0, j, 1] as [number, number, number]), ...range(c.m).slice(1).map((r) => [r, 0, 1] as [number, number, number])],
    order: (c) => cells(1, c.m - 1, 1, c.n - 1),
    combine: 'sum',
    terms: (_c, v, r, j) => [
      t(`d${r - 1}:${j}`, num(v[r - 1][j]), L(`從上面 (${r - 1}, ${j}) 下來：${showVal(v[r - 1][j])} 條`, `down from (${r - 1}, ${j}): ${showVal(v[r - 1][j])} paths`)),
      t(`d${r}:${j - 1}`, num(v[r][j - 1]), L(`從左邊 (${r}, ${j - 1}) 過來：${showVal(v[r][j - 1])} 條`, `right from (${r}, ${j - 1}): ${showVal(v[r][j - 1])} paths`)),
    ],
    empty: { zone: 'none', label: L('沒有來源', 'no source'), value: 0, why: () => L('一定有來源。', 'There are always sources.') },
    whyNotTerm: (_c, _v, r, j) => L(`只能往右或往下走：(${r}, ${j}) 只會從上面或左邊來。`, `Moves go only right or down: (${r}, ${j}) is reached only from above or the left.`),
    cellName: (_c, r, j) => `dp[${r}][${j}]`,
  },
  result: (st) => L(`共 ${showVal(st.vals[st.ctx.m - 1][st.ctx.n - 1])} 條路`, `${showVal(st.vals[st.ctx.m - 1][st.ctx.n - 1])} paths`),
  code: `def uniquePaths(self, m: int, n: int) -> int:
    dp = [[1] * n for _ in range(m)]      # first row / column: one path
    for r in range(1, m):
        for c in range(1, n):
            dp[r][c] = dp[r - 1][c] + dp[r][c - 1]   # from above + from the left
    return dp[m - 1][n - 1]`,
  lineOf: { init: 2, use: 5 },
  answer: (st) => st.vals[st.ctx.m - 1][st.ctx.n - 1],
  verify({ m, n }, ans) {
    let c = 1;
    for (let k = 1; k <= m - 1; k++) c = (c * (n - 1 + k)) / k;
    return ans === Math.round(c);
  },
});

// ---------------------------------------------------------------- 1143 Longest Common Subsequence

type LcsI = { text1: string; text2: string };
export const lcs = makeDp<LcsI, LcsI>({
  id: 'longest-common-subsequence',
  number: 1143,
  category: 'dp-2d',
  difficulty: 'Medium',
  title: L('最長公共子序列', 'Longest Common Subsequence'),
  description: L('兩個字串最長的公共子序列（不用連續，但順序要一樣）有多長？', 'How long is the longest subsequence (in order, not necessarily contiguous) common to both strings?'),
  insight: L('dp[i][j] = text1 前 i 個字和 text2 前 j 個字的答案。看最後一個字：如果 text1[i−1] = text2[j−1]，這個字一定可以配對，答案是左上角 dp[i−1][j−1] + 1；不一樣的話，至少有一個用不到，丟掉 text1 的（上面 dp[i−1][j]）或丟掉 text2 的（左邊 dp[i][j−1]），取比較大的。', 'dp[i][j] = the answer for the first i chars of text1 and the first j of text2. Look at the last chars: if text1[i−1] = text2[j−1] they pair up, giving the top-left dp[i−1][j−1] + 1; otherwise one of them is unused, so drop text1’s (above, dp[i−1][j]) or text2’s (left, dp[i][j−1]) and take the larger.'),
  complexity: { time: 'O(m · n)', space: 'O(m · n)', why: L('每格看三個鄰居一次；只要上一列的話可以壓到 O(n)。列舉 text1 所有子序列是 O(2ᵐ · n)。', 'Each cell looks at three neighbours once; keeping only the previous row gives O(n) space. Enumerating every subsequence of text1 is O(2ᵐ · n).') },
  examples: [{ text1: 'abcde', text2: 'ace' }, { text1: 'abc', text2: 'abc' }, { text1: 'abc', text2: 'def' }],
  random: () => ({ text1: Array.from({ length: randInt(3, 5) }, () => pick('abc')).join(''), text2: Array.from({ length: randInt(2, 4) }, () => pick('abc')).join('') }),
  validate: (x) => (!isObj(x) || !isStr(x.text1, /^[a-z]{1,6}$/) || !isStr(x.text2, /^[a-z]{1,6}$/) ? err('text1、text2 需要 1–6 個小寫字母', 'text1 and text2 need 1–6 lowercase letters') : null),
  formatInput: (i) => `text1 = "${i.text1}", text2 = "${i.text2}"`,
  toCtx: (i) => i,
  spec: {
    grid: (c) => ({ label: L('dp[i][j]（列 = text1 前 i 個字，欄 = text2 前 j 個字）', 'dp[i][j] (row = first i chars of text1, column = first j chars of text2)'), ...strHeads(c.text1, c.text2) }),
    rows: (c) => range(c.text1.length + 1).map(() => ({ label: L('', ''), cols: c.text2.length + 1 })),
    base: (c) => [...range(c.text2.length + 1).map((j) => [0, j, 0] as [number, number, number]), ...range(c.text1.length).map((i) => [i + 1, 0, 0] as [number, number, number])],
    order: (c) => cells(1, c.text1.length, 1, c.text2.length),
    combine: 'max',
    terms(c, v, i, j) {
      const a = c.text1[i - 1];
      const b = c.text2[j - 1];
      if (a === b) return [t(`d${i - 1}:${j - 1}`, num(v[i - 1][j - 1]) + 1, L(`'${a}' = '${b}'，配成一對：左上 ${showVal(v[i - 1][j - 1])} + 1 = ${num(v[i - 1][j - 1]) + 1}`, `'${a}' = '${b}' pair up: top-left ${showVal(v[i - 1][j - 1])} + 1 = ${num(v[i - 1][j - 1]) + 1}`))];
      return [
        t(`d${i - 1}:${j}`, num(v[i - 1][j]), L(`丟掉 text1 的 '${a}'：上面 = ${showVal(v[i - 1][j])}`, `drop text1’s '${a}': above = ${showVal(v[i - 1][j])}`)),
        t(`d${i}:${j - 1}`, num(v[i][j - 1]), L(`丟掉 text2 的 '${b}'：左邊 = ${showVal(v[i][j - 1])}`, `drop text2’s '${b}': left = ${showVal(v[i][j - 1])}`)),
      ];
    },
    empty: { zone: 'none', label: L('沒有來源', 'no source'), value: 0, why: () => L('一定有來源。', 'There are always sources.') },
    whyNotTerm(c, _v, i, j, src) {
      const same = c.text1[i - 1] === c.text2[j - 1];
      const r = rowOf(src);
      const k = colOf(src);
      if (same && ((r === i - 1 && k === j) || (r === i && k === j - 1))) return L(`'${c.text1[i - 1]}' 兩邊一樣：直接配對，用左上角 + 1，不會比丟掉一個字差。`, `Both are '${c.text1[i - 1]}': pair them with top-left + 1, never worse than dropping one.`);
      if (!same && r === i - 1 && k === j - 1) return L(`'${c.text1[i - 1]}' ≠ '${c.text2[j - 1]}'，不能配對；看上面或左邊。`, `'${c.text1[i - 1]}' ≠ '${c.text2[j - 1]}' cannot pair; look above or left.`);
      return L('來源只有上面、左邊、左上角這三格。', 'The only sources are above, left and top-left.');
    },
    cellName: (_c, i, j) => `dp[${i}][${j}]`,
  },
  result: (st) => L(`最長 ${showVal(st.vals[st.ctx.text1.length][st.ctx.text2.length])}`, `Longest: ${showVal(st.vals[st.ctx.text1.length][st.ctx.text2.length])}`),
  code: `def longestCommonSubsequence(self, text1: str, text2: str) -> int:
    m, n = len(text1), len(text2)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if text1[i - 1] == text2[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1          # pair them
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])   # drop one
    return dp[m][n]`,
  lineOf: { init: 3, pick: 9 },
  answer: (st) => st.vals[st.ctx.text1.length][st.ctx.text2.length],
  verify({ text1: a, text2: b }, ans) {
    const f = (i: number, j: number): number => (i === a.length || j === b.length ? 0 : a[i] === b[j] ? 1 + f(i + 1, j + 1) : Math.max(f(i + 1, j), f(i, j + 1)));
    return ans === f(0, 0);
  },
});

// ---------------------------------------------------------------- 309 Best Time to Buy and Sell Stock with Cooldown

type CdI = { prices: number[] };
const CD_ROWS = ['hold', 'sold', 'rest'];
export const stockCooldown = makeDp<CdI, CdI>({
  id: 'best-time-stock-cooldown',
  number: 309,
  category: 'dp-2d',
  difficulty: 'Medium',
  title: L('買賣股票的最佳時機含冷凍期', 'Best Time to Buy and Sell Stock with Cooldown'),
  description: L('可以買賣很多次，但手上最多一股，而且賣出的隔天不能買（冷凍一天）。最大利潤是多少？', 'Trade as many times as you like holding at most one share, but after a sale you must wait a day before buying. What is the maximum profit?'),
  insight: L('每天結束時只有三種狀態：hold（手上有股票）、sold（今天剛賣）、rest（沒股票、可以買）。hold 來自「昨天就 hold」或「昨天 rest、今天買」；sold 只能來自「昨天 hold、今天賣」；rest 來自「昨天 rest」或「昨天剛賣、今天冷凍」。每格取最好的來源。', 'Each day ends in one of three states: hold (own a share), sold (just sold today), rest (no share, free to buy). hold comes from yesterday’s hold or from yesterday’s rest plus buying today; sold only from yesterday’s hold plus selling; rest from yesterday’s rest or from yesterday’s sold (today is the cooldown). Each cell takes its best source.'),
  complexity: { time: 'O(n)', space: 'O(1)', why: L('每天算三個狀態，只需要前一天。暴力試每一天買／賣／不動是 O(3ⁿ)。', 'Three states per day, needing only the previous day. Trying buy / sell / wait on every day is O(3ⁿ).') },
  examples: [{ prices: [1, 2, 3, 0, 2] }, { prices: [1] }, { prices: [2, 1, 4, 1, 7] }],
  random: () => ({ prices: Array.from({ length: randInt(4, 6) }, () => randInt(1, 9)) }),
  validate: (x) => (!isObj(x) || !isIntArray(x.prices, 1, 7) || x.prices.some((v) => v < 0 || v > 99) ? err('需要 {"prices": [...]}，1–7 個 0–99 的整數', 'Expected {"prices": [...]}, 1–7 ints in 0–99') : null),
  formatInput: (i) => `prices = [${i.prices.join(', ')}]`,
  toCtx: (i) => i,
  spec: {
    input: (c) => ({ label: L('prices（第 i 天的股價）', 'prices (price on day i)'), values: c.prices }),
    rows: (c) => [
      { label: L('hold[i]：第 i 天結束時手上有股票的最大利潤', 'hold[i]: best profit ending day i holding a share'), cols: c.prices.length },
      { label: L('sold[i]：第 i 天剛賣掉', 'sold[i]: just sold on day i'), cols: c.prices.length },
      { label: L('rest[i]：沒股票、明天可以買', 'rest[i]: no share, free to buy tomorrow'), cols: c.prices.length },
    ],
    base: (c) => [[0, 0, -c.prices[0]], [1, 0, 0], [2, 0, 0]],
    order: (c) => range(c.prices.length - 1).flatMap((k) => [0, 1, 2].map((r) => [r, k + 1] as [number, number])),
    combine: 'max',
    terms(c, v, r, i) {
      const p = c.prices[i];
      const y = i - 1;
      if (r === 0)
        return [
          t(`d0:${y}`, num(v[0][y]), L(`繼續拿著：hold[${y}] = ${showVal(v[0][y])}`, `keep holding: hold[${y}] = ${showVal(v[0][y])}`)),
          t(`d2:${y}`, num(v[2][y]) - p, L(`今天用 ${p} 買進：rest[${y}] − ${p} = ${num(v[2][y]) - p}`, `buy today at ${p}: rest[${y}] − ${p} = ${num(v[2][y]) - p}`)),
        ];
      if (r === 1) return [t(`d0:${y}`, num(v[0][y]) + p, L(`今天用 ${p} 賣掉：hold[${y}] + ${p} = ${num(v[0][y]) + p}`, `sell today at ${p}: hold[${y}] + ${p} = ${num(v[0][y]) + p}`))];
      return [
        t(`d2:${y}`, num(v[2][y]), L(`繼續休息：rest[${y}] = ${showVal(v[2][y])}`, `keep resting: rest[${y}] = ${showVal(v[2][y])}`)),
        t(`d1:${y}`, num(v[1][y]), L(`昨天剛賣、今天冷凍：sold[${y}] = ${showVal(v[1][y])}`, `sold yesterday, cooldown today: sold[${y}] = ${showVal(v[1][y])}`)),
      ];
    },
    empty: { zone: 'none', label: L('沒有來源', 'no source'), value: 0, why: () => L('一定有來源。', 'There are always sources.') },
    whyNotTerm(_c, _v, r, i, src) {
      if (src.startsWith('x')) return L('股價已經算在來源的數字裡了；要拖的是昨天的狀態格。', 'The price is already in the source values; drag yesterday’s state cell.');
      if (colOf(src) !== i - 1) return L(`只看前一天（第 ${i - 1} 天）的狀態。`, `Only the previous day (day ${i - 1}) matters.`);
      return [
        L('hold 只能來自 hold（繼續拿）或 rest（買進）；剛賣的隔天不能買。', 'hold comes only from hold (keep) or rest (buy); you cannot buy the day after a sale.'),
        L('sold 只能來自昨天的 hold（手上要有股票才能賣）。', 'sold comes only from yesterday’s hold (you need a share to sell).'),
        L('rest 只能來自 rest 或 sold；手上有股票就不是 rest。', 'rest comes only from rest or sold; holding a share is not rest.'),
      ][r];
    },
    cellName: (_c, r, i) => `${CD_ROWS[r]}[${i}]`,
  },
  result: (st) => {
    const n = st.ctx.prices.length;
    const best = Math.max(num(st.vals[1][n - 1]), num(st.vals[2][n - 1]));
    return L(`最大利潤 max(sold, rest) = ${best}`, `Max profit max(sold, rest) = ${best}`);
  },
  code: `def maxProfit(self, prices: List[int]) -> int:
    hold, sold, rest = -prices[0], 0, 0
    for p in prices[1:]:
        hold, sold, rest = (
            max(hold, rest - p),      # keep, or buy (not right after a sale)
            hold + p,                 # sell today
            max(rest, sold),          # wait, or cooldown after selling
        )
    return max(sold, rest)`,
  lineOf: { init: 2, pick: 4 },
  answer: (st) => Math.max(num(st.vals[1][st.ctx.prices.length - 1]), num(st.vals[2][st.ctx.prices.length - 1])),
  verify({ prices }, ans) {
    const f = (i: number, holding: boolean): number => (i >= prices.length ? 0 : Math.max(f(i + 1, holding), holding ? prices[i] + f(i + 2, false) : -prices[i] + f(i + 1, true)));
    return ans === f(0, false);
  },
});

// ---------------------------------------------------------------- 518 Coin Change II

type Cc2I = { amount: number; coins: number[] };
export const coinChangeII = makeDp<Cc2I, Cc2I>({
  id: 'coin-change-ii',
  number: 518,
  category: 'dp-2d',
  difficulty: 'Medium',
  title: L('零錢兌換 II', 'Coin Change II'),
  description: L('用面額 coins 的硬幣（每種無限多）湊出 amount，有幾種組合？順序不同算同一種。', 'Using unlimited coins of the given denominations, how many combinations make amount? Order does not matter.'),
  insight: L('為了不重複計算順序，一次只「開放」一種面額：dp[k][a] = 只用前 k 種面額湊出 a 的方法數。對第 k 種面額 c：完全不用它，就是上面 dp[k−1][a]；至少用一枚，就是同一列左邊 dp[k][a−c]（用掉一枚後還可以再用）。兩種加起來。', 'To avoid counting orders twice, unlock one denomination at a time: dp[k][a] = ways to make a with the first k coins. For coin c: never use it, giving dp[k−1][a] above; use at least one, giving dp[k][a−c] in the same row (it may be used again). Add the two.'),
  complexity: { time: 'O(n · amount)', space: 'O(amount)', why: L('n 列、每列 amount + 1 格；只要上一列，可以壓成一維。列舉所有組合是指數級。', 'n rows of amount + 1 cells; one row suffices. Enumerating combinations is exponential.') },
  examples: [{ amount: 5, coins: [1, 2, 5] }, { amount: 3, coins: [2] }, { amount: 4, coins: [1, 2] }],
  random: () => ({ amount: randInt(3, 7), coins: [...new Set([randInt(1, 2), randInt(2, 4), randInt(3, 5)])].sort((a, b) => a - b) }),
  validate(x) {
    if (!isObj(x) || !isIntArray(x.coins, 1, 3) || x.coins.some((v) => v < 1 || v > 10) || new Set(x.coins).size !== x.coins.length) return err('coins 需要 1–3 個不重複的 1–10 整數', 'coins needs 1–3 distinct ints in 1–10');
    if (typeof x.amount !== 'number' || !Number.isInteger(x.amount) || x.amount < 0 || x.amount > 8) return err('amount 需要 0–8', 'amount must be 0–8');
    return null;
  },
  formatInput: (i) => `amount = ${i.amount}, coins = [${i.coins.join(', ')}]`,
  toCtx: (i) => i,
  spec: {
    grid: (c) => ({ label: L('dp[k][a]（列 = 開放到第 k 種面額，欄 = 金額 a）', 'dp[k][a] (row = coins unlocked so far, column = amount a)'), rowHeads: ['—', ...c.coins.map((v) => `+${v}`)], colHeads: range(c.amount + 1).map(String) }),
    rows: (c) => range(c.coins.length + 1).map(() => ({ label: L('', ''), cols: c.amount + 1 })),
    base: (c) => range(c.amount + 1).map((a) => [0, a, a === 0 ? 1 : 0] as [number, number, number]),
    order: (c) => cells(1, c.coins.length, 0, c.amount),
    combine: 'sum',
    skipZero: true,
    terms(c, v, k, a) {
      const cn = c.coins[k - 1];
      const out = [t(`d${k - 1}:${a}`, num(v[k - 1][a]), L(`不用 ${cn}：上面 dp[${k - 1}][${a}] = ${showVal(v[k - 1][a])}`, `no ${cn}: above dp[${k - 1}][${a}] = ${showVal(v[k - 1][a])}`))];
      if (a >= cn) out.push(t(`d${k}:${a - cn}`, num(v[k][a - cn]), L(`至少用一枚 ${cn}：左邊 dp[${k}][${a - cn}] = ${showVal(v[k][a - cn])}`, `at least one ${cn}: left dp[${k}][${a - cn}] = ${showVal(v[k][a - cn])}`)));
      return out;
    },
    empty: { zone: 'zero', label: L('0 種', '0 ways'), value: 0, why: (c, k, a) => L(`不用 ${c.coins[k - 1]} 湊不出 ${a}，用了${a >= c.coins[k - 1] ? `剩下的 ${a - c.coins[k - 1]} 也湊不出來` : '又超過'}：0 種。`, `Without ${c.coins[k - 1]} there is no way to make ${a}, and using it ${a >= c.coins[k - 1] ? `leaves ${a - c.coins[k - 1]}, also impossible` : 'overshoots'}: 0 ways.`) },
    whyNotTerm(c, _v, k, a, src) {
      const cn = c.coins[k - 1];
      if (rowOf(src) === k && colOf(src) !== a - cn) return L(`同一列只能往左跳一枚 ${cn}：dp[${k}][${a} − ${cn}]。`, `In this row you can only step back one ${cn}: dp[${k}][${a} − ${cn}].`);
      return L(`來源只有上面 dp[${k - 1}][${a}]（不用 ${cn}）和同一列 dp[${k}][${a} − ${cn}]（再用一枚 ${cn}）。`, `Sources: dp[${k - 1}][${a}] above (no ${cn}) and dp[${k}][${a} − ${cn}] in this row (one more ${cn}).`);
    },
    cellName: (_c, k, a) => `dp[${k}][${a}]`,
  },
  result: (st) => L(`共 ${showVal(st.vals[st.ctx.coins.length][st.ctx.amount])} 種`, `${showVal(st.vals[st.ctx.coins.length][st.ctx.amount])} combinations`),
  code: `def change(self, amount: int, coins: List[int]) -> int:
    n = len(coins)
    dp = [[0] * (amount + 1) for _ in range(n + 1)]
    dp[0][0] = 1
    for k in range(1, n + 1):
        c = coins[k - 1]
        for a in range(amount + 1):
            dp[k][a] = dp[k - 1][a]              # never use c
            if a >= c:
                dp[k][a] += dp[k][a - c]         # use c at least once
    return dp[n][amount]`,
  lineOf: { init: 4, use: 8, empty: 8 },
  answer: (st) => st.vals[st.ctx.coins.length][st.ctx.amount],
  verify({ amount, coins }, ans) {
    const f = (k: number, a: number): number => (a === 0 ? 1 : k === coins.length ? 0 : f(k + 1, a) + (a >= coins[k] ? f(k, a - coins[k]) : 0));
    return ans === f(0, amount);
  },
});

// ---------------------------------------------------------------- 494 Target Sum

type TsI = { nums: number[]; target: number };
type TsC = TsI & { total: number; P: number; bad: boolean };
export const targetSum = makeDp<TsI, TsC>({
  id: 'target-sum',
  number: 494,
  category: 'dp-2d',
  difficulty: 'Medium',
  title: L('目標和', 'Target Sum'),
  description: L('在每個數字前面放 + 或 −，有幾種放法讓總和等於 target？', 'Put + or − before each number. How many ways make the total equal target?'),
  insight: L('放 + 的那組總和叫 P，放 − 的叫 N：P − N = target，P + N = total，所以 P = (total + target) / 2。問題變成「挑出一些數字，總和剛好是 P，有幾種挑法」。dp[k][s] = 只看前 k 個數字、湊出 s 的方法數：第 k 個數字 x 放 −（不挑），看上面 dp[k−1][s]；放 +（挑），看 dp[k−1][s−x]。', 'Call the + group’s sum P and the − group’s N: P − N = target and P + N = total, so P = (total + target) / 2. Now count subsets summing to P. dp[k][s] = ways the first k numbers make s: number x gets − (not chosen), giving dp[k−1][s], or + (chosen), giving dp[k−1][s−x].'),
  complexity: { time: 'O(n · P)', space: 'O(P)', why: L('n 列、每列 P + 1 格。暴力試每個數字的 +/− 是 O(2ⁿ)。', 'n rows of P + 1 cells. Trying + / − for every number is O(2ⁿ).') },
  examples: [{ nums: [1, 1, 1, 1, 1], target: 3 }, { nums: [1], target: 1 }, { nums: [2, 1, 3], target: 0 }],
  random: () => ({ nums: Array.from({ length: randInt(3, 4) }, () => randInt(1, 3)), target: randInt(0, 3) }),
  validate(x) {
    if (!isObj(x) || !isIntArray(x.nums, 1, 5) || x.nums.some((v) => v < 0 || v > 9) || x.nums.reduce((a, b) => a + b, 0) > 12) return err('nums 需要 1–5 個 0–9 的整數，總和 ≤ 12', 'nums needs 1–5 ints in 0–9 with total ≤ 12');
    if (typeof x.target !== 'number' || !Number.isInteger(x.target) || Math.abs(x.target) > 12) return err('target 需要 −12 到 12', 'target must be −12..12');
    return null;
  },
  formatInput: (i) => `nums = [${i.nums.join(', ')}], target = ${i.target}`,
  toCtx(i) {
    const total = i.nums.reduce((a, b) => a + b, 0);
    const bad = Math.abs(i.target) > total || (total + i.target) % 2 !== 0;
    return { ...i, total, P: bad ? 0 : (total + i.target) / 2, bad };
  },
  spec: {
    input: (c) => ({ label: c.bad ? L(`nums（total = ${c.total}；total + target 是奇數或 |target| > total：0 種）`, `nums (total = ${c.total}; total + target is odd or |target| > total: 0 ways)`) : L(`nums（total = ${c.total}，P = (${c.total} + ${c.target}) / 2 = ${c.P}）`, `nums (total = ${c.total}, P = (${c.total} + ${c.target}) / 2 = ${c.P})`), values: c.nums }),
    grid: (c) => ({ label: L('dp[k][s]（列 = 看到第 k 個數字，欄 = 放 + 的那組總和 s）', 'dp[k][s] (row = first k numbers, column = sum s of the + group)'), rowHeads: ['—', ...c.nums.map(String)], colHeads: range(c.P + 1).map(String) }),
    rows: (c) => range(c.bad ? 1 : c.nums.length + 1).map(() => ({ label: L('', ''), cols: c.P + 1 })),
    base: (c) => (c.bad ? [[0, 0, 0]] : range(c.P + 1).map((s) => [0, s, s === 0 ? 1 : 0] as [number, number, number])),
    order: (c) => (c.bad ? [] : cells(1, c.nums.length, 0, c.P)),
    combine: 'sum',
    skipZero: true,
    terms(c, v, k, s) {
      const x = c.nums[k - 1];
      const out = [t(`d${k - 1}:${s}`, num(v[k - 1][s]), L(`${x} 放 −：上面 dp[${k - 1}][${s}] = ${showVal(v[k - 1][s])}`, `${x} gets −: above dp[${k - 1}][${s}] = ${showVal(v[k - 1][s])}`))];
      if (s >= x) out.push(t(`d${k - 1}:${s - x}`, num(v[k - 1][s - x]), L(`${x} 放 +：dp[${k - 1}][${s - x}] = ${showVal(v[k - 1][s - x])}`, `${x} gets +: dp[${k - 1}][${s - x}] = ${showVal(v[k - 1][s - x])}`)));
      return out;
    },
    empty: { zone: 'zero', label: L('0 種', '0 ways'), value: 0, why: (_c, _k, s) => L(`兩個來源都是 0：前面的數字湊不出需要的總和，dp = 0（+ 組總和 ${s}）。`, `Both sources are 0: the earlier numbers cannot make what is needed, so dp = 0 (+ group sum ${s}).`) },
    whyNotTerm(c, _v, k, s, src) {
      if (src.startsWith('x')) return notInput;
      const x = c.nums[k - 1];
      if (rowOf(src) !== k - 1) return L(`只看上一列：每個數字只用一次。`, 'Only the previous row: each number is used once.');
      return L(`來源只有 dp[${k - 1}][${s}]（${x} 放 −）和 dp[${k - 1}][${s} − ${x}]（${x} 放 +）。`, `Sources: dp[${k - 1}][${s}] (${x} gets −) and dp[${k - 1}][${s} − ${x}] (${x} gets +).`);
    },
    cellName: (_c, k, s) => `dp[${k}][${s}]`,
  },
  result: (st) => L(`共 ${st.ctx.bad ? 0 : showVal(st.vals[st.ctx.nums.length][st.ctx.P])} 種`, `${st.ctx.bad ? 0 : showVal(st.vals[st.ctx.nums.length][st.ctx.P])} ways`),
  code: `def findTargetSumWays(self, nums: List[int], target: int) -> int:
    total = sum(nums)
    if abs(target) > total or (total + target) % 2:
        return 0
    P = (total + target) // 2              # sum of the + group
    dp = [[0] * (P + 1) for _ in range(len(nums) + 1)]
    dp[0][0] = 1
    for k in range(1, len(nums) + 1):
        x = nums[k - 1]
        for s in range(P + 1):
            dp[k][s] = dp[k - 1][s] + (dp[k - 1][s - x] if s >= x else 0)
    return dp[len(nums)][P]`,
  lineOf: { init: 7, use: 11, empty: 11 },
  answer: (st) => (st.ctx.bad ? 0 : st.vals[st.ctx.nums.length][st.ctx.P]),
  verify({ nums, target }, ans) {
    let n = 0;
    for (let m = 0; m < 1 << nums.length; m++) if (nums.reduce((s, v, k) => s + (m & (1 << k) ? v : -v), 0) === target) n++;
    return ans === n;
  },
});

// ---------------------------------------------------------------- 97 Interleaving String

type IlI = { s1: string; s2: string; s3: string };
type IlC = IlI & { bad: boolean };
export const interleaving = makeDp<IlI, IlC>({
  id: 'interleaving-string',
  number: 97,
  category: 'dp-2d',
  difficulty: 'Medium',
  title: L('交錯字串', 'Interleaving String'),
  description: L('s3 能不能由 s1 和 s2 交錯組成（各自的字元順序不變）？', 'Can s3 be formed by interleaving s1 and s2 (each keeping its own order)?'),
  insight: L('dp[i][j] = s1 前 i 個字和 s2 前 j 個字，能不能拼出 s3 前 i + j 個字。s3 的最後一個字 s3[i+j−1] 不是來自 s1[i−1]（那前面要 dp[i−1][j] 可以），就是來自 s2[j−1]（要 dp[i][j−1] 可以）。', 'dp[i][j] = whether the first i chars of s1 and the first j of s2 can form the first i + j chars of s3. The last char s3[i+j−1] came either from s1[i−1] (then dp[i−1][j] must hold) or from s2[j−1] (then dp[i][j−1] must hold).'),
  complexity: { time: 'O(m · n)', space: 'O(n)', why: L('每格看兩個鄰居。遞迴不記錄會重複走同樣的 (i, j)，最壞 O(2^(m+n))。', 'Each cell checks two neighbours. Recursion without memo revisits the same (i, j): O(2^(m+n)) worst case.') },
  examples: [{ s1: 'abc', s2: 'db', s3: 'adbbc' }, { s1: 'ab', s2: 'bc', s3: 'bbac' }, { s1: 'aa', s2: 'ab', s3: 'aaba' }],
  random() {
    const s1 = Array.from({ length: randInt(2, 3) }, () => pick('ab')).join('');
    const s2 = Array.from({ length: randInt(1, 3) }, () => pick('abc')).join('');
    const a = [...s1];
    const b = [...s2];
    let s3 = '';
    while (a.length || b.length) s3 += (b.length && (!a.length || Math.random() < 0.5) ? b : a).shift();
    if (Math.random() < 0.3) s3 = [...s3].reverse().join('');
    return { s1, s2, s3 };
  },
  validate: (x) => (!isObj(x) || !isStr(x.s1, /^[a-z]{0,4}$/) || !isStr(x.s2, /^[a-z]{0,4}$/) || !isStr(x.s3, /^[a-z]{0,8}$/) ? err('s1、s2 需要 0–4 個小寫字母，s3 0–8 個', 's1 and s2 need 0–4 lowercase letters, s3 0–8') : null),
  formatInput: (i) => `s1 = "${i.s1}", s2 = "${i.s2}", s3 = "${i.s3}"`,
  toCtx: (i) => ({ ...i, bad: i.s3.length !== i.s1.length + i.s2.length }),
  spec: {
    input: (c) => ({ label: c.bad ? L('s3（長度不等於 s1 + s2：一定是 false）', 's3 (length ≠ s1 + s2: always false)') : L('s3（dp[i][j] 對應 s3 前 i + j 個字）', 's3 (dp[i][j] covers its first i + j chars)'), values: [...c.s3] }),
    grid: (c) => ({ label: L('dp[i][j]（列 = 用掉 s1 前 i 個字，欄 = 用掉 s2 前 j 個字）', 'dp[i][j] (row = first i chars of s1 used, column = first j chars of s2 used)'), ...strHeads(c.s1, c.s2) }),
    rows: (c) => range(c.bad ? 1 : c.s1.length + 1).map(() => ({ label: L('', ''), cols: c.bad ? 1 : c.s2.length + 1 })),
    base: (c) => [[0, 0, !c.bad]],
    order: (c) => (c.bad ? [] : cells(0, c.s1.length, 0, c.s2.length).slice(1)),
    combine: 'or',
    terms(c, v, i, j) {
      const want = c.s3[i + j - 1];
      const out: Term[] = [];
      if (i > 0 && c.s1[i - 1] === want) out.push(t(`d${i - 1}:${j}`, v[i - 1][j] === true, L(`s3[${i + j - 1}] = '${want}' 取自 s1[${i - 1}]：上面 = ${showVal(v[i - 1][j])}`, `s3[${i + j - 1}] = '${want}' from s1[${i - 1}]: above = ${showVal(v[i - 1][j])}`)));
      if (j > 0 && c.s2[j - 1] === want) out.push(t(`d${i}:${j - 1}`, v[i][j - 1] === true, L(`s3[${i + j - 1}] = '${want}' 取自 s2[${j - 1}]：左邊 = ${showVal(v[i][j - 1])}`, `s3[${i + j - 1}] = '${want}' from s2[${j - 1}]: left = ${showVal(v[i][j - 1])}`)));
      return out;
    },
    empty: {
      zone: 'false',
      label: L('F：拼不出來', 'F: impossible'),
      value: false,
      why: (c, i, j) => L(`s3[${i + j - 1}] = '${c.s3[i + j - 1]}'：接得上的來源都是 F，或 s1[${i - 1}]、s2[${j - 1}] 都不是這個字：F。`, `s3[${i + j - 1}] = '${c.s3[i + j - 1]}': every matching source is F, or neither s1[${i - 1}] nor s2[${j - 1}] is this char: F.`),
    },
    whyNotTerm(c, _v, i, j, src) {
      if (src.startsWith('x')) return notInput;
      const want = c.s3[i + j - 1];
      const r = rowOf(src);
      const k = colOf(src);
      if (r === i - 1 && k === j) return L(`s1[${i - 1}] = '${c.s1[i - 1]}' 不是 s3[${i + j - 1}] = '${want}'，不能從上面來。`, `s1[${i - 1}] = '${c.s1[i - 1]}' is not s3[${i + j - 1}] = '${want}', so not from above.`);
      if (r === i && k === j - 1) return L(`s2[${j - 1}] = '${c.s2[j - 1]}' 不是 s3[${i + j - 1}] = '${want}'，不能從左邊來。`, `s2[${j - 1}] = '${c.s2[j - 1]}' is not s3[${i + j - 1}] = '${want}', so not from the left.`);
      return L('最後一個字只會來自 s1 或 s2：來源只有上面和左邊。', 'The last char comes from s1 or s2: only above and left are sources.');
    },
    cellName: (_c, i, j) => `dp[${i}][${j}]`,
  },
  result: (st) => {
    const ok = !st.ctx.bad && st.vals[st.ctx.s1.length][st.ctx.s2.length] === true;
    return L(ok ? 'true：拼得出來' : 'false：拼不出來', ok ? 'true: it interleaves' : 'false: it does not');
  },
  code: `def isInterleave(self, s1: str, s2: str, s3: str) -> bool:
    m, n = len(s1), len(s2)
    if m + n != len(s3):
        return False
    dp = [[False] * (n + 1) for _ in range(m + 1)]
    dp[0][0] = True
    for i in range(m + 1):
        for j in range(n + 1):
            k = i + j - 1                          # last char of s3 used
            if i > 0 and s1[i - 1] == s3[k] and dp[i - 1][j]:
                dp[i][j] = True                    # it came from s1
            if j > 0 and s2[j - 1] == s3[k] and dp[i][j - 1]:
                dp[i][j] = True                    # it came from s2
    return dp[m][n]`,
  lineOf: { init: 6, pick: 11, empty: 9 },
  answer: (st) => !st.ctx.bad && st.vals[st.ctx.s1.length][st.ctx.s2.length] === true,
  verify({ s1, s2, s3 }, ans) {
    const f = (i: number, j: number): boolean => (i + j === s3.length ? i === s1.length && j === s2.length : (i < s1.length && s1[i] === s3[i + j] && f(i + 1, j)) || (j < s2.length && s2[j] === s3[i + j] && f(i, j + 1)));
    return ans === (s3.length === s1.length + s2.length && f(0, 0));
  },
});

// ---------------------------------------------------------------- 329 Longest Increasing Path in a Matrix

type LipI = { matrix: number[][] };
const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
export const longestIncreasingPath = makeDp<LipI, LipI>({
  id: 'longest-increasing-path-matrix',
  number: 329,
  category: 'dp-2d',
  difficulty: 'Hard',
  title: L('矩陣中的最長遞增路徑', 'Longest Increasing Path in a Matrix'),
  description: L('在矩陣裡上下左右移動，每一步都要走到更大的數字。最長的路徑有幾格？', 'Moving up, down, left or right, each step must go to a strictly larger number. How many cells are on the longest path?'),
  insight: L('dp[r][c] = 從 (r, c) 出發的最長遞增路徑。下一步只能走到比它大的鄰居，所以 dp[r][c] = 1 + max(比它大的鄰居的 dp)；沒有比它大的鄰居就是 1。比較大的格子要先算好，所以從最大的數字往小的數字填（等同 DFS + 記憶化）。', 'dp[r][c] = the longest increasing path starting at (r, c). The next step goes only to a larger neighbour, so dp[r][c] = 1 + max(dp of larger neighbours), or 1 if none is larger. Larger cells must be done first, so fill from the largest value down (the same as DFS with memoization).'),
  complexity: { time: 'O(m · n)', space: 'O(m · n)', why: L('每格算一次、看 4 個鄰居（這裡先排序，多一個 log）。從每格出發做 DFS 但不記錄是指數級。', 'Each cell once with 4 neighbours (sorting here adds a log factor). DFS from every cell without memo is exponential.') },
  examples: [{ matrix: [[9, 9, 4], [6, 6, 8], [2, 1, 1]] }, { matrix: [[3, 4, 5], [3, 2, 6], [2, 2, 1]] }, { matrix: [[1]] }],
  random: () => ({ matrix: Array.from({ length: randInt(2, 3) }, () => Array.from({ length: 3 }, () => randInt(1, 9))) }),
  validate: (x) => (!isObj(x) || !Array.isArray(x.matrix) || x.matrix.length < 1 || x.matrix.length > 4 || !x.matrix.every((r) => isIntArray(r, 1, 4) && r.length === (x.matrix as unknown[][])[0].length && r.every((v: number) => v >= 0 && v <= 99)) ? err('matrix 需要 1–4 列、每列 1–4 個 0–99 的整數，列長一樣', 'matrix needs 1–4 equal rows of 1–4 ints in 0–99') : null),
  formatInput: (i) => `matrix = ${JSON.stringify(i.matrix)}`,
  toCtx: (i) => i,
  spec: {
    grid: (c) => ({ label: L('dp[r][c] = 從 (r, c) 出發的最長遞增路徑', 'dp[r][c] = longest increasing path starting at (r, c)'), rowHeads: range(c.matrix.length).map(String), colHeads: range(c.matrix[0].length).map(String) }),
    rows: (c) => c.matrix.map(() => ({ label: L('', ''), cols: c.matrix[0].length })),
    base: () => [],
    order: (c) => makeOrder(c),
    combine: 'max',
    terms: (c, v, r, j) =>
      DIRS.flatMap(([dr, dc]) => {
        const y = r + dr;
        const x = j + dc;
        if (y < 0 || x < 0 || y >= c.matrix.length || x >= c.matrix[0].length || c.matrix[y][x] <= c.matrix[r][j]) return [];
        return [t(`d${y}:${x}`, num(v[y][x]) + 1, L(`走到 (${y}, ${x}) 的 ${c.matrix[y][x]}：dp + 1 = ${num(v[y][x]) + 1}`, `step to ${c.matrix[y][x]} at (${y}, ${x}): dp + 1 = ${num(v[y][x]) + 1}`))];
      }),
    empty: { zone: 'one', label: L('1：沒有更大的鄰居', '1: no larger neighbour'), value: 1, why: (c, r, j) => L(`(${r}, ${j}) 的 ${c.matrix[r][j]} 四周沒有更大的數字，路徑只有自己：1。`, `${c.matrix[r][j]} at (${r}, ${j}) has no larger neighbour, so the path is just itself: 1.`) },
    whyNotTerm(c, _v, r, j, src) {
      const y = rowOf(src);
      const x = colOf(src);
      if (Math.abs(y - r) + Math.abs(x - j) !== 1) return L('只能走上下左右相鄰的格子。', 'Only up / down / left / right neighbours.');
      return L(`${c.matrix[y][x]} 不比 ${c.matrix[r][j]} 大，不能走過去。`, `${c.matrix[y][x]} is not larger than ${c.matrix[r][j]}; you cannot step there.`);
    },
    cellName: (c, r, j) => `dp[${r}][${j}]（${c.matrix[r][j]}）`,
    extraLayers: (st): Layer[] =>
      st.ctx.matrix.map((row, r) => {
        const marks: Record<number, CellMark> = {};
        const at = st.done ? null : makeOrder(st.ctx)[st.k];
        if (at && at[0] === r) marks[at[1]] = 'focus';
        return { kind: 'array', id: `m${r}`, label: r === 0 ? L('matrix（黃 = 現在這一格；從最大的數字往小的填）', 'matrix (yellow = current cell; fill from the largest value down)') : L('', ''), values: row, marks, compact: true, gapBefore: r === 0 };
      }),
  },
  result: (st) => L(`最長 ${Math.max(...st.vals.flat().map(num))} 格`, `Longest: ${Math.max(...st.vals.flat().map(num))} cells`),
  code: `def longestIncreasingPath(self, matrix: List[List[int]]) -> int:
    R, C = len(matrix), len(matrix[0])
    dp = [[1] * C for _ in range(R)]
    # larger cells first, so their answers are ready
    for v, r, c in sorted(((matrix[r][c], r, c) for r in range(R) for c in range(C)), reverse=True):
        for y, x in ((r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)):
            if 0 <= y < R and 0 <= x < C and matrix[y][x] > v:
                dp[r][c] = max(dp[r][c], dp[y][x] + 1)
    return max(max(row) for row in dp)`,
  lineOf: { init: 3, pick: 8, empty: 3 },
  answer: (st) => Math.max(...st.vals.flat().map(num)),
  verify({ matrix }, ans) {
    const f = (r: number, c: number): number => 1 + Math.max(0, ...DIRS.map(([dr, dc]) => [r + dr, c + dc]).filter(([y, x]) => y >= 0 && x >= 0 && y < matrix.length && x < matrix[0].length && matrix[y][x] > matrix[r][c]).map(([y, x]) => f(y, x)));
    return ans === Math.max(...matrix.flatMap((row, r) => row.map((_, c) => f(r, c))));
  },
});
function makeOrder(c: LipI): [number, number][] {
  return cells(0, c.matrix.length - 1, 0, c.matrix[0].length - 1)
    .map((p, k) => ({ p, k }))
    .sort((a, b) => c.matrix[b.p[0]][b.p[1]] - c.matrix[a.p[0]][a.p[1]] || a.k - b.k)
    .map((x) => x.p);
}

// ---------------------------------------------------------------- 115 Distinct Subsequences

type DsI = { s: string; t: string };
export const distinctSubsequences = makeDp<DsI, DsI>({
  id: 'distinct-subsequences',
  number: 115,
  category: 'dp-2d',
  difficulty: 'Hard',
  title: L('不同的子序列', 'Distinct Subsequences'),
  description: L('s 裡有幾個不同位置組成的子序列剛好等於 t？', 'How many distinct subsequences of s (by position) equal t?'),
  insight: L('dp[i][j] = s 前 i 個字裡，有幾種方法拼出 t 前 j 個字。s[i−1] 永遠可以不用：上面 dp[i−1][j]；如果 s[i−1] = t[j−1]，也可以拿它配 t 的最後一個字：左上 dp[i−1][j−1]。兩種加起來。t 是空字串時只有 1 種（什麼都不選）。', 'dp[i][j] = ways the first i chars of s spell the first j of t. s[i−1] can always be skipped: dp[i−1][j] above; if s[i−1] = t[j−1] it can also match t’s last char: dp[i−1][j−1] top-left. Add them. An empty t has exactly 1 way (choose nothing).'),
  complexity: { time: 'O(m · n)', space: 'O(n)', why: L('每格看兩個鄰居。列舉 s 的所有子序列是 O(2ᵐ)。', 'Each cell checks two neighbours. Enumerating every subsequence of s is O(2ᵐ).') },
  examples: [{ s: 'babgbag', t: 'bag' }, { s: 'abcb', t: 'ab' }, { s: 'aaa', t: 'aa' }],
  random: () => ({ s: Array.from({ length: randInt(4, 6) }, () => pick('ab')).join(''), t: Array.from({ length: 2 }, () => pick('ab')).join('') }),
  validate: (x) => (!isObj(x) || !isStr(x.s, /^[a-z]{1,7}$/) || !isStr(x.t, /^[a-z]{1,3}$/) ? err('s 需要 1–7 個小寫字母，t 1–3 個', 's needs 1–7 lowercase letters, t 1–3') : null),
  formatInput: (i) => `s = "${i.s}", t = "${i.t}"`,
  toCtx: (i) => i,
  spec: {
    grid: (c) => ({ label: L('dp[i][j]（列 = s 前 i 個字，欄 = t 前 j 個字）', 'dp[i][j] (row = first i chars of s, column = first j chars of t)'), ...strHeads(c.s, c.t) }),
    rows: (c) => range(c.s.length + 1).map(() => ({ label: L('', ''), cols: c.t.length + 1 })),
    base: (c) => [...range(c.s.length + 1).map((i) => [i, 0, 1] as [number, number, number]), ...range(c.t.length).map((j) => [0, j + 1, 0] as [number, number, number])],
    order: (c) => cells(1, c.s.length, 1, c.t.length),
    combine: 'sum',
    skipZero: true,
    terms(c, v, i, j) {
      const out = [t(`d${i - 1}:${j}`, num(v[i - 1][j]), L(`不用 s[${i - 1}] = '${c.s[i - 1]}'：上面 = ${showVal(v[i - 1][j])}`, `skip s[${i - 1}] = '${c.s[i - 1]}': above = ${showVal(v[i - 1][j])}`))];
      if (c.s[i - 1] === c.t[j - 1]) out.push(t(`d${i - 1}:${j - 1}`, num(v[i - 1][j - 1]), L(`用 s[${i - 1}] 配 t[${j - 1}] = '${c.t[j - 1]}'：左上 = ${showVal(v[i - 1][j - 1])}`, `match s[${i - 1}] with t[${j - 1}] = '${c.t[j - 1]}': top-left = ${showVal(v[i - 1][j - 1])}`)));
      return out;
    },
    empty: { zone: 'zero', label: L('0 種', '0 ways'), value: 0, why: (_c, i, j) => L(`來源都是 0：s 前 ${i} 個字拼不出 t 前 ${j} 個字。`, `Every source is 0: the first ${i} chars of s cannot spell the first ${j} of t.`) },
    whyNotTerm(c, _v, i, j, src) {
      if (rowOf(src) === i - 1 && colOf(src) === j - 1) return L(`s[${i - 1}] = '${c.s[i - 1]}' ≠ t[${j - 1}] = '${c.t[j - 1]}'，不能配對。`, `s[${i - 1}] = '${c.s[i - 1]}' ≠ t[${j - 1}] = '${c.t[j - 1]}', so they cannot match.`);
      return L('來源只有上面（不用 s 的這個字）和左上（用它配 t 的最後一個字）。', 'Sources: above (skip this char of s) and top-left (match it with t’s last char).');
    },
    cellName: (_c, i, j) => `dp[${i}][${j}]`,
  },
  result: (st) => L(`共 ${showVal(st.vals[st.ctx.s.length][st.ctx.t.length])} 個`, `${showVal(st.vals[st.ctx.s.length][st.ctx.t.length])} subsequences`),
  code: `def numDistinct(self, s: str, t: str) -> int:
    m, n = len(s), len(t)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m + 1):
        dp[i][0] = 1                              # empty t: choose nothing
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            dp[i][j] = dp[i - 1][j]               # skip s[i-1]
            if s[i - 1] == t[j - 1]:
                dp[i][j] += dp[i - 1][j - 1]      # use it for t[j-1]
    return dp[m][n]`,
  lineOf: { init: 5, use: 8, empty: 8 },
  answer: (st) => st.vals[st.ctx.s.length][st.ctx.t.length],
  verify({ s, t: tt }, ans) {
    let n = 0;
    for (let m = 0; m < 1 << s.length; m++) if ([...s].filter((_, k) => m & (1 << k)).join('') === tt) n++;
    return ans === n;
  },
});

// ---------------------------------------------------------------- 72 Edit Distance

type EdI = { word1: string; word2: string };
export const editDistance = makeDp<EdI, EdI>({
  id: 'edit-distance',
  number: 72,
  category: 'dp-2d',
  difficulty: 'Medium',
  title: L('編輯距離', 'Edit Distance'),
  description: L('把 word1 變成 word2，最少要幾次操作？每次可以插入、刪除或替換一個字元。', 'What is the fewest insert / delete / replace operations that turn word1 into word2?'),
  insight: L('dp[i][j] = word1 前 i 個字變成 word2 前 j 個字的最少操作。最後一個字一樣就不用動：左上 dp[i−1][j−1]。不一樣就三選一再 + 1：刪掉 word1 的字（上面）、插入 word2 的字（左邊）、替換（左上）。第一列、第一欄就是全部插入／全部刪除。', 'dp[i][j] = fewest operations turning the first i chars of word1 into the first j of word2. If the last chars match, nothing to do: dp[i−1][j−1]. Otherwise 1 + the best of delete (above), insert (left) and replace (top-left). The first row and column are all inserts / all deletes.'),
  complexity: { time: 'O(m · n)', space: 'O(n)', why: L('每格看三個鄰居。遞迴試每一步的三種操作是指數級。', 'Each cell checks three neighbours. Recursively trying all three operations at every step is exponential.') },
  examples: [{ word1: 'horse', word2: 'ros' }, { word1: 'sea', word2: 'eat' }, { word1: 'cat', word2: 'cut' }],
  random: () => ({ word1: Array.from({ length: randInt(2, 4) }, () => pick('abc')).join(''), word2: Array.from({ length: randInt(2, 4) }, () => pick('abc')).join('') }),
  validate: (x) => (!isObj(x) || !isStr(x.word1, /^[a-z]{0,6}$/) || !isStr(x.word2, /^[a-z]{0,6}$/) ? err('word1、word2 需要 0–6 個小寫字母', 'word1 and word2 need 0–6 lowercase letters') : null),
  formatInput: (i) => `word1 = "${i.word1}", word2 = "${i.word2}"`,
  toCtx: (i) => i,
  spec: {
    grid: (c) => ({ label: L('dp[i][j]（列 = word1 前 i 個字，欄 = word2 前 j 個字）', 'dp[i][j] (row = first i chars of word1, column = first j chars of word2)'), ...strHeads(c.word1, c.word2) }),
    rows: (c) => range(c.word1.length + 1).map(() => ({ label: L('', ''), cols: c.word2.length + 1 })),
    base: (c) => [...range(c.word2.length + 1).map((j) => [0, j, j] as [number, number, number]), ...range(c.word1.length).map((i) => [i + 1, 0, i + 1] as [number, number, number])],
    order: (c) => cells(1, c.word1.length, 1, c.word2.length),
    combine: 'min',
    terms(c, v, i, j) {
      const a = c.word1[i - 1];
      const b = c.word2[j - 1];
      if (a === b) return [t(`d${i - 1}:${j - 1}`, num(v[i - 1][j - 1]), L(`'${a}' = '${b}'，不用動：左上 = ${showVal(v[i - 1][j - 1])}`, `'${a}' = '${b}', nothing to do: top-left = ${showVal(v[i - 1][j - 1])}`))];
      return [
        t(`d${i - 1}:${j}`, num(v[i - 1][j]) + 1, L(`刪掉 '${a}'：上面 ${showVal(v[i - 1][j])} + 1 = ${num(v[i - 1][j]) + 1}`, `delete '${a}': above ${showVal(v[i - 1][j])} + 1 = ${num(v[i - 1][j]) + 1}`)),
        t(`d${i}:${j - 1}`, num(v[i][j - 1]) + 1, L(`插入 '${b}'：左邊 ${showVal(v[i][j - 1])} + 1 = ${num(v[i][j - 1]) + 1}`, `insert '${b}': left ${showVal(v[i][j - 1])} + 1 = ${num(v[i][j - 1]) + 1}`)),
        t(`d${i - 1}:${j - 1}`, num(v[i - 1][j - 1]) + 1, L(`把 '${a}' 換成 '${b}'：左上 ${showVal(v[i - 1][j - 1])} + 1 = ${num(v[i - 1][j - 1]) + 1}`, `replace '${a}' with '${b}': top-left ${showVal(v[i - 1][j - 1])} + 1 = ${num(v[i - 1][j - 1]) + 1}`)),
      ];
    },
    empty: { zone: 'none', label: L('沒有來源', 'no source'), value: 0, why: () => L('一定有來源。', 'There are always sources.') },
    whyNotTerm(c, _v, i, j) {
      if (c.word1[i - 1] === c.word2[j - 1]) return L(`'${c.word1[i - 1]}' 兩邊一樣：不用花操作，直接用左上角。`, `Both are '${c.word1[i - 1]}': it costs nothing, use the top-left.`);
      return L('來源只有上面（刪除）、左邊（插入）、左上（替換）。', 'Sources: above (delete), left (insert), top-left (replace).');
    },
    cellName: (_c, i, j) => `dp[${i}][${j}]`,
  },
  result: (st) => L(`最少 ${showVal(st.vals[st.ctx.word1.length][st.ctx.word2.length])} 次`, `Fewest: ${showVal(st.vals[st.ctx.word1.length][st.ctx.word2.length])} operations`),
  code: `def minDistance(self, word1: str, word2: str) -> int:
    m, n = len(word1), len(word2)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m + 1): dp[i][0] = i      # delete everything
    for j in range(n + 1): dp[0][j] = j      # insert everything
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if word1[i - 1] == word2[j - 1]:
                dp[i][j] = dp[i - 1][j - 1]
            else:
                dp[i][j] = 1 + min(dp[i - 1][j],      # delete
                                   dp[i][j - 1],      # insert
                                   dp[i - 1][j - 1])  # replace
    return dp[m][n]`,
  lineOf: { init: 5, pick: 11 },
  answer: (st) => st.vals[st.ctx.word1.length][st.ctx.word2.length],
  verify({ word1: a, word2: b }, ans) {
    const f = (i: number, j: number): number => (i === a.length ? b.length - j : j === b.length ? a.length - i : a[i] === b[j] ? f(i + 1, j + 1) : 1 + Math.min(f(i + 1, j), f(i, j + 1), f(i + 1, j + 1)));
    return ans === f(0, 0);
  },
});

// ---------------------------------------------------------------- 312 Burst Balloons

type BbI = { nums: number[] };
const at1 = (a: number[], k: number) => (k < 0 || k >= a.length ? 1 : a[k]);
export const burstBalloons = makeDp<BbI, BbI>({
  id: 'burst-balloons',
  number: 312,
  category: 'dp-2d',
  difficulty: 'Hard',
  title: L('戳氣球', 'Burst Balloons'),
  description: L('戳破第 i 顆氣球得到 左鄰 × nums[i] × 右鄰 分（超出邊界當作 1），戳破後左右兩邊會靠攏。全部戳破最多得幾分？', 'Bursting balloon i scores left × nums[i] × right (out of bounds counts as 1), and its neighbours then become adjacent. What is the maximum total score?'),
  insight: L('關鍵是反過來想：「區間 [l, r] 裡最後一顆被戳的是 k」。k 最後才戳，所以戳它時左右鄰居是區間外面的 nums[l−1] 和 nums[r+1]，而 k 左邊和右邊兩段互不影響：dp[l][r] = max over k (dp[l][k−1] + dp[k+1][r] + nums[l−1] × nums[k] × nums[r+1])。從短區間填到長區間。', 'Think backwards: "the last balloon burst in [l, r] is k". When k goes last, its neighbours are nums[l−1] and nums[r+1] outside the range, and the parts left and right of k are independent: dp[l][r] = max over k of dp[l][k−1] + dp[k+1][r] + nums[l−1] × nums[k] × nums[r+1]. Fill short ranges before long ones.'),
  complexity: { time: 'O(n³)', space: 'O(n²)', why: L('O(n²) 個區間，每個試 O(n) 個 k。暴力試每一種戳的順序是 O(n!)。', 'O(n²) ranges, each trying O(n) choices of k. Trying every burst order is O(n!).') },
  examples: [{ nums: [3, 1, 5, 8] }, { nums: [1, 5] }, { nums: [2, 4, 3] }],
  random: () => ({ nums: Array.from({ length: randInt(2, 4) }, () => randInt(1, 9)) }),
  validate: (x) => (!isObj(x) || !isIntArray(x.nums, 1, 5) || x.nums.some((v) => v < 0 || v > 9) ? err('需要 {"nums": [...]}，1–5 個 0–9 的整數', 'Expected {"nums": [...]}, 1–5 ints in 0–9') : null),
  formatInput: (i) => `nums = [${i.nums.join(', ')}]`,
  toCtx: (i) => i,
  spec: {
    input: (c) => ({ label: L('nums（把「最後戳破的那顆」拖到黃色格子上；邊界外當作 1）', 'nums (drag the balloon burst last onto the yellow cell; outside counts as 1)'), values: c.nums }),
    grid: (c) => ({ label: L('dp[l][r] = 只戳 nums[l..r] 最多幾分（列 = l，欄 = r；短區間先填）', 'dp[l][r] = best score for nums[l..r] alone (row = l, column = r; short ranges first)'), rowHeads: range(c.nums.length).map((k) => `l=${k}`), colHeads: range(c.nums.length).map((k) => `r=${k}`) }),
    rows: (c) => c.nums.map(() => ({ label: L('', ''), cols: c.nums.length })),
    base: () => [],
    order: (c) => range(c.nums.length).flatMap((len) => range(c.nums.length - len).map((l) => [l, l + len] as [number, number])),
    combine: 'max',
    terms(c, v, l, r) {
      const a = c.nums;
      return range(r - l + 1).map((d) => {
        const k = l + d;
        const left = k > l ? num(v[l][k - 1]) : 0;
        const right = k < r ? num(v[k + 1][r]) : 0;
        const gain = at1(a, l - 1) * a[k] * at1(a, r + 1);
        const tot = left + right + gain;
        return t(`x:${k}`, tot, L(`最後戳 nums[${k}] = ${a[k]}：${left} + ${right} + ${at1(a, l - 1)}×${a[k]}×${at1(a, r + 1)} = ${tot}`, `burst nums[${k}] = ${a[k]} last: ${left} + ${right} + ${at1(a, l - 1)}×${a[k]}×${at1(a, r + 1)} = ${tot}`));
      });
    },
    empty: { zone: 'none', label: L('沒有來源', 'no source'), value: 0, why: () => L('區間裡一定有氣球。', 'There is always a balloon in the range.') },
    whyNotTerm(_c, _v, l, r, src) {
      if (src.startsWith('x')) return L(`nums[${colOf(src)}] 不在區間 [${l}, ${r}] 裡。`, `nums[${colOf(src)}] is not in [${l}, ${r}].`);
      return L('這題要拖的是「最後戳破的那顆氣球」（上面 nums 的格子），分數會自動用兩邊的 dp 算出來。', 'Drag the balloon burst last (a cell of nums above); the score uses the two sides’ dp automatically.');
    },
    cellName: (_c, l, r) => `dp[${l}][${r}]`,
    extraLayers: (st): Layer[] => [{ kind: 'vars', id: 'v', vars: [{ name: 'nums', value: `1 | ${st.ctx.nums.join(' ')} | 1` }] }],
  },
  result: (st) => L(`最多 ${showVal(st.vals[0][st.ctx.nums.length - 1])} 分`, `Max score ${showVal(st.vals[0][st.ctx.nums.length - 1])}`),
  code: `def maxCoins(self, nums: List[int]) -> int:
    a = [1] + nums + [1]
    n = len(nums)
    dp = [[0] * (n + 2) for _ in range(n + 2)]       # 1-based ranges
    for length in range(1, n + 1):
        for l in range(1, n - length + 2):
            r = l + length - 1
            for k in range(l, r + 1):                 # k is burst LAST
                dp[l][r] = max(dp[l][r],
                    dp[l][k - 1] + dp[k + 1][r] + a[l - 1] * a[k] * a[r + 1])
    return dp[1][n]`,
  lineOf: { pick: 9 },
  answer: (st) => st.vals[0][st.ctx.nums.length - 1],
  verify({ nums }, ans) {
    const f = (a: number[]): number => (a.length ? Math.max(...a.map((x, k) => at1(a, k - 1) * x * at1(a, k + 1) + f([...a.slice(0, k), ...a.slice(k + 1)]))) : 0);
    return ans === f(nums);
  },
});

// ---------------------------------------------------------------- 10 Regular Expression Matching

type ReI = { s: string; p: string };
const charOk = (pc: string, sc: string) => pc === '.' || pc === sc;
export const regexMatching = makeDp<ReI, ReI>({
  id: 'regular-expression-matching',
  number: 10,
  category: 'dp-2d',
  difficulty: 'Hard',
  title: L('正規表達式匹配', 'Regular Expression Matching'),
  description: L("p 裡的 '.' 可以配任何一個字，'x*' 表示 x 出現 0 次或更多次。p 能不能完整配對 s？", "In p, '.' matches any single char and 'x*' means zero or more x. Does p match all of s?"),
  insight: L("dp[i][j] = s 前 i 個字能不能被 p 前 j 個字完整配對。p 的最後一個字是普通字或 '.'：它要配 s[i−1]，再看左上 dp[i−1][j−1]。是 'x*'：可以讓 x* 一次都不用，看 dp[i][j−2]；或者 x 配得上 s[i−1]，讓 x* 再多吃一個，看上面 dp[i−1][j]。", "dp[i][j] = whether the first i chars of s match the first j of p. If p’s last char is a letter or '.', it must match s[i−1], then check top-left dp[i−1][j−1]. If it is 'x*': use x* zero times, checking dp[i][j−2]; or if x matches s[i−1], let x* eat one more, checking dp[i−1][j] above."),
  complexity: { time: 'O(m · n)', space: 'O(m · n)', why: L("每格看最多兩個來源。遞迴試 '*' 的每一種次數，不記錄會是指數級。", "Each cell checks at most two sources. Trying every count for each '*' without memo is exponential.") },
  examples: [{ s: 'aa', p: 'a' }, { s: 'aa', p: 'a*' }, { s: 'aab', p: 'c*a*b' }],
  random: () => ({ s: Array.from({ length: randInt(2, 3) }, () => pick('ab')).join(''), p: pick(['a*b', '.*', 'a.b', 'b*a*', 'a*', 'ab*a', '.b']) }),
  validate: (x) => (!isObj(x) || !isStr(x.s, /^[a-z]{0,4}$/) || !isStr(x.p, /^(?:[a-z.]\*?){0,4}$/) || (x.p as string).length > 6 ? err("s 需要 0–4 個小寫字母；p 只能有小寫字母、'.'、'*'（'*' 前面要有字），最多 6 個字", "s needs 0–4 lowercase letters; p uses letters, '.' and '*' (each '*' after a char), up to 6 chars") : null),
  formatInput: (i) => `s = "${i.s}", p = "${i.p}"`,
  toCtx: (i) => i,
  spec: {
    grid: (c) => ({ label: L('dp[i][j]（列 = s 前 i 個字，欄 = p 前 j 個字）', 'dp[i][j] (row = first i chars of s, column = first j chars of p)'), ...strHeads(c.s, c.p) }),
    rows: (c) => range(c.s.length + 1).map(() => ({ label: L('', ''), cols: c.p.length + 1 })),
    base: (c) => [[0, 0, true], ...range(c.s.length).map((i) => [i + 1, 0, false] as [number, number, boolean])],
    order: (c) => cells(0, c.s.length, 1, c.p.length),
    combine: 'or',
    terms(c, v, i, j) {
      const pc = c.p[j - 1];
      const out: Term[] = [];
      if (pc === '*') {
        const x = c.p[j - 2];
        out.push(t(`d${i}:${j - 2}`, v[i][j - 2] === true, L(`'${x}*' 用 0 次：dp[${i}][${j - 2}] = ${showVal(v[i][j - 2])}`, `'${x}*' zero times: dp[${i}][${j - 2}] = ${showVal(v[i][j - 2])}`)));
        if (i > 0 && charOk(x, c.s[i - 1])) out.push(t(`d${i - 1}:${j}`, v[i - 1][j] === true, L(`'${x}' 配 s[${i - 1}] = '${c.s[i - 1]}'，'${x}*' 再多吃一個：上面 = ${showVal(v[i - 1][j])}`, `'${x}' matches s[${i - 1}] = '${c.s[i - 1]}', '${x}*' eats one more: above = ${showVal(v[i - 1][j])}`)));
      } else if (i > 0 && charOk(pc, c.s[i - 1])) out.push(t(`d${i - 1}:${j - 1}`, v[i - 1][j - 1] === true, L(`'${pc}' 配 s[${i - 1}] = '${c.s[i - 1]}'：左上 = ${showVal(v[i - 1][j - 1])}`, `'${pc}' matches s[${i - 1}] = '${c.s[i - 1]}': top-left = ${showVal(v[i - 1][j - 1])}`)));
      return out;
    },
    empty: {
      zone: 'false',
      label: L('F：配不上', 'F: no match'),
      value: false,
      why: (c, i, j) => (c.p[j - 1] === '*' ? L(`'${c.p[j - 2]}*' 用 0 次或多吃一個都接不上：F。`, `'${c.p[j - 2]}*' fails both zero times and eating one more: F.`) : i === 0 ? L(`s 是空的，'${c.p[j - 1]}' 一定要配一個字：F。`, `s is empty but '${c.p[j - 1]}' needs a char: F.`) : L(`'${c.p[j - 1]}' 配不上 s[${i - 1}] = '${c.s[i - 1]}'，或左上是 F：F。`, `'${c.p[j - 1]}' does not match s[${i - 1}] = '${c.s[i - 1]}', or the top-left is F: F.`)),
    },
    whyNotTerm(c, _v, i, j, src) {
      const pc = c.p[j - 1];
      const r = rowOf(src);
      const k = colOf(src);
      if (pc === '*') {
        if (r === i - 1 && k === j) return L(`'${c.p[j - 2]}' 配不上 s[${i - 1}] = '${c.s[i - 1]}'，'*' 不能再多吃。`, `'${c.p[j - 2]}' does not match s[${i - 1}] = '${c.s[i - 1]}', so '*' cannot eat more.`);
        return L(`'${c.p[j - 2]}*' 的來源只有 dp[${i}][${j - 2}]（用 0 次）和上面 dp[${i - 1}][${j}]（多吃一個）。`, `'${c.p[j - 2]}*' has two sources: dp[${i}][${j - 2}] (zero times) and dp[${i - 1}][${j}] above (one more).`);
      }
      if (r === i - 1 && k === j - 1) return L(`'${pc}' 配不上 s[${i - 1}] = '${c.s[i - 1]}'。`, `'${pc}' does not match s[${i - 1}] = '${c.s[i - 1]}'.`);
      return L(`'${pc}' 是普通字元：只能看左上角 dp[${i - 1}][${j - 1}]。`, `'${pc}' is a plain char: only the top-left dp[${i - 1}][${j - 1}] counts.`);
    },
    cellName: (_c, i, j) => `dp[${i}][${j}]`,
  },
  result: (st) => {
    const ok = st.vals[st.ctx.s.length][st.ctx.p.length] === true;
    return L(ok ? 'true：配得上' : 'false：配不上', ok ? 'true: it matches' : 'false: no match');
  },
  code: `def isMatch(self, s: str, p: str) -> bool:
    m, n = len(s), len(p)
    dp = [[False] * (n + 1) for _ in range(m + 1)]
    dp[0][0] = True
    for i in range(m + 1):
        for j in range(1, n + 1):
            if p[j - 1] == "*":
                dp[i][j] = dp[i][j - 2] or (            # x* zero times
                    i > 0 and p[j - 2] in (s[i - 1], ".") and dp[i - 1][j])  # one more
            else:
                dp[i][j] = i > 0 and p[j - 1] in (s[i - 1], ".") and dp[i - 1][j - 1]
    return dp[m][n]`,
  lineOf: { init: 4, pick: 8, empty: 11 },
  answer: (st) => st.vals[st.ctx.s.length][st.ctx.p.length] === true,
  verify: ({ s, p }, ans) => ans === new RegExp(`^(?:${p})$`).test(s),
});
