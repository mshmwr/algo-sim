import { pick, randInt } from '../core/engine';
import { L, type Layer } from '../core/types';
import { DIRS4, makeFlood, type Cell } from './gridFlood';
import { err, isObj } from './helpers';

const randGrid = (R: number, C: number, chars: string) => Array.from({ length: R }, () => Array.from({ length: C }, () => pick(chars)).join(''));
const gridOk = (g: unknown, re: RegExp): g is string[] =>
  Array.isArray(g) && g.length >= 1 && g.length <= 5 && g.every((r) => typeof r === 'string' && re.test(r)) && new Set((g as string[]).map((r) => r.length)).size === 1;
const toRows = (g: string[]) => g.map((r) => [...r]);

/** Brute-force components of cells satisfying `ok` (4-connected). */
function components(g: string[][], ok: (r: number, c: number) => boolean): number[] {
  const R = g.length;
  const C = g[0].length;
  const seen = g.map((row) => row.map(() => false));
  const sizes: number[] = [];
  for (let r = 0; r < R; r++)
    for (let c = 0; c < C; c++) {
      if (seen[r][c] || !ok(r, c)) continue;
      let n = 0;
      const stack: Cell[] = [[r, c]];
      seen[r][c] = true;
      while (stack.length) {
        const [y, x] = stack.pop()!;
        n++;
        for (const [dy, dx] of DIRS4) {
          const ny = y + dy;
          const nx = x + dx;
          if (ny >= 0 && nx >= 0 && ny < R && nx < C && !seen[ny][nx] && ok(ny, nx)) {
            seen[ny][nx] = true;
            stack.push([ny, nx]);
          }
        }
      }
      sizes.push(n);
    }
  return sizes;
}

// ---------------------------------------------------------------- 200

type IslI = { grid: string[] };
type IslC = { g: string[][] };
const islandSpec = (what: 'count' | 'area') => ({
  rows: (c: IslC) => c.g,
  passes: [{ mode: 'scan' as const, label: L('找島嶼', 'finding islands') }],
  isStart: (c: IslC, r: number, x: number) => c.g[r][x] === '1',
  whyNotStart: () => L('這一格是水（0），不能當島嶼的起點。', 'This cell is water (0): it cannot start an island.'),
  canEnter: (c: IslC, _p: number, _fr: number, _fc: number, r: number, x: number) => c.g[r][x] === '1',
  whyNotEnter: () => L('這一格是水（0），島嶼不會擴散到水裡。', 'This cell is water (0): an island does not spread into water.'),
  gridLabel: L('方格（1 = 陸地，0 = 水；灰 = 已經屬於某座島）', 'grid (1 = land, 0 = water; grey = already part of an island)'),
  explainStart: (st: { sizes: number[] }, r: number, c: number) =>
    L(`(${r}, ${c}) 是還沒看過的陸地：第 ${st.sizes.length + 1} 座島，從這裡開始 BFS。`, `(${r}, ${c}) is unseen land: island #${st.sizes.length + 1}, start a BFS here.`),
  explainEnter: (st: { sizes: number[] }, r: number, c: number) =>
    L(`(${r}, ${c}) 是相鄰的陸地，屬於同一座島，加入佇列。${what === 'area' ? `這座島目前 ${st.sizes[st.sizes.length - 1] + 1} 格。` : ''}`, `(${r}, ${c}) is adjacent land on the same island: enqueue it.${what === 'area' ? ` This island now has ${st.sizes[st.sizes.length - 1] + 1} cells.` : ''}`),
});
const islValidate = (x: unknown) => (!isObj(x) || !gridOk(x.grid, /^[01]{1,5}$/) ? err('需要 {"grid": ["1100", ...]}（1–5 列、每列長度相同、由 0/1 組成）', 'Expected {"grid": ["1100", ...]} (1–5 equal rows of 0/1)') : null);
const islandCode = (area: boolean) => `def ${area ? 'maxAreaOfIsland' : 'numIslands'}(self, grid: List[List[str]]) -> int:
    ROWS, COLS = len(grid), len(grid[0])
    seen, ${area ? 'best' : 'count'} = set(), 0
    for r in range(ROWS):
        for c in range(COLS):
            if grid[r][c] == ${area ? '1' : '"1"'} and (r, c) not in seen:
                q = deque([(r, c)]); seen.add((r, c)); ${area ? 'size = 1' : 'count += 1'}
                while q:
                    y, x = q[0]
                    for ny, nx in [(y+1, x), (y-1, x), (y, x+1), (y, x-1)]:
                        if (0 <= ny < ROWS and 0 <= nx < COLS and
                                grid[ny][nx] == ${area ? '1' : '"1"'} and (ny, nx) not in seen):
                            seen.add((ny, nx)); q.append((ny, nx))${area ? '; size += 1' : ''}
                    q.popleft()
${area ? '                best = max(best, size)\n    return best' : '    return count'}`;

export const numIslands = makeFlood<IslI, IslC>({
  id: 'number-of-islands',
  number: 200,
  category: 'graphs',
  difficulty: 'Medium',
  title: L('島嶼數量', 'Number of Islands'),
  description: L('方格裡 1 是陸地、0 是水，上下左右相連的陸地算同一座島。一共有幾座島？', 'In the grid, 1 is land and 0 is water; land connected up/down/left/right is one island. How many islands are there?'),
  insight: L('把方格當成圖：每格陸地是節點，相鄰的陸地之間有邊。依序掃過每一格，遇到「還沒看過的陸地」就是一座新島，從它開始 BFS（或 DFS）把整座島標記成看過。開始 BFS 的次數就是答案。', 'Treat the grid as a graph: land cells are nodes, adjacent land cells share an edge. Scan every cell; each unseen land cell starts a new island, and a BFS (or DFS) from it marks the whole island seen. The number of BFS starts is the answer.'),
  complexity: { time: 'O(m·n)', space: 'O(m·n)', why: L('每一格最多進佇列一次、檢查 4 個鄰居。seen 集合最多 m·n。', 'Each cell enters the queue at most once and checks 4 neighbours. The seen set holds up to m·n cells.') },
  examples: [{ grid: ['11000', '11000', '00100', '00011'] }, { grid: ['111', '010', '111'] }, { grid: ['1010', '0101'] }],
  random: () => ({ grid: randGrid(3, 4, '1100') }),
  validate: islValidate,
  formatInput: (i) => `grid = ${JSON.stringify(i.grid)}`,
  toCtx: ({ grid }) => ({ g: toRows(grid) }),
  spec: islandSpec('count'),
  result: (st) => L(`共 ${st.sizes.length} 座島`, `${st.sizes.length} island(s)`),
  code: islandCode(false),
  lineOf: { init: 3, start: 7, enter: 13, pop: 14 },
  answer: (st) => st.sizes.length,
  verify: ({ grid }, ans) => ans === components(toRows(grid), (r, c) => grid[r][c] === '1').length,
});

export const maxAreaIsland = makeFlood<IslI, IslC>({
  id: 'max-area-of-island',
  number: 695,
  category: 'graphs',
  difficulty: 'Medium',
  title: L('島嶼的最大面積', 'Max Area of Island'),
  description: L('方格裡 1 是陸地、0 是水。找出面積最大的島（格子數最多），回傳它的面積；沒有島就回傳 0。', 'In the grid, 1 is land and 0 is water. Return the area (cell count) of the largest island, or 0 if there is none.'),
  insight: L('和「島嶼數量」一樣掃過每一格、從新的陸地開始 BFS，只是 BFS 時順便數這座島有幾格，最後取最大值。', 'Same as Number of Islands: scan, BFS from each new land cell, but count the cells while spreading and keep the maximum.'),
  complexity: { time: 'O(m·n)', space: 'O(m·n)', why: L('每格最多處理一次。對每一格各自重新算面積會變成 O((m·n)²)。', 'Each cell is processed once. Recomputing an area from every cell would be O((m·n)²).') },
  examples: [{ grid: ['0011', '0110', '1000', '1100'] }, { grid: ['000', '000'] }, { grid: ['1101', '1001', '0011'] }],
  random: () => ({ grid: randGrid(3, 4, '1100') }),
  validate: islValidate,
  formatInput: (i) => `grid = ${JSON.stringify(i.grid)}`,
  toCtx: ({ grid }) => ({ g: toRows(grid) }),
  spec: {
    ...islandSpec('area'),
    extraLayers: (st): Layer[] => [{ kind: 'set', id: 'areas', label: L('每座島的面積', 'area of each island'), items: st.sizes.map((s, i) => `#${i + 1}: ${s}`) }],
  },
  result: (st) => L(`最大面積 ${Math.max(0, ...st.sizes)}`, `Max area ${Math.max(0, ...st.sizes)}`),
  code: islandCode(true),
  lineOf: { init: 3, start: 7, enter: 13, pop: 14 },
  answer: (st) => Math.max(0, ...st.sizes),
  verify: ({ grid }, ans) => ans === Math.max(0, ...components(toRows(grid), (r, c) => grid[r][c] === '1')),
});

// ---------------------------------------------------------------- 994

type RotI = { grid: string[] };
type RotC = { g: string[][] };
const rottenCells = (g: string[][]) => g.flatMap((row, r) => row.flatMap((v, c) => (v === '2' ? [[r, c] as Cell] : [])));

export const rottingOranges = makeFlood<RotI, RotC>({
  id: 'rotting-oranges',
  number: 994,
  category: 'graphs',
  difficulty: 'Medium',
  title: L('腐爛的橘子', 'Rotting Oranges'),
  description: L('0 是空格、1 是新鮮橘子、2 是爛橘子。每分鐘，爛橘子會讓上下左右的新鮮橘子變爛。最少幾分鐘後沒有新鮮橘子？永遠做不到就回傳 −1。', '0 is empty, 1 is fresh, 2 is rotten. Each minute, rotten oranges rot their fresh neighbours. How many minutes until no fresh orange remains? Return −1 if impossible.'),
  insight: L('多源 BFS：一開始把所有爛橘子都放進佇列（距離 0），一起往外擴散；每格記下第幾分鐘被傳染。BFS 一層就是一分鐘。結束時如果還有沒被傳染的新鮮橘子，就是 −1。', 'Multi-source BFS: start with every rotten orange in the queue (distance 0) and spread together, recording the minute each orange rots. One BFS level is one minute. If a fresh orange is never reached, the answer is −1.'),
  complexity: { time: 'O(m·n)', space: 'O(m·n)', why: L('每格最多進佇列一次。如果每分鐘都重新掃一遍整個方格，最壞是 O((m·n)²)。', 'Each cell enters the queue at most once. Rescanning the whole grid every minute is O((m·n)²) in the worst case.') },
  examples: [{ grid: ['211', '110', '011'] }, { grid: ['211', '011', '101'] }, { grid: ['02'] }],
  random: () => {
    const g = randGrid(3, 3, '1110');
    const r = randInt(0, 2);
    const c = randInt(0, 2);
    return { grid: g.map((row, y) => (y === r ? row.slice(0, c) + '2' + row.slice(c + 1) : row)) };
  },
  validate: (x) => (!isObj(x) || !gridOk(x.grid, /^[012]{1,5}$/) ? err('需要 {"grid": ["211", ...]}（1–5 列、每列長度相同、由 0/1/2 組成）', 'Expected {"grid": ["211", ...]} (1–5 equal rows of 0/1/2)') : null),
  formatInput: (i) => `grid = ${JSON.stringify(i.grid)}`,
  toCtx: ({ grid }) => ({ g: toRows(grid) }),
  spec: {
    rows: (c) => c.g,
    passes: [{ mode: 'sources', label: L('所有爛橘子一起擴散', 'all rotten oranges spread together'), sources: (c) => rottenCells(c.g) }],
    canEnter: (c, _p, _fr, _fc, r, x) => c.g[r][x] === '1',
    whyNotEnter: (c, _p, _fr, _fc, r, x) => (c.g[r][x] === '0' ? L('這是空格，沒有橘子可以傳染。', 'This cell is empty: nothing to rot.') : L('這顆一開始就是爛的，已經在佇列裡了。', 'This orange was rotten from the start; it is already queued.')),
    cellText: (st, r, c) => (st.seen[0][r][c] > 0 ? `${st.seen[0][r][c]}′` : st.ctx.g[r][c] === '2' ? '🟤' : st.ctx.g[r][c] === '1' ? '🍊' : ''),
    gridLabel: L('方格（🍊 新鮮、🟤 爛、數字 = 第幾分鐘爛掉）', 'grid (🍊 fresh, 🟤 rotten, number = minute it rotted)'),
    explainStart: () => L('', ''),
    explainEnter: (st, r, c) => {
      const [fr, fc] = st.queue[0];
      const m = st.seen[0][fr][fc] + 1;
      return L(`(${fr}, ${fc}) 讓旁邊的新鮮橘子 (${r}, ${c}) 在第 ${m} 分鐘爛掉，加入佇列。`, `(${fr}, ${fc}) rots its fresh neighbour (${r}, ${c}) at minute ${m}: enqueue it.`);
    },
    extraLayers: (st): Layer[] => {
      const fresh = st.ctx.g.flatMap((row, r) => row.filter((v, c) => v === '1' && st.seen[0][r][c] === -1)).length;
      return [{ kind: 'vars', id: 'v', vars: [{ name: 'fresh', value: fresh, highlight: true }, { name: 'minutes', value: Math.max(0, ...st.seen[0].flat()) }] }];
    },
  },
  result: (st) => {
    const fresh = st.ctx.g.some((row, r) => row.some((v, c) => v === '1' && st.seen[0][r][c] === -1));
    const m = Math.max(0, ...st.seen[0].flat());
    return fresh ? L('還有橘子永遠不會爛：−1', 'Some orange never rots: −1') : L(`${m} 分鐘`, `${m} minute(s)`);
  },
  code: `def orangesRotting(self, grid: List[List[int]]) -> int:
    ROWS, COLS = len(grid), len(grid[0])
    q, fresh, minutes = deque(), 0, {}
    for r in range(ROWS):
        for c in range(COLS):
            if grid[r][c] == 2: q.append((r, c)); minutes[(r, c)] = 0
            if grid[r][c] == 1: fresh += 1
    while q:
        y, x = q[0]
        for ny, nx in [(y+1, x), (y-1, x), (y, x+1), (y, x-1)]:
            if 0 <= ny < ROWS and 0 <= nx < COLS and grid[ny][nx] == 1:
                grid[ny][nx] = 2; fresh -= 1
                minutes[(ny, nx)] = minutes[(y, x)] + 1; q.append((ny, nx))
        q.popleft()
    return max(minutes.values(), default=0) if fresh == 0 else -1`,
  lineOf: { init: 6, enter: 13, pop: 14 },
  answer: (st) => (st.ctx.g.some((row, r) => row.some((v, c) => v === '1' && st.seen[0][r][c] === -1)) ? -1 : Math.max(0, ...st.seen[0].flat())),
  verify({ grid }, ans) {
    // simulate minute by minute
    let g = toRows(grid);
    let t = 0;
    for (;;) {
      const next = g.map((row) => [...row]);
      let changed = false;
      g.forEach((row, r) =>
        row.forEach((v, c) => {
          if (v !== '1') return;
          if (DIRS4.some(([dr, dc]) => g[r + dr]?.[c + dc] === '2')) {
            next[r][c] = '2';
            changed = true;
          }
        }),
      );
      if (!changed) break;
      g = next;
      t++;
    }
    return ans === (g.some((row) => row.includes('1')) ? -1 : t);
  },
});

// ---------------------------------------------------------------- 286

type WgI = { rooms: string[] };
type WgC = { g: string[][] };
const INF = 2147483647;

export const wallsAndGates = makeFlood<WgI, WgC>({
  id: 'walls-and-gates',
  number: 286,
  category: 'graphs',
  difficulty: 'Medium',
  title: L('牆與門', 'Walls and Gates'),
  description: L('W 是牆、G 是門、. 是空房間。把每個空房間填上到最近一扇門的距離；到不了的維持 INF。', 'W is a wall, G a gate, . an empty room. Fill each empty room with the distance to its nearest gate; unreachable rooms stay INF.'),
  insight: L('從每個房間各自找最近的門太慢。反過來，從所有門同時開始多源 BFS：第一次走到某個房間時的距離，一定就是它到最近一扇門的距離。', 'Searching from each room is slow. Instead, run a multi-source BFS from every gate at once: the first time BFS reaches a room, that distance is its distance to the nearest gate.'),
  complexity: { time: 'O(m·n)', space: 'O(m·n)', why: L('每格最多進佇列一次。從每個房間各做一次 BFS 是 O((m·n)²)。', 'Each cell is queued at most once. A BFS from every room would be O((m·n)²).') },
  examples: [{ rooms: ['.WG.', '...W', '.W.W', 'GW..'] }, { rooms: ['G.', '.W'] }, { rooms: ['.W.', 'WG.', '...'] }],
  random: () => {
    const g = randGrid(3, 4, '...W');
    const r = randInt(0, 2);
    const c = randInt(0, 3);
    return { rooms: g.map((row, y) => (y === r ? row.slice(0, c) + 'G' + row.slice(c + 1) : row)) };
  },
  validate: (x) => (!isObj(x) || !gridOk(x.rooms, /^[WG.]{1,5}$/) ? err('需要 {"rooms": ["W.G", ...]}（1–5 列、每列長度相同、由 W/G/. 組成）', 'Expected {"rooms": ["W.G", ...]} (1–5 equal rows of W/G/.)') : null),
  formatInput: (i) => `rooms = ${JSON.stringify(i.rooms)}`,
  toCtx: ({ rooms }) => ({ g: toRows(rooms) }),
  spec: {
    rows: (c) => c.g,
    passes: [{ mode: 'sources', label: L('所有門一起擴散', 'all gates spread together'), sources: (c) => c.g.flatMap((row, r) => row.flatMap((v, x) => (v === 'G' ? [[r, x] as Cell] : []))) }],
    canEnter: (c, _p, _fr, _fc, r, x) => c.g[r][x] === '.',
    whyNotEnter: (c, _p, _fr, _fc, r, x) => (c.g[r][x] === 'W' ? L('這是牆，走不過去。', 'That is a wall.') : L('這是門，已經在佇列裡了。', 'That is a gate; it is already queued.')),
    cellText: (st, r, c) => (st.ctx.g[r][c] === 'W' ? '▦' : st.ctx.g[r][c] === 'G' ? '🚪' : st.seen[0][r][c] > 0 ? String(st.seen[0][r][c]) : '∞'),
    gridLabel: L('房間（▦ 牆、🚪 門、∞ 還沒算出距離）', 'rooms (▦ wall, 🚪 gate, ∞ no distance yet)'),
    explainStart: () => L('', ''),
    explainEnter: (st, r, c) => {
      const [fr, fc] = st.queue[0];
      const d = st.seen[0][fr][fc] + 1;
      return L(`(${r}, ${c}) 第一次被走到：最近的門距離 ${d}，加入佇列。`, `(${r}, ${c}) is reached for the first time: nearest gate at distance ${d}. Enqueue it.`);
    },
  },
  result: (st) => L(`距離：${st.ctx.g.map((row, r) => row.map((v, c) => (v === 'W' ? -1 : v === 'G' ? 0 : st.seen[0][r][c] > 0 ? st.seen[0][r][c] : 'INF')).join(',')).join(' / ')}`, `Distances: ${st.ctx.g.map((row, r) => row.map((v, c) => (v === 'W' ? -1 : v === 'G' ? 0 : st.seen[0][r][c] > 0 ? st.seen[0][r][c] : 'INF')).join(',')).join(' / ')}`),
  code: `def wallsAndGates(self, rooms: List[List[int]]) -> None:
    ROWS, COLS = len(rooms), len(rooms[0])
    q = deque((r, c) for r in range(ROWS) for c in range(COLS) if rooms[r][c] == 0)
    while q:
        y, x = q[0]
        for ny, nx in [(y+1, x), (y-1, x), (y, x+1), (y, x-1)]:
            if 0 <= ny < ROWS and 0 <= nx < COLS and rooms[ny][nx] == INF:
                rooms[ny][nx] = rooms[y][x] + 1      # first visit = nearest gate
                q.append((ny, nx))
        q.popleft()`,
  lineOf: { init: 3, enter: 8, pop: 10 },
  answer: (st) => st.ctx.g.map((row, r) => row.map((v, c) => (v === 'W' ? -1 : v === 'G' ? 0 : st.seen[0][r][c] > 0 ? st.seen[0][r][c] : INF))),
  verify({ rooms }, ans) {
    const g = toRows(rooms);
    const R = g.length;
    const C = g[0].length;
    const exp = g.map((row, r) =>
      row.map((v, c) => {
        if (v === 'W') return -1;
        if (v === 'G') return 0;
        // BFS from this room to any gate
        const seen = new Set([`${r},${c}`]);
        let frontier: Cell[] = [[r, c]];
        for (let d = 1; frontier.length; d++) {
          const next: Cell[] = [];
          for (const [y, x] of frontier)
            for (const [dy, dx] of DIRS4) {
              const ny = y + dy;
              const nx = x + dx;
              if (ny < 0 || nx < 0 || ny >= R || nx >= C || g[ny][nx] === 'W' || seen.has(`${ny},${nx}`)) continue;
              if (g[ny][nx] === 'G') return d;
              seen.add(`${ny},${nx}`);
              next.push([ny, nx]);
            }
          frontier = next;
        }
        return INF;
      }),
    );
    return JSON.stringify(ans) === JSON.stringify(exp);
  },
});

// ---------------------------------------------------------------- 130

type SrI = { board: string[] };
type SrC = { g: string[][] };
const borderO = (g: string[][]) => g.flatMap((row, r) => row.flatMap((v, c) => (v === 'O' && (r === 0 || c === 0 || r === g.length - 1 || c === row.length - 1) ? [[r, c] as Cell] : [])));

export const surroundedRegions = makeFlood<SrI, SrC>({
  id: 'surrounded-regions',
  number: 130,
  category: 'graphs',
  difficulty: 'Medium',
  title: L('被圍繞的區域', 'Surrounded Regions'),
  description: L('把所有被 X 完全包圍的 O 區域翻成 X。和邊界相連的 O 不算被包圍。', 'Flip every region of O completely surrounded by X into X. O regions touching the border are not surrounded.'),
  insight: L('反過來想：先找出「不會被翻」的 O。從所有邊界上的 O 開始 BFS，走得到的 O 都和邊界相連，保留；其他沒被走到的 O 就是被包圍的，全部翻成 X。', 'Think in reverse: find the O cells that survive. BFS from every border O; every O it reaches touches the border and stays. Every O never reached is surrounded and flips to X.'),
  complexity: { time: 'O(m·n)', space: 'O(m·n)', why: L('每格最多進佇列一次。對每個 O 區域各自檢查有沒有碰到邊界也行，但寫起來比較繁瑣。', 'Each cell is queued at most once. Checking each region separately for a border cell also works but is more involved.') },
  examples: [{ board: ['XXXX', 'XOOX', 'XXOX', 'XOXX'] }, { board: ['X'] }, { board: ['OXXO', 'XOOX', 'XOXX', 'XXOX'] }],
  random: () => ({ board: randGrid(4, 4, 'XXO') }),
  validate: (x) => (!isObj(x) || !gridOk(x.board, /^[XO]{1,5}$/) ? err('需要 {"board": ["XOX", ...]}（1–5 列、每列長度相同、由 X/O 組成）', 'Expected {"board": ["XOX", ...]} (1–5 equal rows of X/O)') : null),
  formatInput: (i) => `board = ${JSON.stringify(i.board)}`,
  toCtx: ({ board }) => ({ g: toRows(board) }),
  spec: {
    rows: (c) => c.g,
    passes: [{ mode: 'sources', label: L('從邊界的 O 開始', 'from the border Os'), sources: (c) => borderO(c.g) }],
    canEnter: (c, _p, _fr, _fc, r, x) => c.g[r][x] === 'O',
    whyNotEnter: () => L('這是 X，不屬於 O 的區域。', 'That is an X, not part of an O region.'),
    cellText: (st, r, c) => (st.done && st.ctx.g[r][c] === 'O' && st.seen[0][r][c] === -1 ? 'x' : st.ctx.g[r][c]),
    gridLabel: L('方格（灰 = 和邊界相連、會保留的 O；結束時小寫 x = 被翻掉的 O）', 'board (grey = O connected to the border, kept; at the end lowercase x = flipped O)'),
    explainStart: () => L('', ''),
    explainEnter: (_st, r, c) => L(`(${r}, ${c}) 的 O 透過相鄰的 O 連到邊界，不會被翻，加入佇列。`, `The O at (${r}, ${c}) connects to the border through adjacent Os, so it stays: enqueue it.`),
  },
  result: (st) => L(`結果：${st.ctx.g.map((row, r) => row.map((v, c) => (v === 'O' && st.seen[0][r][c] === -1 ? 'X' : v)).join('')).join(' / ')}`, `Result: ${st.ctx.g.map((row, r) => row.map((v, c) => (v === 'O' && st.seen[0][r][c] === -1 ? 'X' : v)).join('')).join(' / ')}`),
  code: `def solve(self, board: List[List[str]]) -> None:
    ROWS, COLS = len(board), len(board[0])
    q = deque((r, c) for r in range(ROWS) for c in range(COLS)
              if board[r][c] == "O" and (r in (0, ROWS - 1) or c in (0, COLS - 1)))
    safe = set(q)
    while q:
        y, x = q[0]
        for ny, nx in [(y+1, x), (y-1, x), (y, x+1), (y, x-1)]:
            if 0 <= ny < ROWS and 0 <= nx < COLS and board[ny][nx] == "O" and (ny, nx) not in safe:
                safe.add((ny, nx)); q.append((ny, nx))
        q.popleft()
    for r in range(ROWS):
        for c in range(COLS):
            if board[r][c] == "O" and (r, c) not in safe:
                board[r][c] = "X"                 # surrounded`,
  lineOf: { init: 5, enter: 10, pop: 11 },
  answer: (st) => st.ctx.g.map((row, r) => row.map((v, c) => (v === 'O' && st.seen[0][r][c] === -1 ? 'X' : v)).join('')),
  verify({ board }, ans) {
    const g = toRows(board);
    const R = g.length;
    const C = g[0].length;
    // a region is surrounded iff none of its cells is on the border
    const out = g.map((row) => [...row]);
    const seen = g.map((row) => row.map(() => false));
    for (let r = 0; r < R; r++)
      for (let c = 0; c < C; c++) {
        if (seen[r][c] || g[r][c] !== 'O') continue;
        const cells: Cell[] = [];
        const stack: Cell[] = [[r, c]];
        seen[r][c] = true;
        while (stack.length) {
          const [y, x] = stack.pop()!;
          cells.push([y, x]);
          for (const [dy, dx] of DIRS4) {
            const ny = y + dy;
            const nx = x + dx;
            if (ny >= 0 && nx >= 0 && ny < R && nx < C && !seen[ny][nx] && g[ny][nx] === 'O') {
              seen[ny][nx] = true;
              stack.push([ny, nx]);
            }
          }
        }
        if (!cells.some(([y, x]) => y === 0 || x === 0 || y === R - 1 || x === C - 1)) cells.forEach(([y, x]) => (out[y][x] = 'X'));
      }
    return JSON.stringify(ans) === JSON.stringify(out.map((row) => row.join('')));
  },
});

// ---------------------------------------------------------------- 417

type PaI = { heights: number[][] };
type PaC = { h: number[][]; g: string[][] };

export const pacificAtlantic = makeFlood<PaI, PaC>({
  id: 'pacific-atlantic-water-flow',
  number: 417,
  category: 'graphs',
  difficulty: 'Medium',
  title: L('太平洋大西洋水流', 'Pacific Atlantic Water Flow'),
  description: L('數字是高度。太平洋在上方和左方、大西洋在下方和右方。水只會流向高度相同或更低的相鄰格子。哪些格子的水能同時流到兩個大洋？', 'Numbers are heights. The Pacific touches the top and left edges, the Atlantic the bottom and right. Water flows to adjacent cells of equal or lower height. Which cells can reach both oceans?'),
  insight: L('從每一格各自往下流去試太慢。反過來從海洋「往上爬」：從太平洋邊界的格子開始 BFS，只走到高度 ≥ 目前格子的鄰居，走得到的格子水都能流進太平洋。大西洋再做一次。兩次都走得到的格子就是答案。', 'Flowing down from every cell is slow. Climb up from the oceans instead: BFS from the Pacific edge cells, only stepping to neighbours at least as high; every cell reached drains into the Pacific. Repeat for the Atlantic. Cells reached both times are the answer.'),
  complexity: { time: 'O(m·n)', space: 'O(m·n)', why: L('兩次 BFS，每格各最多處理一次。從每一格各自做 DFS 是 O((m·n)²)。', 'Two BFS passes, each touching every cell at most once. A DFS from every cell is O((m·n)²).') },
  examples: [
    { heights: [[1, 2, 2, 3], [3, 2, 3, 4], [2, 4, 5, 3], [6, 7, 1, 4]] },
    { heights: [[1]] },
    { heights: [[3, 3, 1], [2, 4, 2], [1, 2, 3]] },
  ],
  random: () => ({ heights: Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => randInt(1, 5))) }),
  validate(x) {
    if (!isObj(x) || !Array.isArray(x.heights) || x.heights.length < 1 || x.heights.length > 4 || !x.heights.every((r) => Array.isArray(r) && r.length >= 1 && r.length <= 4 && r.every((v) => Number.isInteger(v) && v >= 0 && v <= 9)) || new Set((x.heights as number[][]).map((r) => r.length)).size !== 1)
      return err('需要 {"heights": [[1,2],[3,4]]}（1–4 列、每列長度相同、0–9 的整數）', 'Expected {"heights": [[1,2],[3,4]]} (1–4 equal rows of ints 0–9)');
    return null;
  },
  formatInput: (i) => `heights = ${JSON.stringify(i.heights)}`,
  toCtx: ({ heights }) => ({ h: heights, g: heights.map((row) => row.map(String)) }),
  spec: {
    rows: (c) => c.g,
    passes: [
      { mode: 'sources', label: L('第 1 輪：從太平洋（上、左邊界）往上爬', 'pass 1: climb from the Pacific (top, left)'), sources: (c) => c.h.flatMap((row, r) => row.flatMap((_, x) => (r === 0 || x === 0 ? [[r, x] as Cell] : []))) },
      { mode: 'sources', label: L('第 2 輪：從大西洋（下、右邊界）往上爬', 'pass 2: climb from the Atlantic (bottom, right)'), sources: (c) => c.h.flatMap((row, r) => row.flatMap((_, x) => (r === c.h.length - 1 || x === row.length - 1 ? [[r, x] as Cell] : []))) },
    ],
    canEnter: (c, _p, fr, fc, r, x) => c.h[r][x] >= c.h[fr][fc],
    whyNotEnter: (c, _p, fr, fc, r, x) => L(`(${r}, ${x}) 高度 ${c.h[r][x]} 比 (${fr}, ${fc}) 的 ${c.h[fr][fc]} 低，水不會從那裡往上流到這裡。`, `(${r}, ${x}) at height ${c.h[r][x]} is lower than ${c.h[fr][fc]} at (${fr}, ${fc}); water would not flow uphill from there.`),
    cellText: (st, r, c) => `${st.ctx.h[r][c]}${st.seen[0][r][c] !== -1 ? 'ᴾ' : ''}${st.seen[1][r][c] !== -1 ? 'ᴬ' : ''}`,
    gridLabel: L('高度（ᴾ = 能流到太平洋，ᴬ = 能流到大西洋）', 'heights (ᴾ = reaches the Pacific, ᴬ = reaches the Atlantic)'),
    explainStart: () => L('', ''),
    explainEnter: (st, r, c) => {
      const [fr, fc] = st.queue[0];
      const ocean = st.pass === 0 ? L('太平洋', 'Pacific') : L('大西洋', 'Atlantic');
      return L(`(${r}, ${c}) 高度 ${st.ctx.h[r][c]} ≥ ${st.ctx.h[fr][fc]}，水可以從這裡流到 (${fr}, ${fc}) 再到${ocean.zh}，加入佇列。`, `(${r}, ${c}) at ${st.ctx.h[r][c]} ≥ ${st.ctx.h[fr][fc]}: water can flow from it through (${fr}, ${fc}) to the ${ocean.en}. Enqueue it.`);
    },
  },
  result: (st) => {
    const both = st.ctx.h.flatMap((row, r) => row.flatMap((_, c) => (st.seen[0][r][c] !== -1 && st.seen[1][r][c] !== -1 ? [`(${r},${c})`] : [])));
    return L(`兩邊都流得到：${both.join(' ') || '（無）'}`, `Reaches both: ${both.join(' ') || '(none)'}`);
  },
  code: `def pacificAtlantic(self, heights: List[List[int]]) -> List[List[int]]:
    ROWS, COLS = len(heights), len(heights[0])
    def bfs(starts):
        seen, q = set(starts), deque(starts)
        while q:
            y, x = q[0]
            for ny, nx in [(y+1, x), (y-1, x), (y, x+1), (y, x-1)]:
                if (0 <= ny < ROWS and 0 <= nx < COLS and (ny, nx) not in seen
                        and heights[ny][nx] >= heights[y][x]):   # climb up
                    seen.add((ny, nx)); q.append((ny, nx))
            q.popleft()
        return seen
    pac = bfs([(r, c) for r in range(ROWS) for c in range(COLS) if r == 0 or c == 0])
    atl = bfs([(r, c) for r in range(ROWS) for c in range(COLS) if r == ROWS - 1 or c == COLS - 1])
    return [[r, c] for r, c in pac & atl]`,
  lineOf: { init: 13, enter: 10, pop: 11 },
  answer: (st) => st.ctx.h.flatMap((row, r) => row.flatMap((_, c) => (st.seen[0][r][c] !== -1 && st.seen[1][r][c] !== -1 ? [`${r},${c}`] : []))),
  verify({ heights }, ans) {
    const R = heights.length;
    const C = heights[0].length;
    const reach = (r: number, c: number) => {
      // flow downhill from (r, c)
      const seen = new Set([`${r},${c}`]);
      const stack: Cell[] = [[r, c]];
      let pac = false;
      let atl = false;
      while (stack.length) {
        const [y, x] = stack.pop()!;
        if (y === 0 || x === 0) pac = true;
        if (y === R - 1 || x === C - 1) atl = true;
        for (const [dy, dx] of DIRS4) {
          const ny = y + dy;
          const nx = x + dx;
          if (ny < 0 || nx < 0 || ny >= R || nx >= C || seen.has(`${ny},${nx}`) || heights[ny][nx] > heights[y][x]) continue;
          seen.add(`${ny},${nx}`);
          stack.push([ny, nx]);
        }
      }
      return pac && atl;
    };
    const exp: string[] = [];
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (reach(r, c)) exp.push(`${r},${c}`);
    return JSON.stringify(ans) === JSON.stringify(exp);
  },
});
