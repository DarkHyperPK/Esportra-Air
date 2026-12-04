import { useEffect, useState, type ReactNode } from 'react';
import { PAGE_NAME, PAGE_ORDER, railOf } from '../../shared/menu.ts';
import type { Page, Snapshot } from '../../shared/api.ts';
import { PICKABLE_GAMES } from '../../shared/games.ts';
import { air } from '../bridge.ts';
import type { Run } from '../App.tsx';
import { ICONS, LOGO } from './ui.tsx';
import { ctaOf } from '../../shared/show-status.ts';
import { useOnAirClock } from './GoLive.tsx';

/** The menu (3 Dec redesign): Shows (the old Events home), Live, Teams/Players, Graphics (HUD library and Graphics studio together), Settings. Help is the top bar's "?". */

export { PAGE_NAME, PAGE_ORDER, railOf };

export type StatusId = 'feed' | 'obs' | 'esportra' | 'graphics';

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

const zone = () => new Intl.DateTimeFormat('en', { timeZoneName: 'short' }).formatToParts(new Date()).find((p) => p.type === 'timeZoneName')?.value ?? '';

/** Health of each connection: one word and one dot, never colour alone. */
export function statusOf(s: Snapshot): Record<StatusId, { dot: 'ok' | 'warn' | 'bad' | 'off'; label: string; value: string }> {
  const feed = s.feed.state === 'live' ? (s.feed.paused ? 'Paused' : 'Live') : s.feed.state === 'waiting' ? 'Waiting' : s.feed.state === 'unavailable' ? 'Unavailable' : 'Off';
  return {
    feed: { label: 'Game data', value: feed, dot: s.feed.state === 'live' && !s.feed.paused ? 'ok' : s.feed.state === 'off' ? 'off' : s.feed.state === 'unavailable' ? 'bad' : 'warn' },
    obs: { label: 'OBS', value: s.obs.state === 'connected' ? 'Connected' : s.obs.state === 'error' ? 'Error' : 'Not connected', dot: s.obs.state === 'connected' ? 'ok' : s.obs.state === 'error' ? 'bad' : 'warn' },
    esportra: { label: 'Esportra', value: s.esportra.state === 'signed-out' ? 'Signed out' : s.esportra.state === 'online' ? 'Signed in' : s.esportra.state === 'offline' ? 'Offline' : 'No access', dot: s.esportra.state === 'online' ? 'ok' : s.esportra.state === 'signed-out' ? 'off' : 'warn' },
    graphics: { label: 'Graphics', value: s.engine.state === 'running' ? 'Running' : s.engine.state === 'starting' ? 'Starting' : 'Stopped', dot: s.engine.state === 'running' ? 'ok' : s.engine.state === 'starting' ? 'warn' : 'bad' },
  };
}

/** The game for the whole app: a small menu beside the product name, locked while a show is live. */
function GameSwitcher({ s, run }: { s: Snapshot; run: Run }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent | MouseEvent) => { if (!(e instanceof KeyboardEvent) || e.key === 'Escape') setOpen(false); };
    const t = setTimeout(() => window.addEventListener('click', close));
    window.addEventListener('keydown', close);
    return () => { clearTimeout(t); window.removeEventListener('click', close); window.removeEventListener('keydown', close); };
  }, [open]);
  return (
    <div className="game-switch">
      <button className="game-btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>{s.game?.name ?? 'Choose a game'}<span aria-hidden="true">▾</span></button>
      {open && (
        <div className="game-menu" role="menu" aria-label="Game for the whole app" onClick={(e) => e.stopPropagation()}>
          <p className="faint">Game for the whole app</p>
          {PICKABLE_GAMES.map((g) => (
            <button key={g.id} role="menuitemradio" aria-checked={s.game?.id === g.id} disabled={!g.available || (!!s.gameLocked && s.game?.id !== g.id)} onClick={async () => { if (await run(() => air.chooseGame(g.id))) setOpen(false); }}>
              <span>{g.name}</span><span className="faint">{!g.available ? 'Coming later' : s.game?.id === g.id ? '✓' : ''}</span>
            </button>
          ))}
          <p className="faint">{s.gameLocked ?? 'Each game has its own matches; switching hides the others.'}</p>
        </div>
      )}
    </div>
  );
}

export function TopBar({ s, page, open, search, help, run, back, show, goLive }: { s: Snapshot | null; page?: Page; open?: (id: StatusId) => void; search?: () => void; help?: () => void; run?: Run; back?: { can: boolean; go: () => void; to: string }; show?: string | null; goLive?: () => void }) {
  const now = useClock();
  const status = s ? statusOf(s) : null;
  return (
    <header className="topbar">
      <span className="brand">{LOGO}Esportra Air</span>
      {s && run && <GameSwitcher s={s} run={run} />}
      {back && <button type="button" className="btn quiet small topbar-back" disabled={!back.can} onClick={back.go} aria-label={back.can ? `Back to ${back.to}` : 'Back'} title={back.can ? `Back to ${back.to} (Alt ←)` : 'Nothing to go back to'}>←<span className="topbar-back-text"> Back</span></button>}
      {page && (
        <nav className="crumbs" aria-label="You are here">
          <span className="crumb-seg"><span className="sep">/</span><span className="crumb-page">{PAGE_NAME[railOf(page)]}</span></span>
          {show && <span className="crumb-seg crumb-show"><span className="sep">/</span><b title={show}>{show}</b></span>}
        </nav>
      )}
      {!page && <span className="spacer" />}
      {status && open && (
        <div className="chips" aria-label="Connections">
          {(Object.keys(status) as StatusId[]).map((id) => (
            <button key={id} className={`chip ${status[id].dot}`} onClick={() => open(id)} aria-label={`${status[id].label}: ${status[id].value}. Details`} title={`${status[id].label}: ${status[id].value}`}>
              <span className={`dot ${status[id].dot}`} /><span className="k">{status[id].label}</span><span className="v">{status[id].value}</span>
            </button>
          ))}
        </div>
      )}
      {search && <button className="search-btn" onClick={search} aria-keyshortcuts="Control+K" aria-label="Search and go to"><span className="label">Search and go to…</span><span className="kbd">Ctrl K</span></button>}
      {help && <button className="icon-btn" onClick={help} aria-label="Help and keyboard shortcuts" aria-keyshortcuts="?" title="Help and keyboard shortcuts (?)">?</button>}
      {s && goLive && <GoLiveButton s={s} onClick={goLive} />}
      <span className="clock" aria-label="Local time">{now.toLocaleTimeString('en-GB')} {zone()}</span>
    </header>
  );
}

/** The permanent Go live button (3 Dec): how many cards are ready, then Go live; once the show is on air, the red On air with its clock. */
export function GoLiveButton({ s, onClick }: { s: Snapshot; onClick: () => void }) {
  const cta = ctaOf(s);
  const clock = useOnAirClock(s);
  if (cta.tone === 'live') {
    return <button className="golive-cta on-air" onClick={onClick} aria-label={`On air${clock.text ? `, ${clock.text}` : ''}. Open Go live`}><i className="rec" aria-hidden="true" /><b>On air</b>{clock.text && <span className="mono">{clock.text}</span>}</button>;
  }
  return (
    <button className={`golive-cta ${cta.tone}`} onClick={onClick} disabled={false} aria-label={`Go live. ${cta.sub}`}>
      <span className="cta-chip"><i className={`dot ${cta.tone === 'ready' ? 'ok' : cta.tone === 'needs' ? 'warn' : 'off'}`} />{cta.sub}</span>
      <b className="cta-go">Go live</b>
    </button>
  );
}

/** The menu: Shows and Live lead, then Teams/Players and Graphics; Settings sits at the bottom. */
export function Rail({ page, go, onAir }: { page: Page; go: (p: Page) => void; onAir: boolean }) {
  const current = railOf(page);
  const item = (id: Page, label: string, icon: ReactNode, extra?: ReactNode) => (
    <button key={id} aria-current={current === id ? 'page' : undefined} onClick={() => go(id)} aria-label={label}>
      {icon}
      <span>{label.includes('/') ? <>{label.split('/')[0]}/<br />{label.split('/')[1]}</> : label}</span>
      {extra}
    </button>
  );
  return (
    <nav className="rail" aria-label="Main">
      {item('event', 'Shows', ICONS.scenes)}
      <button className={`rail-live ${onAir ? 'on-air' : ''}`} aria-current={current === 'console' ? 'page' : undefined} onClick={() => go('console')} aria-label={onAir ? 'Live, game data is live' : 'Live'}>
        {ICONS.console}
        Live
        {onAir && <span className="air-dot" aria-hidden="true" />}
      </button>
      <span className="rail-rule" aria-hidden="true" />
      {item('teams', 'Teams/Players', ICONS.teams)}
      {item('library', 'Graphics', ICONS.studio)}
      <span className="spacer" />
      {item('settings', 'Settings', ICONS.setup)}
    </nav>
  );
}

/** Every page opens the same way: what it is, one line on what you do there, and its actions. */
export function PageHeader({ eyebrow, title, children, actions }: { eyebrow?: string; title: ReactNode; children?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="page-head">
      <div className="text">
        {eyebrow && <span className="cap">{eyebrow}</span>}
        <h1 className="title-lg">{title}</h1>
        {children && <p className="lead">{children}</p>}
      </div>
      {actions && <div className="actions">{actions}</div>}
    </header>
  );
}
