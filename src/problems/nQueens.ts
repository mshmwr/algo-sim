import { randInt } from '../core/engine';
import { L, type CellMark, type Layer } from '../core/types';
import { makeBacktrack } from './backtrack';
import { err, isObj } from './helpers';

type I = { n: number };
type C = { n: number };
/** Path keys are the queen's column in each row (row = position in the path). */
const attacker = (p: number[], col: number): number | null => {
  const r = p.length;
  for (let i = 0; i < r; i++) if (p[i] === col || Math.abs(p[i] - col) === r - i) return i;
  return null;
};
const board = (c: C, p: number[]) => Array.from({ length: c.n }, (_, r) => Array.from({ length: c.n }, (_, x) => (p[r] === x ? 'Q' : '.')).join(''));

export const nQueens = makeBacktrack<I, C>({
  id: 'n-queens',
  number: 51,
  category: 'backtracking',
  difficulty: 'Hard',
  title: L('N 皇后', 'N-Queens'),
  description: L('在 n×n 棋盤上放 n 個皇后，任兩個不能在同一列、同一行或同一條斜線上。列出所有放法。', 'Place n queens on an n×n board so that no two share a row, column or diagonal. List every arrangement.'),
  insight: L('一列一列放：第 r 層決定第 r 列的皇后放在哪一行。只試「沒有被上面皇后攻擊到」的格子（同行、兩條斜線都要檢查）；放滿 n 列就是一組解。放不下去就退回上一列換位置。', 'Place row by row: level r chooses the column of row r\'s queen. Only try squares not attacked by the queens above (same column and both diagonals); n rows filled is a solution. If nothing fits, back up and move the previous queen.'),
  complexity: { time: 'O(n!)', space: 'O(n)', why: L('第一列 n 種、第二列最多 n−1 種⋯，大約 n!；用三個 set 記錄被佔的行和斜線，檢查是 O(1)。', 'n choices for the first row, at most n−1 for the next, …, roughly n!; three sets for occupied columns and diagonals make each check O(1).') },
  examples: [{ n: 4 }, { n: 1 }, { n: 5 }],
  random: () => ({ n: randInt(4, 4) }),
  validate: (x) => (!isObj(x) || typeof x.n !== 'number' || !Number.isInteger(x.n) || x.n < 1 || x.n > 5 ? err('需要 {"n": 1–5}', 'Expected {"n": 1–5}') : null),
  formatInput: (i) => `n = ${i.n}`,
  toCtx: ({ n }) => ({ n }),
  spec: {
    poolLabel: L('這一列的皇后要放第幾行（淡 = 會被攻擊）', "column for this row's queen (faint = attacked)"),
    pool: (c, p) => (p.length < c.n ? Array.from({ length: c.n }, (_, x) => ({ key: x, label: `c${x}` })) : []),
    candidates: (c, p) => (p.length < c.n ? Array.from({ length: c.n }, (_, x) => x).filter((x) => attacker(p, x) === null) : []),
    isSolution: (c, p) => p.length === c.n,
    stopAtSolution: true,
    whyInvalid(_c, p, x) {
      const i = attacker(p, x)!;
      return p[i] === x ? L(`第 ${i} 列的皇后也在第 ${x} 行，同一行會互相攻擊。`, `Row ${i}'s queen is also in column ${x}: same column.`) : L(`第 ${i} 列第 ${p[i]} 行的皇后在同一條斜線上。`, `The queen at row ${i}, column ${p[i]} is on the same diagonal.`);
    },
    pathLabel: (_c, x, r) => `r${r}:c${x}`,
    resLabel: (c, p) => board(c, p).join('/'),
    explainChoose: (_c, p, x) => L(`第 ${p.length} 列的皇后放在第 ${x} 行（沒有被上面的皇后攻擊）。`, `Row ${p.length}'s queen goes in column ${x} (not attacked from above).`),
    explainRecord: (c, _p) => L(`${c.n} 個皇后都放好了，記下這個放法。`, `All ${c.n} queens are placed: record this arrangement.`),
    extraLayers(c, p): Layer[] {
      const r = p.length;
      return Array.from({ length: c.n }, (_, row) => {
        const marks: Record<number, CellMark> = {};
        for (let x = 0; x < c.n; x++) {
          if (p[row] === x) marks[x] = 'good';
          else if (row === r && attacker(p, x) !== null) marks[x] = 'bad';
          else if (row === r) marks[x] = 'focus';
        }
        return { kind: 'array', id: `b${row}`, label: L(row === 0 ? '棋盤（綠 = 皇后，紅 = 被攻擊，黃 = 這一列可以放）' : '', row === 0 ? 'board (green = queen, red = attacked, yellow = open in this row)' : ''), values: Array.from({ length: c.n }, (_, x) => (p[row] === x ? '♛' : '')), marks, compact: true };
      });
    },
  },
  resultLabel: (n, items) => L(`共 ${n} 種放法：${items.join('  ')}`, `${n} arrangements: ${items.join('  ')}`),
  code: `def solveNQueens(self, n: int) -> List[List[str]]:
    cols, diag1, diag2 = set(), set(), set()
    res, board = [], [["."] * n for _ in range(n)]
    def dfs(r):
        if r == n:
            res.append(["".join(row) for row in board])
            return
        for c in range(n):
            if c in cols or (r - c) in diag1 or (r + c) in diag2:
                continue                          # attacked
            cols.add(c); diag1.add(r - c); diag2.add(r + c); board[r][c] = "Q"
            dfs(r + 1)
            cols.remove(c); diag1.remove(r - c); diag2.remove(r + c); board[r][c] = "."
    dfs(0)
    return res`,
  lineOf: { init: 2, record: 6, choose: 11, back: 13, finish: 15 },
  verify({ n }, ans) {
    const out: string[] = [];
    const go = (p: number[]) => {
      if (p.length === n) return void out.push(board({ n }, p).join('/'));
      for (let x = 0; x < n; x++) if (attacker(p, x) === null) go([...p, x]);
    };
    go([]);
    return JSON.stringify(ans) === JSON.stringify(out.sort());
  },
});
