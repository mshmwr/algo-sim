import type { ReactNode } from 'react';
import type { GraphLayer } from '../core/types';
import { useLang } from '../i18n';
import { useDraggable, useDroppable } from './drag';

const D = 38;
const SIZE = 260;
const PAD = 30;

function GNode({ cls, dragId, dropId, label, x, y, children }: { cls: string; dragId?: string; dropId?: string; label: string; x: number; y: number; children: ReactNode }) {
  const d = useDraggable(dragId, label);
  const z = useDroppable(dropId);
  return (
    <div className={['tnode', cls, d.className, z.className].filter(Boolean).join(' ')} style={{ left: x - D / 2, top: y - D / 2, width: D, height: D }} {...d.attrs} {...z.attrs}>
      {children}
    </div>
  );
}

export function GraphView({ layer }: { layer: GraphLayer }) {
  const { t } = useLang();
  const n = layer.nodes.length;
  const pos = new Map<number, { x: number; y: number }>();
  layer.nodes.forEach((nd, i) => {
    const p = layer.pos?.[nd.id];
    if (p) pos.set(nd.id, { x: PAD + p.x * (SIZE - 2 * PAD), y: PAD + p.y * (SIZE - 2 * PAD) });
    else {
      const a = -Math.PI / 2 + (2 * Math.PI * i) / Math.max(1, n);
      const r = n <= 1 ? 0 : SIZE / 2 - PAD;
      pos.set(nd.id, { x: SIZE / 2 + r * Math.cos(a), y: SIZE / 2 + r * Math.sin(a) });
    }
  });
  const mid = `gah-${layer.id}`;
  return (
    <div className="layer layer-tree layer-graph">
      <div className="layer-label">{t(layer.label)}</div>
      <div className="tree-scroll">
        <div className="tree-wrap" style={{ width: SIZE, height: SIZE + 12 }}>
          <svg className="graph-edges" width={SIZE} height={SIZE} aria-hidden>
            <defs>
              <marker id={mid} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,0 L8,4 L0,8 z" fill="currentColor" />
              </marker>
            </defs>
            {layer.edges.map((e, i) => {
              const p = pos.get(e.a);
              const q = pos.get(e.b);
              if (!p || !q) return null;
              const dx = q.x - p.x;
              const dy = q.y - p.y;
              const len = Math.hypot(dx, dy) || 1;
              const k = D / 2 + 2;
              const x1 = p.x + (dx / len) * k;
              const y1 = p.y + (dy / len) * k;
              const x2 = q.x - (dx / len) * (k + (layer.directed ? 2 : 0));
              const y2 = q.y - (dy / len) * (k + (layer.directed ? 2 : 0));
              return (
                <g key={i}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  className={[e.mark ? `e-${e.mark}` : '', e.dashed ? 'dashed' : ''].filter(Boolean).join(' ')}
                  markerEnd={layer.directed ? `url(#${mid})` : undefined}
                />
                {e.label !== undefined && (
                  <text x={(x1 + x2) / 2 - (dy / len) * 9} y={(y1 + y2) / 2 + (dx / len) * 9} className={`elabel${e.mark ? ` e-${e.mark}` : ''}`}>
                    {e.label}
                  </text>
                )}
                </g>
              );
            })}
          </svg>
          {layer.nodes.map((nd) => {
            const p = pos.get(nd.id)!;
            const mark = layer.marks?.[nd.id];
            return (
              <GNode
                key={nd.id}
                x={p.x}
                y={p.y}
                cls={mark ? `mark-${mark}` : ''}
                label={String(nd.value)}
                dragId={layer.dragPrefix && layer.dragMask?.[nd.id] !== false ? `${layer.dragPrefix}:${nd.id}` : undefined}
                dropId={layer.dropPrefix && layer.dropMask?.[nd.id] !== false ? `${layer.dropPrefix}:${nd.id}` : undefined}
              >
                <span>{nd.value}</span>
                {layer.notes?.[nd.id] !== undefined && <em className="tnote">{layer.notes[nd.id]}</em>}
              </GNode>
            );
          })}
        </div>
      </div>
    </div>
  );
}
