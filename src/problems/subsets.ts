import { randInt } from '../core/engine';
import { L } from '../core/types';
import { makeBacktrack } from './backtrack';
import { err, isIntArray, isObj } from './helpers';

type I = { nums: number[] };
type C = { nums: number[] };
const lbl = (c: C, p: number[]) => `[${p.map((k) => c.nums[k]).join(',')}]`;

export const subsets = makeBacktrack<I, C>({
  id: 'subsets',
  number: 78,
  category: 'backtracking',
  difficulty: 'Medium',
  title: L('子集', 'Subsets'),
  description: L('列出一組不重複數字的所有子集（包括空集合）。', 'List every subset of a set of distinct numbers, including the empty set.'),
  insight: L('回溯：每到一個節點，目前的路徑就是一個子集，先記下來。接著只從「最後選的數字之後」挑下一個數字，這樣同一組數字只會用一種順序出現，不會重複。', 'Backtracking: every node\'s path is a subset, so record it on arrival. Then only pick the next number from after the last one chosen, so each combination appears in just one order.'),
  complexity: { time: 'O(n · 2ⁿ)', space: 'O(n)', why: L('一共有 2ⁿ 個子集，每個複製要 O(n)。遞迴深度最多 n。也可以用位元遮罩從 0 數到 2ⁿ − 1。', 'There are 2ⁿ subsets, each copied in O(n). Recursion depth is at most n. Counting a bitmask from 0 to 2ⁿ − 1 also works.') },
  examples: [{ nums: [1, 2, 3] }, { nums: [0] }, { nums: [4, 5] }],
  random: () => ({ nums: [...new Set(Array.from({ length: randInt(2, 3) }, () => randInt(1, 9)))] }),
  validate: (x) => (!isObj(x) || !isIntArray(x.nums, 1, 4) || new Set(x.nums).size !== x.nums.length ? err('需要 {"nums": [不重複的整數...]}，1–4 個', 'Expected {"nums": [distinct ints]}, 1–4') : null),
  formatInput: (i) => `nums = [${i.nums.join(', ')}]`,
  toCtx: ({ nums }) => ({ nums }),
  spec: {
    pool: (c) => c.nums.map((v, k) => ({ key: k, label: String(v) })),
    candidates: (c, p) => c.nums.map((_, k) => k).filter((k) => k > (p.length ? p[p.length - 1] : -1)),
    isSolution: () => true,
    stopAtSolution: false,
    whyInvalid: (c, p, k) => L(`${c.nums[k]} 在最後選的 ${c.nums[p[p.length - 1]]} 前面（或就是它）。只往後挑，才不會出現 [2,1] 和 [1,2] 這種重複。`, `${c.nums[k]} comes before (or is) the last pick ${c.nums[p[p.length - 1]]}. Picking only later numbers avoids duplicates like [2,1] vs [1,2].`),
    pathLabel: (c, k) => String(c.nums[k]),
    resLabel: lbl,
    explainChoose: (c, _p, k) => L(`把 ${c.nums[k]} 加進路徑。`, `Add ${c.nums[k]} to the path.`),
    explainRecord: (c, p) => L(`每個節點都是一個子集：記下 ${lbl(c, p)}。`, `Every node is a subset: record ${lbl(c, p)}.`),
  },
  resultLabel: (n, items) => L(`共 ${n} 個子集：${items.join(' ')}`, `${n} subsets: ${items.join(' ')}`),
  code: `def subsets(self, nums: List[int]) -> List[List[int]]:
    res, path = [], []
    def dfs(start):
        res.append(path[:])              # every node is a subset
        for j in range(start, len(nums)):
            path.append(nums[j])
            dfs(j + 1)
            path.pop()                   # back up
    dfs(0)
    return res`,
  lineOf: { init: 2, record: 4, choose: 6, back: 8, finish: 10 },
  verify({ nums }, ans) {
    const exp: string[] = [];
    for (let m = 0; m < 1 << nums.length; m++) exp.push(`[${nums.filter((_, k) => m & (1 << k)).join(',')}]`);
    return JSON.stringify(ans) === JSON.stringify(exp.sort());
  },
});
