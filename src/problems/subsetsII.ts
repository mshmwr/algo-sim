import { pick, randInt } from '../core/engine';
import { L } from '../core/types';
import { makeBacktrack } from './backtrack';
import { err, isIntArray, isObj } from './helpers';

type I = { nums: number[] };
type C = { nums: number[] };
const lbl = (c: C, p: number[]) => `[${p.map((k) => c.nums[k]).join(',')}]`;
const start = (p: number[]) => (p.length ? p[p.length - 1] + 1 : 0);

export const subsetsII = makeBacktrack<I, C>({
  id: 'subsets-ii',
  number: 90,
  category: 'backtracking',
  difficulty: 'Medium',
  title: L('子集 II', 'Subsets II'),
  description: L('數字可能重複，列出所有「不重複」的子集。', 'The numbers may repeat; list every distinct subset.'),
  insight: L('先排序，讓相同的數字排在一起。同一層裡，如果某個數字和前一個一樣，就跳過，因為以它開頭的子集，前一個已經全部列過了。', 'Sort first so equal numbers sit together. Within one level, skip a number equal to the previous one: every subset starting with it was already produced by the previous copy.'),
  complexity: { time: 'O(n · 2ⁿ)', space: 'O(n)', why: L('最多 2ⁿ 個子集；跳過重複只會更少。先產生所有子集再用 set 去重也可以，但會白做很多工。', 'At most 2ⁿ subsets; skipping duplicates only reduces that. Generating everything and deduplicating with a set also works but wastes effort.') },
  examples: [{ nums: [1, 2, 2] }, { nums: [0] }, { nums: [2, 1, 2, 2] }],
  random: () => ({ nums: Array.from({ length: randInt(3, 4) }, () => pick([1, 2, 2, 3])) }),
  validate: (x) => (!isObj(x) || !isIntArray(x.nums, 1, 5) ? err('需要 {"nums": [整數...]}，1–5 個', 'Expected {"nums": [ints]}, 1–5') : null),
  formatInput: (i) => `nums = [${i.nums.join(', ')}]`,
  toCtx: ({ nums }) => ({ nums: [...nums].sort((a, b) => a - b) }),
  spec: {
    poolLabel: L('這一層的選擇（已排序；灰 = 試過，淡 = 跳過）', 'choices at this level (sorted; grey = tried, faint = skipped)'),
    pool: (c) => c.nums.map((v, k) => ({ key: k, label: String(v) })),
    candidates: (c, p) => c.nums.map((_, k) => k).filter((k) => k >= start(p) && !(k > start(p) && c.nums[k] === c.nums[k - 1])),
    isSolution: () => true,
    stopAtSolution: false,
    whyInvalid: (c, p, k) =>
      k < start(p)
        ? L('只能往最後選的數字後面挑。', 'Only numbers after the last pick are allowed.')
        : L(`這一層已經試過一個 ${c.nums[k]} 了，再用另一個 ${c.nums[k]} 開頭會產生一模一樣的子集，跳過。`, `This level already tried a ${c.nums[k]}; starting with another ${c.nums[k]} repeats the same subsets. Skip it.`),
    pathLabel: (c, k) => String(c.nums[k]),
    resLabel: lbl,
    explainChoose: (c, _p, k) => L(`把 ${c.nums[k]} 加進路徑。`, `Add ${c.nums[k]} to the path.`),
    explainRecord: (c, p) => L(`記下子集 ${lbl(c, p)}。`, `Record the subset ${lbl(c, p)}.`),
  },
  resultLabel: (n, items) => L(`共 ${n} 個子集：${items.join(' ')}`, `${n} subsets: ${items.join(' ')}`),
  code: `def subsetsWithDup(self, nums: List[int]) -> List[List[int]]:
    nums.sort()
    res, path = [], []
    def dfs(start):
        res.append(path[:])
        for j in range(start, len(nums)):
            if j > start and nums[j] == nums[j - 1]:
                continue                     # same value at this level: skip
            path.append(nums[j])
            dfs(j + 1)
            path.pop()
    dfs(0)
    return res`,
  lineOf: { init: 3, record: 5, choose: 9, back: 11, finish: 13 },
  verify({ nums }, ans) {
    const s = [...nums].sort((a, b) => a - b);
    const set = new Set<string>();
    for (let m = 0; m < 1 << s.length; m++) set.add(`[${s.filter((_, k) => m & (1 << k)).join(',')}]`);
    return JSON.stringify(ans) === JSON.stringify([...set].sort());
  },
});
