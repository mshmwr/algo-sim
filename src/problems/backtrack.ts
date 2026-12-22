import { L, TAP, type CellMark, type L10n, type Layer, type Problem } from '../core/types';

/**
 * Generic backtracking (DFS over a decision tree) as a drag & drop state machine.
 * A path is a list of candidate keys. At each node the problem lists the valid candidates in try order;
 * the learner picks the next untried one, records solutions, and backs up when a node is exhausted.
 */
export interface BTSpec<C> {
  /** Tiles to show at the current node (key = candidate id meaningful to the problem). */
  pool(ctx: C, path: number[]): { key: number; label: string }[];
  /** Valid candidates at this node, in the order the code tries them. */
  candidates(ctx: C, path: number[]): number[];
  /** Is the current path a solution to record? */
  isSolution(ctx: C, path: number[]): boolean;
  /** Stop expanding once a solution is recorded (e.g. a full permutation). */
  stopAtSolution: boolean;
  /** Why a pool tile that is not a valid candidate can't be chosen here. */
  whyInvalid(ctx: C, path: number[], key: number): L10n;
  pathLabel(ctx: C, key: number, depth: number, path: number[]): string;
  resLabel(ctx: C, path: number[]): string;
  explainChoose(ctx: C, path: number[], key: number): L10n;
  explainRecord(ctx: C, path: number[]): L10n;
  /** Extra layers drawn above the path (e.g. a chessboard). */
  extraLayers?(ctx: C, path: number[]): Layer[];
  poolLabel?: L10n;
}

export type BTState<C> = { ctx: C; path: number[]; tried: number[][]; recorded: boolean[]; res: number[][]; done: boolean };

export function btInit<C>(ctx: C): BTState<C> {
  return { ctx, path: [], tried: [[]], recorded: [false], res: [], done: false };
}

function nexts<C>(spec: BTSpec<C>, st: BTState<C>) {
  const d = st.path.length;
  if (spec.stopAtSolution && spec.isSolution(st.ctx, st.path)) return [];
  return spec.candidates(st.ctx, st.path).filter((k) => !st.tried[d].includes(k));
}

export function btCorrect<C>(spec: BTSpec<C>, st: BTState<C>): string {
  const d = st.path.length;
  if (spec.isSolution(st.ctx, st.path) && !st.recorded[d]) return 'record';
  if (nexts(spec, st).length) return 'choose';
  return d > 0 ? 'back' : 'finish';
}

export function btApply<C>(spec: BTSpec<C>, st: BTState<C>, a: string): BTState<C> {
  const d = st.path.length;
  if (a === 'record') return { ...st, res: [...st.res, st.path], recorded: st.recorded.map((r, i) => (i === d ? true : r)) };
  if (a === 'finish') return { ...st, done: true };
  if (a === 'back') return { ...st, path: st.path.slice(0, -1), tried: st.tried.slice(0, d), recorded: st.recorded.slice(0, d) };
  const k = nexts(spec, st)[0];
  const tried = st.tried.map((t, i) => (i === d ? [...t, k] : t));
  return { ...st, path: [...st.path, k], tried: [...tried, []], recorded: [...st.recorded, false] };
}

/** Build a full Problem from the shared backtracking machine plus problem metadata. */
export function makeBacktrack<I, C>(
  meta: Omit<Problem<I, BTState<C>>, 'init' | 'isDone' | 'options' | 'correct' | 'apply' | 'explain' | 'whyWrong' | 'hints' | 'scene' | 'drag' | 'result' | 'answer'> & {
    toCtx: (input: I) => C;
    spec: BTSpec<C>;
    resultLabel: (n: number, items: string[]) => L10n;
    answer?: (st: BTState<C>) => unknown;
  },
): Problem<I, BTState<C>> {
  const { spec } = meta;
  const p: Problem<I, BTState<C>> = {
    ...meta,
    init: (input) => btInit(meta.toCtx(input)),
    isDone: (st) => st.done,
    options: () => [
      { id: 'choose', label: L('試下一個選擇', 'Try the next choice') },
      { id: 'record', label: L('記錄這個答案', 'Record this answer') },
      { id: 'back', label: L('退回上一層', 'Back up one level') },
      { id: 'finish', label: L('全部試完', 'All explored') },
    ],
    correct: (st) => [btCorrect(spec, st)],
    apply: (st, a) => btApply(spec, st, a),
    explain(st, a) {
      if (a === 'choose') return spec.explainChoose(st.ctx, st.path, nexts(spec, st)[0]);
      if (a === 'record') return spec.explainRecord(st.ctx, st.path);
      if (a === 'back') return L(`這一層的選擇都試完了，拿掉最後的 ${spec.pathLabel(st.ctx, st.path[st.path.length - 1], st.path.length - 1, st.path)}，退回上一層。`, `Every choice at this level is done; remove the last ${spec.pathLabel(st.ctx, st.path[st.path.length - 1], st.path.length - 1, st.path)} and back up.`);
      return L(`回到最上層，所有選擇都試過了，共找到 ${st.res.length} 個答案。`, `Back at the top with everything explored: ${st.res.length} answers.`);
    },
    whyWrong(st, a) {
      const want = btCorrect(spec, st);
      if (want === 'record') return L('目前的路徑已經是一個答案，先記錄下來。', 'The current path is an answer; record it first.');
      if (a === 'record') return L('目前的路徑還不是答案。', 'The current path is not an answer yet.');
      if (want === 'choose') return L('這一層還有沒試過的選擇。', 'This level still has untried choices.');
      if (a === 'choose') return L('這一層已經沒有可以試的選擇了。', 'No choices are left at this level.');
      return want === 'back' ? L('還沒回到最上層。', "You're not back at the top yet.") : L('已經在最上層了，全部試完。', "You're at the top; everything is explored.");
    },
    hints: (st) => [
      L('先看目前路徑是不是答案；再照順序試下一個合法的選擇；都試完就退回。', 'First check whether the path is an answer; then try the next valid choice in order; when exhausted, back up.'),
      L(`目前路徑：[${st.path.map((k, d) => spec.pathLabel(st.ctx, k, d, st.path)).join(', ')}]`, `Current path: [${st.path.map((k, d) => spec.pathLabel(st.ctx, k, d, st.path)).join(', ')}]`),
    ],
    scene(st): Layer[] {
      const pool = spec.pool(st.ctx, st.path);
      const valid = new Set(spec.candidates(st.ctx, st.path));
      const tried = new Set(st.tried[st.path.length] ?? []);
      const marks: Record<number, CellMark> = {};
      pool.forEach((t, i) => {
        if (tried.has(t.key)) marks[i] = 'done';
        else if (!valid.has(t.key)) marks[i] = 'gone';
      });
      return [
        ...(spec.extraLayers?.(st.ctx, st.path) ?? []),
        { kind: 'array', id: 'pool', label: spec.poolLabel ?? L('這一層的選擇（灰 = 試過，淡 = 不合法）', 'choices at this level (grey = tried, faint = invalid)'), values: pool.length ? pool.map((t) => t.label) : ['·'], marks, dragPrefix: st.done || !pool.length ? undefined : 'c' },
        { kind: 'array', id: 'path', label: L('目前的路徑（最後一個可以拖進 🗑️ 退回）', 'current path (drag the last item to 🗑️ to back up)'), values: st.path.length ? st.path.map((k, d) => spec.pathLabel(st.ctx, k, d, st.path)) : ['·'], dragPrefix: st.done || !st.path.length ? undefined : 'p', dragMask: st.path.map((_, i) => i === st.path.length - 1) },
        { kind: 'set', id: 'res', label: L(`res（${st.res.length} 個答案）`, `res (${st.res.length} answers)`), items: st.res.map((r) => spec.resLabel(st.ctx, r)) },
        {
          kind: 'zones',
          id: 'zones',
          zones: [
            { id: 'path', label: L('➕ 加到路徑', '➕ Add to the path'), tone: 'info' },
            { id: 'trash', label: L('🗑️ 退回', '🗑️ Back up'), tone: 'trash' },
            { id: 'save', label: L('✓ 記錄答案', '✓ Record'), tone: 'good' },
            { id: 'end', label: L('🏁 全部試完', '🏁 All explored'), tone: 'good' },
          ],
        },
      ];
    },
    drag: {
      instructions: L('照順序：目前路徑是答案就點 ✓；有下一個合法的選擇就把它拖到 ➕；這一層都試完了，把路徑最後一個拖進 🗑️ 退回；回到最上層都試完就點 🏁。', 'In order: if the path is an answer, tap ✓; if a valid choice remains, drag the next one to ➕; when this level is exhausted, drag the last path item into 🗑️; back at the top with nothing left, tap 🏁.'),
      tapZones: ['save', 'end'],
      moves(st) {
        const a = btCorrect(spec, st);
        if (a === 'record') return [{ action: a, from: TAP, to: 'save' }];
        if (a === 'finish') return [{ action: a, from: TAP, to: 'end' }];
        if (a === 'back') return [{ action: a, from: `p:${st.path.length - 1}`, to: 'trash' }];
        const k = nexts(spec, st)[0];
        const idx = spec.pool(st.ctx, st.path).findIndex((t) => t.key === k);
        return [{ action: a, from: `c:${idx}`, to: 'path' }];
      },
      whyWrong(st, from, to) {
        const want = btCorrect(spec, st);
        if (from === TAP) return p.whyWrong(st, to === 'save' ? 'record' : 'finish') ?? L('', '');
        if (from.startsWith('p:')) return to === 'trash' ? (p.whyWrong(st, 'back') ?? L('', '')) : L('路徑上的東西只能拖進 🗑️ 退回。', 'Path items can only go to 🗑️.');
        if (to !== 'path') return L('選擇要拖到 ➕。', 'Drag choices to ➕.');
        if (want !== 'choose') return p.whyWrong(st, 'choose') ?? L('', '');
        const tile = spec.pool(st.ctx, st.path)[Number(from.split(':')[1])];
        if (st.tried[st.path.length].includes(tile.key)) return L(`${tile.label} 這條路已經試過了。`, `${tile.label} has already been explored here.`);
        if (!spec.candidates(st.ctx, st.path).includes(tile.key)) return spec.whyInvalid(st.ctx, st.path, tile.key);
        const k = nexts(spec, st)[0];
        const want2 = spec.pool(st.ctx, st.path).find((t) => t.key === k)!;
        return L(`照順序，下一個要試的是 ${want2.label}。`, `In order, the next to try is ${want2.label}.`);
      },
    },
    result: (st) => meta.resultLabel(st.res.length, st.res.map((r) => spec.resLabel(st.ctx, r))),
    answer: meta.answer ?? ((st) => st.res.map((r) => spec.resLabel(st.ctx, r)).sort()),
  };
  return p;
}
