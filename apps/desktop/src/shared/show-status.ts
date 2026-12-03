// A show (3 Dec redesign): one event with its match (Valorant) or lobby (PUBG MOBILE), set up on one screen of four
// cards (Teams, Setup, Connect, Go live) and started from one sheet. Everything here is pure: what each card says,
// whether the show is on air, and what the Go live sheet lists. The screens only draw it.
import type { EventInfo } from './model.ts';
import type { Lobby, Match, Snapshot } from './api.ts';
import { gameOf } from './games.ts';
import { gameState } from './br.ts';
import { readiness } from './br-readiness.ts';
import { tableName } from './br-format.ts';
import { riotKnown } from './riot.ts';

export type Tone = 'ready' | 'needs' | 'idle' | 'live';
export type CardId = 'teams' | 'setup' | 'connect' | 'golive';

export interface Subject { kind: 'match' | 'lobby'; event: EventInfo | null; match: Match | null; lobby: Lobby | null; title: string }
export interface Card { id: CardId; title: string; line: string; tone: Tone; label: string }

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The show Air has open: the selected match (head-to-head games) or the selected lobby (lobby games). */
export function subjectOf(s: Snapshot): Subject | null {
  if (!s.game) return null;
  if (s.game.shape === 'lobby') {
    const lobby = s.lobbies.find((l) => l.id === s.selectedLobbyId && l.game === s.game!.id) ?? null;
    if (!lobby) return null;
    const event = s.events.find((e) => e.id === lobby.eventId) ?? null;
    return { kind: 'lobby', event, match: null, lobby, title: event?.name ?? lobby.title };
  }
  if (!s.match) return null;
  return { kind: 'match', event: s.event, match: s.match, lobby: null, title: s.event?.name ?? s.match.title };
}

/** Game data is being read (or waiting for the game): the show is on air. */
export function isOnAir(s: Snapshot): boolean {
  if (s.game?.shape === 'lobby') return s.pcob.state === 'live' || s.pcob.state === 'waiting';
  return s.feed.state === 'live' || s.feed.state === 'waiting';
}

/** How many of a Valorant match's ten starters have a Riot ID. */
export function matchPlayers(m: Match): { known: number; wanted: number } {
  return { known: m.players.reduce((n, l) => n + l.slice(0, 5).filter(riotKnown).length, 0), wanted: 10 };
}

export function matchTeamsReady(m: Match): boolean {
  const p = matchPlayers(m);
  return m.players.every((l) => l.length >= 5) && p.known === p.wanted;
}

/** A lobby's Teams card: teams in, and none of the readiness items that concern teams or players. */
export function lobbyTeamsState(l: Lobby, s: Pick<Snapshot, 'library' | 'pointsTables'>): { ready: boolean; teams: number; players: number; missingUid: number; line: string } {
  const r = readiness(l, s.library.players, s.pointsTables);
  const players = l.teams.reduce((n, t) => n + t.players.length, 0);
  const missingUid = r.needs.find((x) => x.id === 'no-uid')?.names?.length ?? 0;
  const blocked = r.needs.some((x) => x.id === 'no-teams' || x.id === 'no-uid' || x.id === 'few-players' || x.id === 'dup-ign');
  const line = !l.teams.length ? 'No teams yet' : `${plural(l.teams.length, 'team')} · ${plural(players, 'player')}${missingUid ? ` · ${missingUid} without a UID` : ''}`;
  return { ready: l.teams.length > 0 && !blocked, teams: l.teams.length, players, missingUid, line };
}

const chip = (tone: Tone, label?: string): { tone: Tone; label: string } => ({ tone, label: label ?? { ready: 'Ready', needs: 'Needs you', idle: 'Not yet', live: 'On air' }[tone] });

/** The next match to arm in a lobby: the first one still scheduled (by number), or the one already armed. */
export function firstToArm(l: Lobby): { game: Lobby['games'][number]; armed: boolean } | null {
  const armed = l.games.find((g) => ['armed', 'live', 'finishing'].includes(gameState(g)));
  if (armed) return { game: armed, armed: true };
  const open = l.games.filter((g) => gameState(g) === 'scheduled' && g.id && !l.days?.find((d) => d.id === g.dayId)?.closedAt).sort((a, b) => a.n - b.n)[0];
  return open ? { game: open, armed: false } : null;
}

/** The four cards of a show, with their one-line summaries and status chips. */
export function cardsOf(s: Snapshot): Card[] {
  const sub = subjectOf(s);
  const on = isOnAir(s);
  const lobbyGame = s.game?.shape === 'lobby';
  const out: Card[] = [];
  if (!sub) return ['teams', 'setup', 'connect', 'golive'].map((id, i) => ({ id: id as CardId, title: ['Teams', 'Setup', 'Connect', 'Go live'][i]!, line: '', ...chip('idle') }));
  // 1 Teams
  if (sub.lobby) {
    const t = lobbyTeamsState(sub.lobby, s);
    out.push({ id: 'teams', title: 'Teams', line: t.line, ...chip(t.ready ? 'ready' : 'needs') });
  } else {
    const m = sub.match!;
    const ready = matchTeamsReady(m);
    const p = matchPlayers(m);
    out.push({ id: 'teams', title: 'Teams', line: ready ? `${m.teams[0].name} · ${m.teams[1].name}` : `${p.known} of ${p.wanted} players have a Riot ID`, ...chip(ready ? 'ready' : 'needs') });
  }
  // 2 Setup: always has a default, so it is never what holds the show back.
  if (sub.lobby) {
    const l = sub.lobby;
    const days = l.days?.length ?? 1;
    const hud = l.look?.hud ?? 'rail';
    out.push({ id: 'setup', title: 'Setup', line: `${{ rail: 'Rail', grid: 'Grid', strip: 'Strip' }[hud]} · ${plural(days, 'day')} · ${tableName(l.scoring, s.pointsTables)}`, ...chip('ready') });
  } else {
    const m = sub.match!;
    const veto = s.matchData?.veto.length ?? 0;
    const look = s.showTemplates.find((t) => t.id === s.showTemplateOf)?.name ?? 'Standard';
    out.push({ id: 'setup', title: 'Setup', line: `${look} · Bo${m.bestOf} · ${veto ? 'veto entered' : 'no veto yet'}`, ...chip('ready') });
  }
  // 3 Connect: game data is on. The Go live sheet is where the consent tick lives, so this is not asked twice.
  if (lobbyGame) {
    const p = s.pcob;
    const missing = s.rosterCheck?.check ? s.rosterCheck.check.rows.length : 0;
    const line = p.state === 'live' ? `Reading${missing ? ` · ${missing} UID missing` : ''}` : p.state === 'waiting' ? 'Connected · waiting for a game' : p.state === 'connecting' ? 'Connecting…' : p.state === 'error' ? 'No answer from the observer PC' : 'Game data off';
    out.push({ id: 'connect', title: 'Connect', line, ...chip(p.state === 'live' || p.state === 'waiting' ? 'ready' : 'needs') });
  } else {
    const f = s.feed;
    const line = f.state === 'live' ? 'Game data reading' : f.state === 'waiting' ? 'Waiting for the game' : f.state === 'unavailable' ? 'Not available on this PC' : 'Game data off';
    out.push({ id: 'connect', title: 'Connect', line, ...chip(f.state === 'live' || f.state === 'waiting' ? 'ready' : 'needs') });
  }
  // 4 Go live
  const all = out.slice(0, 3);
  const readyAll = all.every((c) => c.tone === 'ready');
  out.push({ id: 'golive', title: 'Go live', line: on ? 'On air' : readyAll ? 'Start the show' : 'After the cards above', ...chip(on ? 'live' : readyAll ? 'ready' : 'idle') });
  return out;
}

/** "2 of 3 ready": the cards before Go live that are ready. */
export function readyCount(cards: Card[]): { ready: number; total: number } {
  const first = cards.filter((c) => c.id !== 'golive');
  return { ready: first.filter((c) => c.tone === 'ready').length, total: first.length };
}

// ── the Go live sheet ──

export interface SheetRow { id: 'data' | 'scenes' | 'first' | 'autopilot'; title: string; detail: string; done: boolean; optional?: boolean }
export interface SheetChoices { allow: boolean; toObs: boolean; autopilot: boolean }

/** The rows the Go live sheet lists for a show, and whether Start show can be pressed. Nothing here streams or switches a scene. */
export function sheetOf(s: Snapshot, choices: SheetChoices): { rows: SheetRow[]; canStart: boolean; why: string | null } {
  const sub = subjectOf(s);
  if (!sub) return { rows: [], canStart: false, why: 'Open a show first.' };
  const lobbyGame = !!sub.lobby;
  const rows: SheetRow[] = [];
  const reading = isOnAir(s);
  rows.push({
    id: 'data', title: 'Game data',
    detail: reading ? (lobbyGame ? 'Reading the observer PC' : 'Reading the game') : lobbyGame ? `PUBG MOBILE · observer PC${s.pcob.host ? ` ${s.pcob.host}` : ''}` : `${s.game?.name ?? 'Valorant'} · observer PC or this PC`,
    done: reading || choices.allow,
  });
  const connected = s.obs.state === 'connected';
  rows.push({
    id: 'scenes', title: 'Scenes', optional: true,
    detail: !connected ? 'OBS is not connected. Optional.' : s.obs.installed ? 'OBS · Air’s scenes are in' : choices.toObs ? 'OBS · Air will add its scenes' : 'OBS · off, use your own scenes',
    done: connected && (s.obs.installed || choices.toObs),
  });
  if (sub.lobby) {
    const f = firstToArm(sub.lobby);
    rows.push({ id: 'first', title: 'First match', detail: f ? `Match ${f.game.n}${f.game.map ? ` · ${f.game.map}` : ''}${f.game.startsAt ? ` · ${f.game.startsAt}` : ''}${f.armed ? ' · armed' : ''}` : 'No match left to arm', done: !!f });
  } else {
    rows.push({ id: 'first', title: 'First match', detail: `${sub.match!.teams[0].name} vs ${sub.match!.teams[1].name}`, done: true });
  }
  if (s.control !== 'companion') rows.push({ id: 'autopilot', title: 'Autopilot', optional: true, detail: choices.autopilot ? 'On: graphics go up by themselves, each after a hold' : 'Off: you take every graphic yourself', done: true });
  const engine = s.engine.state === 'running';
  const canStart = engine && (!lobbyGame || !!firstToArm(sub.lobby!));
  const why = !engine ? 'The graphics are not running yet.' : lobbyGame && !firstToArm(sub.lobby!) ? 'This lobby has no match left to play.' : null;
  return { rows, canStart, why };
}

/** The top bar's Go live button: what it says. */
export function ctaOf(s: Snapshot): { label: string; sub: string; tone: Tone; enabled: boolean } {
  const sub = subjectOf(s);
  if (!sub) return { label: 'Go live', sub: 'Open a show', tone: 'idle', enabled: false };
  if (isOnAir(s)) return { label: 'On air', sub: '', tone: 'live', enabled: true };
  const { ready, total } = readyCount(cardsOf(s));
  return { label: 'Go live', sub: `${ready} of ${total} ready`, tone: ready === total ? 'ready' : 'needs', enabled: true };
}

// ── the Shows list ──

export interface ShowCard { eventId: string; name: string; game: string | null; gameName: string; line: string; detail: string; status: 'ready' | 'needs' | 'idle' }

/** Every event as a show card, from all matches and lobbies on this PC (the snapshot's matches are only the chosen game's). */
export function showCards(events: EventInfo[], matches: Match[], lobbies: Lobby[], library: Snapshot['library'], tables: Snapshot['pointsTables']): ShowCard[] {
  return events.map((e) => {
    const ms = matches.filter((m) => m.eventId === e.id);
    const ls = lobbies.filter((l) => l.eventId === e.id);
    const lobby = ls[0];
    if (lobby && !ms.length) {
      const t = lobbyTeamsState(lobby, { library, pointsTables: tables });
      const done = lobby.games.filter((g) => gameState(g) === 'confirmed').length;
      return { eventId: e.id, name: e.name, game: lobby.game, gameName: gameOf(lobby.game)?.name ?? lobby.game, line: [lobby.title, t.teams ? plural(t.teams, 'team') : 'no teams yet'].join(' · '), detail: done ? `${done} of ${lobby.games.length} played` : `${plural(lobby.games.length, 'match', 'matches')}`, status: t.ready ? 'ready' as const : 'needs' as const };
    }
    const m = ms.filter((x) => !x.finishedAt).sort((a, b) => (a.source?.scheduledAt ?? '').localeCompare(b.source?.scheduledAt ?? '') || b.createdAt - a.createdAt)[0] ?? ms[0];
    if (!m) return { eventId: e.id, name: e.name, game: null, gameName: '', line: 'Nothing in it yet', detail: '', status: 'idle' as const };
    return { eventId: e.id, name: e.name, game: m.game, gameName: gameOf(m.game)?.name ?? m.game, line: `${m.teams[0].name} vs ${m.teams[1].name}`, detail: `Best of ${m.bestOf}${ms.length > 1 ? ` · ${ms.length} matches` : ''}`, status: m.finishedAt ? 'idle' as const : matchTeamsReady(m) ? 'ready' as const : 'needs' as const };
  });
}
