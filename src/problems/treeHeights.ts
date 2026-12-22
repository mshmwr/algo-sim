import { L, type CellMark, type DragMove, type L10n, type Layer } from '../core/types';
import { children, parseLevel, postorder, treeLayer, type Level, type Tree } from './treeUtil';

/**
 * Shared post-order "height" pass: leaves start at height 1; each internal node (in post-order)
 * takes 1 + its taller child's height, by dragging that child onto it.
 */
export type HState = { t: Tree; order: number[]; k: number; h: Record<number, number>; best: number; done: boolean; bad: number | null };

export function initHeights(root: Level): HState {
  const t = parseLevel(root);
  const h: Record<number, number> = {};
  const order: number[] = [];
  for (const id of postorder(t)) {
    if (children(t, id).length === 0) h[id] = 1;
    else order.push(id);
  }
  return { t, order, k: 0, h, best: 0, done: order.length === 0, bad: null };
}

export const cur = (st: HState) => st.order[st.k];
export const hOf = (st: HState, id: number | null | undefined) => (id === null || id === undefined ? 0 : st.h[id]);
export const hl = (st: HState) => hOf(st, st.t.left[cur(st)]);
export const hr = (st: HState) => hOf(st, st.t.right[cur(st)]);

/** Children of the current node that are a correct pick (the taller one, or either on a tie). */
export function tallest(st: HState): number[] {
  const p = cur(st);
  const cs = children(st.t, p);
  const m = Math.max(...cs.map((c) => st.h[c]));
  return cs.filter((c) => st.h[c] === m);
}

export function stepUp(st: HState, extra?: (st: HState, p: number) => Partial<HState>): HState {
  const p = cur(st);
  const h = { ...st.h, [p]: 1 + Math.max(hl(st), hr(st)) };
  const k = st.k + 1;
  return { ...st, ...(extra ? extra(st, p) : {}), h, k, done: k >= st.order.length };
}

export function pickMoves(st: HState, action: string): DragMove[] {
  return tallest(st).map((c) => ({ action, from: `n:${c}`, to: `n:${cur(st)}` }));
}

/** Why dragging `from` onto `to` isn't the taller-child move. */
export function pickWhyWrong(st: HState, from: string, to: string): L10n {
  const p = cur(st);
  const v = (id: number) => st.t.vals[id];
  const c = Number(from.split(':')[1]);
  const target = to.startsWith('n:') ? Number(to.split(':')[1]) : null;
  if (target !== p) return L(`照後序（先左右、後自己）的順序，現在處理的是 ${v(p)}：把它的子節點拖到它身上。`, `In post-order (children before parent) it's ${v(p)}'s turn: drag one of its children onto it.`);
  if (!children(st.t, p).includes(c)) return L(`${v(c)} 不是 ${v(p)} 的子節點。`, `${v(c)} isn't a child of ${v(p)}.`);
  const [l, r] = [hl(st), hr(st)];
  return L(`${v(c)} 那邊只有 ${st.h[c]} 層，另一邊有 ${Math.max(l, r)} 層。高度要取比較高的那一邊。`, `${v(c)}'s side has only ${st.h[c]} level(s); the other has ${Math.max(l, r)}. Height takes the taller side.`);
}

export function heightScene(st: HState, label: L10n, extraNotes?: (id: number) => string | undefined, zones?: Layer): Layer[] {
  const marks: Record<number, CellMark> = {};
  for (const id of Object.keys(st.h).map(Number)) marks[id] = 'done';
  if (!st.done) marks[cur(st)] = 'focus';
  if (st.bad !== null) marks[st.bad] = 'bad';
  const notes: Record<number, string> = {};
  for (const [id, v] of Object.entries(st.h)) notes[Number(id)] = `h=${v}${extraNotes?.(Number(id)) ?? ''}`;
  const layers: Layer[] = [
    treeLayer(st.t, {
      label,
      notes,
      marks,
      dragPrefix: st.done ? undefined : 'n',
      dropPrefix: st.done ? undefined : 'n',
    }),
  ];
  if (zones) layers.push(zones);
  return layers;
}
