import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { plainText } from './knowledge';

/** ტექსტს წინადადების ბოლოს წყვეტს; ფორმულა, ბმული და გამუქებული სიტყვა ადგილზე რჩება. */
export function shorten(nodes: ReactNode, max: number): ReactNode {
  let left = max, over = false;
  const cut = (n: ReactNode): ReactNode => {
    if (over || n === null || n === undefined || typeof n === 'boolean') return null;
    if (typeof n === 'string' || typeof n === 'number') { const s = String(n); if (s.length < left) { left -= s.length; return s; } const ends = [...s.matchAll(/[.!?](?=\s|$)/g)].map((m) => m.index + 1), end = ends.find((i) => i >= left) ?? ends[ends.length - 1]; if (end === undefined) { left = Math.min(left, 1); return s; } over = true; return s.slice(0, end); }
    if (Array.isArray(n)) return Children.toArray(n).map(cut);
    if (!isValidElement(n)) return n; const e = n as ReactElement<{ children?: ReactNode }>; if (e.type === 'table' || e.type === 'pre') return null;
    if (!plainText(e)) return e; const { children } = e.props; return typeof e.type === 'string' || children !== undefined ? cloneElement(e, {}, cut(children)) : e;
  };
  return cut(nodes);
}
