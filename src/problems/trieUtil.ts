import type { CellMark, L10n, TreeLayer } from '../core/types';

/** A trie as an array of nodes; node 0 is the root. */
export type TrieNode = { ch: string; kids: Record<string, number>; end: boolean };
export type Trie = TrieNode[];

export const newTrie = (): Trie => [{ ch: '•', kids: {}, end: false }];

export function addChild(t: Trie, parent: number, ch: string): Trie {
  const id = t.length;
  return [...t.map((n, i) => (i === parent ? { ...n, kids: { ...n.kids, [ch]: id } } : n)), { ch, kids: {}, end: false }];
}
export const markEnd = (t: Trie, id: number): Trie => t.map((n, i) => (i === id ? { ...n, end: true } : n));

export function insertAll(words: string[]): Trie {
  let t = newTrie();
  for (const w of words) {
    let cur = 0;
    for (const ch of w) {
      if (t[cur].kids[ch] === undefined) t = addChild(t, cur, ch);
      cur = t[cur].kids[ch];
    }
    t = markEnd(t, cur);
  }
  return t;
}

/** Word spelled by the path from the root to `id`. */
export function wordOf(t: Trie, id: number): string {
  const parent = new Map<number, number>();
  t.forEach((n, i) => Object.values(n.kids).forEach((c) => parent.set(c, i)));
  let s = '';
  for (let cur = id; cur !== 0; cur = parent.get(cur)!) s = t[cur].ch + s;
  return s;
}

/** A TreeLayer (n-ary mode) for the trie; ★ marks word ends. */
export function trieLayer(t: Trie, opts: { label: L10n; marks?: Record<number, CellMark>; dropPrefix?: string; dragPrefix?: string; dropMask?: Record<number, boolean>; id?: string }): TreeLayer {
  const kids: Record<number, number[]> = {};
  t.forEach((n, i) => (kids[i] = Object.keys(n.kids).sort().map((k) => n.kids[k])));
  const notes: Record<number, string> = {};
  t.forEach((n, i) => n.end && (notes[i] = '★'));
  return {
    kind: 'tree',
    id: opts.id ?? 'trie',
    label: opts.label,
    nodes: t.map((n, i) => ({ id: i, value: n.ch })),
    left: {},
    right: {},
    root: 0,
    kids,
    notes,
    marks: opts.marks,
    dropPrefix: opts.dropPrefix,
    dropMask: opts.dropMask,
    dragPrefix: opts.dragPrefix,
  };
}
