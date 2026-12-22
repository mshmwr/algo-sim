import { randInt } from '../core/engine';
import { L, type ArrayLayer, type CellMark, type DragMove, type L10n, type Layer, type Problem } from '../core/types';
import { err, isIntArray, isObj } from './helpers';
import { makeScan } from './scanZones';

type Grid = number[][];
const cellId = (r: number, c: number) => `m${r}:${c}`;
const parseCell = (id: string) => {
  const m = /^[mt](\d+):(\d+)$/.exec(id);
  return m ? [Number(m[1]), Number(m[2])] : [-1, -1];
};
const isGrid = (x: unknown, maxR: number, maxC: number, lo = -99, hi = 99): x is Grid =>
  Array.isArray(x) && x.length >= 1 && x.length <= maxR && x.every((r) => isIntArray(r, 1, maxC) && r.length === (x as unknown[][])[0].length && r.every((v: number) => v >= lo && v <= hi));
const randGrid = (r: number, c: number, lo: number, hi: number): Grid => Array.from({ length: r }, () => Array.from({ length: c }, () => randInt(lo, hi)));
/** A matrix drawn as compact rows; cells drag as `m{r}:{c}` and drop as `t{r}:{c}`. */
function gridLayers(m: (string | number)[][], label: L10n, opts: { marks?: (r: number, c: number) => CellMark | undefined; drag?: (r: number, c: number) => boolean; drop?: boolean } = {}): ArrayLayer[] {
  return m.map((row, r) => {
    const marks: Record<number, CellMark> = {};
    row.forEach((_, c) => {
      const k = opts.marks?.(r, c);
      if (k) marks[c] = k;
    });
    return {
      kind: 'array',
      id: `row${r}`,
      label: r === 0 ? label : L('', ''),
      values: row,
      marks,
      compact: true,
      ...(opts.drag ? { dragPrefix: `m${r}`, dragMask: row.map((_, c) => opts.drag!(r, c)) } : {}),
      ...(opts.drop ? { dropPrefix: `t${r}` } : {}),
    };
  });
}

// ---------------------------------------------------------------- 48 Rotate Image

type RiI = { matrix: Grid };
type RiS = { m: Grid; ops: [number, number, number, number][]; nT: number; k: number };
export const rotateImage: Problem<RiI, RiS> = {
  id: 'rotate-image',
  number: 48,
  category: 'math-geometry',
  difficulty: 'Medium',
  title: L('旋轉圖像', 'Rotate Image'),
  description: L('把 n × n 矩陣原地順時針旋轉 90 度。', 'Rotate an n × n matrix 90 degrees clockwise, in place.'),
  insight: L('順時針轉 90 度 = 先「轉置」（沿著左上到右下的對角線翻，(r, c) 和 (c, r) 交換），再把每一列左右翻轉。兩步都只是交換格子，不需要額外的矩陣。', 'A 90° clockwise rotation = transpose (flip across the main diagonal, swapping (r, c) with (c, r)), then reverse every row. Both steps only swap cells, so no extra matrix is needed.'),
  complexity: { time: 'O(n²)', space: 'O(1)', why: L('每格最多被交換兩次，原地完成。另開一個新矩陣也是 O(n²) 時間，但要 O(n²) 空間。', 'Each cell is swapped at most twice, in place. Copying into a new matrix is also O(n²) time but needs O(n²) space.') },
  examples: [{ matrix: [[1, 2, 3], [4, 5, 6], [7, 8, 9]] }, { matrix: [[1, 2], [3, 4]] }, { matrix: [[5, 1, 9, 11], [2, 4, 8, 10], [13, 3, 6, 7], [15, 14, 12, 16]] }],
  random: () => {
    const n = randInt(2, 3);
    return { matrix: Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => r * n + c + 1)) };
  },
  validate: (x) => (!isObj(x) || !isGrid(x.matrix, 4, 4) || x.matrix.length !== x.matrix[0].length ? err('需要 {"matrix": [[...]]}，n × n，n = 1–4', 'Expected {"matrix": [[...]]}, n × n with n = 1–4') : null),
  formatInput: (i) => `matrix = ${JSON.stringify(i.matrix)}`,
  init({ matrix }) {
    const n = matrix.length;
    const ops: [number, number, number, number][] = [];
    for (let r = 0; r < n; r++) for (let c = r + 1; c < n; c++) ops.push([r, c, c, r]);
    const nT = ops.length;
    for (let r = 0; r < n; r++) for (let c = 0; c < n - 1 - c; c++) ops.push([r, c, r, n - 1 - c]);
    return { m: matrix.map((row) => [...row]), ops, nT, k: 0 };
  },
  isDone: (st) => st.k >= st.ops.length,
  options: () => [{ id: 'swap', label: L('交換這兩格', 'Swap these two cells') }],
  correct: () => ['swap'],
  apply(st, _a) {
    const [r1, c1, r2, c2] = st.ops[st.k];
    const m = st.m.map((row) => [...row]);
    [m[r1][c1], m[r2][c2]] = [m[r2][c2], m[r1][c1]];
    return { ...st, m, k: st.k + 1 };
  },
  explain(st) {
    const [r1, c1, r2, c2] = st.ops[st.k];
    const last = st.k === st.nT - 1 ? L('轉置完成，接著左右翻轉每一列。', 'Transpose done; now reverse each row.') : L('', '');
    return st.k < st.nT ? L(`轉置：(${r1}, ${c1}) 的 ${st.m[r1][c1]} 和 (${r2}, ${c2}) 的 ${st.m[r2][c2]} 交換。${last.zh}`, `Transpose: swap ${st.m[r1][c1]} at (${r1}, ${c1}) with ${st.m[r2][c2]} at (${r2}, ${c2}). ${last.en}`) : L(`翻轉第 ${r1} 列：(${r1}, ${c1}) 和 (${r2}, ${c2}) 交換。`, `Reverse row ${r1}: swap (${r1}, ${c1}) with (${r2}, ${c2}).`);
  },
  whyWrong: (st) => (st.k < st.nT ? L('第一步是轉置：(r, c) 和 (c, r) 交換，照順序一對一對來。', 'Step 1 is the transpose: swap (r, c) with (c, r), pair by pair in order.') : L('第二步把每一列左右翻轉：(r, c) 和 (r, n − 1 − c) 交換。', 'Step 2 reverses each row: swap (r, c) with (r, n − 1 − c).')),
  hints: (st) => {
    const [r1, c1, r2, c2] = st.ops[st.k];
    return [st.k < st.nT ? L('轉置：沿著對角線翻過去。', 'Transpose: flip across the diagonal.') : L('左右翻轉每一列。', 'Reverse each row.'), L(`交換 (${r1}, ${c1}) 和 (${r2}, ${c2})`, `Swap (${r1}, ${c1}) and (${r2}, ${c2})`)];
  },
  scene(st): Layer[] {
    const done = st.k >= st.ops.length;
    const n = st.m.length;
    const phase = done ? L('旋轉完成', 'rotated') : st.k < st.nT ? L('第 1 步：轉置（黃 = 要交換的一對；斜線上的格子不動）', 'step 1: transpose (yellow = the pair to swap; the diagonal stays)') : L('第 2 步：每一列左右翻轉', 'step 2: reverse each row');
    const cur = done ? null : st.ops[st.k];
    return [
      ...gridLayers(st.m, phase, {
        marks: (r, c) => (cur && ((r === cur[0] && c === cur[1]) || (r === cur[2] && c === cur[3])) ? 'focus' : !done && st.k < st.nT && r === c ? 'done' : undefined),
        drag: () => !done,
        drop: !done,
      }),
      { kind: 'vars', id: 'v', vars: [{ name: 'n', value: n }, { name: 'swaps', value: `${st.k} / ${st.ops.length}` }] },
    ];
  },
  drag: {
    // dragging either cell of the pair onto the other is the same swap
    interchangeable: ['swap'],
    instructions: L('先轉置：把 (r, c) 拖到 (c, r) 上交換；轉置完再把每一列左右翻轉：(r, c) 拖到 (r, n − 1 − c) 上。照順序一對一對來。', 'First transpose: drag (r, c) onto (c, r) to swap. Then reverse each row: drag (r, c) onto (r, n − 1 − c). Pair by pair, in order.'),
    moves(st): DragMove[] {
      const [r1, c1, r2, c2] = st.ops[st.k];
      return [
        { action: 'swap', from: cellId(r1, c1), to: `t${r2}:${c2}` },
        { action: 'swap', from: cellId(r2, c2), to: `t${r1}:${c1}` },
      ];
    },
    whyWrong(st, from, to) {
      const [r, c] = parseCell(from);
      const [r2, c2] = parseCell(to);
      const n = st.m.length;
      const [a, b, x, y] = st.ops[st.k];
      if (st.k < st.nT) {
        if (r2 === c && c2 === r && r !== c) return L(`方向對了，但照順序來：下一對是 (${a}, ${b}) ↔ (${x}, ${y})。`, `Right idea, but in order: next is (${a}, ${b}) ↔ (${x}, ${y}).`);
        return L(`轉置是 (r, c) ↔ (c, r)：(${r}, ${c}) 要和 (${c}, ${r}) 交換。下一對是 (${a}, ${b}) ↔ (${x}, ${y})。`, `Transpose swaps (r, c) ↔ (c, r): (${r}, ${c}) pairs with (${c}, ${r}). Next is (${a}, ${b}) ↔ (${x}, ${y}).`);
      }
      if (r2 === r && c2 === n - 1 - c && c !== c2) return L(`方向對了，但照順序來：下一對是 (${a}, ${b}) ↔ (${x}, ${y})。`, `Right idea, but in order: next is (${a}, ${b}) ↔ (${x}, ${y}).`);
      return L(`現在是左右翻轉：同一列的 (r, c) ↔ (r, ${n - 1} − c)。下一對是 (${a}, ${b}) ↔ (${x}, ${y})。`, `Now reverse rows: (r, c) ↔ (r, ${n - 1} − c) within a row. Next is (${a}, ${b}) ↔ (${x}, ${y}).`);
    },
  },
  result: (st) => L(JSON.stringify(st.m), JSON.stringify(st.m)),
  code: `def rotate(self, matrix: List[List[int]]) -> None:
    n = len(matrix)
    for r in range(n):                       # 1. transpose
        for c in range(r + 1, n):
            matrix[r][c], matrix[c][r] = matrix[c][r], matrix[r][c]
    for row in matrix:                       # 2. reverse each row
        row.reverse()`,
  lineOf: { swap: 5 },
  answer: (st) => JSON.stringify(st.m),
  verify: ({ matrix }, ans) => ans === JSON.stringify(matrix.map((_, r) => matrix.map((row) => row[r]).reverse())),
};

// ---------------------------------------------------------------- 54 Spiral Matrix

type SpI = { matrix: Grid };
type SpS = { m: Grid; order: [number, number][]; k: number };
function spiralOrder(R: number, C: number): [number, number][] {
  const out: [number, number][] = [];
  let [top, bot, left, right] = [0, R - 1, 0, C - 1];
  while (top <= bot && left <= right) {
    for (let c = left; c <= right; c++) out.push([top, c]);
    for (let r = top + 1; r <= bot; r++) out.push([r, right]);
    if (top < bot) for (let c = right - 1; c >= left; c--) out.push([bot, c]);
    if (left < right) for (let r = bot - 1; r > top; r--) out.push([r, left]);
    [top, bot, left, right] = [top + 1, bot - 1, left + 1, right - 1];
  }
  return out;
}
const DIR = [L('往右', 'right'), L('往下', 'down'), L('往左', 'left'), L('往上', 'up')];
const dirOf = (a: [number, number], b: [number, number]) => (b[1] > a[1] ? 0 : b[0] > a[0] ? 1 : b[1] < a[1] ? 2 : 3);
export const spiralMatrix: Problem<SpI, SpS> = {
  id: 'spiral-matrix',
  number: 54,
  category: 'math-geometry',
  difficulty: 'Medium',
  title: L('螺旋矩陣', 'Spiral Matrix'),
  description: L('照順時針螺旋的順序，回傳矩陣的所有元素。', 'Return all elements of the matrix in clockwise spiral order.'),
  insight: L('用四條邊界 top、bottom、left、right 圍住還沒走過的範圍。走完最上面一列就 top + 1，走完最右邊一欄就 right − 1，最下面一列 bottom − 1，最左邊一欄 left + 1，一圈一圈往內縮，直到邊界交錯。', 'Keep four bounds top, bottom, left and right around the unvisited area. After the top row, top + 1; after the right column, right − 1; then the bottom row, bottom − 1; the left column, left + 1. Shrink ring by ring until the bounds cross.'),
  complexity: { time: 'O(m · n)', space: 'O(1)', why: L('每格走一次；除了輸出只用四個邊界變數。用 visited 陣列記錄走過的格子要多 O(m · n) 空間。', 'Each cell once; besides the output only four bounds. A visited grid would cost O(m · n) extra space.') },
  examples: [{ matrix: [[1, 2, 3], [4, 5, 6], [7, 8, 9]] }, { matrix: [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]] }, { matrix: [[1], [2], [3]] }],
  random: () => ({ matrix: randGrid(randInt(2, 3), randInt(2, 4), 1, 9) }),
  validate: (x) => (!isObj(x) || !isGrid(x.matrix, 4, 4) ? err('需要 {"matrix": [[...]]}，1–4 列、每列 1–4 個整數', 'Expected {"matrix": [[...]]}, 1–4 rows of 1–4 ints') : null),
  formatInput: (i) => `matrix = ${JSON.stringify(i.matrix)}`,
  init: ({ matrix }) => ({ m: matrix, order: spiralOrder(matrix.length, matrix[0].length), k: 0 }),
  isDone: (st) => st.k >= st.order.length,
  options: () => [{ id: 'take', label: L('拿螺旋順序的下一格', 'Take the next spiral cell') }],
  correct: () => ['take'],
  apply: (st) => ({ ...st, k: st.k + 1 }),
  explain(st) {
    const [r, c] = st.order[st.k];
    const turn = st.k >= 2 && dirOf(st.order[st.k - 2], st.order[st.k - 1]) !== dirOf(st.order[st.k - 1], st.order[st.k]);
    return L(`(${r}, ${c}) = ${st.m[r][c]}${turn ? `：撞到邊界，轉彎${DIR[dirOf(st.order[st.k - 1], st.order[st.k])].zh}` : ''}。`, `(${r}, ${c}) = ${st.m[r][c]}${turn ? `: hit the boundary, turn ${DIR[dirOf(st.order[st.k - 1], st.order[st.k])].en}` : ''}.`);
  },
  whyWrong: () => L('順時針：往右走到底 → 往下 → 往左 → 往上，撞到邊界或走過的格子才轉彎。', 'Clockwise: right to the end → down → left → up, turning only at a boundary or a visited cell.'),
  hints: (st) => [L('沿著目前的方向繼續走；前面是邊界或走過的格子就順時針轉彎。', 'Keep going in the current direction; turn clockwise at a boundary or visited cell.'), L(`下一格是 (${st.order[st.k][0]}, ${st.order[st.k][1]})`, `Next is (${st.order[st.k][0]}, ${st.order[st.k][1]})`)],
  scene(st): Layer[] {
    const done = st.k >= st.order.length;
    const taken = new Set(st.order.slice(0, st.k).map(([r, c]) => `${r},${c}`));
    const last = st.k ? st.order[st.k - 1] : null;
    return [
      ...gridLayers(st.m, L('matrix（灰 = 走過）', 'matrix (grey = visited)'), { marks: (r, c) => (last && last[0] === r && last[1] === c ? 'good' : taken.has(`${r},${c}`) ? 'done' : undefined), drag: (r, c) => !done && !taken.has(`${r},${c}`) }),
      { kind: 'array', id: 'out', label: L('輸出', 'output'), values: st.k ? st.order.slice(0, st.k).map(([r, c]) => st.m[r][c]) : ['—'] },
      ...(done ? [] : [{ kind: 'zones' as const, id: 'zones', zones: [{ id: 'out', label: L('➕ 放到輸出', '➕ Append to output'), tone: 'good' as const }] }]),
    ];
  },
  drag: {
    instructions: L('從左上角開始順時針繞圈：每次把螺旋順序的下一格拖到 ➕。', 'Start at the top-left and spiral clockwise: drag each next cell to ➕.'),
    moves: (st): DragMove[] => [{ action: 'take', from: cellId(...st.order[st.k]), to: 'out' }],
    whyWrong(st, from) {
      const [r, c] = parseCell(from);
      if (st.k === 0) return L('從左上角 (0, 0) 開始。', 'Start at the top-left (0, 0).');
      const d = st.k >= 2 ? dirOf(st.order[st.k - 2], st.order[st.k - 1]) : 0;
      return L(`(${r}, ${c}) 還沒輪到。目前${DIR[d].zh}走，前面撞到邊界或走過的格子才順時針轉彎。`, `(${r}, ${c}) is not next. You are heading ${DIR[d].en}; turn clockwise only at a boundary or a visited cell.`);
    },
  },
  result: (st) => L(`[${st.order.map(([r, c]) => st.m[r][c]).join(', ')}]`, `[${st.order.map(([r, c]) => st.m[r][c]).join(', ')}]`),
  code: `def spiralOrder(self, matrix: List[List[int]]) -> List[int]:
    res = []
    top, bot, left, right = 0, len(matrix) - 1, 0, len(matrix[0]) - 1
    while top <= bot and left <= right:
        for c in range(left, right + 1): res.append(matrix[top][c])
        for r in range(top + 1, bot + 1): res.append(matrix[r][right])
        if top < bot:
            for c in range(right - 1, left - 1, -1): res.append(matrix[bot][c])
        if left < right:
            for r in range(bot - 1, top, -1): res.append(matrix[r][left])
        top, bot, left, right = top + 1, bot - 1, left + 1, right - 1
    return res`,
  lineOf: { take: 5 },
  answer: (st) => st.order.map(([r, c]) => st.m[r][c]).join(','),
  verify({ matrix }, ans) {
    // walk with a visited grid and turn clockwise when blocked (independent of the bounds version)
    const R = matrix.length;
    const C = matrix[0].length;
    const seen = matrix.map((row) => row.map(() => false));
    const dr = [0, 1, 0, -1];
    const dc = [1, 0, -1, 0];
    const out: number[] = [];
    let [r, c, d] = [0, 0, 0];
    for (let k = 0; k < R * C; k++) {
      out.push(matrix[r][c]);
      seen[r][c] = true;
      const [nr, nc] = [r + dr[d], c + dc[d]];
      if (nr < 0 || nc < 0 || nr >= R || nc >= C || seen[nr][nc]) d = (d + 1) % 4;
      [r, c] = [r + dr[d], c + dc[d]];
    }
    return ans === out.join(',');
  },
};

// ---------------------------------------------------------------- 73 Set Matrix Zeroes

type SzI = { matrix: Grid };
type SzOp = { kind: 'mark' | 'zero'; r: number; c: number };
type SzS = { m: Grid; ops: SzOp[]; k: number; rows: number[]; cols: number[] };
export const setMatrixZeroes: Problem<SzI, SzS> = {
  id: 'set-matrix-zeroes',
  number: 73,
  category: 'math-geometry',
  difficulty: 'Medium',
  title: L('矩陣置零', 'Set Matrix Zeroes'),
  description: L('只要某格是 0，就把它所在的整列和整欄都變成 0（原地修改）。', 'If a cell is 0, set its entire row and column to 0, in place.'),
  insight: L('不能邊找邊改，不然新變出來的 0 會被誤認成原本的 0。所以分兩趟：第一趟只「標記」哪些列、哪些欄有原本的 0；第二趟再把落在被標記的列或欄的格子改成 0。進階版把標記存在第一列和第一欄，就能做到 O(1) 額外空間。', 'You cannot zero while scanning, or the new zeros would be mistaken for original ones. So make two passes: first only mark which rows and columns contain an original 0; then zero every cell in a marked row or column. The advanced version stores the marks in the first row and column for O(1) extra space.'),
  complexity: { time: 'O(m · n)', space: 'O(m + n)', why: L('兩趟掃描；標記用 m + n 個位置（存進第一列、第一欄可以降到 O(1)）。複製整個矩陣再改要 O(m · n) 空間。', 'Two passes; the marks take m + n slots (O(1) if stored in the first row and column). Copying the whole matrix costs O(m · n) space.') },
  examples: [{ matrix: [[1, 1, 1], [1, 0, 1], [1, 1, 1]] }, { matrix: [[0, 1, 2, 0], [3, 4, 5, 2], [1, 3, 1, 5]] }, { matrix: [[1, 2], [3, 4]] }],
  random: () => {
    const m = randGrid(3, randInt(3, 4), 1, 9);
    m[randInt(0, 2)][randInt(0, m[0].length - 1)] = 0;
    return { matrix: m };
  },
  validate: (x) => (!isObj(x) || !isGrid(x.matrix, 4, 4) ? err('需要 {"matrix": [[...]]}，1–4 列、每列 1–4 個整數', 'Expected {"matrix": [[...]]}, 1–4 rows of 1–4 ints') : null),
  formatInput: (i) => `matrix = ${JSON.stringify(i.matrix)}`,
  init({ matrix }) {
    const zr = new Set<number>();
    const zc = new Set<number>();
    const ops: SzOp[] = [];
    matrix.forEach((row, r) => row.forEach((v, c) => v === 0 && (ops.push({ kind: 'mark', r, c }), zr.add(r), zc.add(c))));
    matrix.forEach((row, r) => row.forEach((v, c) => v !== 0 && (zr.has(r) || zc.has(c)) && ops.push({ kind: 'zero', r, c })));
    return { m: matrix.map((row) => [...row]), ops, k: 0, rows: [], cols: [] };
  },
  isDone: (st) => st.k >= st.ops.length,
  options: () => [
    { id: 'mark', label: L('原本是 0：標記列和欄', 'Original 0: mark its row and column') },
    { id: 'zero', label: L('在被標記的列或欄：改成 0', 'In a marked row or column: set to 0') },
  ],
  correct: (st) => [st.ops[st.k].kind],
  apply(st) {
    const { kind, r, c } = st.ops[st.k];
    if (kind === 'mark') return { ...st, k: st.k + 1, rows: [...new Set([...st.rows, r])], cols: [...new Set([...st.cols, c])] };
    const m = st.m.map((row) => [...row]);
    m[r][c] = 0;
    return { ...st, m, k: st.k + 1 };
  },
  explain(st) {
    const { kind, r, c } = st.ops[st.k];
    const lastMark = kind === 'mark' && st.ops[st.k + 1]?.kind !== 'mark' ? L('原本的 0 都找完了，開始第二趟。', 'All original zeros found; start pass two.') : L('', '');
    return kind === 'mark' ? L(`(${r}, ${c}) 原本是 0：標記第 ${r} 列和第 ${c} 欄。${lastMark.zh}`, `(${r}, ${c}) is an original 0: mark row ${r} and column ${c}. ${lastMark.en}`) : L(`(${r}, ${c}) 在${st.rows.includes(r) ? `被標記的第 ${r} 列` : `被標記的第 ${c} 欄`}：改成 0。`, `(${r}, ${c}) is in ${st.rows.includes(r) ? `marked row ${r}` : `marked column ${c}`}: set it to 0.`);
  },
  whyWrong: (_st, a) => (a === 'zero' ? L('第一趟只標記，還不能改。先把原本的 0 都找出來。', 'Pass one only marks; do not zero yet. Find every original 0 first.') : L('原本的 0 都標記完了，現在是第二趟：把被標記的列、欄裡的格子改成 0。', 'All original zeros are marked; in pass two, zero the cells in marked rows and columns.')),
  hints: (st) => [st.ops[st.k].kind === 'mark' ? L('第一趟：由上到下、由左到右，找原本就是 0 的格子。', 'Pass one: scan top to bottom, left to right for original zeros.') : L('第二趟：由上到下、由左到右，找在被標記的列或欄、但還不是 0 的格子。', 'Pass two: scan for cells in a marked row or column that are not 0 yet.'), L(`下一格是 (${st.ops[st.k].r}, ${st.ops[st.k].c})`, `Next is (${st.ops[st.k].r}, ${st.ops[st.k].c})`)],
  scene(st): Layer[] {
    const done = st.k >= st.ops.length;
    const pass1 = !done && st.ops[st.k].kind === 'mark';
    return [
      ...gridLayers(st.m, done ? L('完成', 'done') : pass1 ? L('第 1 趟：找原本的 0（還不能改）', 'pass 1: find original zeros (no changes yet)') : L('第 2 趟：被標記的列、欄改成 0（淡色 = 在被標記的列或欄）', 'pass 2: zero marked rows and columns (tinted = in a marked row or column)'), {
        marks: (r, c) => (!pass1 && !done && (st.rows.includes(r) || st.cols.includes(c)) && st.m[r][c] !== 0 ? 'done' : undefined),
        drag: () => !done,
      }),
      { kind: 'vars', id: 'v', vars: [{ name: 'rows', value: `{${[...st.rows].sort().join(', ')}}`, highlight: true }, { name: 'cols', value: `{${[...st.cols].sort().join(', ')}}`, highlight: true }] },
      ...(done
        ? []
        : [{ kind: 'zones' as const, id: 'zones', zones: [
            { id: 'mark', label: L('📌 原本是 0：標記它的列和欄', '📌 Original 0: mark its row and column'), tone: 'info' as const },
            { id: 'zero', label: L('0️⃣ 在被標記的列或欄：改成 0', '0️⃣ In a marked row / column: set to 0'), tone: 'trash' as const },
          ] }]),
    ];
  },
  drag: {
    instructions: L('第 1 趟：由上到下、由左到右，把原本是 0 的格子拖到 📌。第 2 趟：把在被標記的列或欄、還不是 0 的格子依序拖到 0️⃣。', 'Pass 1: in reading order, drag each original 0 to 📌. Pass 2: in reading order, drag each cell in a marked row or column that is not yet 0 to 0️⃣.'),
    moves: (st): DragMove[] => [{ action: st.ops[st.k].kind, from: cellId(st.ops[st.k].r, st.ops[st.k].c), to: st.ops[st.k].kind }],
    whyWrong(st, from, to) {
      const [r, c] = parseCell(from);
      const op = st.ops[st.k];
      const v = st.m[r][c];
      if (op.kind === 'mark') {
        if (to === 'zero') return L('第一趟只標記，還不能改；不然新的 0 會被當成原本的 0。', 'Pass one only marks; zeroing now would make new zeros look original.');
        if (v !== 0) return L(`(${r}, ${c}) = ${v} 不是 0。`, `(${r}, ${c}) = ${v} is not 0.`);
        return L(`照順序（由上到下、由左到右）：下一個 0 在 (${op.r}, ${op.c})。`, `In reading order, the next 0 is at (${op.r}, ${op.c}).`);
      }
      if (to === 'mark') return L('原本的 0 都標記過了，現在要把格子改成 0。', 'Every original 0 is marked; now zero the cells.');
      if (v === 0) return L(`(${r}, ${c}) 已經是 0 了。`, `(${r}, ${c}) is already 0.`);
      if (!st.rows.includes(r) && !st.cols.includes(c)) return L(`第 ${r} 列和第 ${c} 欄都沒有被標記，這格保留。`, `Neither row ${r} nor column ${c} is marked; keep this cell.`);
      return L(`照順序（由上到下、由左到右）：下一格是 (${op.r}, ${op.c})。`, `In reading order, the next cell is (${op.r}, ${op.c}).`);
    },
  },
  result: (st) => L(JSON.stringify(st.m), JSON.stringify(st.m)),
  code: `def setZeroes(self, matrix: List[List[int]]) -> None:
    R, C = len(matrix), len(matrix[0])
    rows, cols = set(), set()
    for r in range(R):                          # pass 1: only mark
        for c in range(C):
            if matrix[r][c] == 0:
                rows.add(r); cols.add(c)
    for r in range(R):                          # pass 2: zero
        for c in range(C):
            if r in rows or c in cols:
                matrix[r][c] = 0`,
  lineOf: { init: 3, mark: 7, zero: 11 },
  answer: (st) => JSON.stringify(st.m),
  verify: ({ matrix }, ans) => ans === JSON.stringify(matrix.map((row) => row.map((v, c) => (row.includes(0) || matrix.some((x) => x[c] === 0) ? 0 : v)))),
};

// ---------------------------------------------------------------- 202 Happy Number

type HnI = { n: number };
type HnS = { n: number; seen: number[]; done: boolean; happy: boolean };
const sq = (n: number) => [...String(n)].reduce((s, d) => s + Number(d) ** 2, 0);
const sqStr = (n: number) => [...String(n)].map((d) => `${d}²`).join(' + ');
const hnCorrect = (st: HnS) => (st.n === 1 ? 'happy' : st.seen.includes(st.n) ? 'loop' : 'next');
export const happyNumber = makeScan<HnI, HnS>({
  id: 'happy-number',
  number: 202,
  category: 'math-geometry',
  difficulty: 'Easy',
  title: L('快樂數', 'Happy Number'),
  description: L('把數字換成「各位數字的平方和」，一直重複。最後會變成 1 的是快樂數；否則會陷入不含 1 的循環。', 'Repeatedly replace the number with the sum of the squares of its digits. If it reaches 1 it is happy; otherwise it loops forever without 1.'),
  insight: L('這個過程只有兩種結局：走到 1，或者繞回之前出現過的數字（之後就會一直循環）。所以用一個集合記住看過的數字：是 1 → 快樂；看過了 → 循環，不快樂；都不是 → 記下來，算下一個。也可以用快慢指標（Floyd）判斷循環，不用集合。', 'There are only two endings: reach 1, or return to a number seen before (and loop forever). So keep a set of seen numbers: 1 → happy; already seen → loop, not happy; otherwise record it and compute the next. Floyd’s fast / slow pointers detect the loop without a set.'),
  complexity: { time: 'O(log n)', space: 'O(log n)', why: L('數字很快就會掉到 243 以下（三位數的平方和最多 3 × 81），之後最多再走幾百步，可以當成常數；每一步拆位數是 O(log n)。用 Floyd 可以把空間降到 O(1)。', 'Numbers quickly drop below 243 (three digits square-sum to at most 3 × 81), after which only a bounded number of steps remain; each step costs O(log n) to split digits. Floyd brings space down to O(1).') },
  examples: [{ n: 19 }, { n: 2 }, { n: 7 }],
  random: () => ({ n: randInt(2, 50) }),
  validate: (x) => (!isObj(x) || typeof x.n !== 'number' || !Number.isInteger(x.n) || x.n < 1 || x.n > 999 ? err('n 需要 1–999', 'n must be 1–999') : null),
  formatInput: (i) => `n = ${i.n}`,
  init: ({ n }) => ({ n, seen: [], done: false, happy: false }),
  isDone: (st) => st.done,
  scan: {
    tile: (st) => `s:${st.seen.length}`,
    zones: () => [
      { id: 'next', label: L('➡ 記下來，算下一個（各位數平方和）', '➡ Record it, compute the next (sum of digit squares)'), tone: 'info' },
      { id: 'happy', label: L('😊 是 1：快樂數', '😊 It is 1: happy'), tone: 'good' },
      { id: 'loop', label: L('🔁 出現過了：會一直循環', '🔁 Seen before: it loops'), tone: 'trash' },
    ],
    correct: (st) => [hnCorrect(st)],
    apply: (st, z) => (z === 'next' ? { ...st, seen: [...st.seen, st.n], n: sq(st.n) } : { ...st, done: true, happy: z === 'happy' }),
    explain(st, z) {
      if (z === 'happy') return L('變成 1 了：快樂數！', 'Reached 1: happy!');
      if (z === 'loop') return L(`${st.n} 之前出現過，接下來只會重複同一圈，永遠到不了 1：不是快樂數。`, `${st.n} appeared before, so the same cycle repeats and never reaches 1: not happy.`);
      return L(`${st.n} 沒看過：記下來。${sqStr(st.n)} = ${sq(st.n)}。`, `${st.n} is new: record it. ${sqStr(st.n)} = ${sq(st.n)}.`);
    },
    whyZone(st, z) {
      if (z === 'happy') return L(`${st.n} 不是 1。`, `${st.n} is not 1.`);
      if (z === 'loop') return L(`${st.n} 還沒出現過。`, `${st.n} has not appeared before.`);
      return st.n === 1 ? L('已經是 1 了，就是快樂數。', 'It is already 1: happy.') : L(`${st.n} 之前出現過（在集合裡），再算下去只會繞圈。`, `${st.n} is already in the set; continuing just circles.`);
    },
    wrongTile: () => L('只看最右邊那個最新的數字。', 'Only the newest number, on the right, matters.'),
    hints: (st) => [L('先問：是 1 嗎？出現過嗎？兩個都不是才算下一個。', 'First: is it 1? Seen before? Only if neither, compute the next.'), L(`目前 ${st.n}；看過的：{${st.seen.join(', ')}}`, `Now ${st.n}; seen: {${st.seen.join(', ')}}`)],
    instructions: L('看最新的數字（黃色）：是 1 拖到 😊；出現過拖到 🔁；都不是就拖到 ➡ 記下來並算下一個。', 'Look at the newest number (yellow): 1 → 😊; seen before → 🔁; otherwise → ➡ to record it and compute the next.'),
    layers(st): Layer[] {
      const seq = [...st.seen, st.n];
      const marks: Record<number, CellMark> = {};
      st.seen.forEach((v, k) => (marks[k] = v === st.n ? 'bad' : 'done'));
      marks[seq.length - 1] = st.done ? (st.happy ? 'good' : 'bad') : 'focus';
      return [
        { kind: 'array', id: 's', label: L('數字序列（灰 = 已經記在集合裡）', 'sequence (grey = already in the set)'), values: seq, marks, dragPrefix: st.done ? undefined : 's', dragMask: seq.map((_, k) => k === seq.length - 1) },
        { kind: 'set', id: 'seen', label: L('seen', 'seen'), items: st.seen.map(String) },
      ];
    },
  },
  result: (st) => L(st.happy ? 'true：快樂數' : 'false：不是快樂數', st.happy ? 'true: happy' : 'false: not happy'),
  code: `def isHappy(self, n: int) -> bool:
    seen = set()
    while n != 1 and n not in seen:
        seen.add(n)
        n = sum(int(d) ** 2 for d in str(n))   # next number
    return n == 1`,
  lineOf: { init: 2, next: 5, happy: 6, loop: 6 },
  answer: (st) => st.happy,
  verify({ n }, ans) {
    let slow = n;
    let fast = sq(n);
    while (fast !== 1 && slow !== fast) [slow, fast] = [sq(slow), sq(sq(fast))];
    return ans === (fast === 1);
  },
});

// ---------------------------------------------------------------- 66 Plus One

type PoI = { digits: number[] };
type PoS = { d: number[]; i: number; done: boolean };
export const plusOne = makeScan<PoI, PoS>({
  id: 'plus-one',
  number: 66,
  category: 'math-geometry',
  difficulty: 'Easy',
  title: L('加一', 'Plus One'),
  description: L('digits 是一個大整數的每一位數（最高位在前）。把它加 1，回傳新的位數陣列。', 'digits holds a large integer, most significant digit first. Add one and return the new digits.'),
  insight: L('從最右邊（個位數）開始加 1：如果是 9，就變成 0、進位給左邊一位，繼續；不是 9 就直接 + 1，結束。如果每一位都是 9，最後在最前面補一個 1。', 'Start at the rightmost digit: a 9 becomes 0 and carries to the left, so continue; anything else just gets + 1 and you stop. If every digit was 9, prepend a 1.'),
  complexity: { time: 'O(n)', space: 'O(1)', why: L('最多走過每一位一次（全部是 9 時要多一位）。轉成整數再加 1 在大數時會溢位。', 'At most one pass over the digits (one extra digit if all were 9). Converting to an integer overflows for huge numbers.') },
  examples: [{ digits: [1, 2, 3] }, { digits: [1, 9, 9] }, { digits: [9, 9] }],
  random: () => ({ digits: [randInt(1, 9), ...Array.from({ length: randInt(1, 4) }, () => (Math.random() < 0.5 ? 9 : randInt(0, 9)))] }),
  validate: (x) => (!isObj(x) || !isIntArray(x.digits, 1, 8) || x.digits.some((v) => v < 0 || v > 9) || (x.digits.length > 1 && x.digits[0] === 0) ? err('digits 需要 1–8 個 0–9 的數字，不能有前導 0', 'digits needs 1–8 digits in 0–9 without a leading 0') : null),
  formatInput: (i) => `digits = [${i.digits.join(', ')}]`,
  init: ({ digits }) => ({ d: [...digits], i: digits.length - 1, done: false }),
  isDone: (st) => st.done,
  scan: {
    tile: (st) => `d:${st.i}`,
    zones: () => [
      { id: 'carry', label: L('9 → 0，進位到左邊', '9 → 0, carry left'), tone: 'info' },
      { id: 'inc', label: L('+ 1，結束', '+ 1, done'), tone: 'good' },
    ],
    correct: (st) => [st.d[st.i] === 9 ? 'carry' : 'inc'],
    apply(st, z) {
      const d = [...st.d];
      if (z === 'inc') {
        d[st.i] += 1;
        return { ...st, d, done: true };
      }
      d[st.i] = 0;
      return st.i === 0 ? { ...st, d: [1, ...d], done: true } : { ...st, d, i: st.i - 1 };
    },
    explain: (st, z) => (z === 'inc' ? L(`${st.d[st.i]} + 1 = ${st.d[st.i] + 1}，不用進位，結束。`, `${st.d[st.i]} + 1 = ${st.d[st.i] + 1}, no carry: done.`) : L(`9 + 1 = 10：這一位寫 0，進位 1 給左邊${st.i === 0 ? '；左邊沒有位數了，在最前面補 1' : ''}。`, `9 + 1 = 10: write 0 and carry 1 left${st.i === 0 ? '; no digit is left, so prepend 1' : ''}.`)),
    whyZone: (st, z) => (z === 'inc' ? L('9 + 1 = 10，要寫 0 並進位。', '9 + 1 = 10: write 0 and carry.') : L(`${st.d[st.i]} + 1 = ${st.d[st.i] + 1} < 10，不用進位。`, `${st.d[st.i]} + 1 = ${st.d[st.i] + 1} < 10: no carry.`)),
    wrongTile: (st, from) => L(`從最右邊的個位數開始，往左進位：現在是第 ${st.i} 位，不是第 ${Number(from.split(':')[1])} 位。`, `Start at the rightmost digit and carry leftwards: the current digit is #${st.i}, not #${Number(from.split(':')[1])}.`),
    hints: (st) => [L('這一位是 9 嗎？是的話加 1 會變 10。', 'Is this digit 9? Then + 1 makes 10.'), L(`第 ${st.i} 位 = ${st.d[st.i]}`, `digit #${st.i} = ${st.d[st.i]}`)],
    instructions: L('從最右邊開始：把目前這一位拖到「9 → 0 進位」或「+ 1 結束」。', 'From the right: drag the current digit to "9 → 0, carry" or "+ 1, done".'),
    layers(st): Layer[] {
      const marks: Record<number, CellMark> = {};
      for (let k = st.i + 1; k < st.d.length; k++) marks[k] = 'done';
      if (!st.done) marks[st.i] = 'focus';
      return [{ kind: 'array', id: 'd', label: L('digits（灰 = 已經進位變成 0）', 'digits (grey = carried to 0)'), values: st.d, marks, dragPrefix: st.done ? undefined : 'd', dragMask: st.d.map((_, k) => k <= st.i) }];
    },
  },
  result: (st) => L(`[${st.d.join(', ')}]`, `[${st.d.join(', ')}]`),
  code: `def plusOne(self, digits: List[int]) -> List[int]:
    for i in range(len(digits) - 1, -1, -1):
        if digits[i] < 9:
            digits[i] += 1               # no carry: done
            return digits
        digits[i] = 0                    # 9 + 1 = 10: carry left
    return [1] + digits                  # every digit was 9`,
  lineOf: { inc: 4, carry: 6 },
  answer: (st) => st.d.join(''),
  verify: ({ digits }, ans) => ans === String(BigInt(digits.join('')) + 1n),
});

// ---------------------------------------------------------------- 50 Pow(x, n)

type PwI = { x: number; n: number };
type PwS = { x: number; n: number; bits: number[]; k: number; base: number; res: number };
const fmtN = (v: number) => (Number.isInteger(v) ? String(v) : String(+v.toPrecision(6)));
export const powXN = makeScan<PwI, PwS>({
  id: 'pow-x-n',
  number: 50,
  category: 'math-geometry',
  difficulty: 'Medium',
  title: L('Pow(x, n)', 'Pow(x, n)'),
  description: L('計算 x 的 n 次方（n 可以是負數）。', 'Compute x raised to the power n (n may be negative).'),
  insight: L('快速冪：把 |n| 寫成二進位，例如 10 = 1010₂，x¹⁰ = x⁸ · x²。從最低位開始，base 依序是 x、x²、x⁴、x⁸…（每次自己平方）；這一位是 1 就把 base 乘進答案。n 是負數最後取倒數。', 'Fast exponentiation: write |n| in binary, e.g. 10 = 1010₂, so x¹⁰ = x⁸ · x². From the lowest bit, base runs x, x², x⁴, x⁸, … (squaring each time); multiply base into the result whenever the bit is 1. For negative n take the reciprocal at the end.'),
  complexity: { time: 'O(log n)', space: 'O(1)', why: L('|n| 有 log n 個位元，每個位元一次平方、最多一次乘法。直接連乘 n 次是 O(n)。', '|n| has log n bits, each costing one squaring and at most one multiply. Multiplying n times directly is O(n).') },
  examples: [{ x: 2, n: 10 }, { x: 3, n: 5 }, { x: 2, n: -2 }],
  random: () => ({ x: randInt(2, 3), n: randInt(-6, 12) }),
  validate: (x) => (!isObj(x) || typeof x.x !== 'number' || !Number.isFinite(x.x) || Math.abs(x.x) > 9 || x.x === 0 || typeof x.n !== 'number' || !Number.isInteger(x.n) || Math.abs(x.n) > 31 ? err('x 需要 −9 到 9（不能是 0），n 需要 −31 到 31', 'x must be in −9..9 (not 0); n in −31..31') : null),
  formatInput: (i) => `x = ${i.x}, n = ${i.n}`,
  init: ({ x, n }) => ({ x, n, bits: n === 0 ? [] : [...Math.abs(n).toString(2)].reverse().map(Number), k: 0, base: x, res: 1 }),
  isDone: (st) => st.k >= st.bits.length,
  scan: {
    tile: (st) => `b:${st.bits.length - 1 - st.k}`,
    zones: (st) => [
      { id: 'take', label: L(`位元是 1：答案 × base（${fmtN(st.base)}）`, `Bit is 1: result × base (${fmtN(st.base)})`), tone: 'good' },
      { id: 'skip', label: L('位元是 0：跳過', 'Bit is 0: skip'), tone: 'info' },
    ],
    correct: (st) => [st.bits[st.k] ? 'take' : 'skip'],
    apply: (st, z) => ({ ...st, k: st.k + 1, res: z === 'take' ? st.res * st.base : st.res, base: st.base * st.base }),
    explain: (st, z) => {
      const p = 2 ** st.k;
      return z === 'take' ? L(`這一位代表 x^${p}，是 1：答案 ${fmtN(st.res)} × ${fmtN(st.base)} = ${fmtN(st.res * st.base)}。base 平方成 x^${2 * p}。`, `This bit stands for x^${p} and is 1: result ${fmtN(st.res)} × ${fmtN(st.base)} = ${fmtN(st.res * st.base)}. base squares to x^${2 * p}.`) : L(`這一位代表 x^${p}，是 0：不乘。base 平方成 x^${2 * p}。`, `This bit stands for x^${p} and is 0: skip it. base squares to x^${2 * p}.`);
    },
    whyZone: (st, z) => (z === 'take' ? L('這一位是 0，x 的這個次方不在答案裡。', 'This bit is 0; that power of x is not in the answer.') : L(`這一位是 1：答案需要乘上 x^${2 ** st.k}。`, `This bit is 1: the answer needs x^${2 ** st.k}.`)),
    wrongTile: () => L('從最右邊的最低位往左處理。', 'Process bits from the lowest (rightmost) leftwards.'),
    hints: (st) => [L('看目前的位元是 0 還是 1。', 'Is the current bit 0 or 1?'), L(`|n| = ${Math.abs(st.n)} = ${Math.abs(st.n).toString(2)}₂`, `|n| = ${Math.abs(st.n)} = ${Math.abs(st.n).toString(2)}₂`)],
    instructions: L('|n| 的二進位從右邊（最低位）開始：位元是 1 就拖到「答案 × base」，是 0 就拖到「跳過」。base 每一步會自動平方。', 'Walk the binary digits of |n| from the right: drag a 1 to "result × base" and a 0 to "skip". base squares itself each step.'),
    layers(st): Layer[] {
      const done = st.k >= st.bits.length;
      const shown = [...st.bits].reverse();
      const marks: Record<number, CellMark> = {};
      for (let k = 0; k < st.k; k++) marks[shown.length - 1 - k] = 'done';
      if (!done) marks[shown.length - 1 - st.k] = 'focus';
      return [
        { kind: 'array', id: 'b', label: L(`|n| = ${Math.abs(st.n)} 的二進位（最右邊 = 最低位）`, `binary of |n| = ${Math.abs(st.n)} (rightmost = lowest bit)`), values: shown.length ? shown : [0], marks, dragPrefix: done ? undefined : 'b', dragMask: shown.map((_, k) => k <= shown.length - 1 - st.k) },
        { kind: 'vars', id: 'v', vars: [{ name: 'base', value: done ? '—' : `x^${2 ** st.k} = ${fmtN(st.base)}` }, { name: 'res', value: fmtN(st.res), highlight: true }, ...(st.n < 0 ? [{ name: 'n < 0', value: done ? `1 / ${fmtN(st.res)}` : '1 / res' }] : [])] },
      ];
    },
  },
  result: (st) => L(`${st.x}^${st.n} = ${fmtN(st.n < 0 ? 1 / st.res : st.res)}`, `${st.x}^${st.n} = ${fmtN(st.n < 0 ? 1 / st.res : st.res)}`),
  code: `def myPow(self, x: float, n: int) -> float:
    res, base, m = 1.0, x, abs(n)
    while m:
        if m & 1:
            res *= base                  # this bit is 1
        base *= base                     # x, x^2, x^4, x^8, ...
        m >>= 1
    return res if n >= 0 else 1 / res`,
  lineOf: { init: 2, take: 5, skip: 6 },
  answer: (st) => (st.n < 0 ? 1 / st.res : st.res),
  verify: ({ x, n }, ans) => Math.abs((ans as number) - x ** n) <= 1e-9 * Math.max(1, Math.abs(x ** n)),
});

// ---------------------------------------------------------------- 43 Multiply Strings

type MuI = { num1: string; num2: string };
type MuS = { a: string; b: string; i: number; j: number; res: number[] };
const prodOf = (st: MuS) => Number(st.a[st.i]) * Number(st.b[st.j]);
const muStr = (res: number[]) => res.join('').replace(/^0+(?=\d)/, '');
export const multiplyStrings: Problem<MuI, MuS> = {
  id: 'multiply-strings',
  number: 43,
  category: 'math-geometry',
  difficulty: 'Medium',
  title: L('字串相乘', 'Multiply Strings'),
  description: L('兩個用字串表示的非負整數，不轉成整數，算出它們的乘積（也用字串表示）。', 'Multiply two non-negative integers given as strings, without converting them to integers; return the product as a string.'),
  insight: L('跟手算直式乘法一樣，但一次處理一對位數：num1[i] × num2[j] 的乘積，個位數一定落在結果的第 i + j + 1 格（從左數）。把乘積加進那一格，滿 10 就把十位數進位到左邊的 i + j 格。長度 m 和 n 的乘積最多 m + n 位。', 'Like long multiplication, one digit pair at a time: the product num1[i] × num2[j] always lands in result cell i + j + 1 (from the left). Add it there and carry the tens into cell i + j. A product of m- and n-digit numbers has at most m + n digits.'),
  complexity: { time: 'O(m · n)', space: 'O(m + n)', why: L('每一對位數乘一次；結果陣列 m + n 格。先把每一列部分積寫成字串再相加也是 O(m · n)，但要處理更多字串。', 'Each digit pair once; the result array has m + n cells. Writing out each partial product and adding strings is also O(m · n) but juggles more strings.') },
  examples: [{ num1: '12', num2: '34' }, { num1: '2', num2: '3' }, { num1: '123', num2: '45' }],
  random: () => ({ num1: String(randInt(10, 99)), num2: String(randInt(2, 99)) }),
  validate: (x) => (!isObj(x) || typeof x.num1 !== 'string' || typeof x.num2 !== 'string' || !/^(0|[1-9]\d{0,2})$/.test(x.num1) || !/^(0|[1-9]\d{0,2})$/.test(x.num2) ? err('num1、num2 需要 1–3 位數、沒有前導 0', 'num1 and num2 need 1–3 digits without leading zeros') : null),
  formatInput: (i) => `num1 = "${i.num1}", num2 = "${i.num2}"`,
  init: ({ num1, num2 }) => ({ a: num1, b: num2, i: num1.length - 1, j: num2.length - 1, res: Array(num1.length + num2.length).fill(0) }),
  isDone: (st) => st.i < 0,
  options: () => [{ id: 'put', label: L('乘積加到 res[i + j + 1]', 'Add the product to res[i + j + 1]') }],
  correct: () => ['put'],
  apply(st) {
    const res = [...st.res];
    const p = st.i + st.j + 1;
    res[p] += prodOf(st);
    res[p - 1] += Math.floor(res[p] / 10);
    res[p] %= 10;
    return st.j > 0 ? { ...st, res, j: st.j - 1 } : { ...st, res, i: st.i - 1, j: st.b.length - 1 };
  },
  explain(st) {
    const p = st.i + st.j + 1;
    const sum = st.res[p] + prodOf(st);
    return L(`${st.a[st.i]} × ${st.b[st.j]} = ${prodOf(st)}，加到 res[${st.i} + ${st.j} + 1] = res[${p}]：${st.res[p]} + ${prodOf(st)} = ${sum}${sum >= 10 ? `，寫 ${sum % 10}、進位 ${Math.floor(sum / 10)} 到 res[${p - 1}]` : ''}。`, `${st.a[st.i]} × ${st.b[st.j]} = ${prodOf(st)} goes to res[${st.i} + ${st.j} + 1] = res[${p}]: ${st.res[p]} + ${prodOf(st)} = ${sum}${sum >= 10 ? `; write ${sum % 10}, carry ${Math.floor(sum / 10)} into res[${p - 1}]` : ''}.`);
  },
  whyWrong: (st) => L(`num1[${st.i}] × num2[${st.j}] 的個位數落在 res[i + j + 1] = res[${st.i + st.j + 1}]。`, `num1[${st.i}] × num2[${st.j}] lands in res[i + j + 1] = res[${st.i + st.j + 1}].`),
  hints: (st) => [L('乘積的位置只看兩個位數在各自字串裡的索引 i、j。', 'The position depends only on the two indices i and j.'), L(`i = ${st.i}，j = ${st.j} → res[${st.i + st.j + 1}]`, `i = ${st.i}, j = ${st.j} → res[${st.i + st.j + 1}]`)],
  scene(st): Layer[] {
    const done = st.i < 0;
    return [
      { kind: 'array', id: 'a', label: L('num1', 'num1'), values: [...st.a], marks: done ? {} : { [st.i]: 'focus' } },
      { kind: 'array', id: 'b', label: L('num2', 'num2'), values: [...st.b], marks: done ? {} : { [st.j]: 'focus' } },
      ...(done ? [] : [{ kind: 'array' as const, id: 'p', label: L('這一對的乘積（拖到結果的對應位置）', 'this pair’s product (drag it to its cell in the result)'), values: [`${st.a[st.i]}×${st.b[st.j]}=${prodOf(st)}`], dragPrefix: 'p' }]),
      { kind: 'array', id: 'r', label: L(`res（${st.a.length} + ${st.b.length} = ${st.res.length} 格）`, `res (${st.a.length} + ${st.b.length} = ${st.res.length} cells)`), values: st.res, dropPrefix: done ? undefined : 'r' },
    ];
  },
  drag: {
    instructions: L('從兩個數字的最右邊開始，一對一對相乘：把乘積拖到結果 res 的第 i + j + 1 格（會自動處理進位）。', 'From the right ends, multiply digit pairs: drag each product to cell i + j + 1 of res (carries are handled for you).'),
    moves: (st): DragMove[] => [{ action: 'put', from: 'p:0', to: `r:${st.i + st.j + 1}` }],
    whyWrong(st, _from, to) {
      const k = Number(to.split(':')[1]);
      return L(`不是 res[${k}]。num1[${st.i}] 是從右數第 ${st.a.length - st.i} 位、num2[${st.j}] 是第 ${st.b.length - st.j} 位，乘積的個位數落在 res[${st.i} + ${st.j} + 1] = res[${st.i + st.j + 1}]。`, `Not res[${k}]. num1[${st.i}] is digit ${st.a.length - st.i} from the right and num2[${st.j}] is digit ${st.b.length - st.j}, so the product lands in res[${st.i} + ${st.j} + 1] = res[${st.i + st.j + 1}].`);
    },
  },
  result: (st) => L(`"${muStr(st.res)}"`, `"${muStr(st.res)}"`),
  code: `def multiply(self, num1: str, num2: str) -> str:
    res = [0] * (len(num1) + len(num2))
    for i in range(len(num1) - 1, -1, -1):
        for j in range(len(num2) - 1, -1, -1):
            p = i + j + 1                          # where this pair lands
            res[p] += int(num1[i]) * int(num2[j])
            res[p - 1] += res[p] // 10             # carry left
            res[p] %= 10
    s = "".join(map(str, res)).lstrip("0")
    return s or "0"`,
  lineOf: { init: 2, put: 6 },
  answer: (st) => muStr(st.res),
  verify: ({ num1, num2 }, ans) => ans === String(BigInt(num1) * BigInt(num2)),
};

// ---------------------------------------------------------------- 2013 Detect Squares

type DsI = { points: [number, number][]; query: [number, number] };
type DsS = { pts: [number, number, number][]; q: [number, number]; k: number; total: number; hits: number[] };
const cntAt = (st: DsS, x: number, y: number) => st.pts.find((p) => p[0] === x && p[1] === y)?.[2] ?? 0;
const isDiag = (st: DsS, k = st.k) => {
  const [x, y] = st.pts[k];
  return Math.abs(x - st.q[0]) === Math.abs(y - st.q[1]) && x !== st.q[0];
};
export const detectSquares = makeScan<DsI, DsS>({
  id: 'detect-squares',
  number: 2013,
  category: 'math-geometry',
  difficulty: 'Medium',
  title: L('檢測正方形', 'Detect Squares'),
  description: L('資料結構存了一些點（可以重複）。給一個查詢點 q，有幾種方法挑三個存著的點，和 q 組成一個邊和座標軸平行、面積大於 0 的正方形？', 'A structure stores points (duplicates allowed). For a query point q, how many ways can three stored points form, with q, an axis-aligned square of positive area?'),
  insight: L('正方形由「對角線」決定：如果點 p 和 q 的 x 差和 y 差一樣大（而且不是 0），p 就可以當 q 的對角。另外兩個角一定在 (p.x, q.y) 和 (q.x, p.y)。所以只要掃過每個存著的點，是對角的話，把三個角各自的數量相乘加起來。', 'A square is fixed by its diagonal: if p differs from q by the same nonzero amount in x and y, p can be q’s opposite corner. The other two corners must then be (p.x, q.y) and (q.x, p.y). So scan every stored point and, for each diagonal, add the product of the three corners’ counts.'),
  complexity: { time: 'O(n)', space: 'O(n)', why: L('add 是 O(1)；count 掃一次所有不同的點，另外兩角用雜湊表 O(1) 查數量。暴力試每三個點是 O(n³)。', 'add is O(1); count scans the distinct points once, looking up the two other corners in O(1). Trying every triple of points is O(n³).') },
  examples: [{ points: [[3, 10], [11, 2], [3, 2], [11, 2]], query: [11, 10] }, { points: [[3, 10], [11, 2], [3, 2]], query: [14, 8] }, { points: [[1, 1], [1, 3], [3, 1], [3, 3], [5, 3], [5, 1]], query: [3, 3] }],
  random: () => {
    const q: [number, number] = [randInt(2, 5), randInt(2, 5)];
    const s = randInt(1, 2);
    const pts: [number, number][] = [[q[0] + s, q[1] + s], [q[0] + s, q[1]], [q[0], q[1] + s], [randInt(0, 7), randInt(0, 7)]];
    if (Math.random() < 0.5) pts.push([q[0] + s, q[1]]);
    return { points: pts, query: q };
  },
  validate(x) {
    const ok = (p: unknown) => isIntArray(p, 2, 2) && p.every((v) => v >= 0 && v <= 20);
    if (!isObj(x) || !Array.isArray(x.points) || x.points.length < 1 || x.points.length > 8 || !x.points.every(ok) || !ok(x.query)) return err('points 需要 1–8 個 [x, y]，query 是 [x, y]，座標 0–20', 'points needs 1–8 [x, y] and query is [x, y], coordinates 0–20');
    return null;
  },
  formatInput: (i) => `points = ${JSON.stringify(i.points)}, query = ${JSON.stringify(i.query)}`,
  init({ points, query }) {
    const pts: [number, number, number][] = [];
    for (const [x, y] of points) {
      const e = pts.find((p) => p[0] === x && p[1] === y);
      if (e) e[2]++;
      else pts.push([x, y, 1]);
    }
    return { pts, q: query, k: 0, total: 0, hits: [] };
  },
  isDone: (st) => st.k >= st.pts.length,
  scan: {
    tile: (st) => `p:${st.k}`,
    zones: () => [
      { id: 'diag', label: L('◆ 可以當 q 的對角', '◆ Can be q’s opposite corner'), tone: 'good' },
      { id: 'skip', label: L('✗ 不能當對角', '✗ Not a diagonal corner'), tone: 'trash' },
    ],
    correct: (st) => [isDiag(st) ? 'diag' : 'skip'],
    apply(st, z) {
      if (z === 'skip') return { ...st, k: st.k + 1 };
      const [x, y, c] = st.pts[st.k];
      const add = c * cntAt(st, x, st.q[1]) * cntAt(st, st.q[0], y);
      return { ...st, k: st.k + 1, total: st.total + add, hits: [...st.hits, st.k] };
    },
    explain(st, z) {
      const [x, y, c] = st.pts[st.k];
      const [qx, qy] = st.q;
      if (z === 'skip') return x === qx && y === qy ? L('這就是 q 自己，面積是 0。', 'This is q itself: zero area.') : L(`(${x}, ${y})：x 差 ${Math.abs(x - qx)}、y 差 ${Math.abs(y - qy)}，${x === qx || y === qy ? '在同一條線上' : '不一樣大'}，不能當對角。`, `(${x}, ${y}): x differs by ${Math.abs(x - qx)}, y by ${Math.abs(y - qy)}; ${x === qx || y === qy ? 'it is on the same line' : 'they differ'}, so not a diagonal.`);
      const a = cntAt(st, x, qy);
      const b = cntAt(st, qx, y);
      return L(`(${x}, ${y}) 和 q 的 x、y 都差 ${Math.abs(x - qx)}：另外兩角 (${x}, ${qy}) 有 ${a} 個、(${qx}, ${y}) 有 ${b} 個，加上 ${c} × ${a} × ${b} = ${c * a * b}。`, `(${x}, ${y}) differs from q by ${Math.abs(x - qx)} in both x and y: the corners (${x}, ${qy}) ×${a} and (${qx}, ${y}) ×${b} add ${c} × ${a} × ${b} = ${c * a * b}.`);
    },
    whyZone(st, z) {
      const [x, y] = st.pts[st.k];
      const [qx, qy] = st.q;
      if (z === 'diag') return x === qx || y === qy ? L(`(${x}, ${y}) 和 q 在同一條${x === qx ? '直' : '橫'}線上，當對角的話面積是 0。`, `(${x}, ${y}) shares a ${x === qx ? 'column' : 'row'} with q; as a diagonal the area would be 0.`) : L(`x 差 ${Math.abs(x - qx)}、y 差 ${Math.abs(y - qy)}，不一樣大，圍不成正方形。`, `x differs by ${Math.abs(x - qx)} and y by ${Math.abs(y - qy)}; unequal, so no square.`);
      return L(`x 差和 y 差都是 ${Math.abs(x - qx)}，它可以當 q 的對角。`, `x and y both differ by ${Math.abs(x - qx)}; it can be q’s opposite corner.`);
    },
    wrongTile: (st, from) => L(`照順序一個一個點看：現在是第 ${st.k} 個，不是第 ${Number(from.split(':')[1])} 個。`, `One point at a time: the current point is #${st.k}, not #${Number(from.split(':')[1])}.`),
    hints: (st) => [L('對角線條件：|x − qx| = |y − qy| ≠ 0。', 'Diagonal test: |x − qx| = |y − qy| ≠ 0.'), L(`(${st.pts[st.k][0]}, ${st.pts[st.k][1]}) vs q (${st.q[0]}, ${st.q[1]})`, `(${st.pts[st.k][0]}, ${st.pts[st.k][1]}) vs q (${st.q[0]}, ${st.q[1]})`)],
    instructions: L('一個一個存著的點看：x 差和 y 差一樣大（不是 0）就拖到 ◆，答案會自動加上三個角數量的乘積；否則拖到 ✗。', 'Point by point: if it differs from q equally (and nonzero) in x and y, drag it to ◆ and the product of the three corners’ counts is added; otherwise drag it to ✗.'),
    layers(st): Layer[] {
      const done = st.k >= st.pts.length;
      const marks: Record<number, CellMark> = {};
      for (let k = 0; k < st.k; k++) marks[k] = st.hits.includes(k) ? 'good' : 'gone';
      if (!done) marks[st.k] = 'focus';
      const all: [number, number][] = [...st.pts.map(([x, y]) => [x, y] as [number, number]), st.q];
      const maxX = Math.max(1, ...all.map((p) => p[0]));
      const maxY = Math.max(1, ...all.map((p) => p[1]));
      const qi = st.pts.length;
      const gm: Record<number, CellMark> = { [qi]: 'focus' };
      st.hits.forEach((k) => (gm[k] = 'good'));
      if (!done) gm[st.k] = 'done';
      return [
        {
          kind: 'graph',
          id: 'g',
          label: L('平面（黃 = 查詢點 q，綠 = 當過對角的點）', 'plane (yellow = query q, green = diagonal corners used)'),
          nodes: [...st.pts.map(([, , c], k) => ({ id: k, value: c > 1 ? `×${c}` : '•' })), { id: qi, value: 'q' }],
          edges: [],
          pos: Object.fromEntries(all.map(([x, y], k) => [k, { x: x / maxX, y: 1 - y / maxY }])),
          notes: Object.fromEntries(all.map(([x, y], k) => [k, `${x},${y}`])),
          marks: gm,
        },
        { kind: 'array', id: 'p', label: L('存著的點（不同的點；重複幾次看上面平面的 ×n）', 'stored points (distinct; see ×n on the plane for repeats)'), values: st.pts.map(([x, y]) => `${x},${y}`), marks, dragPrefix: done ? undefined : 'p', dragMask: st.pts.map((_, k) => k >= st.k) },
        { kind: 'vars', id: 'v', vars: [{ name: 'q', value: `(${st.q[0]}, ${st.q[1]})` }, { name: 'count', value: st.total, highlight: true }] },
      ];
    },
  },
  result: (st) => L(`共 ${st.total} 個正方形`, `${st.total} squares`),
  code: `class DetectSquares:
    def __init__(self):
        self.cnt = defaultdict(int)

    def add(self, point: List[int]) -> None:
        self.cnt[tuple(point)] += 1

    def count(self, point: List[int]) -> int:
        qx, qy = point
        res = 0
        for (x, y), c in list(self.cnt.items()):
            if abs(qx - x) != abs(qy - y) or x == qx:
                continue                         # not a diagonal corner
            res += c * self.cnt[(x, qy)] * self.cnt[(qx, y)]
        return res`,
  lineOf: { init: 10, skip: 13, diag: 14 },
  answer: (st) => st.total,
  verify({ points, query: [qx, qy] }, ans) {
    let n = 0;
    for (const a of points) {
      if (a[0] !== qx || a[1] === qy) continue;
      const side = a[1] - qy;
      for (const b of points) {
        if (b[1] !== qy || Math.abs(b[0] - qx) !== Math.abs(side)) continue;
        for (const c of points) if (c[0] === b[0] && c[1] === a[1]) n++;
      }
    }
    return ans === n;
  },
});
