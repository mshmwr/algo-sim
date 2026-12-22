import { L, type CellMark, type DragMove, type L10n, type Layer, type Problem } from '../core/types';

/**
 * BFS flood fill on a grid as a drag & drop machine.
 * A pass is either 'scan' (row-major search for start cells, one component per start)
 * or 'sources' (multi-source BFS: every source starts in the queue at distance 0).
 * Moves: drag a start cell to ▶, drag a valid neighbour of the queue front to the queue,
 * or drag the exhausted front to 🗑️.
 */
export type Cell = [number, number];
export interface FloodPass<C> {
  mode: 'scan' | 'sources';
  label: L10n;
  sources?(ctx: C): Cell[];
}
export interface FloodSpec<C> {
  rows(ctx: C): string[][];
  passes: FloodPass<C>[];
  /** Scan mode: can this (unseen) cell start a new component? */
  isStart?(ctx: C, r: number, c: number): boolean;
  whyNotStart?(ctx: C, r: number, c: number): L10n;
  /** Can BFS step from the front (fr, fc) into the neighbour (r, c)? */
  canEnter(ctx: C, pass: number, fr: number, fc: number, r: number, c: number): boolean;
  whyNotEnter(ctx: C, pass: number, fr: number, fc: number, r: number, c: number): L10n;
  /** Text shown in a cell (defaults to the grid letter). */
  cellText?(st: FloodState<C>, r: number, c: number): string;
  gridLabel: L10n;
  explainStart(st: FloodState<C>, r: number, c: number): L10n;
  explainEnter(st: FloodState<C>, r: number, c: number): L10n;
  extraLayers?(st: FloodState<C>): Layer[];
}
export type FloodState<C> = {
  ctx: C;
  pass: number;
  /** seen[pass][r][c] = -1 unseen, else component index (scan) or distance (sources). */
  seen: number[][][];
  queue: Cell[];
  /** Scan mode: next row-major index to look at. */
  scan: number;
  sizes: number[];
  done: boolean;
};

const DIRS: Cell[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function floodInit<C>(spec: FloodSpec<C>, ctx: C): FloodState<C> {
  const g = spec.rows(ctx);
  const st: FloodState<C> = { ctx, pass: 0, seen: spec.passes.map(() => g.map((row) => row.map(() => -1))), queue: [], scan: 0, sizes: [], done: false };
  return settle(spec, startPass(spec, st));
}
function startPass<C>(spec: FloodSpec<C>, st: FloodState<C>): FloodState<C> {
  const p = spec.passes[st.pass];
  if (p.mode === 'scan') return { ...st, queue: [], scan: 0 };
  const seen = st.seen.map((g) => g.map((row) => [...row]));
  const queue: Cell[] = [];
  for (const [r, c] of p.sources!(st.ctx)) {
    if (seen[st.pass][r][c] !== -1) continue;
    seen[st.pass][r][c] = 0;
    queue.push([r, c]);
  }
  return { ...st, seen, queue };
}
/** After a move: skip non-start cells, and move on to the next pass (or finish) when this one is exhausted. */
function settle<C>(spec: FloodSpec<C>, st: FloodState<C>): FloodState<C> {
  for (;;) {
    if (st.queue.length) return st;
    const p = spec.passes[st.pass];
    if (p.mode === 'scan') {
      const g = spec.rows(st.ctx);
      const C = g[0].length;
      let s = st.scan;
      while (s < g.length * C && (st.seen[st.pass][Math.floor(s / C)][s % C] !== -1 || !spec.isStart!(st.ctx, Math.floor(s / C), s % C))) s++;
      if (s < g.length * C) return { ...st, scan: s };
    }
    if (st.pass + 1 >= spec.passes.length) return { ...st, done: true };
    st = startPass(spec, { ...st, pass: st.pass + 1 });
  }
}
export function enterable<C>(spec: FloodSpec<C>, st: FloodState<C>): Cell[] {
  if (!st.queue.length) return [];
  const g = spec.rows(st.ctx);
  const [fr, fc] = st.queue[0];
  return DIRS.map(([dr, dc]) => [fr + dr, fc + dc] as Cell).filter(
    ([r, c]) => r >= 0 && c >= 0 && r < g.length && c < g[0].length && st.seen[st.pass][r][c] === -1 && spec.canEnter(st.ctx, st.pass, fr, fc, r, c),
  );
}
const at = (a: string): Cell => a.split('@')[1].split(',').map(Number) as Cell;
const scanCell = <C,>(spec: FloodSpec<C>, st: FloodState<C>): Cell => {
  const C = spec.rows(st.ctx)[0].length;
  return [Math.floor(st.scan / C), st.scan % C];
};

export function floodCorrect<C>(spec: FloodSpec<C>, st: FloodState<C>): string[] {
  if (!st.queue.length) return ['start'];
  const e = enterable(spec, st);
  return e.length ? e.map(([r, c]) => `enter@${r},${c}`) : ['pop'];
}

export function floodApply<C>(spec: FloodSpec<C>, st: FloodState<C>, a: string): FloodState<C> {
  const seen = st.seen.map((g) => g.map((row) => [...row]));
  if (a === 'start') {
    const [r, c] = scanCell(spec, st);
    seen[st.pass][r][c] = st.sizes.length;
    return { ...st, seen, queue: [[r, c]], sizes: [...st.sizes, 1] };
  }
  if (a === 'pop') return settle(spec, { ...st, queue: st.queue.slice(1) });
  const [r, c] = at(a);
  const [fr, fc] = st.queue[0];
  const scan = spec.passes[st.pass].mode === 'scan';
  seen[st.pass][r][c] = scan ? seen[st.pass][fr][fc] : seen[st.pass][fr][fc] + 1;
  const sizes = scan ? st.sizes.map((s, i) => (i === st.sizes.length - 1 ? s + 1 : s)) : st.sizes;
  return { ...st, seen, queue: [...st.queue, [r, c]], sizes };
}

/** Build a Problem from the shared flood machine plus problem metadata. */
export function makeFlood<I, C>(
  meta: Omit<Problem<I, FloodState<C>>, 'init' | 'isDone' | 'options' | 'correct' | 'apply' | 'explain' | 'whyWrong' | 'hints' | 'scene' | 'drag'> & { toCtx: (i: I) => C; spec: FloodSpec<C> },
): Problem<I, FloodState<C>> {
  const { spec } = meta;
  const scanMode = (st: FloodState<C>) => spec.passes[st.pass].mode === 'scan';
  const p: Problem<I, FloodState<C>> = {
    ...meta,
    init: (i) => floodInit(spec, meta.toCtx(i)),
    isDone: (st) => st.done,
    options: () => [
      { id: 'start', label: L('從這一格開始新的一塊', 'Start a new region here') },
      { id: 'enter', label: L('相鄰格子加入佇列', 'Enqueue a neighbour') },
      { id: 'pop', label: L('佇列前端處理完，移出', 'Front is done: dequeue it') },
    ],
    correct: (st) => floodCorrect(spec, st),
    apply: (st, a) => floodApply(spec, st, a),
    explain(st, a) {
      if (a === 'start') return spec.explainStart(st, ...scanCell(spec, st));
      if (a === 'pop') {
        const [r, c] = st.queue[0];
        return L(`(${r}, ${c}) 的鄰居都處理過了，移出佇列。${st.queue.length === 1 ? '佇列空了。' : ''}`, `(${r}, ${c}) has no neighbours left to add: dequeue it.${st.queue.length === 1 ? ' The queue is empty.' : ''}`);
      }
      return spec.explainEnter(st, ...at(a));
    },
    whyWrong(st, a) {
      const want = floodCorrect(spec, st)[0];
      if (want === 'start') return L('佇列是空的，先找下一個起點。', 'The queue is empty: find the next start first.');
      if (want === 'pop') return L('佇列前端已經沒有可以加入的鄰居，把它移出。', 'The front has no neighbours left to add: dequeue it.');
      return a === 'pop' ? L('佇列前端還有可以加入的鄰居。', 'The front still has neighbours to add.') : a === 'enter' ? L('要加入哪一格？把那一格拖到 ⬇。', 'Which cell? Drag it to ⬇.') : L('佇列還沒清空。', 'The queue is not empty yet.');
    },
    hints(st) {
      if (!st.queue.length) return [L('照列、行的順序找下一個起點。', 'Find the next start in row-major order.'), L(`下一個起點在 (${scanCell(spec, st).join(', ')})`, `The next start is at (${scanCell(spec, st).join(', ')})`)];
      const [fr, fc] = st.queue[0];
      return [L(`看佇列前端 (${fr}, ${fc}) 的上下左右：哪些還沒看過、而且可以走進去？`, `Look around the front (${fr}, ${fc}): which neighbours are unseen and enterable?`), L(`可以加入的鄰居有 ${enterable(spec, st).length} 個。`, `${enterable(spec, st).length} neighbour(s) can be added.`)];
    },
    scene(st): Layer[] {
      const g = spec.rows(st.ctx);
      const inQ = new Map(st.queue.map(([r, c], i) => [`${r},${c}`, i]));
      const rows: Layer[] = g.map((row, r) => {
        const marks: Record<number, CellMark> = {};
        row.forEach((_, c) => {
          const q = inQ.get(`${r},${c}`);
          if (q === 0) marks[c] = 'focus';
          else if (q !== undefined) marks[c] = 'good';
          else if (!st.done && st.seen[st.pass][r][c] !== -1) marks[c] = 'done';
        });
        return { kind: 'array', id: `row${r}`, label: r === 0 ? spec.gridLabel : L('', ''), values: row.map((_, c) => (spec.cellText ? spec.cellText(st, r, c) : g[r][c])), marks, compact: true, dragPrefix: st.done ? undefined : `r${r}` };
      });
      return [
        ...rows,
        ...(spec.extraLayers?.(st) ?? []),
        { kind: 'array', id: 'queue', label: L(`佇列（${spec.passes[st.pass].label.zh}；最前面 = 正在處理）`, `queue (${spec.passes[st.pass].label.en}; front = being processed)`), values: st.queue.length ? st.queue.map(([r, c]) => `${r},${c}`) : ['·'], dragPrefix: st.queue.length && !st.done ? 'q' : undefined, dragMask: st.queue.map((_, i) => i === 0) },
        {
          kind: 'zones',
          id: 'zones',
          zones: [
            ...(spec.passes.some((x) => x.mode === 'scan') ? [{ id: 'start', label: L('▶ 新的一塊從這裡開始', '▶ Start a new region'), tone: 'info' as const }] : []),
            { id: 'queue', label: L('⬇ 加入佇列', '⬇ Enqueue'), tone: 'info' },
            { id: 'trash', label: L('🗑️ 移出佇列', '🗑️ Dequeue'), tone: 'trash' },
          ],
        },
      ];
    },
    drag: {
      instructions: L(
        '佇列空的時候，把下一個起點格子拖到 ▶。之後把佇列前端上下左右「還沒看過、可以走進去」的格子一個一個拖到 ⬇（順序不限）；都加完了就把佇列前端拖進 🗑️。',
        'When the queue is empty, drag the next start cell to ▶. Then drag every unseen, enterable neighbour of the queue front to ⬇ (any order); when none remain, drag the front into 🗑️.',
      ),
      moves(st): DragMove[] {
        const a = floodCorrect(spec, st);
        if (a[0] === 'start') {
          const [r, c] = scanCell(spec, st);
          return [{ action: 'start', from: `r${r}:${c}`, to: 'start' }];
        }
        if (a[0] === 'pop') return [{ action: 'pop', from: 'q:0', to: 'trash' }];
        return a.map((x) => {
          const [r, c] = at(x);
          return { action: x, from: `r${r}:${c}`, to: 'queue' };
        });
      },
      whyWrong(st, from, to) {
        const want = floodCorrect(spec, st)[0];
        if (from === 'q:0') {
          if (to !== 'trash') return L('佇列前端只能拖進 🗑️ 移出。', 'The queue front can only go to 🗑️.');
          return L(`(${st.queue[0].join(', ')}) 還有可以加入的鄰居，先把它們加進佇列。`, `(${st.queue[0].join(', ')}) still has neighbours to add; enqueue them first.`);
        }
        if (to === 'trash') return L('要移出的是佇列最前面那一個。', 'Only the queue front can be dequeued.');
        const [r, c] = from.slice(1).split(':').map(Number);
        const seen = st.seen[st.pass][r][c] !== -1;
        if (to === 'start') {
          if (st.queue.length) return L('佇列還沒清空：先把目前這一塊擴散完，才找下一個起點。', 'The queue is not empty: finish spreading this region before starting another.');
          if (!scanMode(st)) return L('這一輪是多源 BFS，起點都已經放進佇列了。', 'This pass is a multi-source BFS: the sources are already queued.');
          if (seen) return L('這一格已經屬於某一塊了。', 'This cell already belongs to a region.');
          if (!spec.isStart!(st.ctx, r, c)) return spec.whyNotStart!(st.ctx, r, c);
          const [sr, sc] = scanCell(spec, st);
          return L(`照列、行的順序，下一個起點是 (${sr}, ${sc})。`, `In row-major order the next start is (${sr}, ${sc}).`);
        }
        if (!st.queue.length) return L('佇列是空的：先把下一個起點拖到 ▶。', 'The queue is empty: drag the next start to ▶ first.');
        const [fr, fc] = st.queue[0];
        if (seen) return L(`(${r}, ${c}) 已經看過（在佇列裡或處理完了），不要重複加入。`, `(${r}, ${c}) was already seen (queued or done); don't add it twice.`);
        if (Math.abs(fr - r) + Math.abs(fc - c) !== 1) return L(`只能加入佇列前端 (${fr}, ${fc}) 的上下左右鄰居。`, `Only neighbours of the front (${fr}, ${fc}) can be added.`);
        if (!spec.canEnter(st.ctx, st.pass, fr, fc, r, c)) return spec.whyNotEnter(st.ctx, st.pass, fr, fc, r, c);
        return want === 'start' ? L('先找起點。', 'Find a start first.') : L('', '');
      },
    },
  };
  return p;
}

export const DIRS4 = DIRS;
