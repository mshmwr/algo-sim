import type { ReactNode } from 'react';
import type { ListLayer } from '../core/types';
import { useLang } from '../i18n';
import { useDraggable, useDroppable } from './drag';

const W = 42; // node width
const G = 30; // gap between nodes (room for an arrow)
const H = 40; // node height
const PAD_TOP = 34; // room for curved arrows above the row
const PAD_BOTTOM = 34; // room for curved arrows below the row

function Node({ cls, dragId, dropId, label, children, x }: { cls: string; dragId?: string; dropId?: string; label: string; children: ReactNode; x: number }) {
  const d = useDraggable(dragId, label);
  const z = useDroppable(dropId);
  return (
    <div className={['lnode', cls, d.className, z.className].filter(Boolean).join(' ')} style={{ left: x, top: PAD_TOP, width: W, height: H }} {...d.attrs} {...z.attrs}>
      {children}
    </div>
  );
}

function NullSlot({ x, dropId }: { x: number; dropId?: string }) {
  const z = useDroppable(dropId);
  return (
    <div className={['lnode lnull', z.className].filter(Boolean).join(' ')} style={{ left: x, top: PAD_TOP, width: W, height: H }} {...z.attrs}>
      ∅
    </div>
  );
}

/** Path for an arrow from slot a to slot b (slot = display index, n = the ∅ slot). */
function arrowPath(a: number, b: number) {
  const cx = (i: number) => i * (W + G) + W / 2;
  const top = PAD_TOP;
  const bottom = PAD_TOP + H;
  const mid = PAD_TOP + H / 2;
  if (b === a + 1) return `M ${cx(a) + W / 2} ${mid} L ${cx(b) - W / 2 - 3} ${mid}`;
  if (b === a) return `M ${cx(a) + W / 2} ${mid - 8} C ${cx(a) + W} ${top - 20}, ${cx(a) - W} ${top - 20}, ${cx(a) - 4} ${top - 2}`;
  if (b > a) {
    const lift = Math.min(28, 12 + (b - a) * 4);
    return `M ${cx(a)} ${top} C ${cx(a)} ${top - lift}, ${cx(b)} ${top - lift}, ${cx(b)} ${top - 3}`;
  }
  const drop = Math.min(28, 12 + (a - b) * 4);
  return `M ${cx(a)} ${bottom} C ${cx(a)} ${bottom + drop}, ${cx(b)} ${bottom + drop}, ${cx(b)} ${bottom + 3}`;
}

export function ListView({ layer }: { layer: ListLayer }) {
  const { t } = useLang();
  const n = layer.nodes.length;
  const slotOf = new Map(layer.nodes.map((nd, i) => [nd.id, i]));
  const hasNull = !!layer.nullSlot || !!layer.nullDropId || (layer.pointers ?? []).some((p) => p.node === null);
  const slots = n + (hasNull ? 1 : 0);
  const width = Math.max(1, slots) * (W + G) - G;
  const height = PAD_TOP + H + PAD_BOTTOM;
  const x = (i: number) => i * (W + G);

  const arrows: { d: string; dashed?: boolean; key: string }[] = [];
  const nullBadges: number[] = [];
  const addArrows = (map: Record<number, number | null> | undefined, dashed: boolean) => {
    if (!map) return;
    for (const [from, to] of Object.entries(map)) {
      const a = slotOf.get(Number(from));
      if (a === undefined) continue;
      if (to === null) {
        if (!dashed) nullBadges.push(a);
        continue;
      }
      const b = slotOf.get(to);
      if (b === undefined) continue;
      arrows.push({ d: arrowPath(a, b), dashed, key: `${dashed ? 'x' : 'n'}${from}` });
    }
  };
  addArrows(layer.next, false);
  addArrows(layer.extra, true);

  // stack pointer labels that share a slot
  const level: Record<number, number> = {};
  const ptrs = (layer.pointers ?? []).map((p) => {
    const slot = p.node === null ? n : (slotOf.get(p.node) ?? -1);
    const lv = level[slot] ?? 0;
    level[slot] = lv + 1;
    return { ...p, slot, lv };
  });
  const ptrRows = Math.max(1, ...Object.values(level), 1);

  return (
    <div className="layer layer-list">
      <div className="layer-label">{t(layer.label)}</div>
      <div className="list-scroll">
        <div className="list-wrap" style={{ width }}>
          <div className="pointer-row" style={{ height: ptrRows * 22 + 8 }}>
            {ptrs
              .filter((p) => p.slot >= 0)
              .map((p) => (
                <div key={p.name} className={`pointer pointer-${p.color ?? 'a'}`} style={{ left: x(p.slot) + W / 2, bottom: p.lv * 22 }}>
                  <span>{p.name}</span>
                  <i />
                </div>
              ))}
          </div>
          <div className="list-body" style={{ height }}>
            <svg className="list-arrows" width={width} height={height} aria-hidden>
              <defs>
                <marker id={`ah-${layer.id}`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M0,0 L8,4 L0,8 z" fill="currentColor" />
                </marker>
              </defs>
              {arrows.map((a) => (
                <path key={a.key} d={a.d} className={a.dashed ? 'arrow dashed' : 'arrow'} markerEnd={`url(#ah-${layer.id})`} />
              ))}
            </svg>
            {layer.nodes.map((nd, i) => {
              const mark = layer.marks?.[nd.id];
              return (
                <Node
                  key={nd.id}
                  x={x(i)}
                  cls={mark ? `mark-${mark}` : ''}
                  label={String(nd.value)}
                  dragId={layer.dragPrefix && layer.dragMask?.[nd.id] !== false ? `${layer.dragPrefix}:${nd.id}` : undefined}
                  dropId={layer.dropPrefix && layer.dropMask?.[nd.id] !== false ? `${layer.dropPrefix}:${nd.id}` : undefined}
                >
                  <span>{nd.value}</span>
                  {nullBadges.includes(i) && <em className="null-badge">∅</em>}
                </Node>
              );
            })}
            {hasNull && <NullSlot x={x(n)} dropId={layer.nullDropId} />}
          </div>
        </div>
      </div>
    </div>
  );
}
