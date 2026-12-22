import { L, type L10n } from '../core/types';
import type { NextMap } from './listUtil';

/**
 * Shared Floyd tortoise-and-hare stepping: the slow token moves first (one step), then the fast token (two steps).
 * Used by Linked List Cycle and Find the Duplicate Number.
 */
export type FloydState = { slow: number | null; fast: number | null; phase: 'slow' | 'fast' };

export const after = (next: NextMap, id: number | null) => (id === null ? null : (next[id] ?? null));

export function floydTargets(next: NextMap, st: FloydState) {
  return { slowTo: after(next, st.slow), fastTo: after(next, after(next, st.fast)) };
}

export const tokenNames = { slow: L('🐢 slow', '🐢 slow'), fast: L('🐇 fast', '🐇 fast') } satisfies Record<string, L10n>;
