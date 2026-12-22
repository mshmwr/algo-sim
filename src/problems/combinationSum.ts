import { randInt } from '../core/engine';
import { L, type Layer } from '../core/types';
import { makeBacktrack } from './backtrack';
import { err, isIntArray, isObj } from './helpers';

type I = { candidates: number[]; target: number };
type C = { c: number[]; target: number };
const sum = (c: C, p: number[]) => p.reduce((s, k) => s + c.c[k], 0);
const lbl = (c: C, p: number[]) => `[${p.map((k) => c.c[k]).join(',')}]`;

export const combinationSum = makeBacktrack<I, C>({
  id: 'combination-sum',
  number: 39,
  category: 'backtracking',
  difficulty: 'Medium',
  title: L('組合總和', 'Combination Sum'),
  description: L('從不重複的候選數字裡挑（同一個數字可以用很多次），找出所有加起來等於 target 的組合。', 'Pick from distinct candidates (each may be reused) and list every combination summing to target.'),
  insight: L('回溯：每一層可以再選「同一個或後面的」數字（同一個可以重複用，但不往回挑，避免順序不同的重複組合）。先排序，總和一超過 target 就不用再試更大的數字了（剪枝）。', 'Backtracking: each level may pick the same number again or a later one (reuse is allowed, but never going back avoids reordered duplicates). With the candidates sorted, once the sum would exceed target, larger numbers are pointless (pruning).'),
  complexity: { time: 'O(2^(t/m))', space: 'O(t/m)', why: L('t 是 target、m 是最小的候選數，路徑最長 t/m；決策樹的大小大約是指數級，剪枝讓實際上小很多。', 't is target and m the smallest candidate, so a path is at most t/m long; the decision tree is roughly exponential, pruned heavily in practice.') },
  examples: [
    { candidates: [2, 3, 6, 7], target: 7 },
    { candidates: [2, 3, 5], target: 8 },
    { candidates: [3, 4], target: 7 },
  ],
  random: () => ({ candidates: [...new Set(Array.from({ length: 3 }, () => randInt(2, 6)))].sort((a, b) => a - b), target: randInt(5, 9) }),
  validate(x) {
    if (!isObj(x) || !isIntArray(x.candidates, 1, 4) || x.candidates.some((v) => v < 1 || v > 12) || new Set(x.candidates).size !== x.candidates.length || typeof x.target !== 'number' || x.target < 1 || x.target > 12)
      return err('需要 {"candidates": [1–12 不重複...], "target": 1–12}，1–4 個', 'Expected {"candidates": [distinct 1–12], "target": 1–12}, 1–4 candidates');
    return null;
  },
  formatInput: (i) => `candidates = [${i.candidates.join(', ')}], target = ${i.target}`,
  toCtx: ({ candidates, target }) => ({ c: [...candidates].sort((a, b) => a - b), target }),
  spec: {
    poolLabel: L('這一層的選擇（同一個或後面的；淡 = 會超過 target 或不能往回挑）', 'choices (same or later; faint = would exceed target or go back)'),
    pool: (c) => c.c.map((v, k) => ({ key: k, label: String(v) })),
    candidates: (c, p) => c.c.map((_, k) => k).filter((k) => k >= (p.length ? p[p.length - 1] : 0) && sum(c, p) + c.c[k] <= c.target && sum(c, p) < c.target),
    isSolution: (c, p) => sum(c, p) === c.target,
    stopAtSolution: true,
    whyInvalid: (c, p, k) =>
      p.length && k < p[p.length - 1]
        ? L(`不能往回挑比 ${c.c[p[p.length - 1]]} 前面的數字，否則同一個組合會用不同順序出現好幾次。`, `Don't go back before ${c.c[p[p.length - 1]]}, or the same combination appears in several orders.`)
        : L(`目前總和 ${sum(c, p)} + ${c.c[k]} = ${sum(c, p) + c.c[k]} > ${c.target}，超過了。後面的數字更大，也都不用試。`, `Sum ${sum(c, p)} + ${c.c[k]} = ${sum(c, p) + c.c[k]} > ${c.target}: too big, and larger numbers are pointless too.`),
    pathLabel: (c, k) => String(c.c[k]),
    resLabel: lbl,
    explainChoose: (c, p, k) => L(`加上 ${c.c[k]}，總和 ${sum(c, p)} → ${sum(c, p) + c.c[k]}。`, `Add ${c.c[k]}: sum ${sum(c, p)} → ${sum(c, p) + c.c[k]}.`),
    explainRecord: (c, p) => L(`總和剛好等於 ${c.target}，記下 ${lbl(c, p)}。`, `The sum is exactly ${c.target}: record ${lbl(c, p)}.`),
    extraLayers: (c, p): Layer[] => [{ kind: 'vars', id: 'v', vars: [{ name: 'sum', value: sum(c, p), highlight: true }, { name: 'target', value: c.target }] }],
  },
  resultLabel: (n, items) => L(`共 ${n} 組：${items.join(' ') || '（無）'}`, `${n} combinations: ${items.join(' ') || '(none)'}`),
  code: `def combinationSum(self, candidates: List[int], target: int) -> List[List[int]]:
    candidates.sort()
    res, path = [], []
    def dfs(start, total):
        if total == target:
            res.append(path[:])
            return
        for j in range(start, len(candidates)):
            if total + candidates[j] > target:
                break                         # sorted: the rest are bigger
            path.append(candidates[j])
            dfs(j, total + candidates[j])     # j again: reuse allowed
            path.pop()
    dfs(0, 0)
    return res`,
  lineOf: { init: 3, record: 6, choose: 11, back: 13, finish: 15 },
  verify({ candidates, target }, ans) {
    const c = [...candidates].sort((a, b) => a - b);
    const out: string[] = [];
    const go = (start: number, left: number, path: number[]) => {
      if (left === 0) return void out.push(`[${path.join(',')}]`);
      for (let j = start; j < c.length; j++) if (c[j] <= left) go(j, left - c[j], [...path, c[j]]);
    };
    go(0, target, []);
    return JSON.stringify(ans) === JSON.stringify(out.sort());
  },
});
