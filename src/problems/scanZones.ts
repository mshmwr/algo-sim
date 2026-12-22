import { L, TAP, type DragMove, type L10n, type Layer, type Problem, type ZonesLayer } from '../core/types';

type Zone = ZonesLayer['zones'][number];

/**
 * "Look at the current item and drag it to the right zone" machine, for one-pass scans
 * where each step is a decision (greedy choices, interval cases, ...).
 *  - `tile(st)` is the drag id of the current item; dragging it to a zone applies that zone's action.
 *  - `taps` are zones used by tapping (no tile involved), e.g. "stuck" or "impossible".
 */
export interface ScanSpec<S> {
  tile(st: S): string;
  zones(st: S): Zone[];
  /** Zone ids that are tapped rather than dropped on. */
  taps?: string[];
  correct(st: S): string[];
  apply(st: S, zone: string): S;
  explain(st: S, zone: string): L10n;
  /** Why `zone` is the wrong choice right now. */
  whyZone(st: S, zone: string): L10n;
  /** Why this tile is not the one to look at now. */
  wrongTile(st: S, from: string): L10n;
  layers(st: S): Layer[];
  hints(st: S): L10n[];
  instructions: L10n;
}

type Meta<I, S> = Omit<Problem<I, S>, 'options' | 'correct' | 'apply' | 'explain' | 'whyWrong' | 'hints' | 'scene' | 'drag'>;

export function makeScan<I, S>(meta: Meta<I, S> & { scan: ScanSpec<S> }): Problem<I, S> {
  const { scan } = meta;
  const taps = scan.taps ?? [];
  const isTap = (_st: S, z: string) => taps.includes(z);
  return {
    ...meta,
    options: (st) => scan.zones(st).map((z) => ({ id: z.id, label: z.label })),
    correct: (st) => scan.correct(st),
    apply: (st, a) => scan.apply(st, a),
    explain: (st, a) => scan.explain(st, a),
    whyWrong: (st, a) => scan.whyZone(st, a),
    hints: (st) => scan.hints(st),
    scene: (st) => [...scan.layers(st), ...(meta.isDone(st) ? [] : [{ kind: 'zones' as const, id: 'zones', zones: scan.zones(st) }])],
    drag: {
      instructions: scan.instructions,
      tapZones: taps,
      moves: (st): DragMove[] => scan.correct(st).map((z) => ({ action: z, from: isTap(st, z) ? TAP : scan.tile(st), to: z })),
      whyWrong(st, from, to) {
        if (from === TAP) return scan.whyZone(st, to);
        if (from !== scan.tile(st)) return scan.wrongTile(st, from);
        if (isTap(st, to)) return scan.correct(st).includes(to) ? L('這個直接點一下就好，不用拖。', 'Just tap this one; no need to drag.') : scan.whyZone(st, to);
        return scan.whyZone(st, to);
      },
    },
  };
}
