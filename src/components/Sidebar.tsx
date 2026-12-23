import { useEffect, useRef, useState } from 'react';
import { CATEGORIES } from '../core/categories';
import type { CategoryId } from '../core/types';
import { ui, useLang } from '../i18n';
import { problemsIn } from '../problems';
import { statusOf, type ProgressMap } from '../progress';
import { href } from '../router';

interface Props {
  progress: ProgressMap;
  currentId: string;
  currentCat: CategoryId;
  open: boolean;
  onClose: () => void;
}

/** Course outline: every category with its solved count, expandable to its problems. */
export function Sidebar({ progress, currentId, currentCat, open, onClose }: Props) {
  const { t } = useLang();
  const [expanded, setExpanded] = useState<Set<CategoryId>>(() => new Set([currentCat]));
  const navRef = useRef<HTMLElement>(null);

  // opening another category's problem expands that category
  useEffect(() => {
    setExpanded((s) => (s.has(currentCat) ? s : new Set([...s, currentCat])));
  }, [currentCat]);

  // bring the current problem into view inside the sidebar
  useEffect(() => {
    const nav = navRef.current;
    const row = nav?.querySelector<HTMLElement>('.sb-item.on');
    if (!nav || !row) return;
    const top = row.getBoundingClientRect().top - nav.getBoundingClientRect().top + nav.scrollTop;
    if (top < nav.scrollTop || top > nav.scrollTop + nav.clientHeight - 40) nav.scrollTop = top - nav.clientHeight / 3;
  }, [currentId, expanded]);

  const toggle = (id: CategoryId) =>
    setExpanded((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <>
      {open && <div className="sb-backdrop" onClick={onClose} aria-hidden />}
      <nav className={`sidebar${open ? ' open' : ''}`} ref={navRef} aria-label={t(ui.problemList)}>
        <div className="sb-top">
          <b>{t(ui.problemList)}</b>
          <button className="icon-btn" onClick={onClose} aria-label={t(ui.closeList)}>
            ✕
          </button>
        </div>
        {CATEGORIES.map((c) => {
          const items = problemsIn(c.id);
          const solved = items.filter((p) => progress[p.id]?.solved).length;
          const isOpen = expanded.has(c.id);
          return (
            <div key={c.id} className={`sb-cat${c.id === currentCat ? ' current' : ''}`}>
              <button className="sb-head" onClick={() => toggle(c.id)} aria-expanded={isOpen}>
                <span className="sb-caret">{isOpen ? '▾' : '▸'}</span>
                <span className="sb-name">{t(c.name)}</span>
                <span className={`sb-count${solved === items.length && items.length ? ' full' : ''}`}>
                  {solved}/{items.length}
                </span>
                <span className="sb-bar" aria-hidden>
                  <span style={{ width: `${items.length ? (100 * solved) / items.length : 0}%` }} />
                </span>
              </button>
              {isOpen && (
                <ul className="sb-list">
                  {items.map((p) => (
                    <li key={p.id}>
                      <a className={`sb-item${p.id === currentId ? ' on' : ''}`} href={href({ page: 'problem', id: p.id, mode: 'learn' })} onClick={onClose} aria-current={p.id === currentId ? 'page' : undefined}>
                        <span className={`status-dot s-${statusOf(progress[p.id])}`} />
                        <span className="sb-num">{p.number}</span>
                        <span className="sb-title">{t(p.title)}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </nav>
    </>
  );
}
