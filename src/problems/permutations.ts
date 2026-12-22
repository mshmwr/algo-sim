import { randInt } from '../core/engine';
import { L } from '../core/types';
import { makeBacktrack } from './backtrack';
import { err, isIntArray, isObj } from './helpers';

type I = { nums: number[] };
type C = { nums: number[] };
const lbl = (c: C, p: number[]) => `[${p.map((k) => c.nums[k]).join(',')}]`;

export const permutations = makeBacktrack<I, C>({
  id: 'permutations',
  number: 46,
  category: 'backtracking',
  difficulty: 'Medium',
  title: L('全排列', 'Permutations'),
  description: L('列出一組不重複數字的所有排列順序。', 'List every ordering of a set of distinct numbers.'),
  insight: L('回溯：每一層挑一個「還沒用過」的數字放到下一個位置；路徑長度等於 n 就是一個完整排列，記下來後退回，換別的數字。', 'Backtracking: each level places an unused number in the next position; when the path reaches length n it is a full permutation, so record it, back up, and try another number.'),
  complexity: { time: 'O(n · n!)', space: 'O(n)', why: L('共 n! 個排列，每個複製 O(n)；遞迴深度 n，加上記錄「用過」的陣列。', 'There are n! permutations, each copied in O(n); recursion depth n plus a used-marker array.') },
  examples: [{ nums: [1, 2, 3] }, { nums: [0, 1] }, { nums: [5] }],
  random: () => ({ nums: [...new Set(Array.from({ length: 3 }, () => randInt(1, 9)))] }),
  validate: (x) => (!isObj(x) || !isIntArray(x.nums, 1, 3) || new Set(x.nums).size !== x.nums.length ? err('需要 {"nums": [不重複的整數...]}，1–3 個', 'Expected {"nums": [distinct ints]}, 1–3') : null),
  formatInput: (i) => `nums = [${i.nums.join(', ')}]`,
  toCtx: ({ nums }) => ({ nums }),
  spec: {
    pool: (c) => c.nums.map((v, k) => ({ key: k, label: String(v) })),
    candidates: (c, p) => c.nums.map((_, k) => k).filter((k) => !p.includes(k)),
    isSolution: (c, p) => p.length === c.nums.length,
    stopAtSolution: true,
    whyInvalid: (c, _p, k) => L(`${c.nums[k]} 已經在路徑裡了，同一個數字不能用兩次。`, `${c.nums[k]} is already on the path; a number can't be used twice.`),
    pathLabel: (c, k) => String(c.nums[k]),
    resLabel: lbl,
    explainChoose: (c, p, k) => L(`第 ${p.length + 1} 個位置放 ${c.nums[k]}。`, `Place ${c.nums[k]} in position ${p.length + 1}.`),
    explainRecord: (c, p) => L(`每個數字都用上了，記下排列 ${lbl(c, p)}。`, `Every number is used: record ${lbl(c, p)}.`),
  },
  resultLabel: (n, items) => L(`共 ${n} 個排列：${items.join(' ')}`, `${n} permutations: ${items.join(' ')}`),
  code: `def permute(self, nums: List[int]) -> List[List[int]]:
    res, path, used = [], [], [False] * len(nums)
    def dfs():
        if len(path) == len(nums):
            res.append(path[:])
            return
        for j in range(len(nums)):
            if used[j]:
                continue
            used[j] = True; path.append(nums[j])
            dfs()
            used[j] = False; path.pop()
    dfs()
    return res`,
  lineOf: { init: 2, record: 5, choose: 10, back: 12, finish: 14 },
  verify({ nums }, ans) {
    const out: string[] = [];
    const go = (path: number[], left: number[]) => {
      if (!left.length) return void out.push(`[${path.join(',')}]`);
      left.forEach((v, i) => go([...path, v], left.filter((_, j) => j !== i)));
    };
    go([], nums);
    return JSON.stringify(ans) === JSON.stringify(out.sort());
  },
});
