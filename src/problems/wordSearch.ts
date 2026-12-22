import { pick, randInt } from '../core/engine';
import { L, TAP, type CellMark, type DragMove, type Layer, type Problem } from '../core/types';
import { err, isObj } from './helpers';

type I = { board: string[]; word: string };
type Frame = { r: number; c: number; tried: string[] };
/** Explicit DFS over the grid; start = next start cell (row-major) when the stack is empty. */
type S = { board: string[]; word: string; stack: Frame[]; start: number; found: boolean; done: boolean };

const key = (r: number, c: number) => `${r},${c}`;
const DIRS: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const R = (st: S) => st.board.length;
const C = (st: S) => st.board[0].length;

function options(st: S): [number, number][] {
  const f = st.stack[st.stack.length - 1];
  const used = new Set(st.stack.map((x) => key(x.r, x.c)));
  const want = st.word[st.stack.length];
  return DIRS.map(([dr, dc]) => [f.r + dr, f.c + dc] as [number, number]).filter(
    ([r, c]) => r >= 0 && c >= 0 && r < R(st) && c < C(st) && !used.has(key(r, c)) && !f.tried.includes(key(r, c)) && st.board[r][c] === want,
  );
}
function normalize(st: S): S {
  if (st.stack.length || st.found) return st;
  let s = st.start;
  while (s < R(st) * C(st) && st.board[Math.floor(s / C(st))][s % C(st)] !== st.word[0]) s++;
  return { ...st, start: s };
}
const matched = (st: S) => st.stack.map((f) => st.board[f.r][f.c]).join('');

function correct(st: S): string {
  if (st.found || st.start >= R(st) * C(st)) return 'finish';
  if (!st.stack.length) return 'begin';
  if (st.stack.length === st.word.length) return 'finish';
  return options(st).length ? 'extend' : 'back';
}
/** Correct action ids; each extend carries its target cell. */
const corrects = (st: S): string[] => {
  const a = correct(st);
  return a === 'extend' ? options(st).map(([r, c]) => `extend@${r},${c}`) : [a];
};

export const wordSearch: Problem<I, S> = {
  id: 'word-search',
  number: 79,
  category: 'backtracking',
  difficulty: 'Medium',
  title: L('單字搜尋', 'Word Search'),
  description: L('字母方格裡能不能拼出 word？每一步走到上下左右相鄰的格子，同一格不能重複用。', 'Can word be traced on the letter grid, stepping up/down/left/right without reusing a cell?'),
  insight: L('從每個「等於第一個字母」的格子開始 DFS：下一步只走到「等於下一個字母、還沒用過」的相鄰格子。走不下去就退回上一格、改試別的方向；配對完整個 word 就成功。', 'DFS from every cell matching the first letter: only step to an unused neighbour matching the next letter. At a dead end, back up and try another direction; matching the whole word means success.'),
  complexity: { time: 'O(m·n·4·3^(L−1))', space: 'O(L)', why: L('每格都可能是起點，之後每步最多 3 個方向（不走回頭），L 是 word 長度；遞迴深度 L。字母不符就立刻停，實際上快很多。', 'Every cell can start, then at most 3 directions per step (no going back), L = word length; recursion depth L. Mismatches stop immediately, so it is much faster in practice.') },
  examples: [
    { board: ['abce', 'sfcs', 'adee'], word: 'abcced' },
    { board: ['abce', 'sfcs', 'adee'], word: 'see' },
    { board: ['abce', 'sfcs', 'adee'], word: 'abcb' },
  ],
  random() {
    const board = Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => pick('abcab')).join(''));
    let r = randInt(0, 2);
    let c = randInt(0, 2);
    const used = new Set([key(r, c)]);
    let w = board[r][c];
    while (w.length < 3) {
      const nb = DIRS.map(([dr, dc]) => [r + dr, c + dc]).filter(([y, x]) => y >= 0 && x >= 0 && y < 3 && x < 3 && !used.has(key(y, x)));
      if (!nb.length) break;
      [r, c] = pick(nb);
      used.add(key(r, c));
      w += board[r][c];
    }
    return { board, word: Math.random() < 0.3 ? Array.from({ length: 3 }, () => pick('abc')).join('') : w };
  },
  validate(x) {
    if (!isObj(x) || !Array.isArray(x.board) || x.board.length < 1 || x.board.length > 4 || !x.board.every((r) => typeof r === 'string' && /^[a-z]{1,4}$/.test(r)) || new Set((x.board as string[]).map((r) => r.length)).size !== 1)
      return err('需要 {"board": ["abcd", ...]}（1–4 列、每列長度相同、1–4 個小寫字母）', 'Expected {"board": ["abcd", ...]} (1–4 equal rows of 1–4 lowercase letters)');
    if (typeof x.word !== 'string' || !/^[a-z]{1,6}$/.test(x.word)) return err('word 需要 1–6 個小寫字母', 'word needs 1–6 lowercase letters');
    return null;
  },
  formatInput: (i) => `board = ${JSON.stringify(i.board)}, word = ${JSON.stringify(i.word)}`,
  init: ({ board, word }) => normalize({ board, word, stack: [], start: 0, found: false, done: false }),
  isDone: (st) => st.done,
  options: () => [
    { id: 'begin', label: L('從這一格開始', 'Start here') },
    { id: 'extend', label: L('走到下一個字母', 'Step to the next letter') },
    { id: 'back', label: L('退回上一格', 'Back up') },
    { id: 'finish', label: L('得出結果', 'Conclude') },
  ],
  correct: corrects,
  apply(st, a) {
    if (a === 'finish') return { ...st, done: true, found: st.stack.length === st.word.length };
    if (a === 'begin') return { ...st, stack: [{ r: Math.floor(st.start / C(st)), c: st.start % C(st), tried: [] }] };
    if (a === 'back') {
      const top = st.stack[st.stack.length - 1];
      const rest = st.stack.slice(0, -1);
      if (!rest.length) return normalize({ ...st, stack: [], start: st.start + 1 });
      const p = rest[rest.length - 1];
      return { ...st, stack: [...rest.slice(0, -1), { ...p, tried: [...p.tried, key(top.r, top.c)] }] };
    }
    const [r, c] = a.slice('extend@'.length).split(',').map(Number);
    return { ...st, stack: [...st.stack, { r, c, tried: [] }] };
  },
  explain(st, a) {
    if (a === 'finish') return st.stack.length === st.word.length ? L(`"${st.word}" 全部配對成功：true。`, `All of "${st.word}" matched: true.`) : L(`每個起點都試過了，拼不出 "${st.word}"：false。`, `Every start was tried; "${st.word}" can't be traced: false.`);
    if (a === 'begin') {
      const r = Math.floor(st.start / C(st));
      const c = st.start % C(st);
      return L(`(${r}, ${c}) 是 '${st.word[0]}'，從這裡開始。`, `(${r}, ${c}) is '${st.word[0]}': start here.`);
    }
    if (a === 'back') return L(`"${matched(st)}" 之後沒有相鄰的 '${st.word[st.stack.length]}' 可以走，退回。`, `No unused neighbour '${st.word[st.stack.length]}' after "${matched(st)}": back up.`);
    const [r, c] = a.slice('extend@'.length).split(',').map(Number);
    return L(`(${r}, ${c}) 是下一個字母 '${st.word[st.stack.length]}'，走過去。`, `(${r}, ${c}) is the next letter '${st.word[st.stack.length]}': step there.`);
  },
  whyWrong(st) {
    const want = correct(st);
    if (want === 'finish') return st.stack.length === st.word.length ? L('整個 word 已經配對完了，得出 true。', 'The whole word is matched: conclude true.') : L('所有起點都試完了，得出 false。', 'Every start is exhausted: conclude false.');
    if (want === 'back') return L(`沒有相鄰、還沒用過的 '${st.word[st.stack.length]}'，只能退回。`, `No unused neighbour '${st.word[st.stack.length]}': back up.`);
    return L('還有路可以走。', 'There is still a way forward.');
  },
  hints: (st) => [L('下一個要配對的字母是什麼？看路徑末端上下左右有沒有它。', 'Which letter comes next? Look for it around the path end.'), L(`已配對 "${matched(st)}"，下一個 '${st.word[st.stack.length] ?? '—'}'`, `Matched "${matched(st)}", next '${st.word[st.stack.length] ?? '—'}'`)],
  scene(st): Layer[] {
    const onPath = new Map(st.stack.map((f, k) => [key(f.r, f.c), k]));
    const layers: Layer[] = st.board.map((row, r) => {
      const marks: Record<number, CellMark> = {};
      [...row].forEach((_, c) => {
        if (onPath.has(key(r, c))) marks[c] = onPath.get(key(r, c)) === st.stack.length - 1 ? 'focus' : 'good';
        else if (!st.stack.length && r * C(st) + c < st.start) marks[c] = 'done';
      });
      return { kind: 'array', id: `row${r}`, label: L(r === 0 ? '方格（綠 = 目前路徑）' : '', r === 0 ? 'grid (green = current path)' : ''), values: [...row], marks, compact: true, dragPrefix: st.done ? undefined : `r${r}` };
    });
    const wm: Record<number, CellMark> = {};
    for (let k = 0; k < st.stack.length; k++) wm[k] = 'good';
    if (st.stack.length < st.word.length) wm[st.stack.length] = 'focus';
    layers.push(
      { kind: 'array', id: 'word', label: L('word（綠 = 已配對，黃 = 下一個）', 'word (green = matched, yellow = next)'), values: [...st.word], marks: wm },
      { kind: 'array', id: 'path', label: L('目前路徑（最後一格可以拖進 🗑️ 退回）', 'current path (drag the last cell to 🗑️)'), values: st.stack.length ? st.stack.map((f) => st.board[f.r][f.c]) : ['·'], dragPrefix: st.stack.length && !st.done ? 'p' : undefined, dragMask: st.stack.map((_, k) => k === st.stack.length - 1) },
      {
        kind: 'zones',
        id: 'zones',
        zones: [
          { id: 'path', label: L('➕ 接到路徑', '➕ Append'), tone: 'info' },
          { id: 'trash', label: L('🗑️ 退回', '🗑️ Back up'), tone: 'trash' },
          { id: 'end', label: L('🏁 得出結果', '🏁 Conclude'), tone: 'good' },
        ],
      },
    );
    return layers;
  },
  drag: {
    instructions: L('路徑空的時候，把下一個「等於第一個字母」的格子拖到 ➕。之後把路徑末端相鄰、等於下一個字母的格子拖到 ➕；沒有就把路徑最後一格拖進 🗑️。配對完或所有起點都試完就點 🏁。', 'With an empty path, drag the next cell equal to the first letter to ➕. Then drag a neighbour of the path end that equals the next letter to ➕; if none, drag the last path cell into 🗑️. When matched or out of starts, tap 🏁.'),
    tapZones: ['end'],
    moves(st) {
      const a = correct(st);
      if (a === 'finish') return [{ action: a, from: TAP, to: 'end' }];
      if (a === 'begin') return [{ action: a, from: `r${Math.floor(st.start / C(st))}:${st.start % C(st)}`, to: 'path' }];
      if (a === 'back') return [{ action: a, from: `p:${st.stack.length - 1}`, to: 'trash' }];
      return options(st).map(([r, c]): DragMove => ({ action: `extend@${r},${c}`, from: `r${r}:${c}`, to: 'path' }));
    },
    whyWrong(st, from, to) {
      const want = correct(st);
      if (from === TAP || from.startsWith('p:') || want === 'finish' || want === 'back') {
        if (from.startsWith('p:') && to !== 'trash') return L('路徑上的格子只能拖進 🗑️。', 'Path cells can only go to 🗑️.');
        if (from.startsWith('p:') && want === 'extend') return L(`還有相鄰的 '${st.word[st.stack.length]}' 可以走，先試完。`, `A neighbour '${st.word[st.stack.length]}' is still available; try it first.`);
        return wordSearch.whyWrong(st, '') ?? L('', '');
      }
      if (to === 'trash') return L('要退回的話，拖路徑的最後一格。', "To back up, drag the path's last cell.");
      const [r, c] = from.slice(1).split(':').map(Number);
      if (!st.stack.length) {
        if (st.board[r][c] !== st.word[0]) return L(`'${st.board[r][c]}' 不是第一個字母 '${st.word[0]}'。`, `'${st.board[r][c]}' isn't the first letter '${st.word[0]}'.`);
        if (r * C(st) + c < st.start) return L('從這一格開始已經試過了。', 'This start was already tried.');
        return L(`照順序，下一個起點是 (${Math.floor(st.start / C(st))}, ${st.start % C(st)})。`, `In order, the next start is (${Math.floor(st.start / C(st))}, ${st.start % C(st)}).`);
      }
      const top = st.stack[st.stack.length - 1];
      if (st.stack.some((f) => f.r === r && f.c === c)) return L('這一格已經在路徑上了，不能重複用。', 'This cell is already on the path.');
      if (Math.abs(top.r - r) + Math.abs(top.c - c) !== 1) return L(`只能走到 (${top.r}, ${top.c}) 上下左右相鄰的格子。`, `Only cells adjacent to (${top.r}, ${top.c}).`);
      if (st.board[r][c] !== st.word[st.stack.length]) return L(`'${st.board[r][c]}' 不是下一個字母 '${st.word[st.stack.length]}'。`, `'${st.board[r][c]}' isn't the next letter '${st.word[st.stack.length]}'.`);
      return L('從這裡往那一格已經試過了。', 'That step was already tried from here.');
    },
  },
  result: (st) => L(st.found ? 'true：拼得出來' : 'false：拼不出來', st.found ? 'true: it can be traced' : 'false: it cannot'),
  code: `def exist(self, board: List[List[str]], word: str) -> bool:
    ROWS, COLS = len(board), len(board[0])
    path = set()
    def dfs(r, c, i):
        if i == len(word):
            return True
        if (r < 0 or c < 0 or r >= ROWS or c >= COLS
                or word[i] != board[r][c] or (r, c) in path):
            return False
        path.add((r, c))
        res = (dfs(r + 1, c, i + 1) or dfs(r - 1, c, i + 1) or
               dfs(r, c + 1, i + 1) or dfs(r, c - 1, i + 1))
        path.remove((r, c))              # back up
        return res
    for r in range(ROWS):
        for c in range(COLS):
            if dfs(r, c, 0):
                return True
    return False`,
  lineOf: { init: 3, begin: 17, extend: 11, back: 13, finish: 18 },
  answer: (st) => st.found,
  verify({ board, word }, ans) {
    const rows = board.length;
    const cols = board[0].length;
    const dfs = (r: number, c: number, k: number, used: Set<string>): boolean => {
      if (r < 0 || c < 0 || r >= rows || c >= cols || used.has(key(r, c)) || board[r][c] !== word[k]) return false;
      if (k === word.length - 1) return true;
      used.add(key(r, c));
      const ok = DIRS.some(([dr, dc]) => dfs(r + dr, c + dc, k + 1, used));
      used.delete(key(r, c));
      return ok;
    };
    let exp = false;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) exp ||= dfs(r, c, 0, new Set());
    return ans === exp;
  },
};
