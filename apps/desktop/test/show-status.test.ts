// The Show screen's status chips, the Go live sheet and the menu mapping (3 Dec redesign): all pure.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blockersOf, cardsOf, ctaOf, firstToArm, isOnAir, readyCount, sheetOf, showCards, subjectOf, panelOffered } from '../src/shared/show-status.ts';
import { PAGE_ORDER, railOf } from '../src/shared/menu.ts';
import { PICKABLE_GAMES, gameOf } from '../src/shared/games.ts';

const player = (id: string, riot = true) => ({ id, name: id, gameId: riot ? `${id}#EU1` : '', role: 'Player' });
const team = (name: string) => ({ name, tag: name.slice(0, 3), color: '#fff', logo: '' });
const matchOf = (known: boolean, names = ['Alpha', 'Bravo']) => ({
  id: 'm1', title: 'Final', eventId: 'e1', game: 'valorant', bestOf: 3, createdAt: 1,
  teams: [team(names[0]!), team(names[1]!)],
  players: [0, 1].map((t) => [1, 2, 3, 4, 5].map((n) => player(`p${t}${n}`, known))),
}) as never;
const lobbyOf = (teams = 2) => ({
  id: 'l1', code: 'L1', eventId: 'e2', game: 'pubgm', title: 'Group A', stage: '', createdAt: 1,
  teams: Array.from({ length: teams }, (_, i) => ({ teamId: `t${i}`, name: `T${i}`, tag: `T${i}`, logo: '', players: [] })),
  games: [1, 2].map((n) => ({ id: `g${n}`, n, map: 'Erangel', dayId: 'd1', state: 'scheduled', results: [], attempts: [] })),
  scoring: { placement: [10, 6, 5, 4, 3, 2, 1, 1, 0, 0, 0, 0], perElim: 1 }, days: [{ id: 'd1', title: 'Day 1', matchIds: ['g1', 'g2'] }],
}) as never;

function snap(over: Record<string, unknown> = {}): any {
  return {
    game: gameOf('valorant'), match: null, event: { id: 'e1', name: 'Finals' }, events: [{ id: 'e1', name: 'Finals' }, { id: 'e2', name: 'Clash' }],
    lobbies: [], selectedLobbyId: null, feed: { state: 'off' }, pcob: { state: 'off', host: '' }, obs: { state: 'disconnected', installed: false },
    engine: { state: 'running' }, control: 'air', library: { players: [], teams: [] }, pointsTables: [], showTemplates: [], showTemplateOf: null, matchData: null, rosterCheck: null,
    ...over,
  };
}

test('a Valorant show: Teams needs Riot IDs, Setup never blocks, Connect needs game data on', () => {
  const placeholder = cardsOf(snap({ match: matchOf(true, ['Team A', 'Team B']) }));
  assert.deepEqual(placeholder.map((c) => [c.id, c.tone]), [['teams', 'needs'], ['setup', 'ready'], ['connect', 'idle'], ['golive', 'idle']]);
  const noIds = cardsOf(snap({ match: matchOf(false) }));
  assert.equal(noIds[0]!.tone, 'ready', 'Riot IDs are optional');
  assert.match(noIds[0]!.line, /0 of 10 Riot IDs/);
  const ready = cardsOf(snap({ match: matchOf(true), feed: { state: 'waiting' } }));
  // For Valorant, game data on is what makes Connect ready, and it is also what on air means.
  assert.deepEqual(ready.map((c) => c.tone), ['ready', 'ready', 'ready', 'live']);
  assert.deepEqual(readyCount(ready), { ready: 3, total: 3 });
  const live = cardsOf(snap({ match: matchOf(true), feed: { state: 'live' } }));
  assert.equal(live[3]!.tone, 'live');
});

test('a PUBG MOBILE show: Teams needs teams, PCOB connected makes Connect ready', () => {
  const g = gameOf('pubgm');
  const empty = cardsOf(snap({ game: g, lobbies: [lobbyOf(0)], selectedLobbyId: 'l1', pcob: { state: 'off', host: '' } }));
  assert.equal(empty[0]!.tone, 'needs');
  assert.equal(empty[0]!.line, 'No teams yet');
  assert.equal(empty[1]!.tone, 'ready');
  const on = cardsOf(snap({ game: g, lobbies: [lobbyOf()], selectedLobbyId: 'l1', pcob: { state: 'waiting', host: '10.0.0.2:10086' } }));
  assert.equal(on[2]!.tone, 'ready');
  assert.equal(on[2]!.line, 'Connected · waiting for a game');
});

test('subject and on-air follow the game', () => {
  assert.equal(subjectOf(snap()), null);
  assert.equal(subjectOf(snap({ match: matchOf(true) }))!.kind, 'match');
  const p = snap({ game: gameOf('pubgm'), lobbies: [lobbyOf()], selectedLobbyId: 'l1', feed: { state: 'live' } });
  assert.equal(subjectOf(p)!.kind, 'lobby');
  assert.equal(isOnAir(p), false, 'a lobby game counts only PCOB');
});

test('the top bar button counts ready cards and turns into On air', () => {
  assert.equal(ctaOf(snap()).enabled, false);
  assert.equal(ctaOf(snap({ match: matchOf(true, ['Team A', 'Team B']) })).sub, '2 of 3 ready');
  assert.equal(ctaOf(snap({ match: matchOf(false) })).sub, '3 of 3 ready', 'only required items count');
  assert.equal(ctaOf(snap({ match: matchOf(true), feed: { state: 'waiting' } })).tone, 'live');
});

test('Go live sheet: nothing starts by itself, and the first match is chosen', () => {
  const s = snap({ match: matchOf(true) });
  const off = sheetOf(s, { allow: false, autopilot: false });
  assert.equal(off.rows.find((r) => r.id === 'data')!.done, false, 'consent not given');
  assert.equal(off.canStart, true, 'Start show stays pressable: the producer may start without game data yet');
  assert.equal(sheetOf(s, { allow: true, autopilot: false }).rows.find((r) => r.id === 'data')!.done, true);
  assert.equal(sheetOf(snap({ match: matchOf(true), engine: { state: 'failed' } }), { allow: true, autopilot: false }).canStart, false);
  const p = snap({ game: gameOf('pubgm'), lobbies: [lobbyOf()], selectedLobbyId: 'l1' });
  assert.equal(firstToArm(p.lobbies[0])!.game.n, 1);
  assert.match(sheetOf(p, { allow: true, autopilot: true }).rows.find((r) => r.id === 'first')!.detail, /Match 1/);
  assert.equal(sheetOf(snap({ ...p, control: 'companion' }), { allow: true, autopilot: true }).rows.some((r) => r.id === 'autopilot'), false);
});

test('Shows home lists every event with its game, from all matches and lobbies', () => {
  const cards = showCards([{ id: 'e1', name: 'Finals' }, { id: 'e2', name: 'Clash' }, { id: 'e3', name: 'Empty' }] as never, [matchOf(true)], [lobbyOf()], { players: [], teams: [] } as never, []);
  assert.deepEqual(cards.map((c) => [c.name, c.game]), [['Finals', 'valorant'], ['Clash', 'pubgm'], ['Empty', null]]);
  assert.equal(cards[0]!.status, 'ready');
  assert.equal(cards[2]!.status, 'idle');
});

test('menu: five items, old pages map to their new place', () => {
  assert.deepEqual(['event', 'console', 'teams', 'library', 'settings'].every((p) => PAGE_ORDER.includes(p as never)), true);
  for (const old of ['ready', 'scenes', 'outputs', 'capture'] as const) assert.equal(railOf(old), 'event');
  assert.equal(railOf('studio'), 'library');
  assert.equal(railOf('settings'), 'settings');
  assert.deepEqual(PICKABLE_GAMES.filter((g) => g.available).map((g) => g.id).sort(), ['pubgm', 'valorant']);
});

// ── Start show: required blocks, optional never does (4 Dec) ──
const pubg = (over: Record<string, unknown> = {}) => snap({ game: gameOf('pubgm'), lobbies: [lobbyOf()], selectedLobbyId: 'l1', pcob: { state: 'off', host: '10.0.0.2:10086' }, ...over });
const noAddress = { pcob: { state: 'off', host: '' } };
const START = { allow: false, autopilot: false };

test('blocker: graphics not running', () => {
  const r = sheetOf(snap({ match: matchOf(true), engine: { state: 'failed' } }), START);
  assert.equal(r.canStart, false);
  assert.match(r.blockers[0]!, /graphics are not running/);
  assert.equal(r.blockerItems[0]!.card, 'connect');
});

test('blocker: a Valorant side with no real team (empty or the placeholder)', () => {
  for (const names of [['Team A', 'Bravo'], ['Alpha', 'team b'], ['', 'Bravo'], ['  ', 'Bravo']]) {
    const r = sheetOf(snap({ match: matchOf(true, names) }), START);
    assert.equal(r.canStart, false, names.join('/'));
    assert.equal(r.blockers.length, 1);
    assert.equal(r.blockerItems[0]!.card, 'teams');
  }
  assert.equal(sheetOf(snap({ match: matchOf(true, ['Team A', 'Team B']) }), START).blockers.length, 2);
  assert.equal(sheetOf(snap({ match: matchOf(true) }), START).canStart, true);
});

test('blocker: a lobby with no teams, or no match left to arm', () => {
  const none = sheetOf(pubg({ lobbies: [lobbyOf(0)] }), START);
  assert.equal(none.canStart, false);
  assert.match(none.blockers.join(' '), /Add the teams/);
  const l = lobbyOf() as any;
  l.games = l.games.map((g: any) => ({ ...g, state: 'confirmed' }));
  const done = sheetOf(pubg({ lobbies: [l] }), START);
  assert.equal(done.canStart, false);
  assert.match(done.blockers.join(' '), /No match is left to arm/);
  assert.equal(sheetOf(pubg(), START).canStart, true);
});

test('blocker: PUBG MOBILE show without an observer PC address', () => {
  assert.equal(sheetOf(pubg(noAddress), { allow: true, autopilot: false }).canStart, false);
  assert.equal(sheetOf(pubg(noAddress), { allow: true, autopilot: false }).blockerItems[0]!.card, 'connect');
  assert.equal(sheetOf(pubg(noAddress), { allow: true, autopilot: false, host: '192.168.1.20:10086' }).canStart, true, 'typed in the sheet');
  assert.equal(sheetOf(pubg(), { allow: true, autopilot: false }).canStart, true, 'saved address');
  assert.equal(sheetOf(pubg(noAddress), START).canStart, false, 'the address is needed even before Allow is on');
  assert.equal(sheetOf(pubg(), START).canStart, true, 'saved address, data not allowed yet');
});

test('optional items never block: OBS, scenes, autopilot, UIDs, photos, talent, sponsors, branding', () => {
  const m = snap({ match: matchOf(false), obs: { state: 'disconnected', installed: false } });
  assert.deepEqual(blockersOf(m), [], 'no Riot IDs, no OBS');
  assert.equal(sheetOf(m, { allow: false, autopilot: true }).canStart, true);
  assert.equal(sheetOf(m, { allow: true, autopilot: false }).canStart, true);
  const l = lobbyOf() as any;
  l.teams = l.teams.map((t: any) => ({ ...t, logo: '', players: [{ id: 'p', name: 'P', uid: '', photo: '' }] }));
  const p = pubg({ lobbies: [l], obs: { state: 'error', installed: false }, event: { id: 'e2', name: 'Clash' } });
  assert.deepEqual(blockersOf(p), []);
  assert.equal(sheetOf(p, { allow: false, autopilot: true }).canStart, true);
  assert.equal(cardsOf(p)[0]!.tone, 'ready', 'short squads and missing UIDs are notes on the Teams card');
});

test('cards and blockers agree: Needs you exactly when a blocker points at the card', () => {
  const cases = [
    snap({ match: matchOf(true, ['Team A', 'Team B']) }), snap({ match: matchOf(true) }), snap({ match: matchOf(true), engine: { state: 'failed' } }),
    pubg(), pubg(noAddress), pubg({ lobbies: [lobbyOf(0)] }), pubg({ engine: { state: 'failed' } }),
  ];
  for (const c of cases) {
    const cards = cardsOf(c);
    const b = blockersOf(c);
    for (const id of ['teams', 'connect'] as const) assert.equal(cards.find((x) => x.id === id)!.tone === 'needs', b.some((x) => x.card === id), id);
    assert.equal(readyCount(cards).ready === 3, b.length === 0);
  }
});

test('panelOffered: Rehearse belongs to Valorant shows, the run sheet to lobby shows, the cards to both', async () => {
  const { panelOffered } = await import('../src/shared/show-status.ts');
  assert.equal(panelOffered('rehearse', false), true);
  assert.equal(panelOffered('rehearse', true), false);
  assert.equal(panelOffered('run', false), false);
  assert.equal(panelOffered('run', true), true);
  for (const card of ['teams', 'setup', 'connect', 'golive']) for (const lobby of [false, true]) assert.equal(panelOffered(card, lobby), true);
});
