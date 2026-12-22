import { L, type CellMark, type L10n, type TreeLayer } from '../core/types';

/** An array-backed binary heap. `less(a, b)` = a should be closer to the top than b. */
export type Cmp<T> = (a: T, b: T) => boolean;

export function hpush<T>(h: T[], v: T, less: Cmp<T>): T[] {
  const a = [...h, v];
  let i = a.length - 1;
  while (i > 0) {
    const p = (i - 1) >> 1;
    if (!less(a[i], a[p])) break;
    [a[i], a[p]] = [a[p], a[i]];
    i = p;
  }
  return a;
}

export function hpop<T>(h: T[], less: Cmp<T>): T[] {
  if (h.length <= 1) return [];
  const a = [h[h.length - 1], ...h.slice(1, -1)];
  let i = 0;
  for (;;) {
    const l = 2 * i + 1;
    const r = l + 1;
    let m = i;
    if (l < a.length && less(a[l], a[m])) m = l;
    if (r < a.length && less(a[r], a[m])) m = r;
    if (m === i) break;
    [a[i], a[m]] = [a[m], a[i]];
    i = m;
  }
  return a;
}

export const heapify = <T,>(vals: T[], less: Cmp<T>) => vals.reduce((h, v) => hpush(h, v, less), [] as T[]);
export const minCmp: Cmp<number> = (a, b) => a < b;
export const maxCmp: Cmp<number> = (a, b) => a > b;

/** Draw a heap array as a tree (node id = array index). */
export function heapLayer(h: (string | number)[], opts: { id: string; label: L10n; marks?: Record<number, CellMark>; dragRoot?: boolean; prefix?: string }): TreeLayer {
  const left: Record<number, number | null> = {};
  const right: Record<number, number | null> = {};
  h.forEach((_, i) => {
    left[i] = 2 * i + 1 < h.length ? 2 * i + 1 : null;
    right[i] = 2 * i + 2 < h.length ? 2 * i + 2 : null;
  });
  return {
    kind: 'tree',
    id: opts.id,
    label: opts.label,
    nodes: h.map((v, i) => ({ id: i, value: v })),
    left,
    right,
    root: h.length ? 0 : null,
    marks: opts.marks ?? (h.length ? { 0: 'focus' } : {}),
    dragPrefix: opts.dragRoot && h.length ? (opts.prefix ?? 'h') : undefined,
    dragMask: Object.fromEntries(h.map((_, i) => [i, i === 0])),
  };
}

export const emptyNote = L('（空的）', '(empty)');
