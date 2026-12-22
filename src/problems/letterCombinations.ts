import { pick, randInt } from '../core/engine';
import { L } from '../core/types';
import { makeBacktrack } from './backtrack';
import { err, isObj } from './helpers';

type I = { digits: string };
type C = { digits: string };
const PAD: Record<string, string> = { '2': 'abc', '3': 'def', '4': 'ghi', '5': 'jkl', '6': 'mno', '7': 'pqrs', '8': 'tuv', '9': 'wxyz' };
const letters = (c: C, d: number) => PAD[c.digits[d]] ?? '';
const word = (c: C, p: number[]) => p.map((k, d) => letters(c, d)[k]).join('');

export const letterCombinations = makeBacktrack<I, C>({
  id: 'letter-combinations-of-a-phone-number',
  number: 17,
  category: 'backtracking',
  difficulty: 'Medium',
  title: L('電話號碼的字母組合', 'Letter Combinations of a Phone Number'),
  description: L('手機按鍵 2–9 各對應幾個字母，列出一串數字所有可能的字母組合。', 'Keys 2–9 each map to a few letters; list every letter string a digit sequence can spell.'),
  insight: L('第 i 層就是第 i 個數字，從它對應的字母裡挑一個接上去；長度和數字一樣長時記下來。這就是一棵每層分岔 3–4 個的決策樹。', 'Level i is the i-th digit: append one of its letters; when the string is as long as the digits, record it. It is a decision tree branching 3–4 ways per level.'),
  complexity: { time: 'O(4ⁿ · n)', space: 'O(n)', why: L('每個數字最多 4 個字母，共 4ⁿ 個組合，每個長度 n。遞迴深度 n。', 'Each digit has at most 4 letters: 4ⁿ strings of length n. Recursion depth n.') },
  examples: [{ digits: '23' }, { digits: '2' }, { digits: '79' }],
  random: () => ({ digits: Array.from({ length: randInt(1, 2) }, () => pick('23456789')).join('') }),
  validate: (x) => (!isObj(x) || typeof x.digits !== 'string' || !/^[2-9]{0,2}$/.test(x.digits) ? err('需要 {"digits": "2–9 組成，最多 2 位"}', 'Expected {"digits": "2–9, at most 2 digits"}') : null),
  formatInput: (i) => `digits = ${JSON.stringify(i.digits)}`,
  toCtx: ({ digits }) => ({ digits }),
  spec: {
    poolLabel: L('目前這個數字對應的字母', 'letters for the current digit'),
    pool: (c, p) => [...letters(c, p.length)].map((ch, k) => ({ key: k, label: ch })),
    candidates: (c, p) => (p.length < c.digits.length ? [...letters(c, p.length)].map((_, k) => k) : []),
    isSolution: (c, p) => c.digits.length > 0 && p.length === c.digits.length,
    stopAtSolution: true,
    whyInvalid: () => L('這一層的字母都已經用完了。', 'This level has no letters left.'),
    pathLabel: (c, k, d) => letters(c, d)[k],
    resLabel: (c, p) => word(c, p),
    explainChoose: (c, p, k) => L(`第 ${p.length + 1} 個數字 ${c.digits[p.length]} → 接上 '${letters(c, p.length)[k]}'。`, `Digit ${p.length + 1} (${c.digits[p.length]}) → append '${letters(c, p.length)[k]}'.`),
    explainRecord: (c, p) => L(`每個數字都選好字母了，記下 "${word(c, p)}"。`, `Every digit has a letter: record "${word(c, p)}".`),
  },
  resultLabel: (n, items) => L(`共 ${n} 個：${items.join(' ') || '（空字串沒有組合）'}`, `${n} strings: ${items.join(' ') || '(none for an empty input)'}`),
  code: `def letterCombinations(self, digits: str) -> List[str]:
    pad = {"2": "abc", "3": "def", "4": "ghi", "5": "jkl",
           "6": "mno", "7": "pqrs", "8": "tuv", "9": "wxyz"}
    res = []
    def dfs(i, cur):
        if len(cur) == len(digits):
            res.append(cur)
            return
        for ch in pad[digits[i]]:
            dfs(i + 1, cur + ch)
    if digits:
        dfs(0, "")
    return res`,
  lineOf: { init: 4, record: 7, choose: 10, back: 10, finish: 13 },
  verify({ digits }, ans) {
    let out = digits ? [''] : [];
    for (const d of digits) out = out.flatMap((s) => [...PAD[d]].map((ch) => s + ch));
    return JSON.stringify(ans) === JSON.stringify(out.sort());
  },
});
