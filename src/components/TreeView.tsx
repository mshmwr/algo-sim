import type { ReactNode } from 'react';
import type { TreeLayer } from '../core/types';
import { useLang } from '../i18n';
import { useDraggable, useDroppable } from './drag';

const D = 38; // node diameter
const GX = 46; // horizontal slot width
const GY = 66; // vertical level gap
const TOP = 26; // room for pointer labels

function TNode({ cls, dragId, dropId, label, x, y, children }: { cls: string; dragId?: string; dropId?: string; label: string; x: number; y: number; children: ReactNode }) {
  const d = useDraggable(dragId, label);
  const z = useDroppable(dropId);
  return (
    <div className={['tnode', cls, d.className, z.className].filter(Boolean).join(' ')} style={{ left: x - D / 2, top: y - D / 2, width: D, height: D }} {...d.attrs} {...z.attrs}>
      {children}
    </div>
  );
}

export function TreeView({ layer }: { layer: TreeLayer }) {
  const { t } = useLang();
  // in-order index → x, depth → y
  const pos = new Map<number, { x: number; y: number }>();
  let k = 0;
  let maxDepth = 0;
  const visit = (id: number | null, depth: number) => {
    if (id === null || id === undefined) return;
    visit(layer.left[id] ?? null, depth + 1);
    pos.set(id, { x: k++ * GX + GX / 2, y: TOP + depth * GY + D / 2 });
    maxDepth = Math.max(maxDepth, depth);
    visit(layer.right[id] ?? null, depth + 1);
  };
  if (layer.kids) {
    // n-ary: leaves left to right, parents centred over their children
    const place = (id: number, depth: number): number => {
      maxDepth = Math.max(maxDepth, depth);
      const cs = layer.kids![id] ?? [];
      const x = cs.length ? cs.map((c) => place(c, depth + 1)).reduce((a, b, _i, arr) => a + b / arr.length, 0) : k++ * GX + GX / 2;
      pos.set(id, { x, y: TOP + depth * GY + D / 2 });
      return x;
    };
    if (layer.root !== null) place(layer.root, 0);
  } else visit(layer.root, 0);
  const width = Math.max(1, k) * GX;
  const height = TOP + maxDepth * GY + D + 22;
  const byId = new Map(layer.nodes.map((n) => [n.id, n]));
  const edges: { x1: number; y1: number; x2: number; y2: number; key: string; ghost: boolean }[] = [];
  for (const [id, p] of pos) {
    for (const c of layer.kids ? (layer.kids[id] ?? []) : [layer.left[id], layer.right[id]]) {
      if (c === null || c === undefined) continue;
      const q = pos.get(c);
      if (q) edges.push({ x1: p.x, y1: p.y, x2: q.x, y2: q.y, key: `${id}-${c}`, ghost: !!byId.get(c)?.ghost });
    }
  }
  const ptrLevel: Record<number, number> = {};
  return (
    <div className="layer layer-tree">
      <div className="layer-label">{t(layer.label)}</div>
      <div className="tree-scroll">
        <div className="tree-wrap" style={{ width, height }}>
          <svg className="tree-edges" width={width} height={height} aria-hidden>
            {edges.map((e) => (
              <line key={e.key} x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} className={e.ghost ? 'ghost' : ''} />
            ))}
          </svg>
          {layer.nodes.map((n) => {
            const p = pos.get(n.id);
            if (!p) return null;
            const mark = layer.marks?.[n.id];
            return (
              <TNode
                key={n.id}
                x={p.x}
                y={p.y}
                cls={[n.ghost ? 'ghost' : '', mark ? `mark-${mark}` : ''].filter(Boolean).join(' ')}
                label={String(n.value)}
                dragId={layer.dragPrefix && layer.dragMask?.[n.id] !== false ? `${layer.dragPrefix}:${n.id}` : undefined}
                dropId={layer.dropPrefix && layer.dropMask?.[n.id] !== false ? `${layer.dropPrefix}:${n.id}` : undefined}
              >
                <span>{n.ghost ? '?' : n.value}</span>
                {layer.notes?.[n.id] !== undefined && <em className="tnote">{layer.notes[n.id]}</em>}
              </TNode>
            );
          })}
          {(layer.pointers ?? []).map((ptr) => {
            const p = pos.get(ptr.node);
            if (!p) return null;
            const lv = ptrLevel[ptr.node] ?? 0;
            ptrLevel[ptr.node] = lv + 1;
            return (
              <div key={ptr.name} className={`pointer tpointer pointer-${ptr.color ?? 'a'}`} style={{ left: p.x, top: p.y - D / 2 - 22 - lv * 20 }}>
                <span>{ptr.name}</span>
                <i />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
