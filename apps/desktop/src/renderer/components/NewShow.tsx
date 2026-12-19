// New show (3 Dec redesign, mock 01b): one small dialog. Pick the game and name the show; Air makes the event and its
// match (Valorant) or lobby (PUBG MOBILE) with working defaults and opens the Show screen.
import { useRef, useState } from 'react';
import type { Snapshot } from '../../shared/api.ts';
import { PICKABLE_GAMES, type GameId } from '../../shared/games.ts';
import { subjectOf } from '../../shared/show-status.ts';
import { air } from '../bridge.ts';
import type { Run } from '../App.tsx';
import { useEscape } from './Dialogs.tsx';

const BADGE: Record<string, string> = { valorant: 'V', pubgm: 'P' };

export function GameChip({ game, name }: { game: string | null; name: string }) {
  return <span className={`game-chip ${game ?? ''}`}>{name}</span>;
}

export function NewShowDialog({ s, run, close, opened }: { s: Snapshot; run: Run; close: () => void; opened: (eventId: string | null) => void }) {
  const ref = useEscape(close);
  const first = PICKABLE_GAMES.find((g) => g.id === s.game?.id)?.id ?? PICKABLE_GAMES[0]!.id;
  const [game, setGame] = useState<GameId>(first);
  const [name, setName] = useState('');
  const [hint, setHint] = useState(false);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLInputElement>(null);
  const create = async () => {
    if (!name.trim()) { setHint(true); box.current?.focus(); return; }
    setBusy(true);
    let id: string | null = null;
    const ok = await run(async () => { const snap = await air.newShow({ game, name }); id = subjectOf(snap)?.event?.id ?? null; return snap; });
    setBusy(false);
    if (ok) { close(); opened(id); }
  };
  return (
    <div className="scrim center" onClick={(e) => e.target === e.currentTarget && !busy && close()}>
      <form className="dialog new-show" role="dialog" aria-modal="true" aria-label="New show" ref={ref as never} onSubmit={(e) => { e.preventDefault(); void create(); }}>
        <header className="sheet-head"><h2 className="title-lg">New show</h2><span className="grow" /><button type="button" className="btn quiet small" onClick={close} aria-label="Close">✕</button></header>
        <div className="stack" style={{ gap: 8 }}>
          <span className="cap">Game</span>
          <div className="game-pick" role="radiogroup" aria-label="Game">
            {PICKABLE_GAMES.filter((g) => g.available).map((g) => {
              const locked = !!s.gameLocked && s.game?.id !== g.id;
              return (
                <button key={g.id} type="button" role="radio" aria-checked={game === g.id} disabled={!g.available || locked} className={`game-card ${g.id}`} onClick={() => setGame(g.id)} title={locked ? 'Stop game data first' : undefined}>
                  <span className="badge">{BADGE[g.id] ?? g.name.slice(0, 1)}</span><b>{g.name}</b>
                </button>
              );
            })}
          </div>
          {s.gameLocked && <p className="faint t-xs">{s.gameLocked}</p>}
        </div>
        <label className="stack" style={{ gap: 8 }}>
          <span className="cap">Name</span>
          <input ref={box} className="cell" autoFocus value={name} onChange={(e) => { setName(e.target.value); setHint(false); }} placeholder={game === 'pubgm' ? 'Spring Clash · Qualifiers' : 'Summer Finals'} maxLength={60} aria-label="Show name" />
          {hint && <span className="t-xs" role="status" style={{ color: 'var(--amber)' }}>Name the show first.</span>}
        </label>
        <div className="row-gap" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn quiet" onClick={close}>Cancel</button>
          <button className="btn primary" disabled={busy}>{busy ? 'Creating…' : 'Create'}</button>
        </div>
      </form>
    </div>
  );
}
