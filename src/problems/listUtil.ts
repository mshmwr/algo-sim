import { randInt } from '../core/engine';

/** A singly linked list as a next-map over stable node ids 0..n-1 (id = original position). */
export type NextMap = Record<number, number | null>;

export const chain = (n: number, offset = 0): NextMap => {
  const next: NextMap = {};
  for (let i = 0; i < n; i++) next[offset + i] = i + 1 < n ? offset + i + 1 : null;
  return next;
};

/** Walk from head following next (stops on a repeat, so cycles are safe). */
export function walk(next: NextMap, head: number | null): number[] {
  const out: number[] = [];
  const seen = new Set<number>();
  let cur = head;
  while (cur !== null && cur !== undefined && !seen.has(cur)) {
    out.push(cur);
    seen.add(cur);
    cur = next[cur] ?? null;
  }
  return out;
}

export const randList = (lo = 2, hi = 6, vlo = 1, vhi = 9) => Array.from({ length: randInt(lo, hi) }, () => randInt(vlo, vhi));
export const randSorted = (lo = 1, hi = 4, vlo = 0, vhi = 9) => randList(lo, hi, vlo, vhi).sort((a, b) => a - b);
export const fmtList = (vals: (number | string)[]) => (vals.length ? vals.join(' → ') : '∅');
