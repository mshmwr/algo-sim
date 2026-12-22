import { pick, randInt } from '../core/engine';
import { L, type CellMark, type DragMove, type Layer, type Problem } from '../core/types';
import { err, isObj } from './helpers';
import { insertAll, trieLayer, wordOf, type Trie } from './trieUtil';

type I = { board: string[]; words: string[] };
type Frame = { r: number; c: number; node: number; tried: string[] };
/** Explicit DFS: stack of frames; start = next start cell (row-major) to try when the stack is empty. */
type S = { board: string[]; words: string[]; trie: Trie; stack: Frame[]; start: number; found: string[] };

const key = (r: number, c: number) => `${r},${c}`;
const DIRS: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** Neighbours of the top frame that are valid next steps (in the board, unused on the path, untried, letter is a trie child). */
function options(st: S): [number, number][] {
  const f = st.stack[st.stack.length - 1];
  const used = new Set(st.stack.map((x) => key(x.r, x.c)));
  const R = st.board.length;
  const C = st.board[0].length;
  return DIRS.map(([dr, dc]) => [f.r + dr, f.c + dc] as [number, number]).filter(
    ([r, c]) => r >= 0 && c >= 0 && r < R && c < C && !used.has(key(r, c)) && !f.tried.includes(key(r, c)) && st.trie[f.node].kids[st.board[r][c]] !== undefined,
  );
}
/** Skip start cells whose letter cannot begin any word. */
function normalize(st: S): S {
  if (st.stack.length) return st;
  const R = st.board.length;
  const C = st.board[0].length;
  let s = st.start;
  while (s < R * C && st.trie[0].kids[st.board[Math.floor(s / C)][s % C]] === undefined) s++;
  return { ...st, start: s };
}
function push(st: S, r: number, c: number): S {
  const parent = st.stack.length ? st.stack[st.stack.length - 1].node : 0;
  const node = st.trie[parent].kids[st.board[r][c]];
  const w = st.trie[node].end ? wordOf(st.trie, node) : null;
  return { ...st, stack: [...st.stack, { r, c, node, tried: [] }], found: w && !st.found.includes(w) ? [...st.found, w] : st.found };
}
const pathWord = (st: S) => st.stack.map((f) => st.board[f.r][f.c]).join('');

export const wordSearchII: Problem<I, S> = {
  id: 'word-search-ii',
  number: 212,
  category: 'tries',
  difficulty: 'Hard',
  title: L('單字搜尋 II', 'Word Search II'),
  description: L('在字母方格裡找出清單上所有能拼出來的單字：每一步走到上下左右相鄰的格子，同一個單字不能重複用同一格。', 'Find every listed word that can be traced on the letter grid, moving to adjacent cells up/down/left/right without reusing a cell within a word.'),
  insight: L('先把所有單字放進 Trie。從每一格開始 DFS：只有當下一格的字母是 Trie 裡目前節點的子節點時才走過去，這樣只要路徑已經不是任何單字的前綴，就立刻停止（剪枝）。走到 ★ 節點就找到一個單字。', 'Put every word in a trie, then DFS from each cell: step to a neighbour only if its letter is a child of the current trie node, so a path that is no longer a prefix of any word stops at once (pruning). Reaching a ★ node finds a word.'),
  complexity: { time: 'O(m·n·4·3^(L−1))', space: 'O(W·L)', why: L('每一格開始最多往 4 個方向，之後每步最多 3 個方向（不能走回頭），L 是最長單字長度；Trie 剪枝讓實際上快很多。對每個單字各做一次單字搜尋 I，要乘上單字數 W。', 'Each start goes up to 4 ways, then at most 3 ways per step (no going back), L = longest word; trie pruning makes it far faster in practice. Running Word Search I per word multiplies that by the word count W.') },
  examples: [
    { board: ['oaan', 'etae', 'ihkr', 'iflv'], words: ['oath', 'pea', 'eat', 'rain'] },
    { board: ['ab', 'cd'], words: ['abdc', 'acd', 'ba', 'cab'] },
    { board: ['cat', 'ore', 'gen'], words: ['cat', 'core', 'tore', 'gone', 'cog'] },
  ],
  random() {
    const R = 3;
    const C = 3;
    const board = Array.from({ length: R }, () => Array.from({ length: C }, () => pick('aeotns')).join(''));
    const walkWord = () => {
      let r = randInt(0, R - 1);
      let c = randInt(0, C - 1);
      const used = new Set([key(r, c)]);
      let w = board[r][c];
      const len = randInt(2, 4);
      while (w.length < len) {
        const nb = DIRS.map(([dr, dc]) => [r + dr, c + dc]).filter(([y, x]) => y >= 0 && x >= 0 && y < R && x < C && !used.has(key(y, x)));
        if (!nb.length) break;
        [r, c] = pick(nb);
        used.add(key(r, c));
        w += board[r][c];
      }
      return w;
    };
    const words = [...new Set([walkWord(), walkWord(), Array.from({ length: 3 }, () => pick('aeotns')).join('')])];
    return { board, words };
  },
  validate(x) {
    if (!isObj(x) || !Array.isArray(x.board) || x.board.length < 1 || x.board.length > 4 || !x.board.every((r) => typeof r === 'string' && /^[a-z]{1,4}$/.test(r)))
      return err('需要 {"board": ["abcd", ...]}（1–4 列、每列 1–4 個小寫字母）', 'Expected {"board": ["abcd", ...]} (1–4 rows of 1–4 lowercase letters)');
    if (new Set((x.board as string[]).map((r) => r.length)).size !== 1) return err('每一列長度要相同', 'All rows must have the same length');
    if (!Array.isArray(x.words) || x.words.length < 1 || x.words.length > 6 || !x.words.every((w) => typeof w === 'string' && /^[a-z]{1,6}$/.test(w)) || new Set(x.words).size !== x.words.length)
      return err('words 需要 1–6 個不重複的小寫單字', 'words needs 1–6 distinct lowercase words');
    return null;
  },
  formatInput: (i) => `board = ${JSON.stringify(i.board)}, words = ${JSON.stringify(i.words)}`,

  init: ({ board, words }) => normalize({ board, words, trie: insertAll(words), stack: [], start: 0, found: [] }),
  isDone: (st) => !st.stack.length && st.start >= st.board.length * st.board[0].length,
  options: () => [
    { id: 'begin', label: L('從這一格開始', 'Start from this cell') },
    { id: 'extend', label: L('走到相鄰的格子', 'Step to a neighbour') },
    { id: 'back', label: L('退回上一格', 'Back up one cell') },
  ],
  correct: (st) => (!st.stack.length ? ['begin'] : options(st).length ? options(st).map(([r, c]) => `extend@${r},${c}`) : ['back']),
  apply(st, a) {
    const C = st.board[0].length;
    if (a === 'begin') return push(st, Math.floor(st.start / C), st.start % C);
    if (a === 'back') {
      const top = st.stack[st.stack.length - 1];
      const rest = st.stack.slice(0, -1);
      if (!rest.length) return normalize({ ...st, stack: [], start: st.start + 1 });
      const parent = rest[rest.length - 1];
      return { ...st, stack: [...rest.slice(0, -1), { ...parent, tried: [...parent.tried, key(top.r, top.c)] }] };
    }
    const [r, c] = a.slice('extend@'.length).split(',').map(Number);
    return push(st, r, c);
  },
  explain(st, a) {
    const C = st.board[0].length;
    if (a === 'begin') {
      const r = Math.floor(st.start / C);
      const c = st.start % C;
      return L(`從 (${r}, ${c}) 的 '${st.board[r][c]}' 開始，因為有單字以 '${st.board[r][c]}' 開頭。`, `Start at (${r}, ${c}) '${st.board[r][c]}', since some word begins with it.`);
    }
    if (a === 'back') return L(`"${pathWord(st)}" 往任何相鄰格子都接不成單字的前綴了，退回上一格。`, `"${pathWord(st)}" can't extend into any word's prefix; back up.`);
    const [r, c] = a.slice('extend@'.length).split(',').map(Number);
    return L(`(${r}, ${c}) 的 '${st.board[r][c]}' 是 Trie 裡的子節點，"${pathWord(st)}${st.board[r][c]}" 仍然是某個單字的前綴，走過去。`, `'${st.board[r][c]}' at (${r}, ${c}) is a child in the trie, so "${pathWord(st)}${st.board[r][c]}" is still a word prefix: step there.`);
  },
  whyWrong: () => null,
  hints: (st) =>
    !st.stack.length
      ? [L('從下一個「有單字以它開頭」的格子開始。', 'Start from the next cell whose letter begins some word.'), L('照列、行的順序。', 'In row-major order.')]
      : [L('看路徑最後一格的上下左右：哪些字母是 Trie 目前節點的子節點、而且還沒用過？', "Check the path end's neighbours: which letters are children of the current trie node and unused?"), L(`目前路徑 "${pathWord(st)}"`, `Current path "${pathWord(st)}"`)],
  scene(st): Layer[] {
    const done = wordSearchII.isDone(st);
    const C = st.board[0].length;
    const onPath = new Map(st.stack.map((f, k) => [key(f.r, f.c), k]));
    const layers: Layer[] = st.board.map((row, r) => {
      const marks: Record<number, CellMark> = {};
      [...row].forEach((_, c) => {
        if (onPath.has(key(r, c))) marks[c] = onPath.get(key(r, c)) === st.stack.length - 1 ? 'focus' : 'good';
        else if (!st.stack.length && r * C + c < st.start) marks[c] = 'done';
      });
      return { kind: 'array', id: `row${r}`, label: L(r === 0 ? '方格（綠色 = 目前路徑）' : '', r === 0 ? 'grid (green = current path)' : ''), values: [...row], marks, compact: true, dragPrefix: done ? undefined : `r${r}`, dragMask: [...row].map(() => true) };
    });
    const tm: Record<number, CellMark> = {};
    if (st.stack.length) tm[st.stack[st.stack.length - 1].node] = 'focus';
    layers.push(
      { kind: 'array', id: 'path', label: L('目前路徑（最後一格可以拖進 🗑️ 退回）', 'current path (drag the last cell to 🗑️ to back up)'), values: st.stack.length ? st.stack.map((f) => st.board[f.r][f.c]) : ['·'], dragPrefix: st.stack.length ? 'p' : undefined, dragMask: st.stack.map((_, k) => k === st.stack.length - 1) },
      trieLayer(st.trie, { label: L('單字清單的 Trie（★ = 單字結尾）', 'trie of the words (★ = word end)'), marks: tm }),
      { kind: 'set', id: 'found', label: L('找到的單字', 'words found'), items: st.found },
      {
        kind: 'zones',
        id: 'zones',
        zones: [
          { id: 'path', label: L('➕ 接到路徑後面', '➕ Append to the path'), tone: 'info' },
          { id: 'trash', label: L('🗑️ 退回上一格', '🗑️ Back up'), tone: 'trash' },
        ],
      },
    );
    return layers;
  },
  drag: {
    instructions: L('路徑是空的時候，把下一個能當開頭的格子拖到 ➕。之後把路徑末端「上下左右、還沒用過、而且字母是 Trie 子節點」的任何一格拖到 ➕；都沒有就把路徑最後一格拖進 🗑️ 退回。走到 ★ 會自動記下單字。', "With an empty path, drag the next cell that can start a word to ➕. Then drag any neighbour of the path end (up/down/left/right, unused, letter is a trie child) to ➕; if none, drag the path's last cell into 🗑️. Reaching ★ records the word."),
    moves(st) {
      const C = st.board[0].length;
      if (!st.stack.length) return [{ action: 'begin', from: `r${Math.floor(st.start / C)}:${st.start % C}`, to: 'path' }];
      const opts = options(st);
      if (opts.length) return opts.map(([r, c]): DragMove => ({ action: `extend@${r},${c}`, from: `r${r}:${c}`, to: 'path' }));
      return [{ action: 'back', from: `p:${st.stack.length - 1}`, to: 'trash' }];
    },
    whyWrong(st, from, to) {
      const C = st.board[0].length;
      if (from.startsWith('p:')) return to === 'trash' ? L(`還有可以走的相鄰格子，先試完再退回。`, 'Some neighbours are still worth trying; exhaust them before backing up.') : L('路徑上的格子只能拖進 🗑️ 退回。', 'Path cells can only go to 🗑️.');
      if (to === 'trash') return L('要退回的話，拖路徑的最後一格。', "To back up, drag the path's last cell.");
      const [r, c] = from.slice(1).split(':').map(Number);
      const letter = st.board[r][c];
      if (!st.stack.length) {
        const sr = Math.floor(st.start / C);
        const sc = st.start % C;
        if (r * C + c < st.start) return L('這一格開始的路徑已經找過了。', 'Paths from this cell were already explored.');
        if (st.trie[0].kids[letter] === undefined) return L(`沒有單字以 '${letter}' 開頭。`, `No word begins with '${letter}'.`);
        return L(`照列、行的順序，下一個起點是 (${sr}, ${sc}) 的 '${st.board[sr][sc]}'。`, `In row-major order the next start is (${sr}, ${sc}) '${st.board[sr][sc]}'.`);
      }
      const top = st.stack[st.stack.length - 1];
      if (st.stack.some((f) => f.r === r && f.c === c)) return L('這一格已經在路徑上了，同一個單字不能重複用。', 'This cell is already on the path; a word cannot reuse a cell.');
      if (Math.abs(top.r - r) + Math.abs(top.c - c) !== 1) return L(`只能走到 (${top.r}, ${top.c}) 上下左右相鄰的格子。`, `Only cells adjacent to (${top.r}, ${top.c}) are allowed.`);
      if (top.tried.includes(key(r, c))) return L('從這裡往那一格的路已經試過了。', 'That step from here was already tried.');
      return L(`"${pathWord(st)}${letter}" 不是任何單字的前綴（Trie 裡沒有這條路），剪掉。`, `"${pathWord(st)}${letter}" is not a prefix of any word (no trie path): prune it.`);
    },
  },
  result: (st) => L(`找到：[${st.found.join(', ')}]`, `Found: [${st.found.join(', ')}]`),
  code: `def findWords(self, board: List[List[str]], words: List[str]) -> List[str]:
    root = TrieNode()
    for w in words:
        root.addWord(w)
    ROWS, COLS = len(board), len(board[0])
    res, visit = set(), set()

    def dfs(r, c, node, word):
        if (r < 0 or c < 0 or r == ROWS or c == COLS or (r, c) in visit
                or board[r][c] not in node.children):
            return                                  # pruned
        visit.add((r, c))
        node = node.children[board[r][c]]
        word += board[r][c]
        if node.end:
            res.add(word)
        for dr, dc in [(1, 0), (-1, 0), (0, 1), (0, -1)]:
            dfs(r + dr, c + dc, node, word)
        visit.remove((r, c))                        # back up

    for r in range(ROWS):
        for c in range(COLS):
            dfs(r, c, root, "")
    return list(res)`,
  lineOf: { init: 2, begin: 23, extend: 18, back: 19 },
  answer: (st) => [...st.found].sort(),
  verify({ board, words }, ans) {
    const R = board.length;
    const C = board[0].length;
    const exists = (w: string) => {
      const dfs = (r: number, c: number, k: number, used: Set<string>): boolean => {
        if (r < 0 || c < 0 || r >= R || c >= C || used.has(key(r, c)) || board[r][c] !== w[k]) return false;
        if (k === w.length - 1) return true;
        used.add(key(r, c));
        const ok = DIRS.some(([dr, dc]) => dfs(r + dr, c + dc, k + 1, used));
        used.delete(key(r, c));
        return ok;
      };
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (dfs(r, c, 0, new Set())) return true;
      return false;
    };
    return JSON.stringify(ans) === JSON.stringify(words.filter(exists).sort());
  },
};
