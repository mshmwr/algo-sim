import { L, TAP, type CellMark, type DragMove, type L10n, type Layer, type Problem } from '../core/types';

/**
 * Bottom-up DP table as a drag & drop machine.
 * Cells are filled in `order`; each cell's value comes from "terms" (source cells or input cells).
 *  - sum: drag every term onto the target (any order)
 *  - max / min: drag the term with the best value (ties: any)
 *  - or: drag any true term
 * When a cell has no terms, tap the empty zone (e.g. 0, ∞, false, "just me").
 */
export type Val = number | boolean | null;
export type Combine = 'sum' | 'max' | 'min' | 'or';
export interface Term {
  /** Drag id of the source: `d{row}:{col}` for a table cell or `x:{j}` for an input cell. */
  src: string;
  value: number | boolean;
  why: L10n;
}
export interface DpSpec<C> {
  rows(ctx: C): { label: L10n; cols: number }[];
  base(ctx: C): [number, number, number | boolean][];
  order(ctx: C): [number, number][];
  /** How terms combine; may differ per row (e.g. a running max row and a running min row). */
  combine: Combine | ((r: number) => Combine);
  terms(ctx: C, vals: Val[][], r: number, i: number): Term[];
  empty: { zone: string; label: L10n; value: number | boolean; why: (ctx: C, r: number, i: number) => L10n };
  /** Why dragging this cell is not a term for (r, i). */
  whyNotTerm(ctx: C, vals: Val[][], r: number, i: number, src: string): L10n;
  input?(ctx: C): { label: L10n; values: (string | number)[] };
  cellName(ctx: C, r: number, i: number): string;
  extraLayers?(st: DpState<C>): Layer[];
  /** Sum only: terms worth 0 add nothing, so they are left out (all zero → tap the empty zone). */
  skipZero?: boolean;
  /** Draw the rows as one grid with a header row and a header column instead of labelled rows. */
  grid?(ctx: C): { label: L10n; colHeads: string[]; rowHeads: string[] };
}
export type DpState<C> = { ctx: C; vals: Val[][]; k: number; used: number[]; done: boolean };

export const showVal = (v: Val) => (v === null ? '·' : v === true ? 'T' : v === false ? 'F' : v === Infinity ? '∞' : String(v));
const better = (combine: Combine, a: number | boolean, b: number | boolean) =>
  combine === 'max' ? (a as number) > (b as number) : combine === 'min' ? (a as number) < (b as number) : a === true && b !== true;

export function makeDp<I, C>(
  meta: Omit<Problem<I, DpState<C>>, 'init' | 'isDone' | 'options' | 'correct' | 'apply' | 'explain' | 'whyWrong' | 'hints' | 'scene' | 'drag'> & { toCtx: (i: I) => C; spec: DpSpec<C> },
): Problem<I, DpState<C>> {
  const { spec } = meta;
  const cur = (st: DpState<C>) => spec.order(st.ctx)[st.k];
  const comb = (st: DpState<C>): Combine => (typeof spec.combine === 'function' ? spec.combine(cur(st)[0]) : spec.combine);
  const rawTerms = (st: DpState<C>) => {
    const [r, i] = cur(st);
    return spec.terms(st.ctx, st.vals, r, i);
  };
  const termsOf = (st: DpState<C>) => (spec.skipZero ? rawTerms(st).filter((t) => t.value !== 0) : rawTerms(st));
  /** Grid mode puts a header cell in front of each row, so table column i sits at position i + 1. */
  const off = (_st: DpState<C>) => (spec.grid ? 1 : 0);
  const shift = (id: string, d: number) => (/^[dt]\d+:/.test(id) ? id.replace(/:(\d+)$/, (_, n) => `:${Number(n) + d}`) : id);
  const bestIdx = (st: DpState<C>, ts: Term[]) => {
    const c = comb(st);
    if (c === 'or') return ts.flatMap((t, k) => (t.value === true ? [k] : []));
    let b = ts[0].value;
    for (const t of ts) if (better(c, t.value, b)) b = t.value;
    return ts.flatMap((t, k) => (t.value === b ? [k] : []));
  };
  const correct = (st: DpState<C>): string[] => {
    const ts = termsOf(st);
    if (comb(st) === 'or' ? !ts.some((t) => t.value === true) : !ts.length) return ['empty'];
    if (comb(st) === 'sum') return ts.flatMap((_, k) => (st.used.includes(k) ? [] : [`use@${k}`]));
    return bestIdx(st, ts).map((k) => `pick@${k}`);
  };
  const fix = (st: DpState<C>, v: number | boolean): DpState<C> => {
    const [r, i] = cur(st);
    const vals = st.vals.map((row) => [...row]);
    vals[r][i] = v;
    const k = st.k + 1;
    return { ...st, vals, k, used: [], done: k >= spec.order(st.ctx).length };
  };
  const partial = (st: DpState<C>) => st.used.reduce((s, k) => s + (termsOf(st)[k].value as number), 0);
  const p: Problem<I, DpState<C>> = {
    ...meta,
    init(input) {
      const ctx = meta.toCtx(input);
      const vals: Val[][] = spec.rows(ctx).map((r) => Array(r.cols).fill(null));
      for (const [r, i, v] of spec.base(ctx)) vals[r][i] = v;
      return { ctx, vals, k: 0, used: [], done: spec.order(ctx).length === 0 };
    },
    isDone: (st) => st.done,
    options: () => [
      { id: 'use', label: L('把這個來源加進去', 'Add this source') },
      { id: 'pick', label: L('選最好的來源', 'Pick the best source') },
      { id: 'empty', label: L('沒有來源', 'No source') },
    ],
    correct,
    apply(st, a) {
      if (a === 'empty') return fix(st, spec.empty.value);
      const k = Number(a.split('@')[1]);
      const ts = termsOf(st);
      if (a.startsWith('pick')) return fix(st, ts[k].value);
      const used = [...st.used, k];
      if (used.length === ts.length) return fix(st, used.reduce((s, j) => s + (ts[j].value as number), 0));
      return { ...st, used };
    },
    explain(st, a) {
      const [r, i] = cur(st);
      const name = spec.cellName(st.ctx, r, i);
      if (a === 'empty') return spec.empty.why(st.ctx, r, i);
      const k = Number(a.split('@')[1]);
      const ts = termsOf(st);
      if (a.startsWith('pick')) {
        const others = ts.filter((_, j) => j !== k);
        return L(
          `${ts[k].why.zh}${others.length && comb(st) !== 'or' ? `（比 ${others.map((t) => showVal(t.value)).join('、')} ${comb(st) === 'max' ? '大' : '小'}）` : ''}，所以 ${name} = ${showVal(ts[k].value)}。`,
          `${ts[k].why.en}${others.length && comb(st) !== 'or' ? ` (${comb(st) === 'max' ? 'more' : 'less'} than ${others.map((t) => showVal(t.value)).join(', ')})` : ''}, so ${name} = ${showVal(ts[k].value)}.`,
        );
      }
      const left = ts.length - st.used.length - 1;
      const sum = partial(st) + (ts[k].value as number);
      return L(`${ts[k].why.zh}，加進 ${name}。${left ? `還有 ${left} 個來源。` : `${name} = ${sum}。`}`, `${ts[k].why.en}; add it to ${name}.${left ? ` ${left} more source(s).` : ` ${name} = ${sum}.`}`);
    },
    whyWrong(st, a) {
      const want = correct(st)[0];
      if (want === 'empty') return spec.empty.why(st.ctx, ...cur(st));
      if (a === 'empty') return L('還有來源可以用。', 'There are sources to use.');
      return L('要用哪一個來源？把那一格拖到目標格上。', 'Which source? Drag that cell onto the target.');
    },
    hints(st) {
      const [r, i] = cur(st);
      const ts = termsOf(st);
      const name = spec.cellName(st.ctx, r, i);
      const how = { sum: L('所有來源加起來', 'add up every source'), max: L('取最大的來源', 'take the largest source'), min: L('取最小的來源', 'take the smallest source'), or: L('任何一個來源是 T 就是 T', 'T if any source is T') }[comb(st)];
      return [L(`${name} 的來源：${ts.map((t) => t.why.zh).join('；') || '沒有'}。`, `Sources for ${name}: ${ts.map((t) => t.why.en).join('; ') || 'none'}.`), L(`規則：${how.zh}。`, `Rule: ${how.en}.`)];
    },
    scene(st): Layer[] {
      const at = st.done ? null : cur(st);
      const inp = spec.input?.(st.ctx);
      const layers: Layer[] = [];
      if (inp) layers.push({ kind: 'array', id: 'input', label: inp.label, values: inp.values, dragPrefix: st.done ? undefined : 'x' });
      const g = spec.grid?.(st.ctx);
      const o = off(st);
      if (g) layers.push({ kind: 'array', id: 'heads', label: g.label, values: ['', ...g.colHeads], marks: Object.fromEntries(['', ...g.colHeads].map((_, k) => [k, 'head'])), compact: true });
      spec.rows(st.ctx).forEach((row, r) => {
        const marks: Record<number, CellMark> = {};
        if (g) marks[0] = 'head';
        if (at && at[0] === r) marks[at[1] + o] = 'focus';
        const cells = st.vals[r].map((v, i) => (at && at[0] === r && at[1] === i && st.used.length ? `${partial(st)}+…` : showVal(v)));
        layers.push({
          kind: 'array',
          id: `dp${r}`,
          label: g ? L('', '') : row.label,
          values: g ? [g.rowHeads[r] ?? '', ...cells] : cells,
          marks,
          ...(g ? { compact: true } : {}),
          dragPrefix: st.done ? undefined : `d${r}`,
          dragMask: [...(g ? [false] : []), ...st.vals[r].map((v) => v !== null)],
          dropPrefix: at && at[0] === r ? `t${r}` : undefined,
          dropMask: [...(g ? [false] : []), ...st.vals[r].map((_, i) => !!at && at[1] === i)],
        });
      });
      layers.push(...(spec.extraLayers?.(st) ?? []));
      // zone 'none' = this problem always has a source, so there is nothing to tap
      if (spec.empty.zone !== 'none') layers.push({ kind: 'zones', id: 'zones', zones: [{ id: spec.empty.zone, label: spec.empty.label, tone: 'trash' }] });
      return layers;
    },
    drag: {
      instructions: L(
        {
          sum: '照順序填黃色的格子：把它的每一個來源格拖到它上面（順序不限），全部加起來。沒有來源時點下面的區塊。',
          max: '照順序填黃色的格子：在它的來源裡，把「給出最大值」的那一格拖到它上面。沒有來源時點下面的區塊。',
          min: '照順序填黃色的格子：在它的來源裡，把「給出最小值」的那一格拖到它上面。沒有來源時點下面的區塊。',
          or: '照順序填黃色的格子：把任何一個「是 T、而且接得上」的來源格拖到它上面；一個都沒有就點下面的區塊（F）。',
          mixed: '照順序填黃色的格子：最大值那一列拖「給出最大值」的來源，最小值那一列拖「給出最小值」的來源。',
        }[typeof spec.combine === 'function' ? 'mixed' : spec.combine],
        {
          sum: 'Fill the yellow cell in order: drag each of its source cells onto it (any order) to add them up. With no source, tap the zone below.',
          max: 'Fill the yellow cell in order: drag the source cell giving the largest value onto it. With no source, tap the zone below.',
          min: 'Fill the yellow cell in order: drag the source cell giving the smallest value onto it. With no source, tap the zone below.',
          or: 'Fill the yellow cell in order: drag any valid source cell that is T onto it; if none, tap the zone below (F).',
          mixed: 'Fill the yellow cell in order: on the max row drag the source giving the largest value, on the min row the one giving the smallest.',
        }[typeof spec.combine === 'function' ? 'mixed' : spec.combine],
      ),
      tapZones: spec.empty.zone === 'none' ? [] : [spec.empty.zone],
      moves(st): DragMove[] {
        const [r, i] = cur(st);
        const ts = termsOf(st);
        return correct(st).map((a) => (a === 'empty' ? { action: a, from: TAP, to: spec.empty.zone } : { action: a, from: shift(ts[Number(a.split('@')[1])].src, off(st)), to: `t${r}:${i + off(st)}` }));
      },
      whyWrong(st, rawFrom, rawTo) {
        const from = shift(rawFrom, -off(st));
        const to = shift(rawTo, -off(st));
        const [r, i] = cur(st);
        const name = spec.cellName(st.ctx, r, i);
        const ts = termsOf(st);
        if (from === TAP) return p.whyWrong(st, 'empty') ?? L('', '');
        if (to === spec.empty.zone) return L(`拖到 ${name} 上，不是這裡。`, `Drop it on ${name}, not here.`);
        const k = ts.findIndex((t) => t.src === from);
        const zero = spec.skipZero ? rawTerms(st).find((t) => t.src === from && t.value === 0) : undefined;
        if (zero) return L(`${zero.why.zh}：是 0，加了也不會變，跳過它。`, `${zero.why.en}: it is 0 and adds nothing, so skip it.`);
        if (k < 0) return spec.whyNotTerm(st.ctx, st.vals, r, i, from);
        if (comb(st) === 'sum') return L(`這個來源已經加過了。`, 'This source was already added.');
        if (comb(st) === 'or') return L(`${ts[k].why.zh}，是 F，接不上。`, `${ts[k].why.en}: that is F, so it doesn't connect.`);
        const b = ts[bestIdx(st, ts)[0]];
        return L(`${ts[k].why.zh}；但 ${b.why.zh}，${comb(st) === 'max' ? '比較大' : '比較小'}。`, `${ts[k].why.en}; but ${b.why.en}, which is ${comb(st) === 'max' ? 'larger' : 'smaller'}.`);
      },
    },
  };
  return p;
}
