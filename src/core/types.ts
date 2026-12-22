export type Lang = 'zh' | 'en';
export type L10n = { zh: string; en: string };

/** Build a bilingual string. */
export const L = (zh: string, en: string): L10n => ({ zh, en });

export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export type CategoryId =
  | 'arrays-hashing'
  | 'two-pointers'
  | 'sliding-window'
  | 'stack'
  | 'binary-search'
  | 'linked-list'
  | 'trees'
  | 'tries'
  | 'heap'
  | 'backtracking'
  | 'graphs'
  | 'advanced-graphs'
  | 'dp-1d'
  | 'dp-2d'
  | 'greedy'
  | 'intervals'
  | 'math-geometry'
  | 'bit-manipulation';

// ---------- Scene (what the visualizer draws) ----------

export type CellMark = 'good' | 'bad' | 'focus' | 'done' | 'gone' | 'head';
export type PointerColor = 'a' | 'b' | 'c';

export interface ArrayLayer {
  kind: 'array';
  id: string;
  label: L10n;
  values: (string | number)[];
  /** Pointer labels drawn above cells. Index may equal values.length (one-past-end). */
  pointers?: { name: string; index: number; color?: PointerColor }[];
  /** Cells outside [lo, hi] are dimmed (e.g. binary search range). */
  active?: [number, number] | null;
  /** Highlighted band (e.g. sliding window). */
  window?: [number, number] | null;
  marks?: Record<number, CellMark>;
  /** Draw values as vertical bars (heights / prices). */
  bars?: boolean;
  /** Grid row: no index row, stuck to the previous compact row. */
  compact?: boolean;
  /** Draw a thick divider after every N cells (e.g. 3 for Sudoku boxes). */
  sepEvery?: number;
  /** Extra space above this row (e.g. between Sudoku box bands). */
  gapBefore?: boolean;
  /** Water stacked on top of each bar (trapping rain water). Implies a linear 0-based scale. */
  water?: number[];
  /** Practice drag & drop: cells become draggable as `${dragPrefix}:${i}`. */
  dragPrefix?: string;
  /** Practice drag & drop: cells become drop targets as `${dropPrefix}:${i}`. */
  dropPrefix?: string;
  /** Text shown on the floating tile while dragging a cell. */
  dragLabels?: string[];
  /** Which cells are draggable / droppable (default: all, when a prefix is set). */
  dragMask?: boolean[];
  dropMask?: boolean[];
}

/** Named drop areas such as a discard bin or answer slots. */
export interface ZonesLayer {
  kind: 'zones';
  id: string;
  zones: { id: string; label: L10n; tone: 'trash' | 'good' | 'bad' | 'info' }[];
}

export interface StackLayer {
  kind: 'stack';
  id: string;
  label: L10n;
  items: (string | number)[];
  /** Small caption under each item (e.g. "day 3"). */
  itemSub?: L10n[];
  /** Items become draggable as `${dragPrefix}:${index}` (0 = bottom). */
  dragPrefix?: string;
  /** The whole stack is a drop target with this id. */
  dropId?: string;
  /** Each item is also a drop target as `${itemDropPrefix}:${index}` (e.g. to pair with the top). */
  itemDropPrefix?: string;
}

export interface SetLayer {
  kind: 'set';
  id: string;
  label: L10n;
  items: (string | number)[];
  /** The whole set is a drop target with this id. */
  dropId?: string;
}

export interface VarsLayer {
  kind: 'vars';
  id: string;
  vars: { name: string; value: string | number | boolean; highlight?: boolean }[];
}

/** A linked list drawn as nodes with arrows. Node ids are stable; arrows come from `next`. */
export interface ListLayer {
  kind: 'list';
  id: string;
  label: L10n;
  /** Nodes in display order (left → right). */
  nodes: { id: number; value: string | number }[];
  /** next[id] = target node id, null for ∅, or missing for no arrow. */
  next: Record<number, number | null>;
  /** Secondary arrows (e.g. random pointers), drawn dashed. */
  extra?: Record<number, number | null>;
  /** Pointer labels above nodes; node null points at the ∅ slot. */
  pointers?: { name: string; node: number | null; color?: PointerColor }[];
  marks?: Record<number, CellMark>;
  /** Nodes become draggable / droppable as `${prefix}:${nodeId}`. */
  dragPrefix?: string;
  dragMask?: Record<number, boolean>;
  dropPrefix?: string;
  dropMask?: Record<number, boolean>;
  /** Show a ∅ slot at the end; with an id it is also a drop target. */
  nullSlot?: boolean;
  nullDropId?: string;
}

/** A binary tree. Laid out by in-order position (x) and depth (y). */
export interface TreeLayer {
  kind: 'tree';
  id: string;
  label: L10n;
  nodes: { id: number; value: string | number; ghost?: boolean }[];
  left: Record<number, number | null>;
  right: Record<number, number | null>;
  root: number | null;
  /** N-ary mode (e.g. a trie): ordered children per node; left / right are then ignored. */
  kids?: Record<number, number[]>;
  /** Small text under a node (e.g. a computed height). */
  notes?: Record<number, string>;
  pointers?: { name: string; node: number; color?: PointerColor }[];
  marks?: Record<number, CellMark>;
  dragPrefix?: string;
  dragMask?: Record<number, boolean>;
  dropPrefix?: string;
  dropMask?: Record<number, boolean>;
}

/** A general graph. Nodes sit on a circle unless `pos` gives unit coordinates (0–1). */
export interface GraphLayer {
  kind: 'graph';
  id: string;
  label: L10n;
  nodes: { id: number; value: string | number }[];
  edges: { a: number; b: number; mark?: 'good' | 'bad' | 'focus' | 'done' | 'gone'; label?: string; dashed?: boolean }[];
  directed?: boolean;
  pos?: Record<number, { x: number; y: number }>;
  notes?: Record<number, string>;
  marks?: Record<number, CellMark>;
  dragPrefix?: string;
  dragMask?: Record<number, boolean>;
  dropPrefix?: string;
  dropMask?: Record<number, boolean>;
}

export type Layer = ArrayLayer | StackLayer | SetLayer | VarsLayer | ZonesLayer | ListLayer | TreeLayer | GraphLayer;

// ---------- Problem definition ----------

/** A correct drag & drop move: dragging `from` onto `to` performs `action`. */
export interface DragMove {
  /** Action id; `name@detail` carries the chosen target (e.g. which cell) through to apply(). */
  action: string;
  from: string;
  to: string;
  /** Set when several tiles map to the same action and are genuinely interchangeable. */
  same?: boolean;
}

export interface DragSpec<S> {
  /** Actions where several different tiles are equally correct and have the same effect (e.g. either pointer of a pair). */
  interchangeable?: string[];
  /** One-line rule reminder shown above the stage. */
  instructions: L10n;
  /** The moves that count as correct in this state (each maps to a correct action). */
  moves(state: S): DragMove[];
  /** Why dropping `from` onto `to` is wrong. `from` is TAP for a tap on a tap zone. */
  whyWrong(state: S, from: string, to: string): L10n;
  /** Zones that can also be activated by a plain tap (e.g. "it's a palindrome"). */
  tapZones?: string[];
}

/** `from` value used for a tap on a zone with nothing picked up. */
export const TAP = '@tap';

export interface ActionOption {
  id: string;
  label: L10n;
}

/**
 * A problem is a small state machine:
 *   init(input) -> state
 *   correct(state) -> the action ids that are valid next steps
 *   apply(state, action) -> next state
 * Learn mode replays correct(state)[0] automatically;
 * Practice mode lets the learner pick from options(state) and checks against correct(state).
 */
export interface Problem<I = any, S = any> {
  id: string;
  number: number;
  category: CategoryId;
  difficulty: Difficulty;
  title: L10n;
  /** Our own short rewrite of the task (not the official statement). */
  description: L10n;
  /** The key idea behind the approach. */
  insight: L10n;
  /** Big-O of the reference solution, with a short why (vs brute force). */
  complexity: { time: string; space: string; why: L10n };
  examples: I[];
  random(): I;
  /** Returns an error message when a custom input is invalid. */
  validate(input: unknown): L10n | null;
  formatInput(input: I): string;

  init(input: I): S;
  isDone(state: S): boolean;
  options(state: S): ActionOption[];
  correct(state: S): string[];
  apply(state: S, action: string): S;
  /** Narration for a correct action taken from `state`. */
  explain(state: S, action: string): L10n;
  /** Why `action` is wrong in `state`; null falls back to a generic message. */
  whyWrong(state: S, action: string): L10n | null;
  /** Progressive hints (the engine appends a final "reveal" level). */
  hints(state: S): L10n[];
  scene(state: S): Layer[];
  result(state: S): L10n;

  /** Python reference solution; lineOf maps action id -> 1-based line. */
  code: string;
  lineOf: Record<string, number>;

  /** When present, practice mode uses drag & drop instead of buttons. */
  drag?: DragSpec<S>;

  /** Final answer extracted from a finished state. */
  answer(state: S): unknown;
  /** Independent brute-force check used by tests. */
  verify(input: I, answer: unknown): boolean;
}
