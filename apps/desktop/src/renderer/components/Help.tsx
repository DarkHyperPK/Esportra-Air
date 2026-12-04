// The "?" popover (2 Dec redesign): the one place longer words live. A panel keeps one short line;
// anything that explains more goes in here. Never put the only explanation of an error or a warning
// in a popover: errors stay visible.
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

export function Help({ label, children, align = 'left' }: { label: string; children: ReactNode; align?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); } };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc, true);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc, true); };
  }, [open]);
  return (
    <span ref={box} className="help">
      <button type="button" className="q" aria-label={`About ${label}`} aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>?</button>
      {open && <span id={id} role="note" className={`pop ${align}`}>{children}</span>}
    </span>
  );
}
