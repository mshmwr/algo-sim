import { pick, randInt } from '../core/engine';
import { L, type Layer } from '../core/types';
import { makeBacktrack } from './backtrack';
import { err, isIntArray, isObj } from './helpers';

type I = { candidates: number[]; target: number };
type C = { c: number[]; target: number };
const sum = (c: C, p: number[]) => p.reduce((s, k) => s + c.c[k], 0);
const lbl = (c: C, p: number[]) => `[${p.map((k) => c.c[k]).join(',')}]`;
const start = (p: number[]) => (p.length ? p[p.length - 1] + 1 : 0);

export const combinationSumII = makeBacktrack<I, C>({
  id: 'combination-sum-ii',
  number: 40,
  category: 'backtracking',
  difficulty: 'Medium',
  title: L('組合總和 II', 'Combination Sum II'),
  description: L('候選數字可能重複、每個只能用一次，找出所有加起來等於 target 的「不重複」組合。', 'Candidates may repeat and each can be used once; list every distinct combination summing to target.'),
  insight: L('先排序。每一層只往後挑（每個數字只能用一次）；同一層遇到和前一個相同的數字就跳過，避免產生重複的組合；總和超過 target 就停（剪枝）。', 'Sort first. Each level picks only later numbers (each is used once); within a level, skip a number equal to the previous one to avoid duplicate combinations; stop once the sum would exceed target (pruning).'),
  complexity: { time: 'O(2ⁿ)', space: 'O(n)', why: L('每個數字選或不選，最多 2ⁿ 條路；去重和剪枝讓實際上少很多。', 'Each number is in or out, at most 2ⁿ paths; deduplication and pruning cut that down a lot.') },
  examples: [
    { candidates: [10, 1, 2, 7, 6, 1, 5], target: 8 },
    { candidates: [2, 5, 2, 1, 2], target: 5 },
    { candidates: [1, 1, 3], target: 4 },
  ],
  random: () => ({ candidates: Array.from({ length: randInt(4, 5) }, () => pick([1, 1, 2, 3, 4, 5])), target: randInt(4, 7) }),
  validate(x) {
    if (!isObj(x) || !isIntArray(x.candidates, 1, 7) || x.candidates.some((v) => v < 1 || v > 12) || typeof x.target !== 'number' || x.target < 1 || x.target > 15)
      return err('需要 {"candidates": [1–12...], "target": 1–15}，1–7 個', 'Expected {"candidates": [1–12], "target": 1–15}, 1–7 candidates');
    return null;
  },
  formatInput: (i) => `candidates = [${i.candidates.join(', ')}], target = ${i.target}`,
  toCtx: ({ candidates, target }) => ({ c: [...candidates].sort((a, b) => a - b), target }),
  spec: {
    poolLabel: L('這一層的選擇（已排序；淡 = 往回、重複或會超過）', 'choices (sorted; faint = going back, duplicate, or too big)'),
    pool: (c) => c.c.map((v, k) => ({ key: k, label: String(v) })),
    candidates: (c, p) => c.c.map((_, k) => k).filter((k) => k >= start(p) && !(k > start(p) && c.c[k] === c.c[k - 1]) && sum(c, p) + c.c[k] <= c.target && sum(c, p) < c.target),
    isSolution: (c, p) => sum(c, p) === c.target,
    stopAtSolution: true,
    whyInvalid(c, p, k) {
      if (k < start(p)) return L('每個數字只能用一次，只能往最後選的後面挑。', 'Each number is used once: only pick after the last choice.');
      if (k > start(p) && c.c[k] === c.c[k - 1]) return L(`這一層已經試過一個 ${c.c[k]} 了，再試會得到重複的組合。`, `This level already tried a ${c.c[k]}; trying another repeats combinations.`);
      return L(`${sum(c, p)} + ${c.c[k]} = ${sum(c, p) + c.c[k]} > ${c.target}，超過了，後面更大的也不用試。`, `${sum(c, p)} + ${c.c[k]} = ${sum(c, p) + c.c[k]} > ${c.target}: too big, and larger ones too.`);
    },
    pathLabel: (c, k) => String(c.c[k]),
    resLabel: lbl,
    explainChoose: (c, p, k) => L(`加上 ${c.c[k]}，總和 ${sum(c, p)} → ${sum(c, p) + c.c[k]}。`, `Add ${c.c[k]}: sum ${sum(c, p)} → ${sum(c, p) + c.c[k]}.`),
    explainRecord: (c, p) => L(`總和剛好 ${c.target}，記下 ${lbl(c, p)}。`, `Exactly ${c.target}: record ${lbl(c, p)}.`),
    extraLayers: (c, p): Layer[] => [{ kind: 'vars', id: 'v', vars: [{ name: 'sum', value: sum(c, p), highlight: true }, { name: 'target', value: c.target }] }],
  },
  resultLabel: (n, items) => L(`共 ${n} 組：${items.join(' ') || '（無）'}`, `${n} combinations: ${items.join(' ') || '(none)'}`),
  code: `def combinationSum2(self, candidates: List[int], target: int) -> List[List[int]]:
    candidates.sort()
    res, path = [], []
    def dfs(start, total):
        if total == target:
            res.append(path[:])
            return
        for j in range(start, len(candidates)):
            if j > start and candidates[j] == candidates[j - 1]:
                continue                        # duplicate at this level
            if total + candidates[j] > target:
                break
            path.append(candidates[j])
            dfs(j + 1, total + candidates[j])   # j + 1: use once
            path.pop()
    dfs(0, 0)
    return res`,
  lineOf: { init: 3, record: 6, choose: 13, back: 15, finish: 17 },
  verify({ candidates, target }, ans) {
    const c = [...candidates].sort((a, b) => a - b);
    const set = new Set<string>();
    for (let m = 1; m < 1 << c.length; m++) {
      const pick2 = c.filter((_, k) => m & (1 << k));
      if (pick2.reduce((a, b) => a + b, 0) === target) set.add(`[${pick2.join(',')}]`);
    }
    return JSON.stringify(ans) === JSON.stringify([...set].sort());
  },
});
