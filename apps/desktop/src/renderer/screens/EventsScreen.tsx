// Shows (3 Dec redesign, mocks 01 and 01b): the home. Every event is a show card with its game, what it needs and when it is
// on air; opening one switches the game when nothing is live and lands on its Show screen. New show is one small dialog.
// Esportra tournaments without a show on this PC are listed too; opening one of their matches makes the show.
import { useState } from 'react';
import type { Match } from '../../shared/api.ts';
import type { EsportraMatch } from '../../shared/esportra.ts';
import { PICKABLE_GAMES } from '../../shared/games.ts';
import { isOnAir, subjectOf } from '../../shared/show-status.ts';
import { air } from '../bridge.ts';
import type { PageProps } from '../App.tsx';
import { StageLight } from '../components/FirstRun.tsx';
import { EventLogo } from './EventScreen.tsx';
import { OpenEventFile } from '../components/EventFileUi.tsx';
import { AccessRequest } from '../components/AccessRequest.tsx';
import { GameChip } from '../components/NewShow.tsx';
import { ShowScreen, type ShowCommand } from './ShowScreen.tsx';

export type EventTab = 'matches' | 'branding' | 'talent';
/** Which show is open: a local event id, `esp:<tournament id>` for an Esportra tournament, or none (the list). */
export interface EventView { id: string | null; tab: EventTab }

const when = (iso: string | null, createdAt = 0) => {
  const d = iso ? new Date(iso) : createdAt ? new Date(createdAt) : null;
  if (!d) return '—';
  const today = new Date().toDateString() === d.toDateString();
  return today ? `Today ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}` : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
};

export function EventsScreen({ s, run, go, askCapture, openFix, openSignIn, view, setView, openShow, openRemote, newShow, command, goLive }: Pick<PageProps, 's' | 'run' | 'go' | 'askCapture' | 'openFix' | 'openSignIn'> & {
  view: EventView; setView: (v: EventView) => void; openShow: (eventId: string) => void; openRemote: (e: EsportraMatch) => void; newShow: () => void; command: ShowCommand; goLive: () => void;
}) {
  const known = new Set(s.matches.map((m: Match) => m.source?.matchId).filter(Boolean));
  const remote = s.esportra.matches.filter((e) => e.supported && !known.has(e.id) && e.status !== 'completed' && e.status !== 'cancelled');
  const tournaments = [...new Map(remote.filter((e) => !s.events.some((ev) => ev.tournamentId === e.tournamentId)).map((e) => [e.tournamentId, e.tournament])).entries()];

  if (view.id?.startsWith('esp:')) {
    const tid = view.id.slice(4);
    const name = tournaments.find(([id]) => id === tid)?.[1] ?? 'Esportra tournament';
    return <EsportraTournament s={s} name={name} matches={remote.filter((e) => e.tournamentId === tid)} back={() => setView({ id: null, tab: 'matches' })} openRemote={openRemote} />;
  }
  const event = view.id ? s.events.find((e) => e.id === view.id) ?? null : null;
  if (event) {
    return <ShowScreen s={s} run={run} go={go} askCapture={askCapture} openFix={openFix} openSignIn={openSignIn} event={event} command={command} goLive={goLive}
      remote={remote.filter((e) => event.tournamentId && e.tournamentId === event.tournamentId)} openRemote={openRemote} back={() => setView({ id: null, tab: 'matches' })} />;
  }
  return <ShowsHome s={s} run={run} openSignIn={openSignIn} tournaments={tournaments} remoteCount={(tid) => remote.filter((e) => e.tournamentId === tid).length} openShow={openShow} openTournament={(id) => setView({ id: `esp:${id}`, tab: 'matches' })} newShow={newShow} />;
}

function ShowsHome({ s, run, openSignIn, tournaments, remoteCount, openShow, openTournament, newShow }: Pick<PageProps, 's' | 'run' | 'openSignIn'> & { tournaments: Array<[string, string]>; remoteCount: (tid: string) => number; openShow: (id: string) => void; openTournament: (id: string) => void; newShow: () => void }) {
  const [filter, setFilter] = useState<string>('all');
  const sub = subjectOf(s);
  const liveEvent = sub && isOnAir(s) ? sub.event?.id ?? null : null;
  if (!s.events.length && !tournaments.length) {
    return (
      <div className="empty first-show">
        <StageLight />
        <div className="first-show-body">
          <h2 className="title-lg">Set up your first show</h2>
          <p className="muted">Pick the game and name it. Air makes the rest with working defaults.</p>
          <div className="fr-actions" style={{ justifyContent: 'center' }}><button className="btn primary big" onClick={newShow}>New show</button></div>
          <OpenEventFile run={run} />
          {s.esportra.state === 'signed-out' && <button className="btn quiet" onClick={openSignIn}>Sign in to load your Esportra tournaments</button>}
          {s.esportra.state === 'denied' && <div style={{ textAlign: 'left', maxWidth: 520, margin: '0 auto' }}><AccessRequest e={s.esportra} run={run} /></div>}
        </div>
      </div>
    );
  }
  const cards = s.shows.filter((c) => filter === 'all' || c.game === filter || (!c.game && filter === s.game?.id));
  const on = cards.filter((c) => c.eventId === liveEvent).length;
  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="between">
        <div className="row-gap" style={{ alignItems: 'baseline', gap: 12 }}><h1 className="title-lg">Shows</h1><span className="faint t-sm">{s.shows.length} show{s.shows.length === 1 ? '' : 's'}{on ? ` · ${on} on air` : ''}</span></div>
        <div className="row-gap">
          <div className="seg" role="radiogroup" aria-label="Game">
            <button role="radio" aria-checked={filter === 'all'} onClick={() => setFilter('all')}>All</button>
            {PICKABLE_GAMES.filter((g) => g.available).map((g) => <button key={g.id} role="radio" aria-checked={filter === g.id} onClick={() => setFilter(g.id)}>{g.name}</button>)}
          </div>
          <OpenEventFile run={run} />
        </div>
      </div>
      <div className="show-cards">
        <button type="button" className="show-new" onClick={newShow} aria-label="New show"><span className="plus">+</span><b>New show</b></button>
        {cards.map((c) => {
          const live = c.eventId === liveEvent;
          const event = s.events.find((e) => e.id === c.eventId)!;
          return (
            <button key={c.eventId} className={`card show-card ${live ? 'on-air' : ''}`} onClick={() => openShow(c.eventId)} aria-label={`Open ${c.name}`} aria-current={sub?.event?.id === c.eventId ? 'true' : undefined}>
              <span className="show-card-top">
                {c.gameName ? <GameChip game={c.game} name={c.gameName} /> : <span />}
                <span className={`status ${live ? 'live' : c.status}`}><i className="dot" />{live ? 'On air' : c.status === 'ready' ? 'Ready' : c.status === 'needs' ? 'Needs you' : ''}</span>
              </span>
              <span className="show-card-name"><EventLogo s={s} path={event.logo} size={36} name={event.name} accent={event.accent} /><b>{c.name}</b></span>
              <span className="muted t-sm">{c.line}</span>
              <span className="show-card-foot"><span className="faint t-xs">{c.detail}</span><span className="open">Open →</span></span>
            </button>
          );
        })}
        {filter === 'all' && tournaments.map(([tid, name]) => (
          <button key={tid} className="card show-card" onClick={() => openTournament(tid)} aria-label={`Open ${name}`}>
            <span className="show-card-top"><span className="game-chip valorant">Valorant</span><span className="status idle"><i className="dot" />From Esportra</span></span>
            <span className="show-card-name"><EventLogo s={s} path="" size={36} name={name} accent="#f43f5e" /><b>{name}</b></span>
            <span className="muted t-sm">{remoteCount(tid)} match{remoteCount(tid) === 1 ? '' : 'es'} to set up</span>
            <span className="show-card-foot"><span className="faint t-xs">Teams and best-of come from Esportra</span><span className="open">Open →</span></span>
          </button>
        ))}
      </div>
      {s.esportra.state === 'signed-out'
        ? <button className="btn quiet" style={{ alignSelf: 'flex-start' }} onClick={openSignIn}>Sign in to load your Esportra tournaments</button>
        : s.esportra.state === 'denied'
          ? <AccessRequest e={s.esportra} run={run} />
          : <button className="btn quiet small" style={{ alignSelf: 'flex-start' }} onClick={() => void run(() => air.esportraRefresh())}>Refresh from Esportra</button>}
    </div>
  );
}

function EsportraTournament({ s, name, matches, back, openRemote }: { s: PageProps['s']; name: string; matches: EsportraMatch[]; back: () => void; openRemote: (e: EsportraMatch) => void }) {
  return (
    <div className="stack" style={{ gap: 18 }}>
      <nav className="crumb-back"><button className="btn quiet small" onClick={back}>← Events</button></nav>
      <header className="row-gap" style={{ gap: 16 }}><EventLogo s={s} path="" size={52} name={name} accent="#f43f5e" /><div><h1 className="title-lg">{name}</h1><p className="muted">From Esportra. Open a match to set it up; the event is made on this PC then.</p></div></header>
      <div className="lst">
        {matches.map((e) => (
          <div key={e.id} className="li ev-match">
            <span className="mono t-sm">{when(e.scheduledAt)}</span>
            <button className="ev-match-open" onClick={() => openRemote(e)}><b>{e.teamA}</b><span className="faint">vs</span><b>{e.teamB}</b></button>
            <span className="muted t-sm">Bo{e.bestOf}</span>
            <span className="state"><i className="dot off" />In Esportra</span>
            <button className="btn small" onClick={() => openRemote(e)}>Open</button>
          </div>
        ))}
      </div>
    </div>
  );
}
