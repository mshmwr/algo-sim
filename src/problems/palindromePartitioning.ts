import { pick, randInt } from '../core/engine';
import { L } from '../core/types';
import { makeBacktrack } from './backtrack';
import { err, isObj } from './helpers';

type I = { s: string };
type C = { s: string };
/** Path keys are the end index (exclusive) of each piece. */
const pos = (p: number[]) => (p.length ? p[p.length - 1] : 0);
const isPal = (w: string) => w === [...w].reverse().join('');
const pieces = (c: C, p: number[]) => p.map((e, i) => c.s.slice(i ? p[i - 1] : 0, e));

export const palindromePartitioning = makeBacktrack<I, C>({
  id: 'palindrome-partitioning',
  number: 131,
  category: 'backtracking',
  difficulty: 'Medium',
  title: L('分割回文串', 'Palindrome Partitioning'),
  description: L('把字串切成好幾段，每一段都要是回文。列出所有切法。', 'Split the string into pieces that are all palindromes; list every way.'),
  insight: L('回溯：從目前位置開始，試每一個「是回文」的前綴當作下一段，再對剩下的部分遞迴。切到字串結尾就是一種切法。不是回文的前綴直接跳過（剪枝）。', 'Backtracking: from the current position, try every prefix that is a palindrome as the next piece, then recurse on the rest. Reaching the end is one partition. Non-palindromic prefixes are skipped (pruning).'),
  complexity: { time: 'O(n · 2ⁿ)', space: 'O(n)', why: L('n−1 個切點各切或不切，最多 2ⁿ⁻¹ 種切法，每種檢查／複製 O(n)。可以先用 DP 算好每段是否回文，省掉重複檢查。', 'Each of the n−1 gaps is cut or not: up to 2ⁿ⁻¹ partitions, each checked or copied in O(n). A DP table of which substrings are palindromes avoids rechecking.') },
  examples: [{ s: 'aab' }, { s: 'a' }, { s: 'abba' }],
  random: () => ({ s: Array.from({ length: randInt(3, 4) }, () => pick('aab')).join('') }),
  validate: (x) => (!isObj(x) || typeof x.s !== 'string' || !/^[a-z]{1,5}$/.test(x.s) ? err('需要 {"s": "1–5 個小寫字母"}', 'Expected {"s": "1–5 lowercase letters"}') : null),
  formatInput: (i) => `s = ${JSON.stringify(i.s)}`,
  toCtx: ({ s }) => ({ s }),
  spec: {
    poolLabel: L('從目前位置開始的前綴（淡 = 不是回文）', 'prefixes from the current position (faint = not a palindrome)'),
    pool: (c, p) => Array.from({ length: c.s.length - pos(p) }, (_, k) => ({ key: pos(p) + k + 1, label: c.s.slice(pos(p), pos(p) + k + 1) })),
    candidates: (c, p) => Array.from({ length: c.s.length - pos(p) }, (_, k) => pos(p) + k + 1).filter((e) => isPal(c.s.slice(pos(p), e))),
    isSolution: (c, p) => pos(p) === c.s.length,
    stopAtSolution: true,
    whyInvalid: (c, p, e) => L(`"${c.s.slice(pos(p), e)}" 反過來是 "${[...c.s.slice(pos(p), e)].reverse().join('')}"，不是回文，不能當一段。`, `"${c.s.slice(pos(p), e)}" reversed is "${[...c.s.slice(pos(p), e)].reverse().join('')}": not a palindrome, so it can't be a piece.`),
    pathLabel: (c, e, d, p) => c.s.slice(d ? p[d - 1] : 0, e),
    resLabel: (c, p) => `[${pieces(c, p).join(',')}]`,
    explainChoose: (c, p, e) => L(`切出 "${c.s.slice(pos(p), e)}"（是回文），剩下 "${c.s.slice(e)}"。`, `Cut "${c.s.slice(pos(p), e)}" (a palindrome); "${c.s.slice(e)}" remains.`),
    explainRecord: (c, p) => L(`切到結尾了，記下 [${pieces(c, p).join(', ')}]。`, `Reached the end: record [${pieces(c, p).join(', ')}].`),
  },
  resultLabel: (n, items) => L(`共 ${n} 種切法：${items.join(' ')}`, `${n} partitions: ${items.join(' ')}`),
  code: `def partition(self, s: str) -> List[List[str]]:
    res, path = [], []
    def dfs(i):
        if i == len(s):
            res.append(path[:])
            return
        for j in range(i, len(s)):
            piece = s[i:j + 1]
            if piece == piece[::-1]:          # only palindromic pieces
                path.append(piece)
                dfs(j + 1)
                path.pop()
    dfs(0)
    return res`,
  lineOf: { init: 2, record: 5, choose: 10, back: 12, finish: 14 },
  verify({ s }, ans) {
    const out: string[] = [];
    const go = (i: number, path: string[]) => {
      if (i === s.length) return void out.push(`[${path.join(',')}]`);
      for (let j = i + 1; j <= s.length; j++) if (isPal(s.slice(i, j))) go(j, [...path, s.slice(i, j)]);
    };
    go(0, []);
    return JSON.stringify(ans) === JSON.stringify(out.sort());
  },
});
