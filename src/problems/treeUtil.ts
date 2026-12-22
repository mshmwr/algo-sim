import { randInt } from '../core/engine';
import { L, type CellMark, type L10n, type TreeLayer } from '../core/types';

/** A binary tree over stable node ids. */
export interface Tree {
  vals: number[];
  left: Record<number, number | null>;
  right: Record<number, number | null>;
  root: number | null;
}

export type Level = (number | null)[];

/** Parse LeetCode's level-order array (null = missing child). Node ids are their order among non-null entries. */
export function parseLevel(arr: Level): Tree {
  const vals: number[] = [];
  const left: Record<number, number | null> = {};
  const right: Record<number, number | null> = {};
  if (!arr.length || arr[0] === null) return { vals, left, right, root: null };
  const mk = (v: number) => {
    const id = vals.length;
    vals.push(v);
    left[id] = null;
    right[id] = null;
    return id;
  };
  const root = mk(arr[0] as number);
  const queue = [root];
  let i = 1;
  while (queue.length && i < arr.length) {
    const cur = queue.shift()!;
    const l = arr[i++];
    if (l !== null && l !== undefined) queue.push((left[cur] = mk(l)));
    if (i >= arr.length) break;
    const r = arr[i++];
    if (r !== null && r !== undefined) queue.push((right[cur] = mk(r)));
  }
  return { vals, left, right, root };
}

/** Serialize back to level order, trailing nulls trimmed. */
export function toLevel(t: Tree): Level {
  const out: Level = [];
  const q: (number | null)[] = [t.root];
  while (q.length) {
    const id = q.shift()!;
    if (id === null) {
      out.push(null);
      continue;
    }
    out.push(t.vals[id]);
    q.push(t.left[id] ?? null, t.right[id] ?? null);
  }
  while (out.length && out[out.length - 1] === null) out.pop();
  return out;
}

export const preorder = (t: Tree, id = t.root): number[] => (id === null ? [] : [id, ...preorder(t, t.left[id]), ...preorder(t, t.right[id])]);
export const inorder = (t: Tree, id = t.root): number[] => (id === null ? [] : [...inorder(t, t.left[id]), id, ...inorder(t, t.right[id])]);
export const postorder = (t: Tree, id = t.root): number[] => (id === null ? [] : [...postorder(t, t.left[id]), ...postorder(t, t.right[id]), id]);
export function levels(t: Tree): number[][] {
  const out: number[][] = [];
  let cur = t.root === null ? [] : [t.root];
  while (cur.length) {
    out.push(cur);
    cur = cur.flatMap((id) => [t.left[id], t.right[id]].filter((c): c is number => c !== null && c !== undefined));
  }
  return out;
}
export const parentOf = (t: Tree, id: number) => {
  for (const k of Object.keys(t.left).map(Number)) if (t.left[k] === id || t.right[k] === id) return k;
  return null;
};
export const children = (t: Tree, id: number) => [t.left[id], t.right[id]].filter((c): c is number => c !== null && c !== undefined);

/** A random tree as a level-order array. */
export function randTree(nlo = 4, nhi = 8, vlo = 1, vhi = 9): Level {
  const n = randInt(nlo, nhi);
  const t: Tree = { vals: [], left: {}, right: {}, root: null };
  for (let k = 0; k < n; k++) {
    const id = t.vals.length;
    t.vals.push(randInt(vlo, vhi));
    t.left[id] = null;
    t.right[id] = null;
    if (t.root === null) {
      t.root = id;
      continue;
    }
    let cur = t.root;
    for (;;) {
      const goLeft = Math.random() < 0.5;
      const side = goLeft ? t.left : t.right;
      if (side[cur] === null) {
        side[cur] = id;
        break;
      }
      cur = side[cur] as number;
    }
  }
  return toLevel(t);
}

/** A random BST with distinct values as a level-order array. */
export function randBST(n = randInt(4, 8), lo = 1, hi = 20): Level {
  const set = new Set<number>();
  while (set.size < n) set.add(randInt(lo, hi));
  const t: Tree = { vals: [], left: {}, right: {}, root: null };
  for (const v of set) {
    const id = t.vals.length;
    t.vals.push(v);
    t.left[id] = null;
    t.right[id] = null;
    if (t.root === null) {
      t.root = id;
      continue;
    }
    let cur = t.root;
    for (;;) {
      const side = v < t.vals[cur] ? t.left : t.right;
      if (side[cur] === null) {
        side[cur] = id;
        break;
      }
      cur = side[cur] as number;
    }
  }
  return toLevel(t);
}

export function validLevel(x: unknown, max = 31): L10n | null {
  if (!Array.isArray(x) || x.length > max || !x.every((v) => v === null || (Number.isInteger(v) && Math.abs(v as number) <= 999)))
    return L(`需要 level-order 陣列，例如 [3, 9, 20, null, null, 15, 7]，最多 ${max} 個`, `Expected a level-order array such as [3, 9, 20, null, null, 15, 7], up to ${max} entries`);
  if (x.length && x[0] === null) return L('第一個（根）不能是 null', 'The first entry (root) cannot be null');
  // every non-null entry after the root must have a parent slot
  const parsed = parseLevel(x as Level);
  if (parsed.vals.length !== (x as Level).filter((v) => v !== null).length) return L('有節點接不到父節點', 'Some entries have no parent');
  return null;
}

export const fmtLevel = (a: Level) => `[${a.map((v) => (v === null ? 'null' : v)).join(', ')}]`;

/** A TreeLayer for `t`, with common options. */
export function treeLayer(
  t: Tree,
  opts: Partial<Omit<TreeLayer, 'kind' | 'nodes' | 'left' | 'right' | 'root'>> & { id?: string; label: L10n; ghost?: Set<number> },
): TreeLayer {
  return {
    kind: 'tree',
    id: opts.id ?? 'tree',
    label: opts.label,
    nodes: t.vals.map((v, id) => ({ id, value: v, ghost: opts.ghost?.has(id) })),
    left: t.left,
    right: t.right,
    root: t.root,
    kids: opts.kids,
    notes: opts.notes,
    pointers: opts.pointers,
    marks: opts.marks,
    dragPrefix: opts.dragPrefix,
    dragMask: opts.dragMask,
    dropPrefix: opts.dropPrefix,
    dropMask: opts.dropMask,
  };
}

export const markAll = (ids: number[], m: CellMark): Record<number, CellMark> => Object.fromEntries(ids.map((id) => [id, m]));
