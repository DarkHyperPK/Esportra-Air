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

/** Riot IDs are optional (the game names the players itself): a Valorant side needs only a real team. */
export function matchTeamsReady(m: Match): boolean {
  return m.teams.every(realTeam);
}

/** A name someone typed that is not the placeholder a new show starts with. */
export function realTeam(t: { name: string }): boolean {
  const n = t.name.trim();
  return n !== '' && !/^team\s*[ab]$/i.test(n);
}

/** A lobby's Teams card: teams in, and none of the readiness items that concern teams or players. */
export function lobbyTeamsState(l: Lobby, s: Pick<Snapshot, 'library' | 'pointsTables'>): { ready: boolean; teams: number; players: number; missingUid: number; line: string } {
  const r = readiness(l, s.library.players, s.pointsTables);
  const players = l.teams.reduce((n, t) => n + t.players.length, 0);
  const missingUid = r.needs.find((x) => x.id === 'no-uid')?.names?.length ?? 0;
  const line = !l.teams.length ? 'No teams yet' : `${plural(l.teams.length, 'team')} · ${plural(players, 'player')}${missingUid ? ` · ${missingUid} without a UID` : ''}`;
  // Teams in the lobby is all Start show needs; missing UIDs, photos and short squads are notes (the roster check covers them).
  return { ready: l.teams.length > 0, teams: l.teams.length, players, missingUid, line };
}

const chip = (tone: Tone, label?: string): { tone: Tone; label: string } => ({ tone, label: label ?? { ready: 'Ready', needs: 'Needs you', idle: 'Not yet', live: 'On air' }[tone] });

/** The next match to arm in a lobby: the first one still scheduled (by number), or the one already armed. */
export function firstToArm(l: Lobby): { game: Lobby['games'][number]; armed: boolean } | null {
  const armed = l.games.find((g) => ['armed', 'live', 'finishing'].includes(gameState(g)));
  if (armed) return { game: armed, armed: true };
  const open = l.games.filter((g) => gameState(g) === 'scheduled' && g.id && !l.days?.find((d) => d.id === g.dayId)?.closedAt).sort((a, b) => a.n - b.n)[0];
  return open ? { game: open, armed: false } : null;
}

// ── what a show needs before it can start ──

/** One thing that holds Start show back: plain words that say what to do, and the card that fixes it. */
export interface Blocker { text: string; card: 'teams' | 'connect' }

/**
 * Producer rule (4 Dec): what is required to start blocks Start show; everything optional (OBS and scenes, the game
 * picture, autopilot, missing Riot IDs, UIDs and photos, talent, sponsors, branding) never does.
 * `allow` and `host` are the Go live sheet's choices: a PUBG MOBILE show always needs the observer PC address.
 */
export function blockersOf(s: Snapshot, choices: { allow?: boolean; host?: string } = {}): Blocker[] {
  const sub = subjectOf(s);
  if (!sub) return [];
  const out: Blocker[] = [];
  if (s.engine.state !== 'running') out.push({ text: 'The graphics are not running. Restart Air to start them.', card: 'connect' });
  if (sub.match) {
    sub.match.teams.forEach((t, i) => { if (!realTeam(t)) out.push({ text: `Pick the team for side ${'AB'[i]} in Teams (it is still ${t.name.trim() ? `“${t.name.trim()}”` : 'empty'}).`, card: 'teams' }); });
  } else if (sub.lobby) {
    if (!sub.lobby.teams.length) out.push({ text: 'Add the teams that play this lobby in Teams.', card: 'teams' });
    if (!firstToArm(sub.lobby)) out.push({ text: 'No match is left to arm. Add a match to this lobby in Teams.', card: 'teams' });
    const host = (choices.host ?? s.pcob.host ?? '').trim();
    if (s.pcob.state === 'off' && !host) out.push({ text: 'Enter the observer PC address in Connect.', card: 'connect' });
  }
  return out;
}

/** Connect: ready while game data runs, Needs you only for a blocker (graphics down, a PC that does not answer); otherwise it waits for Start show. */
function connectTone(state: string, blocked: Blocker[]): Tone {
  if (state === 'live' || state === 'waiting') return 'ready';
  return blocked.some((b) => b.card === 'connect') || state === 'error' ? 'needs' : 'idle';
}

/** The four cards of a show, with their one-line summaries and status chips. */
export function cardsOf(s: Snapshot): Card[] {
  const sub = subjectOf(s);
  const on = isOnAir(s);
  const lobbyGame = s.game?.shape === 'lobby';
  const blocked = blockersOf(s);
  const out: Card[] = [];
  if (!sub) return ['teams', 'setup', 'connect', 'golive'].map((id, i) => ({ id: id as CardId, title: ['Teams', 'Setup', 'Connect', 'Go live'][i]!, line: '', ...chip('idle') }));
  // 1 Teams
  if (sub.lobby) {
    const t = lobbyTeamsState(sub.lobby, s);
    out.push({ id: 'teams', title: 'Teams', line: t.line, ...chip(!blocked.some((b) => b.card === 'teams') ? 'ready' : 'needs') });
  } else {
    const m = sub.match!;
    const ready = !blocked.some((b) => b.card === 'teams');
    const p = matchPlayers(m);
    out.push({ id: 'teams', title: 'Teams', line: ready ? `${m.teams[0].name} · ${m.teams[1].name}${p.known < p.wanted ? ` · ${p.known} of ${p.wanted} Riot IDs` : ''}` : 'Pick both teams', ...chip(ready ? 'ready' : 'needs') });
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
    out.push({ id: 'connect', title: 'Connect', line, ...chip(connectTone(p.state, blocked)) });
  } else {
    const f = s.feed;
    const line = f.state === 'live' ? 'Game data reading' : f.state === 'waiting' ? 'Waiting for the game' : f.state === 'unavailable' ? 'Not available on this PC' : 'Game data off';
    out.push({ id: 'connect', title: 'Connect', line, ...chip(connectTone(f.state, blocked)) });
  }
  // 4 Go live
  const all = out.slice(0, 3);
  const readyAll = all.every((c) => c.tone !== 'needs');
  out.push({ id: 'golive', title: 'Go live', line: on ? 'On air' : readyAll ? 'Start the show' : 'Fix the cards above', ...chip(on ? 'live' : readyAll ? 'ready' : 'idle') });
  return out;
}

/** "2 of 3 ready": the cards before Go live that need nothing from the producer (a card waiting only for Start show counts). */
export function readyCount(cards: Card[]): { ready: number; total: number } {
  const first = cards.filter((c) => c.id !== 'golive');
  return { ready: first.filter((c) => c.tone !== 'needs').length, total: first.length };
}

// ── the Go live sheet ──

export interface SheetRow { id: 'data' | 'scenes' | 'first' | 'autopilot'; title: string; detail: string; done: boolean; optional?: boolean }
export interface SheetChoices { allow: boolean; autopilot: boolean; host?: string }

/** The rows the Go live sheet lists for a show, and whether Start show can be pressed. Nothing here streams or switches a scene. */
export function sheetOf(s: Snapshot, choices: SheetChoices): { rows: SheetRow[]; canStart: boolean; blockers: string[]; blockerItems: Blocker[] } {
  const sub = subjectOf(s);
  if (!sub) return { rows: [], canStart: false, blockers: ['Open a show first.'], blockerItems: [] };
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
    detail: !connected ? 'OBS is not connected. Optional.' : s.obs.installed ? 'OBS · Air’s three scenes are in' : 'OBS · set up the scenes below, or use your own',
    done: connected && s.obs.installed,
  });
  if (sub.lobby) {
    const f = firstToArm(sub.lobby);
    rows.push({ id: 'first', title: 'First match', detail: f ? `Match ${f.game.n}${f.game.map ? ` · ${f.game.map}` : ''}${f.game.startsAt ? ` · ${f.game.startsAt}` : ''}${f.armed ? ' · armed' : ''}` : 'No match left to arm', done: !!f });
  } else {
    rows.push({ id: 'first', title: 'First match', detail: `${sub.match!.teams[0].name} vs ${sub.match!.teams[1].name}`, done: matchTeamsReady(sub.match!) });
  }
  if (s.control !== 'companion') rows.push({ id: 'autopilot', title: 'Autopilot', optional: true, detail: choices.autopilot ? 'On: graphics go up by themselves, each after a hold' : 'Off: you take every graphic yourself', done: true });
  const blockerItems = blockersOf(s, choices);
  return { rows, canStart: blockerItems.length === 0, blockers: blockerItems.map((b) => b.text), blockerItems };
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

/** Which panels a show offers (4 Dec): the four cards, plus what More lists for its game. A panel left open from another show that is not offered here must close. */
const MORE_VALORANT = ['rundown', 'matchdata', 'talent', 'branding', 'devices', 'rehearse', 'obs', 'files'];
const MORE_LOBBY = ['rundown', 'setup', 'run', 'results', 'insights', 'stage', 'obs', 'talent', 'branding', 'files'];
export function panelOffered(panel: string, lobbyGame: boolean): boolean {
  return ['teams', 'setup', 'connect', 'golive'].includes(panel) || (lobbyGame ? MORE_LOBBY : MORE_VALORANT).includes(panel);
}
