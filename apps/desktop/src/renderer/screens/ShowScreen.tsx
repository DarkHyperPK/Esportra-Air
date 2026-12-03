// The Show screen (3 Dec redesign, mocks 02 and 03): one guided screen per show. A header with the show's name, its game
// and a More menu; four cards in a row (Teams, Setup, Connect, Go live), each with a status chip, each opening in place
// below. It reuses the panels that already exist (match teams, the veto, the lobby's Format, the observer connection,
// the roster check, the Rundown) instead of copying them. Only Teams and Connect can hold a show back; the rest has defaults.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Lobby, Snapshot } from '../../shared/api.ts';
import type { EsportraMatch } from '../../shared/esportra.ts';
import type { EventInfo } from '../../shared/model.ts';
import { gameOf } from '../../shared/games.ts';
import { cardsOf, isOnAir, subjectOf, type Card, type CardId, type Subject } from '../../shared/show-status.ts';
import { air } from '../bridge.ts';
import type { PageProps, Run } from '../App.tsx';
import { EventBranding, EventLogo, EventTalent } from './EventScreen.tsx';
import { DevicesScreen } from './DevicesScreen.tsx';
import { ObsConnection } from './SettingsScreen.tsx';
import { Results, LobbyTeamsPanel } from './LobbyScreen.tsx';
import { MatchTalent, MatchTeams, ObsStep } from '../components/MatchPanels.tsx';
import { MatchData, VetoTab } from '../components/MatchData.tsx';
import { Rundown } from '../components/Rundown.tsx';
import { RehearsePanel } from '../components/Rehearse.tsx';
import { ShowTemplatePicker } from '../components/ShowTemplates.tsx';
import { FormatTab } from '../components/br-prep/FormatTab.tsx';
import { RosterCheck } from '../components/br-prep/RosterCheck.tsx';
import { EsportraStage, StageChip } from '../components/br-prep/EsportraStage.tsx';
import { StartCards } from '../components/br-prep/StartCards.tsx';
import { useAddTeams } from '../components/br-prep/AddTeams.tsx';
import { PcobBody } from '../components/PcobPanel.tsx';
import { ObsScenesCheck } from '../components/ObsScenesCheck.tsx';
import { VmixPanel } from '../components/VmixPanel.tsx';
import { BrRundown } from '../components/BrRundown.tsx';
import { BrInsights } from '../components/BrInsights.tsx';
import { RunSheet } from '../components/br-run/RunSheet.tsx';
import { EventFileMenu, OpenEventFile } from '../components/EventFileUi.tsx';
import { Help } from '../components/Help.tsx';
import { Switch } from '../components/Editors.tsx';
import { GameChip } from '../components/NewShow.tsx';
import { useOnAirClock } from '../components/GoLive.tsx';

/** The cards, and what More opens. */
export type MoreId = 'rundown' | 'talent' | 'branding' | 'matchdata' | 'devices' | 'rehearse' | 'obs' | 'stage' | 'files' | 'run' | 'results' | 'insights';
export type ShowPanel = CardId | MoreId;
export type ShowCommand = { panel: ShowPanel; n: number; screen?: string } | null;

const PANEL_TITLE: Record<MoreId, string> = {
  rundown: 'Rundown', talent: 'Talent and sponsors', branding: 'Branding', matchdata: 'Match data', devices: 'Player PCs and cameras', rehearse: 'Rehearse', obs: 'OBS and vMix',
  stage: 'Esportra stage', files: 'Event files', run: 'Run sheet', results: 'Results', insights: 'Insights',
};

const CHIP_WORD: Record<Card['tone'], string> = { ready: 'Ready', needs: 'Needs you', idle: 'Not yet', live: 'On air' };

/** A delete button that asks once. */
function DeleteShow({ s, event, run, back }: { s: Snapshot; event: EventInfo; run: Run; back: () => void }) {
  const [sure, setSure] = useState(false);
  const items = s.matches.filter((m) => m.eventId === event.id).length + s.lobbies.filter((l) => l.eventId === event.id).length;
  if (!sure) return <button role="menuitem" className="danger" onClick={() => setSure(true)}>Delete show</button>;
  return (
    <span className="row-gap confirm menu-confirm" role="group" aria-label="Delete this show?">
      <span className="t-sm">Delete {event.name}{items ? ` and its ${items} ${items === 1 ? 'match or lobby' : 'matches and lobbies'}` : ''}?</span>
      <button className="btn small danger-solid" onClick={() => void run(async () => { await air.deleteEvent(event.id); back(); })}>Delete</button>
      <button className="btn quiet small" onClick={() => setSure(false)}>Keep</button>
    </span>
  );
}

function MoreMenu({ s, run, event, sub, lobbyGame, pick, back, addItem }: { s: Snapshot; run: Run; event: EventInfo; sub: Subject | null; lobbyGame: boolean; pick: (p: ShowPanel) => void; back: () => void; addItem: () => void }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent | MouseEvent) => { if (!(e instanceof KeyboardEvent) || e.key === 'Escape') setOpen(false); };
    const t = setTimeout(() => window.addEventListener('click', close));
    window.addEventListener('keydown', close);
    return () => { clearTimeout(t); window.removeEventListener('click', close); window.removeEventListener('keydown', close); };
  }, [open]);
  const go = (p: ShowPanel) => { setOpen(false); pick(p); };
  const m = sub?.match;
  const items: Array<[ShowPanel | 'add', string]> = lobbyGame
    ? [['rundown', 'Rundown'], ['setup', 'Format and scoring'], ['run', 'Run sheet'], ['results', 'Results'], ['insights', 'Insights'], ['stage', 'Esportra stage'], ['obs', 'OBS and vMix'], ['talent', 'Talent and sponsors'], ['branding', 'Branding'], ['files', 'Event files'], ['add', 'Add a lobby']]
    : [['rundown', 'Rundown'], ['matchdata', 'Match data'], ['talent', 'Talent and sponsors'], ['branding', 'Branding'], ['devices', 'Player PCs and cameras'], ['rehearse', 'Rehearse'], ['obs', 'OBS and vMix'], ['files', 'Event files'], ['add', 'Add a match']];
  return (
    <span className="more" onClick={(e) => e.stopPropagation()}>
      <button className="btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>More <span aria-hidden="true">▾</span></button>
      {open && (
        <div className="menu-pop more-pop" role="menu" aria-label="More">
          {items.map(([id, label]) => <button key={id} role="menuitem" onClick={() => (id === 'add' ? (setOpen(false), addItem()) : go(id))}>{label}</button>)}
          {m && !lobbyGame && (m.finishedAt
            ? <button role="menuitem" onClick={() => { setOpen(false); void run(() => air.markFinished(m.id, false)); }}>Reopen this match</button>
            : <button role="menuitem" onClick={() => { setOpen(false); void run(() => air.markFinished(m.id, true)); }}>Mark this match as finished</button>)}
          <DeleteShow s={s} event={event} run={run} back={back} />
        </div>
      )}
    </span>
  );
}

/** Where the show's pieces are: the item switcher for a show with several matches or lobbies. */
function ItemSwitch({ s, run, sub, event, lobbyGame, remote, openRemote }: { s: Snapshot; run: Run; sub: Subject; event: EventInfo; lobbyGame: boolean; remote: EsportraMatch[]; openRemote: (e: EsportraMatch) => void }) {
  const matches = s.matches.filter((m) => m.eventId === event.id);
  const lobbies = s.lobbies.filter((l) => l.eventId === event.id && l.game === s.game?.id);
  const count = (lobbyGame ? lobbies.length : matches.length) + remote.length;
  if (count < 2) return null;
  const value = lobbyGame ? sub.lobby?.id ?? '' : sub.match?.id ?? '';
  return (
    <select className="cell item-switch" aria-label={lobbyGame ? 'Lobby' : 'Match'} value={value} onChange={(e) => {
      const v = e.target.value;
      const r = remote.find((x) => `esp:${x.id}` === v);
      if (r) openRemote(r);
      else if (lobbyGame) void run(() => air.lobbySelect(v));
      else void run(() => air.selectMatch(v));
    }}>
      {lobbyGame ? lobbies.map((l) => <option key={l.id} value={l.id}>{l.title}</option>) : matches.map((m) => <option key={m.id} value={m.id}>{m.title}{m.finishedAt ? ' · finished' : ''}</option>)}
      {remote.map((r) => <option key={r.id} value={`esp:${r.id}`}>In Esportra: {r.teamA} vs {r.teamB}</option>)}
    </select>
  );
}

export function ShowScreen({ s, run, go, askCapture, openFix, openSignIn, event, back, command, goLive, remote, openRemote }: Pick<PageProps, 's' | 'run' | 'go' | 'askCapture' | 'openFix' | 'openSignIn'> & {
  event: EventInfo; back: () => void; command: ShowCommand; goLive: () => void; remote: EsportraMatch[]; openRemote: (e: EsportraMatch) => void;
}) {
  const sub = subjectOf(s);
  const here = sub?.event?.id === event.id ? sub : null;
  const card = s.shows.find((c) => c.eventId === event.id);
  const lobbyGame = (card?.game ? gameOf(card.game as never)?.shape : s.game?.shape) === 'lobby';
  const [panel, setPanel] = useState<ShowPanel | null>(null);
  const [opening, setOpening] = useState(false);
  const tried = useRef<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Landing on a show makes it the open one (the game and the match or lobby), unless the producer is already in it.
  useEffect(() => {
    if (here || tried.current === event.id) return;
    tried.current = event.id;
    setOpening(true);
    void run(() => air.openShow(event.id)).finally(() => setOpening(false));
  }, [event.id, here]);

  // Old links and the palette: OBS, devices, rehearse, talent, the rundown open in place.
  useEffect(() => { if (command) setPanel(command.panel === 'setup' && lobbyGame ? 'setup' : command.panel); }, [command?.n]);

  const cards = cardsOf(s);
  const choose = (id: ShowPanel) => setPanel((cur) => (cur === id ? null : id));
  const lobby = here?.lobby ?? null;
  const match = here?.match ?? null;
  const addItem = () => {
    if (lobbyGame) void run(() => air.lobbyCreate({ eventId: event.id, game: s.game!.id, title: `Group ${String.fromCharCode(65 + s.lobbies.filter((l) => l.eventId === event.id).length)}`, games: 6 }));
    else void run(() => air.createMatch({ bestOf: 3, eventId: event.id, template: 'standard', teams: [{ name: 'Team A', tag: '', color: '', logo: '' }, { name: 'Team B', tag: '', color: '', logo: '' }], players: [[], []] }));
  };
  const line = lobby
    ? [lobby.title, `${lobby.teams.length} teams`, lobby.days?.length ? `${lobby.days.length} day${lobby.days.length === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · ')
    : match ? `Best of ${match.bestOf} · ${match.teams[0].name} vs ${match.teams[1].name}` : '';
  const clock = useOnAirClock(s);

  return (
    <div className="stack show" style={{ gap: 16 }}>
      <nav className="crumb-back"><button className="btn quiet small" onClick={back}>← Shows</button></nav>
      <header className="show-head">
        <EventLogo s={s} path={event.logo} size={52} name={event.name} accent={event.accent} />
        <div className="show-title">
          <h1 className="title-lg">{event.name}</h1>
          <p className="show-sub">
            <GameChip game={card?.game ?? s.game?.id ?? null} name={card?.gameName || s.game?.name || ''} />
            <span className="muted">{line}</span>
            {lobby?.source?.esportra && <StageChip s={s} stageId={lobby.source.esportra.stageId} lobbyId={lobby.id} />}
            {here && isOnAir(s) && <span className="status live"><i className="dot" />On air{clock.text ? ` · ${clock.text}` : ''}</span>}
          </p>
        </div>
        {here && <ItemSwitch s={s} run={run} sub={here} event={event} lobbyGame={lobbyGame} remote={remote} openRemote={openRemote} />}
        <MoreMenu s={s} run={run} event={event} sub={here} lobbyGame={lobbyGame} pick={setPanel} back={back} addItem={addItem} />
      </header>

      {!here && (
        <div className="card body-pad stack" style={{ gap: 10 }}>
          {opening ? <p className="muted" role="status">Opening {event.name}…</p> : lobbyGame
            ? <NoLobby s={s} run={run} eventId={event.id} />
            : <><p className="muted">This show has no match yet.</p><div><button className="btn primary" onClick={addItem}>Add a match</button></div></>}
        </div>
      )}

      {here && (
        <>
          <div className="show-cards-row" role="group" aria-label="Show steps">
            {cards.map((c, i) => (
              <button key={c.id} type="button" className={`step-card ${panel === c.id ? 'open' : ''} ${c.tone}`} aria-expanded={panel === c.id} aria-controls="show-panel" onClick={() => choose(c.id)}>
                <span className="step-n">{i + 1}</span>
                <span className="step-ring" aria-hidden="true">{panel === c.id ? '✓' : ''}</span>
                <b className="step-title">{c.title}</b>
                <span className="step-line">{c.line || ' '}</span>
                <span className={`status ${c.tone}`}><i className="dot" />{CHIP_WORD[c.tone]}</span>
              </button>
            ))}
          </div>
          {panel && (
            <div id="show-panel" className="card show-panel" ref={panelRef}>
              <PanelBody panel={panel} s={s} run={run} go={go} askCapture={askCapture} openFix={openFix} openSignIn={openSignIn} event={event} sub={here} lobbyGame={lobbyGame} set={setPanel} goLive={goLive} command={command} />
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** A lobby game's show with no lobby yet: the start cards (Esportra stage, a list, picking teams, or empty). */
function NoLobby({ s, run, eventId }: { s: Snapshot; run: Run; eventId: string }) {
  const add = useAddTeams(s, run, { eventId });
  const [stage, setStage] = useState(false);
  if (stage) return <EsportraStage s={s} run={run} eventId={eventId} back={() => setStage(false)} openSignIn={() => {}} />;
  return <><StartCards s={s} run={run} eventId={eventId} open={(id) => void run(() => air.lobbySelect(id))} addList={add.list} quickTeam={add.quick} onEsportra={() => setStage(true)} />{add.drawers}</>;
}

function Head({ title, help, children }: { title: string; help?: ReactNode; children?: ReactNode }) {
  return <header className="panel-head"><h2 className="title-md">{title}</h2>{help && <Help label={title}>{help}</Help>}<span className="grow" />{children}</header>;
}

function PanelBody({ panel, s, run, go, askCapture, openFix, openSignIn, event, sub, lobbyGame, set, goLive, command }: Pick<PageProps, 's' | 'run' | 'go' | 'askCapture' | 'openFix' | 'openSignIn'> & {
  panel: ShowPanel; event: EventInfo; sub: Subject; lobbyGame: boolean; set: (p: ShowPanel | null) => void; goLive: () => void; command: ShowCommand;
}) {
  const lobby = sub.lobby;
  const match = sub.match;
  const page = { s, run, go, askCapture, openFix, openCasters: () => set('talent'), openSignIn } as PageProps;
  switch (panel) {
    case 'teams':
      return lobby
        ? <><Head title="Teams" help="Pick saved teams, or add one by hand or from a plain list. A team needs four players and every player a UID before the show." /><LobbyTeamsPanel s={s} run={run} lobby={lobby} goTab={(t) => set(t === 'teams' ? 'teams' : 'setup')} /></>
        : <><Head title="Teams" help="Pick each side’s saved team, then who plays: the first five start and up to two are substitutes. Every starter needs a Riot ID." /><MatchTeams key={match!.id} s={s} run={run} go={go} /></>;
    case 'setup':
      return lobby ? <LobbySetup s={s} run={run} lobby={lobby} goTeams={() => set('teams')} /> : <MatchSetup s={s} run={run} />;
    case 'connect':
      return <Connect s={s} run={run} askCapture={askCapture} lobby={lobby} openObs={() => set('obs')} openDevices={() => set('devices')} />;
    case 'golive': {
      const on = isOnAir(s);
      return (
        <>
          <Head title="Go live" help="Go live opens one sheet: allow game data, add Air’s scenes to OBS if you want them, arm the first match, then Start show. Air never streams or switches scenes." />
          <div className="row-gap">
            <span className="muted">{on ? 'The show is on air.' : 'Opens the Go live sheet.'}</span>
            <span className="grow" />
            <button className={`btn ${on ? 'primary' : 'live'} big`} onClick={goLive}>{on ? 'Open the sheet' : 'Go live'}</button>
          </div>
        </>
      );
    }
    case 'rundown':
      return lobby ? <><Head title="Rundown" /><BrRundown run={run} lobby={lobby} /></> : <><Head title="Rundown" /><Rundown s={s} run={run} /></>;
    case 'talent':
      return (
        <>
          <Head title="Talent and sponsors" help="People and sponsors belong to the event. Each match switches individual ones off." />
          {match && <MatchTalent key={match.id} s={s} run={run} openEvent={() => document.getElementById('event-talent')?.scrollIntoView?.({ behavior: 'smooth' })} />}
          <div id="event-talent" className="stack" style={{ gap: 10, marginTop: match ? 22 : 0 }}>{match && <h3 className="title-sm">In the event</h3>}<EventTalent s={s} run={run} event={event} /></div>
        </>
      );
    case 'branding': return <><Head title="Branding" /><EventBranding s={s} run={run} event={event} /></>;
    case 'matchdata': return <MatchData s={s} run={run} openFix={openFix} />;
    case 'devices': return <><Head title="Player PCs and cameras" /><DevicesScreen {...page} embedded /></>;
    case 'rehearse': return <><Head title="Rehearse" /><RehearsePanel s={s} run={run} focus={command?.screen ?? null} /></>;
    case 'obs':
      return lobby
        ? <><Head title="OBS and vMix" help="Viewers only see Air’s graphics once they are in OBS or vMix. Air adds its scenes for you, never switches them." /><LobbyObs s={s} run={run} lobby={lobby} /></>
        : <><Head title="OBS and vMix" /><ObsStep s={s} run={run} go={go} /></>;
    case 'stage': return <EsportraStage s={s} run={run} eventId={event.id} back={() => set(null)} openSignIn={openSignIn} />;
    case 'files':
      return <><Head title="Event files" help="One file holds the whole event: its matches or lobbies, results, teams, looks and pictures." /><div className="row-gap"><EventFileMenu eventId={event.id} run={run} /><OpenEventFile run={run} /></div></>;
    case 'run': return lobby ? <><Head title="Run sheet" /><RunSheet s={s} run={run} lobby={lobby} /></> : null;
    case 'results': return lobby ? <><Head title="Results" /><Results run={run} lobby={lobby} word={gameOf(lobby.game)?.words?.game ?? 'Match'} goTeams={() => set('teams')} /></> : null;
    case 'insights': return lobby ? <><Head title="Insights" /><BrInsights s={{ ...s, pcobLive: s.selectedLobbyId === lobby.id ? s.pcobLive : null }} run={run} l={lobby} readOnly /></> : null;
    default: return null;
  }
}

/** Setup for a Valorant match: the look of the show, then best of, the map pool and the veto. */
function MatchSetup({ s, run }: { s: Snapshot; run: Run }) {
  const m = s.match!;
  return (
    <div className="stack" style={{ gap: 18 }}>
      <Head title="Setup" help={<><b>Standard</b> shows every graphic. Pick a smaller look if you only need results or the HUD. You can change it any time; Rundown has each graphic’s rule.</>} />
      <ShowTemplatePicker s={s} value={s.showTemplateOf} onPick={(id) => void run(() => air.showTemplateApply(id))} />
      {s.matchData ? <VetoTab key={m.id} s={s} run={run} md={s.matchData} /> : <p className="muted">Choose a match first.</p>}
    </div>
  );
}

const HUDS: Array<['rail' | 'grid' | 'strip', string]> = [['rail', 'Pro Rail'], ['grid', 'Broadcast Grid'], ['strip', 'Strip']];

/** Setup for a PUBG MOBILE lobby: the HUD layout, then days, matches, maps and points. */
function LobbySetup({ s, run, lobby, goTeams }: { s: Snapshot; run: Run; lobby: Lobby; goTeams: () => void }) {
  const hud = lobby.look?.hud ?? 'rail';
  return (
    <div className="stack" style={{ gap: 18 }}>
      <Head title="Setup" help="The HUD layout is how the in-game standings look. Days, matches, maps and points have working defaults; change what you need." />
      <div className="row-gap" style={{ flexWrap: 'wrap', gap: 14 }}>
        <span className="cap">HUD</span>
        <div className="seg" role="radiogroup" aria-label="HUD layout">
          {HUDS.map(([id, label]) => <button key={id} role="radio" aria-checked={hud === id} onClick={() => void run(() => air.lobbyLook(lobby.id, { hud: id }))}>{label}</button>)}
        </div>
        <span className="cap" style={{ marginLeft: 12 }}>Lobby</span>
        <input className="cell" aria-label="Lobby name" defaultValue={lobby.title} key={lobby.id + lobby.title} maxLength={60} style={{ width: 220 }}
          onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== lobby.title) void run(() => air.lobbyUpdate(lobby.id, { title: v })); }} />
      </div>
      <FormatTab s={s} run={run} lobby={lobby} goTeams={goTeams} />
    </div>
  );
}

/** What OBS or vMix needs for a lobby: connection, Air's scenes, and the vMix pages. */
function LobbyObs({ s, run, lobby }: { s: Snapshot; run: Run; lobby: Lobby }) {
  return (
    <div className="stack" style={{ gap: 16 }}>
      {s.obs.state !== 'connected' && <ObsConnection s={s} run={run} />}
      <ObsScenesCheck s={s} run={run} lobby={lobby} />
      <VmixPanel s={s} run={run} />
    </div>
  );
}

/** Connect: game data and consent, OBS or vMix (optional), the roster check. */
function Connect({ s, run, askCapture, lobby, openObs, openDevices }: { s: Snapshot; run: Run; askCapture: () => void; lobby: Lobby | null; openObs: () => void; openDevices: () => void }) {
  const obsOn = s.obs.state === 'connected';
  const reading = s.feed.state === 'live' || s.feed.state === 'waiting';
  return (
    <div className="stack" style={{ gap: 14 }}>
      <Head title="Connect" help={lobby ? 'Air reads the observer PC’s PCOB address on your network, only after you allow it. The roster check lists players the game has that your roster does not.' : 'Game data comes from the observer PC or this PC, only after you allow it. It stays on your network.'} />
      <div className="connect-cols">
        <section className="stack" style={{ gap: 10 }} aria-label="Game data">
          <span className="cap">Game data</span>
          {lobby ? <PcobBody s={s} run={run} l={lobby} roster={false} /> : (
            <>
              <div className="row-gap between"><span><b>Allow game data</b><br /><span className="muted t-sm">{s.feed.state === 'live' ? `Reading · ${s.readout ? s.readout.playersFound[0] + s.readout.playersFound[1] : 0} players` : s.feed.state === 'waiting' ? s.feed.reason ?? 'Waiting for the game' : s.feed.state === 'unavailable' ? s.feed.reason ?? 'Not available on this PC' : 'Off. Nothing is read until you allow it.'}</span></span>
                <Switch on={reading} label="Allow game data" disabled={s.feed.state === 'unavailable'} onChange={(on) => (on ? askCapture() : void run(() => air.stopCapture()))} /></div>
              <button className="btn small" style={{ alignSelf: 'flex-start' }} onClick={openDevices}>Player PCs and cameras</button>
            </>
          )}
        </section>
        <section className="stack" style={{ gap: 10 }} aria-label="Scenes">
          <span className="cap">Scenes <span className="faint">Optional</span></span>
          <div className="row-gap between"><span>OBS</span><span className={`state ${obsOn ? 'ok' : ''}`}><i className={`dot ${obsOn ? 'ok' : 'off'}`} />{obsOn ? 'Connected' : 'Not connected'}</span></div>
          <div className="row-gap between"><span className="muted t-sm">Air’s scenes</span><span className={`state ${s.obs.installed ? 'ok' : ''}`}>{s.obs.installed ? 'Built' : 'Not built'}</span></div>
          <button className="btn small" style={{ alignSelf: 'flex-start' }} onClick={openObs}>Open scenes</button>
        </section>
        {lobby && (
          <section className="stack" style={{ gap: 10 }} aria-label="Roster check">
            {s.rosterCheck?.lobbyId === lobby.id ? <RosterCheck s={s} run={run} l={lobby} /> : (
              <><span className="cap">Roster check</span><p className="muted t-sm">Appears when the observer PC is in a game: it checks every player’s UID against your roster.</p></>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
