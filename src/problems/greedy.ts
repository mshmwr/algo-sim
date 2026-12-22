import { randInt } from '../core/engine';
import { L, TAP, type CellMark, type DragMove, type Layer, type Problem } from '../core/types';
import { err, isIntArray, isObj } from './helpers';
import { makeScan } from './scanZones';

const idx = (id: string) => Number(id.split(':')[1]);
const notYet = (k: number, i: number) => L(`一個一個看：現在看的是第 ${i} 個，不是第 ${k} 個。`, `One at a time: the current item is #${i}, not #${k}.`);

// ---------------------------------------------------------------- 53 Maximum Subarray (Kadane)

type MsI = { nums: number[] };
type MsS = { a: number[]; i: number; cur: number; start: number; best: number; bs: number; be: number };
export const maxSubarray = makeScan<MsI, MsS>({
  id: 'maximum-subarray',
  number: 53,
  category: 'greedy',
  difficulty: 'Medium',
  title: L('最大子陣列和', 'Maximum Subarray'),
  description: L('找出總和最大的連續子陣列，回傳它的總和。', 'Find the contiguous subarray with the largest sum and return the sum.'),
  insight: L('Kadane：cur 是「以前一個數字結尾」的最大和。看到新數字 x 時只有兩種選擇：接在後面（cur + x），或從 x 重新開始。cur 是負的就拖累 x，丟掉重來；cur 是正的就接上去。一路記下看過最大的 cur。', 'Kadane: cur is the best sum ending at the previous number. For a new x there are two choices: extend (cur + x) or restart at x. A negative cur only drags x down, so drop it; a positive cur helps, so extend. Track the largest cur seen.'),
  complexity: { time: 'O(n)', space: 'O(1)', why: L('掃一次，只記 cur 和 best。暴力試每個子陣列是 O(n²)。', 'One pass keeping cur and best. Trying every subarray is O(n²).') },
  examples: [{ nums: [-2, 1, -3, 4, -1, 2, 1, -5, 4] }, { nums: [1] }, { nums: [5, 4, -1, 7, 8] }],
  random: () => ({ nums: Array.from({ length: randInt(5, 8) }, () => randInt(-6, 6)) }),
  validate: (x) => (!isObj(x) || !isIntArray(x.nums, 1, 12) || x.nums.some((v) => Math.abs(v) > 99) ? err('需要 {"nums": [...]}，1–12 個 −99 到 99 的整數', 'Expected {"nums": [...]}, 1–12 ints in −99..99') : null),
  formatInput: (i) => `nums = [${i.nums.join(', ')}]`,
  init: ({ nums }) => ({ a: nums, i: 1, cur: nums[0], start: 0, best: nums[0], bs: 0, be: 0 }),
  isDone: (st) => st.i >= st.a.length,
  scan: {
    tile: (st) => `n:${st.i}`,
    zones: (st) => [
      { id: 'extend', label: L(`➕ 接上去：cur + ${st.a[st.i]}`, `➕ Extend: cur + ${st.a[st.i]}`), tone: 'good' },
      { id: 'restart', label: L(`🔄 從 ${st.a[st.i]} 重新開始`, `🔄 Restart at ${st.a[st.i]}`), tone: 'info' },
    ],
    correct: (st) => (st.cur > 0 ? ['extend'] : st.cur < 0 ? ['restart'] : ['extend', 'restart']),
    apply(st, z) {
      const x = st.a[st.i];
      const cur = z === 'extend' ? st.cur + x : x;
      const start = z === 'extend' ? st.start : st.i;
      const nb = cur > st.best;
      return { ...st, cur, start, i: st.i + 1, best: nb ? cur : st.best, bs: nb ? start : st.bs, be: nb ? st.i : st.be };
    },
    explain(st, z) {
      const x = st.a[st.i];
      const cur = z === 'extend' ? st.cur + x : x;
      const nb = cur > st.best ? L(`，刷新 best = ${cur}`, `, a new best = ${cur}`) : L('', '');
      if (st.cur === 0) return L(`cur = 0，接不接都一樣：cur = ${x}${nb.zh}。`, `cur = 0, so either way cur = ${x}${nb.en}.`);
      return z === 'extend'
        ? L(`cur = ${st.cur} 是正的，接上去有幫助：cur = ${st.cur} + ${x} = ${cur}${nb.zh}。`, `cur = ${st.cur} is positive and helps: cur = ${st.cur} + ${x} = ${cur}${nb.en}.`)
        : L(`cur = ${st.cur} 是負的，只會拖累：丟掉，從 ${x} 重新開始${nb.zh}。`, `cur = ${st.cur} is negative and only hurts: drop it and restart at ${x}${nb.en}.`);
    },
    whyZone: (st, z) =>
      z === 'extend'
        ? L(`cur = ${st.cur} 是負的：cur + ${st.a[st.i]} = ${st.cur + st.a[st.i]}，比只拿 ${st.a[st.i]} 還小。`, `cur = ${st.cur} is negative: cur + ${st.a[st.i]} = ${st.cur + st.a[st.i]}, less than ${st.a[st.i]} alone.`)
        : L(`cur = ${st.cur} 是正的：接上去得到 ${st.cur + st.a[st.i]}，比只拿 ${st.a[st.i]} 大。`, `cur = ${st.cur} is positive: extending gives ${st.cur + st.a[st.i]}, more than ${st.a[st.i]} alone.`),
    wrongTile: (st, from) => notYet(idx(from), st.i),
    hints: (st) => [L('前面累積的 cur 是幫忙還是拖累？', 'Does the running cur help or hurt?'), L(`cur = ${st.cur}，看它是正是負。`, `cur = ${st.cur}: positive or negative?`)],
    instructions: L('一個一個看數字：把目前的數字拖到「接上去」或「重新開始」。', 'Go number by number: drag the current number to Extend or Restart.'),
    layers(st): Layer[] {
      const done = st.i >= st.a.length;
      const marks: Record<number, CellMark> = {};
      if (done) for (let k = st.bs; k <= st.be; k++) marks[k] = 'good';
      else marks[st.i] = 'focus';
      return [
        { kind: 'array', id: 'n', label: done ? L('nums（綠 = 最大子陣列）', 'nums (green = best subarray)') : L('nums（框 = 目前 cur 涵蓋的範圍）', 'nums (band = the range cur covers)'), values: st.a, marks, window: done ? null : [st.start, st.i - 1], dragPrefix: done ? undefined : 'n', dragMask: st.a.map((_, k) => k >= st.i) },
        { kind: 'vars', id: 'v', vars: [{ name: 'cur', value: st.cur }, { name: 'best', value: st.best, highlight: true }] },
      ];
    },
  },
  result: (st) => L(`最大和 ${st.best}`, `Largest sum ${st.best}`),
  code: `def maxSubArray(self, nums: List[int]) -> int:
    cur = best = nums[0]
    for x in nums[1:]:
        if cur < 0:
            cur = 0                  # a negative prefix only hurts: restart
        cur += x
        best = max(best, cur)
    return best`,
  lineOf: { init: 2, restart: 5, extend: 6 },
  answer: (st) => st.best,
  verify({ nums }, ans) {
    let best = -Infinity;
    for (let i = 0; i < nums.length; i++) for (let j = i, s = 0; j < nums.length; j++) best = Math.max(best, (s += nums[j]));
    return ans === best;
  },
});

// ---------------------------------------------------------------- 55 Jump Game

type JgI = { nums: number[] };
type JgS = { a: number[]; i: number; reach: number; done: boolean; ok: boolean };
const jgCorrect = (st: JgS) => (st.i > st.reach ? 'stuck' : st.i + st.a[st.i] > st.reach ? 'extend' : 'skip');
export const jumpGame = makeScan<JgI, JgS>({
  id: 'jump-game',
  number: 55,
  category: 'greedy',
  difficulty: 'Medium',
  title: L('跳躍遊戲', 'Jump Game'),
  description: L('nums[i] 是在第 i 格最多能往前跳幾格。從第 0 格出發，跳得到最後一格嗎？', 'nums[i] is the furthest you can jump forward from index i. Starting at 0, can you reach the last index?'),
  insight: L('不用管怎麼跳，只要記「目前最遠能到哪裡」reach。從左到右看每一格：如果這一格比 reach 還遠，就卡住了；否則用 i + nums[i] 更新 reach。reach 一到最後一格就成功。', 'Ignore how you jump; just track reach, the furthest index reachable so far. Scan left to right: if index i is beyond reach you are stuck; otherwise update reach with i + nums[i]. Once reach covers the last index you win.'),
  complexity: { time: 'O(n)', space: 'O(1)', why: L('掃一次，只記 reach。試每一種跳法是指數級；DP 記錄每格能不能到是 O(n²)。', 'One pass keeping reach. Trying every jump sequence is exponential; DP over reachable indices is O(n²).') },
  examples: [{ nums: [2, 3, 1, 1, 4] }, { nums: [3, 2, 1, 0, 4] }, { nums: [1, 0, 2] }],
  random: () => ({ nums: Array.from({ length: randInt(4, 7) }, () => randInt(0, 3)) }),
  validate: (x) => (!isObj(x) || !isIntArray(x.nums, 1, 10) || x.nums.some((v) => v < 0 || v > 9) ? err('需要 {"nums": [...]}，1–10 個 0–9 的整數', 'Expected {"nums": [...]}, 1–10 ints in 0–9') : null),
  formatInput: (i) => `nums = [${i.nums.join(', ')}]`,
  init: ({ nums }) => ({ a: nums, i: 0, reach: 0, done: nums.length === 1, ok: nums.length === 1 }),
  isDone: (st) => st.done,
  scan: {
    tile: (st) => `n:${st.i}`,
    taps: ['stuck'],
    zones: (st) => [
      { id: 'extend', label: L(`📏 能到更遠：更新 reach（現在 ${st.reach}）`, `📏 Goes further: update reach (now ${st.reach})`), tone: 'good' },
      { id: 'skip', label: L('沒有比 reach 更遠', 'No further than reach'), tone: 'info' },
      { id: 'stuck', label: L(`⛔ 第 ${st.i} 格到不了`, `⛔ Index ${st.i} is unreachable`), tone: 'trash' },
    ],
    correct: (st) => [jgCorrect(st)],
    apply(st, z) {
      if (z === 'stuck') return { ...st, done: true, ok: false };
      const reach = Math.max(st.reach, st.i + st.a[st.i]);
      const ok = reach >= st.a.length - 1;
      return { ...st, reach, i: st.i + 1, done: ok, ok };
    },
    explain(st, z) {
      const far = st.i + st.a[st.i];
      if (z === 'stuck') return L(`reach = ${st.reach}，第 ${st.i} 格根本到不了，後面也都到不了：false。`, `reach = ${st.reach}, so index ${st.i} is unreachable and so is everything after: false.`);
      const end = Math.max(st.reach, far) >= st.a.length - 1 ? L('，已經蓋到最後一格：true！', ', which covers the last index: true!') : L('。', '.');
      return z === 'extend' ? L(`從第 ${st.i} 格最遠到 ${st.i} + ${st.a[st.i]} = ${far}，比 reach ${st.reach} 遠：reach = ${far}${end.zh}`, `From ${st.i} you reach ${st.i} + ${st.a[st.i]} = ${far}, beyond ${st.reach}: reach = ${far}${end.en}`) : L(`從第 ${st.i} 格最遠到 ${far}，沒有超過 reach ${st.reach}。`, `From ${st.i} you reach ${far}, not beyond ${st.reach}.`);
    },
    whyZone(st, z) {
      const far = st.i + st.a[st.i];
      if (st.i > st.reach) return L(`reach 只有 ${st.reach}，第 ${st.i} 格到不了，它能跳多遠都沒用。`, `reach is only ${st.reach}; index ${st.i} is unreachable, so its jump does not matter.`);
      if (z === 'stuck') return L(`reach = ${st.reach} ≥ ${st.i}，第 ${st.i} 格到得了。`, `reach = ${st.reach} ≥ ${st.i}, so index ${st.i} is reachable.`);
      return z === 'extend' ? L(`${st.i} + ${st.a[st.i]} = ${far}，沒有比 reach ${st.reach} 遠。`, `${st.i} + ${st.a[st.i]} = ${far} is not beyond reach ${st.reach}.`) : L(`${st.i} + ${st.a[st.i]} = ${far} 比 reach ${st.reach} 遠，要更新。`, `${st.i} + ${st.a[st.i]} = ${far} is beyond reach ${st.reach}; update it.`);
    },
    wrongTile: (st, from) => notYet(idx(from), st.i),
    hints: (st) => [L('先問：這一格到得了嗎（i ≤ reach）？到得了再看它能跳多遠。', 'First: is this index reachable (i ≤ reach)? If so, how far does it jump?'), L(`i = ${st.i}，reach = ${st.reach}，i + nums[i] = ${st.i + st.a[st.i]}`, `i = ${st.i}, reach = ${st.reach}, i + nums[i] = ${st.i + st.a[st.i]}`)],
    instructions: L('從左到右，把目前這一格拖到對的區塊：能把 reach 推更遠、或沒有更遠。如果這一格超過 reach，點 ⛔。', 'Left to right, drag the current cell to the right zone: pushes reach further, or not. If the cell is beyond reach, tap ⛔.'),
    layers(st): Layer[] {
      const marks: Record<number, CellMark> = {};
      for (let k = 0; k < st.a.length; k++) if (k <= st.reach) marks[k] = 'done';
      if (!st.done) marks[st.i] = st.i > st.reach ? 'bad' : 'focus';
      return [
        { kind: 'array', id: 'n', label: L('nums（灰 = 到得了的範圍）', 'nums (grey = reachable so far)'), values: st.a, marks, pointers: [{ name: 'reach', index: Math.min(st.reach, st.a.length - 1), color: 'b' }], dragPrefix: st.done ? undefined : 'n', dragMask: st.a.map((_, k) => k >= st.i) },
        { kind: 'vars', id: 'v', vars: [{ name: 'reach', value: st.reach, highlight: true }] },
      ];
    },
  },
  result: (st) => L(st.ok ? 'true：跳得到' : 'false：跳不到', st.ok ? 'true: reachable' : 'false: not reachable'),
  code: `def canJump(self, nums: List[int]) -> bool:
    reach = 0
    for i, x in enumerate(nums):
        if i > reach:
            return False                 # stuck before index i
        reach = max(reach, i + x)
        if reach >= len(nums) - 1:
            return True
    return True`,
  lineOf: { init: 2, stuck: 5, extend: 6, skip: 6 },
  answer: (st) => st.ok,
  verify({ nums }, ans) {
    const ok = nums.map(() => false);
    ok[0] = true;
    for (let i = 0; i < nums.length; i++) if (ok[i]) for (let j = 1; j <= nums[i] && i + j < nums.length; j++) ok[i + j] = true;
    return ans === ok[nums.length - 1];
  },
});

// ---------------------------------------------------------------- 45 Jump Game II

type J2S = { a: number[]; l: number; r: number; jumps: number };
const farOf = (st: J2S) => Math.max(...st.a.slice(st.l, st.r + 1).map((x, k) => st.l + k + x));
export const jumpGameII: Problem<JgI, J2S> = {
  id: 'jump-game-ii',
  number: 45,
  category: 'greedy',
  difficulty: 'Medium',
  title: L('跳躍遊戲 II', 'Jump Game II'),
  description: L('nums[i] 是在第 i 格最多能往前跳幾格，保證跳得到最後一格。最少要跳幾次？', 'nums[i] is the furthest jump from index i, and the last index is always reachable. What is the fewest number of jumps?'),
  insight: L('像 BFS 一層一層看：跳 k 次能到的格子是一段連續範圍 [l, r]。下一跳能到的範圍，最遠到這段裡 i + nums[i] 的最大值。所以每一跳都從目前範圍裡挑「跳最遠」的那一格，直到範圍蓋到最後一格。', 'Think BFS in layers: the indices reachable in k jumps form a range [l, r]. The next range extends to the max of i + nums[i] within it. So each jump uses the cell in the current range that reaches furthest, until the range covers the last index.'),
  complexity: { time: 'O(n)', space: 'O(1)', why: L('每格只在它所在的那一層看一次。DP 對每格試每個跳法是 O(n²)。', 'Each index is examined once, in its layer. DP trying every jump from every index is O(n²).') },
  examples: [{ nums: [2, 3, 1, 1, 4] }, { nums: [2, 3, 0, 1, 4] }, { nums: [1, 2, 1, 1, 1] }],
  random: () => ({ nums: [...Array.from({ length: randInt(4, 7) }, () => randInt(1, 3)), 0] }),
  validate(x) {
    if (!isObj(x) || !isIntArray(x.nums, 1, 10) || x.nums.some((v) => v < 0 || v > 9)) return err('需要 {"nums": [...]}，1–10 個 0–9 的整數', 'Expected {"nums": [...]}, 1–10 ints in 0–9');
    let reach = 0;
    for (let i = 0; i < x.nums.length && i <= reach; i++) reach = Math.max(reach, i + x.nums[i]);
    return reach < x.nums.length - 1 ? err('最後一格要跳得到', 'The last index must be reachable') : null;
  },
  formatInput: (i) => `nums = [${i.nums.join(', ')}]`,
  init: ({ nums }) => ({ a: nums, l: 0, r: 0, jumps: 0 }),
  isDone: (st) => st.r >= st.a.length - 1,
  options: () => [{ id: 'jump', label: L('從跳最遠的那一格跳', 'Jump from the cell reaching furthest') }],
  correct: (st) => range(st.l, st.r).filter((i) => i + st.a[i] === farOf(st)).map((i) => `jump@${i}`),
  apply(st, a) {
    const i = Number(a.split('@')[1]);
    return { ...st, l: st.r + 1, r: i + st.a[i], jumps: st.jumps + 1 };
  },
  explain(st, a) {
    const i = Number(a.split('@')[1]);
    const far = i + st.a[i];
    return L(`第 ${st.jumps + 1} 跳：範圍 [${st.l}, ${st.r}] 裡第 ${i} 格跳最遠，到 ${i} + ${st.a[i]} = ${far}。新的範圍是 [${st.r + 1}, ${far}]${far >= st.a.length - 1 ? '，蓋到最後一格了！' : '。'}`, `Jump ${st.jumps + 1}: in [${st.l}, ${st.r}] index ${i} reaches furthest, to ${i} + ${st.a[i]} = ${far}. The new range is [${st.r + 1}, ${far}]${far >= st.a.length - 1 ? ', covering the last index!' : '.'}`);
  },
  whyWrong: (st) => L(`在範圍 [${st.l}, ${st.r}] 裡挑 i + nums[i] 最大的那一格（最遠到 ${farOf(st)}）。`, `Pick the cell in [${st.l}, ${st.r}] with the largest i + nums[i] (reaching ${farOf(st)}).`),
  hints: (st) => [L(`這一跳能從範圍 [${st.l}, ${st.r}] 裡任何一格起跳；哪一格跳最遠？`, `This jump can start anywhere in [${st.l}, ${st.r}]; which cell reaches furthest?`), L(range(st.l, st.r).map((i) => `${i}+${st.a[i]}=${i + st.a[i]}`).join('，'), range(st.l, st.r).map((i) => `${i}+${st.a[i]}=${i + st.a[i]}`).join(', '))],
  scene(st): Layer[] {
    const done = st.r >= st.a.length - 1;
    const marks: Record<number, CellMark> = {};
    for (let k = 0; k < st.l; k++) marks[k] = 'done';
    return [
      { kind: 'array', id: 'n', label: L(`nums（框 = 跳 ${st.jumps} 次能到的範圍）`, `nums (band = reachable in ${st.jumps} jumps)`), values: st.a, marks, window: [st.l, Math.min(st.r, st.a.length - 1)], dragPrefix: done ? undefined : 'n' },
      { kind: 'vars', id: 'v', vars: [{ name: 'jumps', value: st.jumps, highlight: true }, { name: '[l, r]', value: `[${st.l}, ${st.r}]` }] },
      ...(done ? [] : [{ kind: 'zones' as const, id: 'zones', zones: [{ id: 'jump', label: L(`🦘 第 ${st.jumps + 1} 跳：拖跳最遠的那一格到這裡`, `🦘 Jump ${st.jumps + 1}: drop the furthest-reaching cell here`), tone: 'good' as const }] }]),
    ];
  },
  drag: {
    instructions: L('框起來的是這一跳能起跳的範圍。把範圍裡「跳最遠」（i + nums[i] 最大）的那一格拖到 🦘。', 'The band is where this jump can start. Drag the cell in it that reaches furthest (largest i + nums[i]) to 🦘.'),
    moves: (st): DragMove[] => range(st.l, st.r).filter((i) => i + st.a[i] === farOf(st)).map((i) => ({ action: `jump@${i}`, from: `n:${i}`, to: 'jump' })),
    whyWrong(st, from) {
      const i = idx(from);
      if (i < st.l || i > st.r) return L(`第 ${i} 格不在這一跳的起跳範圍 [${st.l}, ${st.r}] 裡。`, `Index ${i} is outside this jump’s range [${st.l}, ${st.r}].`);
      return L(`從第 ${i} 格最遠到 ${i + st.a[i]}，但範圍裡有一格能到 ${farOf(st)}。`, `Index ${i} reaches ${i + st.a[i]}, but another cell in the range reaches ${farOf(st)}.`);
    },
  },
  result: (st) => L(`最少 ${st.jumps} 跳`, `Fewest: ${st.jumps} jumps`),
  code: `def jump(self, nums: List[int]) -> int:
    res, l, r = 0, 0, 0
    while r < len(nums) - 1:
        far = max(i + nums[i] for i in range(l, r + 1))   # best next reach
        l, r = r + 1, far
        res += 1
    return res`,
  lineOf: { init: 2, jump: 4 },
  answer: (st) => st.jumps,
  verify({ nums }, ans) {
    const d = nums.map(() => Infinity);
    d[0] = 0;
    for (let i = 0; i < nums.length; i++) for (let j = 1; j <= nums[i] && i + j < nums.length; j++) d[i + j] = Math.min(d[i + j], d[i] + 1);
    return ans === d[nums.length - 1];
  },
};
function range(a: number, b: number) {
  return Array.from({ length: Math.max(0, b - a + 1) }, (_, k) => a + k);
}

// ---------------------------------------------------------------- 134 Gas Station

type GsI = { gas: number[]; cost: number[] };
type GsS = { gas: number[]; cost: number[]; i: number; tank: number; start: number; total: number };
const dOf = (st: GsS, k = st.i) => st.gas[k] - st.cost[k];
export const gasStation = makeScan<GsI, GsS>({
  id: 'gas-station',
  number: 134,
  category: 'greedy',
  difficulty: 'Medium',
  title: L('加油站', 'Gas Station'),
  description: L('環狀路線上第 i 站可以加 gas[i] 的油，開到下一站要花 cost[i]。從哪一站出發可以繞一圈？不行就回傳 −1（答案唯一）。', 'Station i on a circular route gives gas[i] fuel, and driving to the next costs cost[i]. Which start lets you complete the loop? Return −1 if none (the answer is unique).'),
  insight: L('看每站的淨收支 gas − cost。總和是負的，從哪裡出發都不夠：−1。否則從 start 開始累加油箱；一旦油箱變負的，表示從 start 到這一站之間任何一站出發都到不了下一站，直接把起點改到下一站、油箱歸零。最後的 start 就是答案。', 'Look at each station’s net gas − cost. If the total is negative, no start works: −1. Otherwise accumulate the tank from start; once it goes negative, no station between start and here can reach the next, so move start to the next station with an empty tank. The final start is the answer.'),
  complexity: { time: 'O(n)', space: 'O(1)', why: L('掃一次。暴力從每一站出發模擬一圈是 O(n²)。', 'One pass. Simulating a lap from every station is O(n²).') },
  examples: [{ gas: [1, 2, 3, 4, 5], cost: [3, 4, 5, 1, 2] }, { gas: [2, 3, 4], cost: [3, 4, 3] }, { gas: [5, 1, 2, 3, 4], cost: [4, 4, 1, 5, 1] }],
  random() {
    const n = randInt(4, 6);
    return { gas: Array.from({ length: n }, () => randInt(1, 6)), cost: Array.from({ length: n }, () => randInt(1, 6)) };
  },
  validate: (x) => (!isObj(x) || !isIntArray(x.gas, 1, 10) || !isIntArray(x.cost, 1, 10) || x.gas.length !== x.cost.length || [...x.gas, ...x.cost].some((v) => v < 0 || v > 99) ? err('gas、cost 需要一樣長，1–10 個 0–99 的整數', 'gas and cost need equal length, 1–10 ints in 0–99') : null),
  formatInput: (i) => `gas = [${i.gas.join(', ')}], cost = [${i.cost.join(', ')}]`,
  init: ({ gas, cost }) => ({ gas, cost, i: 0, tank: 0, start: 0, total: 0 }),
  isDone: (st) => st.i >= st.gas.length,
  scan: {
    tile: (st) => `d:${st.i}`,
    zones: (st) => [
      { id: 'add', label: L(`⛽ 加進油箱（${st.tank}）`, `⛽ Add to the tank (${st.tank})`), tone: 'good' },
      { id: 'reset', label: L('🔁 油不夠：起點改到下一站', '🔁 Ran dry: start from the next station'), tone: 'trash' },
    ],
    correct: (st) => [st.tank + dOf(st) >= 0 ? 'add' : 'reset'],
    apply: (st, z) => ({ ...st, i: st.i + 1, total: st.total + dOf(st), ...(z === 'add' ? { tank: st.tank + dOf(st) } : { tank: 0, start: st.i + 1 }) }),
    explain: (st, z) =>
      z === 'add'
        ? L(`油箱 ${st.tank} + (${dOf(st)}) = ${st.tank + dOf(st)} ≥ 0，開得到下一站。`, `Tank ${st.tank} + (${dOf(st)}) = ${st.tank + dOf(st)} ≥ 0: you reach the next station.`)
        : L(`油箱 ${st.tank} + (${dOf(st)}) = ${st.tank + dOf(st)} < 0：從第 ${st.start}～${st.i} 站出發都到不了，起點改成第 ${st.i + 1} 站，油箱歸零。`, `Tank ${st.tank} + (${dOf(st)}) = ${st.tank + dOf(st)} < 0: no start from ${st.start} to ${st.i} works, so start at ${st.i + 1} with an empty tank.`),
    whyZone: (st, z) => (z === 'add' ? L(`${st.tank} + (${dOf(st)}) = ${st.tank + dOf(st)}，油箱變負的，開不到下一站。`, `${st.tank} + (${dOf(st)}) = ${st.tank + dOf(st)}: the tank goes negative.`) : L(`${st.tank} + (${dOf(st)}) = ${st.tank + dOf(st)} ≥ 0，還開得到下一站。`, `${st.tank} + (${dOf(st)}) = ${st.tank + dOf(st)} ≥ 0: you can still reach the next station.`)),
    wrongTile: (st, from) => notYet(idx(from), st.i),
    hints: (st) => [L('油箱加上這一站的淨收支，會不會變負的？', 'Does the tank go negative after this station’s net?'), L(`tank = ${st.tank}，gas − cost = ${dOf(st)}`, `tank = ${st.tank}, gas − cost = ${dOf(st)}`)],
    instructions: L('一站一站看「gas − cost」那一列：油箱加上它還 ≥ 0 就拖到 ⛽；變負的就拖到 🔁。', 'Station by station, look at the gas − cost row: if the tank stays ≥ 0 drag it to ⛽, otherwise to 🔁.'),
    layers(st): Layer[] {
      const done = st.i >= st.gas.length;
      const marks: Record<number, CellMark> = {};
      for (let k = 0; k < st.i; k++) marks[k] = k >= st.start ? 'good' : 'gone';
      if (!done) marks[st.i] = 'focus';
      return [
        { kind: 'array', id: 'g', label: L('gas', 'gas'), values: st.gas },
        { kind: 'array', id: 'c', label: L('cost', 'cost'), values: st.cost },
        { kind: 'array', id: 'd', label: L('gas − cost（綠 = 從 start 開過來的路段）', 'gas − cost (green = driven since start)'), values: st.gas.map((_, k) => dOf(st, k)), marks, pointers: st.start < st.gas.length ? [{ name: 'start', index: st.start, color: 'a' }] : [], dragPrefix: done ? undefined : 'd', dragMask: st.gas.map((_, k) => k >= st.i) },
        { kind: 'vars', id: 'v', vars: [{ name: 'tank', value: st.tank }, { name: 'start', value: st.start, highlight: true }, { name: 'total', value: st.total }] },
      ];
    },
  },
  result: (st) => (st.total < 0 ? L(`總和 ${st.total} < 0：−1`, `Total ${st.total} < 0: −1`) : L(`從第 ${st.start} 站出發`, `Start at station ${st.start}`)),
  code: `def canCompleteCircuit(self, gas: List[int], cost: List[int]) -> int:
    if sum(gas) < sum(cost):
        return -1                    # not enough gas overall
    tank, start = 0, 0
    for i in range(len(gas)):
        tank += gas[i] - cost[i]
        if tank < 0:                 # nobody from start..i reaches i+1
            tank, start = 0, i + 1
    return start`,
  lineOf: { init: 4, add: 6, reset: 8 },
  answer: (st) => (st.total < 0 ? -1 : st.start),
  verify({ gas, cost }, ans) {
    const n = gas.length;
    const ok = (s: number) => {
      let t = 0;
      for (let k = 0; k < n; k++) if ((t += gas[(s + k) % n] - cost[(s + k) % n]) < 0) return false;
      return true;
    };
    const starts = Array.from({ length: n }, (_, s) => s).filter(ok);
    return ans === (starts.length ? starts[0] : -1);
  },
});

// ---------------------------------------------------------------- 846 Hand of Straights

type HsI = { hand: number[]; groupSize: number };
type HsS = { h: number[]; used: boolean[]; k: number; group: number[]; groups: number; failed: boolean; bad: boolean };
const needOf = (st: HsS) => (st.group.length ? st.group[st.group.length - 1] + 1 : st.h[st.used.indexOf(false)]);
const copies = (st: HsS) => st.h.flatMap((v, i) => (!st.used[i] && v === needOf(st) ? [i] : []));
export const handOfStraights: Problem<HsI, HsS> = {
  id: 'hand-of-straights',
  number: 846,
  category: 'greedy',
  difficulty: 'Medium',
  title: L('一手順子', 'Hand of Straights'),
  description: L('能不能把手上的牌全部分成很多組，每組 groupSize 張、而且是連續的數字？', 'Can the hand be split into groups of groupSize consecutive cards, using every card?'),
  insight: L('最小的那張牌一定是某一組的開頭（沒有更小的牌可以接在它前面）。所以每次都拿剩下最小的牌開新的一組，然後依序找下一個數字；缺了任何一張就失敗。', 'The smallest card must start some group (nothing smaller can precede it). So always start a group with the smallest remaining card and take the next numbers in order; if one is missing, it fails.'),
  complexity: { time: 'O(n log n)', space: 'O(n)', why: L('排序 O(n log n)，之後每張牌只拿一次（用計數表）。暴力試每種分法是指數級。', 'Sorting is O(n log n); each card is then taken once (with a count map). Trying every split is exponential.') },
  examples: [{ hand: [1, 2, 3, 6, 2, 3, 4, 7, 8], groupSize: 3 }, { hand: [1, 2, 3, 4, 5], groupSize: 4 }, { hand: [1, 1, 2, 2, 3, 4], groupSize: 3 }],
  random() {
    const k = randInt(2, 3);
    const hand = Array.from({ length: 2 }, () => randInt(1, 4)).flatMap((s) => Array.from({ length: k }, (_, d) => s + d));
    if (Math.random() < 0.3) hand[randInt(0, hand.length - 1)] += 2;
    return { hand, groupSize: k };
  },
  validate(x) {
    if (!isObj(x) || !isIntArray(x.hand, 1, 12) || x.hand.some((v) => v < 0 || v > 99)) return err('hand 需要 1–12 個 0–99 的整數', 'hand needs 1–12 ints in 0–99');
    if (typeof x.groupSize !== 'number' || !Number.isInteger(x.groupSize) || x.groupSize < 1 || x.groupSize > 6) return err('groupSize 需要 1–6', 'groupSize must be 1–6');
    return null;
  },
  formatInput: (i) => `hand = [${i.hand.join(', ')}], groupSize = ${i.groupSize}`,
  init: ({ hand, groupSize }) => {
    const h = [...hand].sort((a, b) => a - b);
    return { h, used: h.map(() => false), k: groupSize, group: [], groups: 0, failed: false, bad: hand.length % groupSize !== 0 };
  },
  isDone: (st) => st.bad || st.failed || st.used.every(Boolean),
  options: () => [
    { id: 'take', label: L('拿需要的那張牌', 'Take the card needed') },
    { id: 'fail', label: L('缺牌：分不成', 'Missing card: impossible') },
  ],
  correct: (st) => [copies(st).length ? 'take' : 'fail'],
  apply(st, a) {
    if (a === 'fail') return { ...st, failed: true };
    const i = copies(st)[0];
    const used = st.used.map((u, k) => u || k === i);
    const group = [...st.group, st.h[i]];
    return group.length === st.k ? { ...st, used, group: [], groups: st.groups + 1 } : { ...st, used, group };
  },
  explain(st, a) {
    const need = needOf(st);
    if (a === 'fail') return L(`這一組 [${st.group.join(', ')}] 下一張要 ${need}，但已經沒有 ${need} 了：false。`, `Group [${st.group.join(', ')}] needs ${need} next, but no ${need} is left: false.`);
    if (!st.group.length) return L(`剩下最小的是 ${need}，它一定是一組的開頭：開新的一組。`, `The smallest left is ${need}; it must start a group, so open a new one.`);
    return L(`這一組接上 ${need}${st.group.length + 1 === st.k ? `，湊滿 ${st.k} 張！` : '。'}`, `Add ${need} to the group${st.group.length + 1 === st.k ? `, which completes ${st.k} cards!` : '.'}`);
  },
  whyWrong: (st, a) => (a === 'take' ? L(`沒有 ${needOf(st)} 了，湊不出這一組。`, `No ${needOf(st)} is left; this group cannot be completed.`) : L(`還有 ${needOf(st)}，拿它。`, `There is still a ${needOf(st)}; take it.`)),
  hints: (st) => [st.group.length ? L('這一組要連續：下一張是目前最後一張 + 1。', 'The group must be consecutive: next is the last card + 1.') : L('新的一組要從剩下最小的牌開始。', 'A new group starts with the smallest remaining card.'), L(`需要的牌：${needOf(st)}`, `Card needed: ${needOf(st)}`)],
  scene(st): Layer[] {
    const done = st.bad || st.failed || st.used.every(Boolean);
    const marks: Record<number, CellMark> = {};
    st.used.forEach((u, k) => u && (marks[k] = 'gone'));
    return [
      { kind: 'array', id: 'h', label: L('hand（排好序；劃掉的 = 已經分組）', 'hand (sorted; crossed out = already grouped)'), values: st.h, marks, dragPrefix: done ? undefined : 'h', dragMask: st.used.map((u) => !u) },
      { kind: 'vars', id: 'v', vars: [{ name: 'group', value: `[${[...st.group, ...Array(Math.max(0, st.k - st.group.length)).fill('_')].join(', ')}]`, highlight: true }, { name: 'groups', value: st.groups }] },
      ...(done
        ? []
        : [{ kind: 'zones' as const, id: 'zones', zones: [
            { id: 'group', label: L(st.group.length ? `🃏 這一組：[${st.group.join(', ')}, …]` : '🃏 開新的一組', st.group.length ? `🃏 This group: [${st.group.join(', ')}, …]` : '🃏 Start a new group'), tone: 'good' as const },
            { id: 'fail', label: L('⛔ 缺牌：分不成', '⛔ Missing card: impossible'), tone: 'trash' as const },
          ] }]),
    ];
  },
  drag: {
    instructions: L('把需要的牌拖到 🃏：新的一組從剩下最小的牌開始，之後一張接一張要連續。需要的牌沒有了就點 ⛔。', 'Drag the card needed to 🃏: a new group starts with the smallest remaining card, then each next card is +1. If the card needed is gone, tap ⛔.'),
    tapZones: ['fail'],
    // copies of the same card are identical, so any of them may be dragged
    interchangeable: ['take'],
    moves: (st): DragMove[] => (copies(st).length ? copies(st).map((i) => ({ action: 'take', from: `h:${i}`, to: 'group' })) : [{ action: 'fail', from: TAP, to: 'fail' }]),
    whyWrong(st, from, to) {
      if (from === TAP) return L(`還有 ${needOf(st)}，拿它。`, `There is still a ${needOf(st)}; take it.`);
      const v = st.h[idx(from)];
      if (to === 'fail') return L('缺牌的話點一下 ⛔ 就好，不用拖。', 'If a card is missing, just tap ⛔.');
      if (!copies(st).length) return L(`這一組下一張要 ${needOf(st)}，但沒有了：點 ⛔。`, `This group needs ${needOf(st)} next, but none is left: tap ⛔.`);
      return st.group.length ? L(`這一組最後是 ${st.group[st.group.length - 1]}，下一張要 ${needOf(st)}，不是 ${v}。`, `The group ends with ${st.group[st.group.length - 1]}, so next is ${needOf(st)}, not ${v}.`) : L(`新的一組要從最小的 ${needOf(st)} 開始；${v} 前面還有更小的牌沒人接。`, `A new group starts at the smallest, ${needOf(st)}; ${v} would leave a smaller card stranded.`);
    },
  },
  result: (st) => (st.bad ? L(`${st.h.length} 張牌不能平分成每組 ${st.k} 張：false`, `${st.h.length} cards do not split into groups of ${st.k}: false`) : st.failed ? L('false：分不成', 'false: impossible') : L(`true：分成 ${st.groups} 組`, `true: ${st.groups} groups`)),
  code: `def isNStraightHand(self, hand: List[int], groupSize: int) -> bool:
    if len(hand) % groupSize:
        return False
    count = Counter(hand)
    for x in sorted(count):              # smallest card starts a group
        while count[x] > 0:
            for v in range(x, x + groupSize):
                if count[v] == 0:
                    return False         # a card is missing
                count[v] -= 1
    return True`,
  lineOf: { init: 4, take: 10, fail: 9 },
  answer: (st) => !st.bad && !st.failed && st.used.every(Boolean),
  verify({ hand, groupSize }, ans) {
    const f = (cards: number[]): boolean => {
      if (!cards.length) return true;
      const rest = [...cards];
      const s = Math.min(...rest);
      for (let v = s; v < s + groupSize; v++) {
        const k = rest.indexOf(v);
        if (k < 0) return false;
        rest.splice(k, 1);
      }
      return f(rest);
    };
    return ans === (hand.length % groupSize === 0 && f(hand));
  },
};

// ---------------------------------------------------------------- 1899 Merge Triplets to Form Target Triplet

type MtI = { triplets: number[][]; target: number[] };
type MtS = { tr: number[][]; target: number[]; i: number; have: boolean[] };
const over = (st: MtS) => st.tr[st.i].map((v, k) => v > st.target[k]);
const XYZ = ['x', 'y', 'z'];
export const mergeTriplets = makeScan<MtI, MtS>({
  id: 'merge-triplets',
  number: 1899,
  category: 'greedy',
  difficulty: 'Medium',
  title: L('合併若干三元組以形成目標三元組', 'Merge Triplets to Form Target Triplet'),
  description: L('合併兩個三元組 = 每個位置取最大值。挑一些三元組合併，能不能剛好得到 target？', 'Merging two triplets takes the max at each position. Can merging some of them give exactly target?'),
  insight: L('合併只會讓數字變大，所以任何一個位置超過 target 的三元組都不能用（一用就回不去）。其他的都可以放心合併，不會超過；只要檢查這些「安全」的三元組裡，三個位置是不是都有人剛好等於 target。', 'Merging only makes numbers larger, so any triplet exceeding target anywhere is unusable (it can never come back down). All others are safe to merge; just check that among the safe ones, each of the three positions is hit exactly by someone.'),
  complexity: { time: 'O(n)', space: 'O(1)', why: L('每個三元組看一次。試每一種子集是 O(2ⁿ)。', 'Each triplet once. Trying every subset is O(2ⁿ).') },
  examples: [{ triplets: [[2, 5, 3], [1, 8, 4], [1, 7, 5]], target: [2, 7, 5] }, { triplets: [[3, 4, 5], [4, 5, 6]], target: [3, 2, 5] }, { triplets: [[2, 5, 3], [2, 3, 4], [1, 2, 5], [5, 2, 3]], target: [5, 5, 5] }],
  random: () => ({ triplets: Array.from({ length: randInt(3, 5) }, () => [randInt(1, 6), randInt(1, 6), randInt(1, 6)]), target: [randInt(3, 6), randInt(3, 6), randInt(3, 6)] }),
  validate: (x) => (!isObj(x) || !Array.isArray(x.triplets) || x.triplets.length < 1 || x.triplets.length > 8 || !x.triplets.every((t) => isIntArray(t, 3, 3) && t.every((v: number) => v >= 0 && v <= 99)) || !isIntArray(x.target, 3, 3) ? err('triplets 需要 1–8 個 [a, b, c]，target 是 [x, y, z]', 'triplets needs 1–8 [a, b, c]; target is [x, y, z]') : null),
  formatInput: (i) => `triplets = ${JSON.stringify(i.triplets)}, target = ${JSON.stringify(i.target)}`,
  init: ({ triplets, target }) => ({ tr: triplets, target, i: 0, have: [false, false, false] }),
  isDone: (st) => st.i >= st.tr.length,
  scan: {
    tile: (st) => `t:${st.i}`,
    zones: () => [
      { id: 'merge', label: L('✅ 安全：合併', '✅ Safe: merge'), tone: 'good' },
      { id: 'drop', label: L('🗑 有位置超過 target：不能用', '🗑 Exceeds target somewhere: unusable'), tone: 'trash' },
    ],
    correct: (st) => [over(st).some(Boolean) ? 'drop' : 'merge'],
    apply: (st, z) => ({ ...st, i: st.i + 1, have: z === 'merge' ? st.have.map((h, k) => h || st.tr[st.i][k] === st.target[k]) : st.have }),
    explain(st, z) {
      const t = st.tr[st.i];
      if (z === 'drop') {
        const k = over(st).indexOf(true);
        return L(`[${t.join(', ')}] 的 ${XYZ[k]} = ${t[k]} 比 target 的 ${st.target[k]} 大，合併後永遠降不回來：丟掉。`, `[${t.join(', ')}] has ${XYZ[k]} = ${t[k]} > ${st.target[k]}; merged in, it could never come back down: drop it.`);
      }
      const hit = t.flatMap((v, k) => (v === st.target[k] ? [XYZ[k]] : []));
      return L(`[${t.join(', ')}] 每個位置都不超過 target，可以合併${hit.length ? `，${hit.join('、')} 剛好等於 target` : ''}。`, `[${t.join(', ')}] never exceeds target, so merge it${hit.length ? `; ${hit.join(', ')} hit target exactly` : ''}.`);
    },
    whyZone(st, z) {
      const t = st.tr[st.i];
      if (z === 'merge') {
        const k = over(st).indexOf(true);
        return L(`${XYZ[k]} = ${t[k]} 已經超過 target 的 ${st.target[k]}，合併只會變大。`, `${XYZ[k]} = ${t[k]} already exceeds ${st.target[k]}; merging only grows it.`);
      }
      return L(`[${t.join(', ')}] 每個位置都 ≤ target [${st.target.join(', ')}]，合併它不會有壞處。`, `[${t.join(', ')}] is ≤ target [${st.target.join(', ')}] everywhere; merging it cannot hurt.`);
    },
    wrongTile: (st, from) => notYet(idx(from), st.i),
    hints: (st) => [L('合併只會讓數字變大。有沒有哪個位置已經超過 target？', 'Merging only increases numbers. Does any position already exceed target?'), L(`[${st.tr[st.i].join(', ')}] vs target [${st.target.join(', ')}]`, `[${st.tr[st.i].join(', ')}] vs target [${st.target.join(', ')}]`)],
    instructions: L('一個一個看三元組：每個位置都 ≤ target 就拖到 ✅ 合併；有任何位置超過就拖到 🗑。', 'Triplet by triplet: if every position is ≤ target drag it to ✅; if any position exceeds it, to 🗑.'),
    layers(st): Layer[] {
      const done = st.i >= st.tr.length;
      const marks: Record<number, CellMark> = {};
      for (let k = 0; k < st.i; k++) marks[k] = st.tr[k].some((v, j) => v > st.target[j]) ? 'gone' : 'good';
      if (!done) marks[st.i] = 'focus';
      return [
        { kind: 'array', id: 't', label: L('triplets（綠 = 合併，劃掉 = 丟掉）', 'triplets (green = merged, crossed out = dropped)'), values: st.tr.map((t) => t.join(',')), marks, dragPrefix: done ? undefined : 't', dragMask: st.tr.map((_, k) => k >= st.i) },
        { kind: 'vars', id: 'v', vars: [{ name: 'target', value: `[${st.target.join(', ')}]` }, ...XYZ.map((n, k) => ({ name: `${n} = ${st.target[k]}`, value: st.have[k] ? '✓' : '—', highlight: st.have[k] }))] },
      ];
    },
  },
  result: (st) => L(st.have.every(Boolean) ? 'true：做得出來' : 'false：做不出來', st.have.every(Boolean) ? 'true: target is reachable' : 'false: not reachable'),
  code: `def mergeTriplets(self, triplets: List[List[int]], target: List[int]) -> bool:
    good = set()
    for t in triplets:
        if any(t[k] > target[k] for k in range(3)):
            continue                         # would overshoot forever
        for k in range(3):
            if t[k] == target[k]:
                good.add(k)
    return len(good) == 3`,
  lineOf: { init: 2, drop: 5, merge: 8 },
  answer: (st) => st.have.every(Boolean),
  verify({ triplets, target }, ans) {
    let ok = false;
    for (let m = 1; m < 1 << triplets.length; m++) {
      const mx = [0, 1, 2].map((k) => Math.max(...triplets.filter((_, j) => m & (1 << j)).map((t) => t[k])));
      if (mx.every((v, k) => v === target[k])) ok = true;
    }
    return ans === ok;
  },
});

// ---------------------------------------------------------------- 763 Partition Labels

type PlI = { s: string };
type PlS = { s: string; last: Record<string, number>; i: number; start: number; end: number; parts: number[] };
const plCorrect = (st: PlS) => (st.last[st.s[st.i]] > st.end ? 'extend' : st.i === st.end ? 'cut' : 'keep');
export const partitionLabels = makeScan<PlI, PlS>({
  id: 'partition-labels',
  number: 763,
  category: 'greedy',
  difficulty: 'Medium',
  title: L('劃分字母區間', 'Partition Labels'),
  description: L('把字串切成越多段越好，每個字母只能出現在其中一段。回傳每段的長度。', 'Split the string into as many parts as possible so that each letter appears in only one part. Return the part sizes.'),
  insight: L('先記下每個字母最後出現的位置 last。從左往右掃，目前這一段至少要延伸到 end = 「這段裡所有字母的 last 的最大值」。看到的字母 last 比 end 遠，就把 end 推過去；走到 i == end 時，這段裡的字母都不會再出現了，切一刀。', 'First record each letter’s last position. Scanning left to right, the current part must reach at least end = the max last of its letters. If a letter’s last is beyond end, push end there; when i == end, none of the part’s letters appear again, so cut.'),
  complexity: { time: 'O(n)', space: 'O(1)', why: L('兩次掃描；last 最多 26 個字母。暴力試每個切點並檢查是 O(n²) 以上。', 'Two passes; last holds at most 26 letters. Trying every cut and checking is O(n²) or worse.') },
  examples: [{ s: 'ababcbacadef' }, { s: 'eccbbbbdec' }, { s: 'abcab' }],
  random: () => ({ s: Array.from({ length: randInt(6, 9) }, () => 'abcde'[randInt(0, 4)]).join('') }),
  validate: (x) => (!isObj(x) || typeof x.s !== 'string' || !/^[a-z]{1,12}$/.test(x.s) ? err('需要 {"s": "1–12 個小寫字母"}', 'Expected {"s": "1–12 lowercase letters"}') : null),
  formatInput: (i) => `s = "${i.s}"`,
  init: ({ s }) => ({ s, last: Object.fromEntries([...s].map((c, i) => [c, i] as const)), i: 0, start: 0, end: 0, parts: [] }),
  isDone: (st) => st.i >= st.s.length,
  scan: {
    tile: (st) => `c:${st.i}`,
    zones: (st) => [
      { id: 'extend', label: L(`➡ 把 end 推遠（現在 ${st.end}）`, `➡ Push end further (now ${st.end})`), tone: 'info' },
      { id: 'keep', label: L('✓ 在這段範圍內', '✓ Inside this part'), tone: 'good' },
      { id: 'cut', label: L('✂ 走到 end：切一刀', '✂ Reached end: cut'), tone: 'trash' },
    ],
    correct: (st) => [plCorrect(st)],
    apply(st, z) {
      if (z === 'extend') return { ...st, end: st.last[st.s[st.i]], i: st.i + 1 };
      if (z === 'keep') return { ...st, i: st.i + 1 };
      return { ...st, parts: [...st.parts, st.i - st.start + 1], start: st.i + 1, end: st.i + 1, i: st.i + 1 };
    },
    explain(st, z) {
      const c = st.s[st.i];
      if (z === 'extend') return L(`'${c}' 最後出現在 ${st.last[c]}，比 end ${st.end} 遠：這段至少要到 ${st.last[c]}。`, `'${c}' last appears at ${st.last[c]}, beyond end ${st.end}: the part must reach ${st.last[c]}.`);
      if (z === 'keep') return L(`'${c}' 最後出現在 ${st.last[c]} ≤ end ${st.end}，不用延伸。`, `'${c}' last appears at ${st.last[c]} ≤ end ${st.end}; no change.`);
      return L(`i = end = ${st.i}：這段的字母後面都不會再出現，切下長度 ${st.i - st.start + 1}。`, `i = end = ${st.i}: no letter of this part appears later, so cut a part of size ${st.i - st.start + 1}.`);
    },
    whyZone(st, z) {
      const c = st.s[st.i];
      const want = plCorrect(st);
      if (want === 'extend') return L(`'${c}' 最後出現在 ${st.last[c]}，比 end ${st.end} 還遠，這段要延伸。`, `'${c}' last appears at ${st.last[c]}, beyond end ${st.end}: extend the part.`);
      if (z === 'extend') return L(`'${c}' 最後出現在 ${st.last[c]}，沒有超過 end ${st.end}。`, `'${c}' last appears at ${st.last[c]}, not beyond end ${st.end}.`);
      return want === 'cut' ? L(`i = ${st.i} 已經等於 end，這段可以切了。`, `i = ${st.i} equals end: cut the part here.`) : L(`還沒走到 end ${st.end}，現在切的話，後面還有這段的字母。`, `Not at end ${st.end} yet; cutting now would leave this part’s letters later on.`);
    },
    wrongTile: (st, from) => notYet(idx(from), st.i),
    hints: (st) => [L('比較這個字母最後出現的位置 last 和目前的 end。', 'Compare this letter’s last position with the current end.'), L(`'${st.s[st.i]}'：last = ${st.last[st.s[st.i]]}，end = ${st.end}，i = ${st.i}`, `'${st.s[st.i]}': last = ${st.last[st.s[st.i]]}, end = ${st.end}, i = ${st.i}`)],
    instructions: L('一個一個字母看：last 比 end 遠就拖到 ➡；沒有更遠就拖到 ✓；剛好走到 end 就拖到 ✂ 切一刀。', 'Letter by letter: if its last is beyond end drag it to ➡; if not, to ✓; when you reach end, to ✂.'),
    layers(st): Layer[] {
      const done = st.i >= st.s.length;
      const marks: Record<number, CellMark> = {};
      for (let k = 0; k < st.start; k++) marks[k] = 'done';
      if (!done) marks[st.i] = 'focus';
      return [
        { kind: 'array', id: 'c', label: L('s（框 = 目前這段至少要到的範圍）', 's (band = how far this part must reach)'), values: [...st.s], marks, window: done ? null : [st.start, st.end], dragPrefix: done ? undefined : 'c', dragMask: [...st.s].map((_, k) => k >= st.i) },
        { kind: 'array', id: 'l', label: L('last[s[i]]（這個字母最後出現的位置）', 'last[s[i]] (where this letter last appears)'), values: [...st.s].map((c) => st.last[c]) },
        { kind: 'vars', id: 'v', vars: [{ name: 'end', value: st.end }, { name: 'sizes', value: `[${st.parts.join(', ')}]`, highlight: true }] },
      ];
    },
  },
  result: (st) => L(`[${st.parts.join(', ')}]`, `[${st.parts.join(', ')}]`),
  code: `def partitionLabels(self, s: str) -> List[int]:
    last = {c: i for i, c in enumerate(s)}
    res, size, end = [], 0, 0
    for i, c in enumerate(s):
        size += 1
        end = max(end, last[c])          # this part must reach last[c]
        if i == end:
            res.append(size)             # nothing here appears later
            size = 0
    return res`,
  lineOf: { init: 3, extend: 6, keep: 6, cut: 8 },
  answer: (st) => st.parts.join(','),
  verify({ s }, ans) {
    // merge each letter's [first, last] interval
    const iv = [...new Set(s)].map((c) => [s.indexOf(c), s.lastIndexOf(c)]).sort((a, b) => a[0] - b[0]);
    const out: number[][] = [];
    for (const [a, b] of iv) if (out.length && a <= out[out.length - 1][1]) out[out.length - 1][1] = Math.max(out[out.length - 1][1], b);
    else out.push([a, b]);
    return ans === out.map(([a, b]) => b - a + 1).join(',');
  },
});

// ---------------------------------------------------------------- 678 Valid Parenthesis String

type VpI = { s: string };
type VpS = { s: string; i: number; lo: number; hi: number; failed: boolean };
const VP_ZONE: Record<string, string> = { '(': 'open', ')': 'close', '*': 'star' };
export const validParenString = makeScan<VpI, VpS>({
  id: 'valid-parenthesis-string',
  number: 678,
  category: 'greedy',
  difficulty: 'Medium',
  title: L('有效的括號字串', 'Valid Parenthesis String'),
  description: L("字串有 '('、')'、'*'，'*' 可以當 '('、')' 或空字串。能不能變成有效的括號？", "The string has '(', ')' and '*', where '*' can be '(', ')' or empty. Can it be valid?"),
  insight: L("不用試每個 '*'，只要記「未配對的左括號可能有幾個」的範圍 [lo, hi]。'(' 兩個都 +1，')' 兩個都 −1，'*' 讓 lo − 1（當 ')'）、hi + 1（當 '('）。hi < 0 表示右括號太多，一定失敗；lo 不能小於 0（多出來的 '*' 當空字串）。最後 lo = 0 就可以。", "Instead of trying each '*', track the range [lo, hi] of how many unmatched '(' there could be. '(' adds 1 to both, ')' subtracts 1 from both, '*' gives lo − 1 (as ')') and hi + 1 (as '('). hi < 0 means too many ')', a sure failure; lo never drops below 0 (extra '*' become empty). It is valid if lo = 0 at the end."),
  complexity: { time: 'O(n)', space: 'O(1)', why: L("掃一次，只記 lo、hi。暴力試每個 '*' 的三種可能是 O(3ᵏ · n)。", "One pass with lo and hi. Trying all three meanings of each '*' is O(3ᵏ · n).") },
  examples: [{ s: '(*)' }, { s: '(*))' }, { s: '(((*)' }],
  random: () => ({ s: Array.from({ length: randInt(4, 7) }, () => '(()**'[randInt(0, 4)]).join('') }),
  validate: (x) => (!isObj(x) || typeof x.s !== 'string' || !/^[()*]{1,10}$/.test(x.s) ? err("需要 {\"s\": \"...\"}，1–10 個 '('、')'、'*'", "Expected {\"s\": \"...\"} with 1–10 of '(', ')', '*'") : null),
  formatInput: (i) => `s = "${i.s}"`,
  init: ({ s }) => ({ s, i: 0, lo: 0, hi: 0, failed: false }),
  isDone: (st) => st.failed || st.i >= st.s.length,
  scan: {
    tile: (st) => `c:${st.i}`,
    zones: () => [
      { id: 'open', label: L("'('：lo + 1，hi + 1", "'(': lo + 1, hi + 1"), tone: 'good' },
      { id: 'close', label: L("')'：lo − 1，hi − 1", "')': lo − 1, hi − 1"), tone: 'bad' },
      { id: 'star', label: L("'*'：lo − 1（當 ')'），hi + 1（當 '('）", "'*': lo − 1 (as ')'), hi + 1 (as '(')"), tone: 'info' },
    ],
    correct: (st) => [VP_ZONE[st.s[st.i]]],
    apply(st, z) {
      const lo = st.lo + (z === 'open' ? 1 : -1);
      const hi = st.hi + (z === 'close' ? -1 : 1);
      return { ...st, i: st.i + 1, lo: Math.max(lo, 0), hi, failed: hi < 0 };
    },
    explain(st, z) {
      const lo = st.lo + (z === 'open' ? 1 : -1);
      const hi = st.hi + (z === 'close' ? -1 : 1);
      if (hi < 0) return L(`hi = ${hi} < 0：就算所有 '*' 都當 '('，右括號還是太多：false。`, `hi = ${hi} < 0: even with every '*' as '(', there are too many ')': false.`);
      return L(`[lo, hi] = [${st.lo}, ${st.hi}] → [${lo}, ${hi}]${lo < 0 ? '，lo 不能小於 0（多的 * 當空字串）→ 0' : ''}。`, `[lo, hi] = [${st.lo}, ${st.hi}] → [${lo}, ${hi}]${lo < 0 ? '; lo cannot go below 0 (extra * become empty) → 0' : ''}.`);
    },
    whyZone: (st) => L(`這個字元是 '${st.s[st.i]}'，用它對應的規則。`, `This char is '${st.s[st.i]}'; use its rule.`),
    wrongTile: (st, from) => notYet(idx(from), st.i),
    hints: (st) => [L('lo = 最少可能有幾個沒配對的 (，hi = 最多可能有幾個。', 'lo = fewest possible unmatched (, hi = most possible.'), L(`這個字元是 '${st.s[st.i]}'。`, `This char is '${st.s[st.i]}'.`)],
    instructions: L("一個一個字元看，拖到它對應的規則，看 [lo, hi] 怎麼變。hi 變負的就失敗；最後 lo = 0 就成功。", "Char by char, drag it to its rule and watch [lo, hi] change. hi < 0 fails; lo = 0 at the end succeeds."),
    layers(st): Layer[] {
      const done = st.failed || st.i >= st.s.length;
      const marks: Record<number, CellMark> = {};
      for (let k = 0; k < st.i; k++) marks[k] = 'done';
      if (!done) marks[st.i] = 'focus';
      if (st.failed) marks[st.i - 1] = 'bad';
      return [
        { kind: 'array', id: 'c', label: L('s', 's'), values: [...st.s], marks, dragPrefix: done ? undefined : 'c', dragMask: [...st.s].map((_, k) => k >= st.i) },
        { kind: 'vars', id: 'v', vars: [{ name: 'lo', value: st.lo, highlight: true }, { name: 'hi', value: st.hi, highlight: true }] },
      ];
    },
  },
  result: (st) => (st.failed ? L('false：右括號太多', 'false: too many )') : st.lo === 0 ? L('true：可以變成有效括號', 'true: it can be valid') : L(`false：最少還有 ${st.lo} 個 ( 沒配對`, `false: at least ${st.lo} ( stay unmatched`)),
  code: `def checkValidString(self, s: str) -> bool:
    lo = hi = 0                  # range of possible unmatched "(" counts
    for c in s:
        if c == "(":
            lo, hi = lo + 1, hi + 1
        elif c == ")":
            lo, hi = lo - 1, hi - 1
        else:
            lo, hi = lo - 1, hi + 1   # "*" as ")", "(" or empty
        if hi < 0:
            return False             # too many ")"
        lo = max(lo, 0)
    return lo == 0`,
  lineOf: { init: 2, open: 5, close: 7, star: 9 },
  answer: (st) => !st.failed && st.lo === 0,
  verify({ s }, ans) {
    const f = (i: number, open: number): boolean => (open < 0 ? false : i === s.length ? open === 0 : s[i] === '(' ? f(i + 1, open + 1) : s[i] === ')' ? f(i + 1, open - 1) : f(i + 1, open + 1) || f(i + 1, open - 1) || f(i + 1, open));
    return ans === f(0, 0);
  },
});
