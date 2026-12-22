import { pick, randInt } from '../core/engine';
import { L, TAP, type CellMark, type DragMove, type Layer, type Problem } from '../core/types';
import { err, isObj } from './helpers';

/**
 * Expand around every center (2n − 1 of them: each character and each gap).
 * Single-character centers count automatically; for every other step the learner
 * drags s[l] onto s[r] when they match (the palindrome grows) or taps ✗ when they don't.
 */
type I = { s: string };
type S = { s: string; c: number; l: number; r: number; count: number; best: [number, number]; done: boolean };

function enter(st: S, c: number): S {
  const n = st.s.length;
  for (;;) {
    if (c > 2 * n - 2) return { ...st, c, done: true };
    const l0 = Math.floor(c / 2);
    const r0 = Math.ceil(c / 2);
    let next: S = { ...st, c, l: l0, r: r0 };
    if (l0 === r0) {
      // a single character is always a palindrome
      next = { ...next, count: next.count + 1, best: next.best[1] - next.best[0] < 0 ? [l0, l0] : next.best, l: l0 - 1, r: r0 + 1 };
    }
    if (next.l >= 0 && next.r < n) return next;
    st = next;
    c++;
  }
}
const correct = (st: S) => (st.s[st.l] === st.s[st.r] ? 'match' : 'stop');

function makePal(variant: 'longest' | 'count'): Problem<I, S> {
  const p: Problem<I, S> = {
    id: variant === 'longest' ? 'longest-palindromic-substring' : 'palindromic-substrings',
    number: variant === 'longest' ? 5 : 647,
    category: 'dp-1d',
    difficulty: 'Medium',
    title: variant === 'longest' ? L('最長回文子串', 'Longest Palindromic Substring') : L('回文子串', 'Palindromic Substrings'),
    description:
      variant === 'longest'
        ? L('找出 s 裡最長的回文子字串（正著讀和倒著讀一樣）。', 'Return the longest palindromic substring of s (reads the same both ways).')
        : L('s 裡一共有幾個回文子字串？位置不同就算不同個。', 'How many palindromic substrings does s contain? Different positions count separately.'),
    insight: L(
      '每個回文都有一個「中心」：一個字元（奇數長度）或兩個字元中間（偶數長度），一共 2n − 1 個中心。從中心往兩邊擴展：左右兩個字元一樣，回文就變長一圈，繼續；不一樣就停，換下一個中心。內層是回文、兩端相同才是回文，這就是 DP 的關係，只是不用存整張表。',
      'Every palindrome has a center: a character (odd length) or the gap between two (even length), 2n − 1 centers in all. Expand outward: if the two ends match, the palindrome grows by one ring, so keep going; if not, stop and move to the next center. "Inner part is a palindrome and the ends match" is the DP relation, without storing the table.',
    ),
    complexity: { time: 'O(n²)', space: 'O(1)', why: L('2n − 1 個中心，每個最多擴展 n/2 次。檢查所有子字串是不是回文是 O(n³)；DP 表格也是 O(n²) 時間但要 O(n²) 空間。', '2n − 1 centers, each expanding at most n/2 times. Checking every substring is O(n³); a DP table is also O(n²) time but O(n²) space.') },
    examples: variant === 'longest' ? [{ s: 'babad' }, { s: 'cbbd' }, { s: 'racecar' }] : [{ s: 'abc' }, { s: 'aaa' }, { s: 'abba' }],
    random: () => ({ s: Array.from({ length: randInt(3, 6) }, () => pick('aab')).join('') }),
    validate: (x) => (!isObj(x) || typeof x.s !== 'string' || !/^[a-z]{1,8}$/.test(x.s) ? err('需要 {"s": "1–8 個小寫字母"}', 'Expected {"s": "1–8 lowercase letters"}') : null),
    formatInput: (i) => `s = "${i.s}"`,
    init: ({ s }) => enter({ s, c: 0, l: 0, r: 0, count: 0, best: [0, -1], done: false }, 0),
    isDone: (st) => st.done,
    options: () => [
      { id: 'match', label: L('兩端相同：回文變長', 'Ends match: the palindrome grows') },
      { id: 'stop', label: L('兩端不同：換下一個中心', 'Ends differ: next center') },
    ],
    correct: (st) => [correct(st)],
    apply(st, a) {
      if (a === 'stop') return enter(st, st.c + 1);
      const best: [number, number] = st.r - st.l > st.best[1] - st.best[0] ? [st.l, st.r] : st.best;
      const next = { ...st, count: st.count + 1, best, l: st.l - 1, r: st.r + 1 };
      return next.l >= 0 && next.r < st.s.length ? next : enter(next, st.c + 1);
    },
    explain(st, a) {
      const sub = st.s.slice(st.l, st.r + 1);
      if (a === 'stop') return L(`s[${st.l}] = '${st.s[st.l]}' 和 s[${st.r}] = '${st.s[st.r]}' 不同，"${sub}" 不是回文，這個中心結束。`, `s[${st.l}] = '${st.s[st.l]}' and s[${st.r}] = '${st.s[st.r]}' differ: "${sub}" is not a palindrome, so this center is done.`);
      return L(`s[${st.l}] = s[${st.r}] = '${st.s[st.l]}'，"${sub}" 是回文${variant === 'count' ? `（第 ${st.count + 1} 個）` : ''}，繼續往外擴。`, `s[${st.l}] = s[${st.r}] = '${st.s[st.l]}': "${sub}" is a palindrome${variant === 'count' ? ` (#${st.count + 1})` : ''}; keep expanding.`);
    },
    whyWrong: (st, a) => (a === 'match' ? L(`'${st.s[st.l]}' 和 '${st.s[st.r]}' 不一樣。`, `'${st.s[st.l]}' and '${st.s[st.r]}' differ.`) : L(`兩端都是 '${st.s[st.l]}'，回文可以再長一圈。`, `Both ends are '${st.s[st.l]}': the palindrome grows.`)),
    hints: (st) => [L('比較目前左右兩端（黃色）的字元。', 'Compare the two yellow end characters.'), L(`s[${st.l}] = '${st.s[st.l]}'，s[${st.r}] = '${st.s[st.r]}'`, `s[${st.l}] = '${st.s[st.l]}', s[${st.r}] = '${st.s[st.r]}'`)],
    scene(st): Layer[] {
      const marks: Record<number, CellMark> = {};
      if (!st.done) {
        for (let k = st.l + 1; k < st.r; k++) marks[k] = 'good';
        marks[st.l] = 'focus';
        marks[st.r] = 'focus';
      } else for (let k = st.best[0]; k <= st.best[1]; k++) marks[k] = 'good';
      const center = st.c % 2 === 0 ? L(`中心：s[${st.c / 2}]`, `center: s[${st.c / 2}]`) : L(`中心：s[${(st.c - 1) / 2}] 和 s[${(st.c + 1) / 2}] 之間`, `center: between s[${(st.c - 1) / 2}] and s[${(st.c + 1) / 2}]`);
      return [
        { kind: 'array', id: 's', label: st.done ? L('s（綠 = 最長回文）', 's (green = longest palindrome)') : L(`s（${center.zh}；綠 = 已確認是回文的內層，黃 = 要比較的兩端）`, `s (${center.en}; green = inner part already a palindrome, yellow = ends to compare)`), values: [...st.s], marks, dragPrefix: st.done ? undefined : 'c', dropPrefix: st.done ? undefined : 'c' },
        { kind: 'vars', id: 'v', vars: variant === 'count' ? [{ name: 'count', value: st.count, highlight: true }] : [{ name: 'best', value: `"${st.s.slice(st.best[0], st.best[1] + 1)}"`, highlight: true }] },
        { kind: 'zones', id: 'zones', zones: [{ id: 'stop', label: L('✗ 兩端不同，換下一個中心', '✗ Ends differ: next center'), tone: 'trash' }] },
      ];
    },
    drag: {
      instructions: L('看黃色的兩端：一樣就把左邊的字元拖到右邊的字元上（回文變長一圈）；不一樣就點 ✗ 換下一個中心。單一字元一定是回文，會自動算。', 'Look at the two yellow ends: if they match, drag the left character onto the right one (the palindrome grows); if not, tap ✗ for the next center. Single characters count automatically.'),
      tapZones: ['stop'],
      moves: (st): DragMove[] => (correct(st) === 'match' ? [{ action: 'match', from: `c:${st.l}`, to: `c:${st.r}` }] : [{ action: 'stop', from: TAP, to: 'stop' }]),
      whyWrong(st, from, to) {
        if (from === TAP) return p.whyWrong(st, 'stop') ?? L('', '');
        if (from !== `c:${st.l}` || to !== `c:${st.r}`) return L(`要比的是黃色的兩端：把 s[${st.l}] 拖到 s[${st.r}] 上。`, `Compare the yellow ends: drag s[${st.l}] onto s[${st.r}].`);
        return p.whyWrong(st, 'match') ?? L('', '');
      },
    },
    result: (st) => (variant === 'count' ? L(`共 ${st.count} 個回文子字串`, `${st.count} palindromic substrings`) : L(`最長回文 "${st.s.slice(st.best[0], st.best[1] + 1)}"`, `Longest palindrome "${st.s.slice(st.best[0], st.best[1] + 1)}"`)),
    code:
      variant === 'longest'
        ? `def longestPalindrome(self, s: str) -> str:
    best = ""
    for c in range(2 * len(s) - 1):          # every character and every gap
        l, r = c // 2, (c + 1) // 2
        while l >= 0 and r < len(s) and s[l] == s[r]:
            if r - l + 1 > len(best):
                best = s[l:r + 1]
            l, r = l - 1, r + 1              # grow one ring
    return best`
        : `def countSubstrings(self, s: str) -> int:
    count = 0
    for c in range(2 * len(s) - 1):          # every character and every gap
        l, r = c // 2, (c + 1) // 2
        while l >= 0 and r < len(s) and s[l] == s[r]:
            count += 1
            l, r = l - 1, r + 1              # grow one ring
    return count`,
    lineOf: variant === 'longest' ? { init: 2, match: 8, stop: 5 } : { init: 2, match: 6, stop: 5 },
    answer: (st) => (variant === 'count' ? st.count : st.s.slice(st.best[0], st.best[1] + 1).length),
    verify({ s }, ans) {
      const pals: string[] = [];
      for (let i = 0; i < s.length; i++) for (let j = i + 1; j <= s.length; j++) if (s.slice(i, j) === [...s.slice(i, j)].reverse().join('')) pals.push(s.slice(i, j));
      return variant === 'count' ? ans === pals.length : ans === Math.max(...pals.map((x) => x.length));
    },
  };
  return p;
}
export const longestPalindrome = makePal('longest');
export const palindromicSubstrings = makePal('count');
