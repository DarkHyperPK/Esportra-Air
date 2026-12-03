// Next map, Next match, Next match for PUBG MOBILE and Close day (3 Dec redesign, S6): the pure decisions, the Valorant
// actions against a fake context, and the run sheet's Next match against the stand-in PCOB kit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kit } from './br-kit.ts';
import { mapEnded, nextCard, nextMatchOf, nextToArm, seriesWinner, stripOf, type MatchRef, type NextInput } from '../src/shared/next-game.ts';
import { NextGame, type NextGameContext } from '../src/main/next-game.ts';
import type { Match } from '../src/shared/api.ts';

const ref = (id: string, over: Partial<MatchRef> = {}): MatchRef => ({ id, eventId: 'e1', title: id, teams: [`${id} A`, `${id} B`], createdAt: 1, ...over });
const input = (over: Partial<NextInput> = {}): NextInput => ({
  bestOf: 3, series: [1, 0], mapsKept: 1, lastKept: [13, 9], score: [13, 9], mapStopped: false, playlist: ['Haven', 'Sunset', 'Lotus'],
  current: ref('m1', { teams: ['Night Owls', 'Crimson Five'] }), matches: [], locked: null, ...over,
});

test('the series is won at the majority, or when the match is marked finished', () => {
  assert.equal(seriesWinner(3, [2, 1]), 0);
  assert.equal(seriesWinner(3, [0, 2]), 1);
  assert.equal(seriesWinner(5, [2, 2]), null);
  assert.equal(seriesWinner(1, [0, 1]), 1);
  assert.equal(seriesWinner(3, [1, 0], 5), 0, 'a finished match is over');
});

test('next match: same event, not finished, in time order after this one, then by creation', () => {
  const cur = ref('m1', { scheduledAt: '2026-12-03T17:00:00Z' });
  const all = [
    cur,
    ref('past', { scheduledAt: '2026-12-03T14:00:00Z' }),
    ref('late', { scheduledAt: '2026-12-03T19:30:00Z' }),
    ref('soon', { scheduledAt: '2026-12-03T18:00:00Z' }),
    ref('done', { scheduledAt: '2026-12-03T17:30:00Z', finishedAt: 9 }),
    ref('other', { eventId: 'e2', scheduledAt: '2026-12-03T17:45:00Z' }),
  ];
  assert.equal(nextMatchOf(cur, all)?.id, 'soon');
  assert.equal(nextMatchOf(ref('m1'), [ref('m1'), ref('b', { createdAt: 3 }), ref('a', { createdAt: 2 })])?.id, 'a', 'no times: made-first');
  assert.equal(nextMatchOf(cur, [cur, ref('past', { scheduledAt: '2026-12-03T14:00:00Z' })])?.id, 'past', 'only earlier ones left: still offered');
  assert.equal(nextMatchOf(cur, [cur, ref('x', { eventId: 'e2' })]), null);
});

test('a map has ended when every map played is kept and the game does not show a new score', () => {
  assert.equal(mapEnded(input()), true);
  assert.equal(mapEnded(input({ score: [0, 0] })), false, 'the next map began');
  assert.equal(mapEnded(input({ score: [3, 1] })), false);
  assert.equal(mapEnded(input({ score: null })), true, 'no game data: nothing is being played');
  assert.equal(mapEnded(input({ mapsKept: 0, lastKept: null })), false);
  assert.equal(mapEnded(input({ mapsKept: 1, series: [1, 1] })), false, 'a map not kept yet');
  assert.equal(mapEnded(input({ mapStopped: true })), false, 'the producer has not answered the stopped map');
});

test('after a map: Next map with the map and the lead; nothing while a map is being played', () => {
  const c = nextCard(input());
  assert.deepEqual(c, { kind: 'map', map: 2, name: 'Sunset', line: 'Night Owls lead 1–0' });
  assert.equal((nextCard(input({ series: [1, 1], mapsKept: 2, lastKept: [9, 13], score: [9, 13] })) as { line: string }).line, 'Series tied 1–1');
  assert.equal(nextCard(input({ score: [2, 1] })), null);
  assert.equal(nextCard(input({ playlist: [] }))?.kind, 'map', 'no veto: the map has no name but is still next');
});

test('after the series: Next match, blocked while game data runs, none when the event has no other', () => {
  const won = input({ series: [2, 1], mapsKept: 3, lastKept: [13, 9], score: [13, 9], matches: [ref('m1'), ref('m2', { teams: ['Iron Wolves', 'Solar Drift'] })] });
  const c = nextCard(won);
  assert.equal(c?.kind, 'match');
  assert.equal((c as { next: MatchRef }).next.id, 'm2');
  assert.equal((c as { line: string }).line, 'Night Owls win 2–1');
  assert.equal((c as { blocked: string | null }).blocked, null);
  assert.equal((nextCard({ ...won, locked: 'Game data is running' }) as { blocked: string }).blocked, 'Game data is running');
  assert.equal((nextCard({ ...won, matches: [ref('m1')], locked: 'x' }) as { next: unknown; blocked: unknown }).blocked, null, 'nothing to switch to, nothing to block');
  assert.equal(nextCard({ ...won, score: [0, 0] }), null, 'the deciding map is not over yet from the screen');
  assert.equal(nextCard({ ...won, score: [0, 0], current: ref('m1', { finishedAt: 5, teams: ['Night Owls', 'Crimson Five'] }) })?.kind, 'match', 'a finished match is over whatever the screen shows');
});

function fakeCtx(over: Partial<{ locked: string | null; on: boolean }> = {}) {
  const log: string[] = [];
  let on = over.on ?? true;
  const mk = (id: string, scheduledAt: string, extra: Partial<Match> = {}) => ({ id, eventId: 'e1', game: 'valorant', title: id, bestOf: 3, teams: [{ name: 'Night Owls', tag: 'NWL' }, { name: 'Crimson Five', tag: 'CRF' }], createdAt: 1, source: { scheduledAt }, ...extra }) as unknown as Match;
  const m1 = mk('m1', '2026-12-03T17:00:00Z'), m2 = mk('m2', '2026-12-03T19:30:00Z');
  let series: [number, number] = [1, 0];
  const ctx: NextGameContext = {
    match: () => m1, matches: () => [m1, m2], room: () => ({ series, score: [13, 9] }),
    kept: () => Array.from({ length: series[0] + series[1] }, (_, i) => ({ map: i + 1, score: [13, 9] as [number, number], winner: 0 as const })), stopped: () => false, playlist: () => ['Haven', 'Sunset'],
    locked: () => over.locked ?? null,
    selectMatch: async (id) => { if (over.locked) throw new Error('Stop game data or the test round before switching matches.'); log.push(`select:${id}`); },
    fullScreenOn: () => on, takeOff: async () => { on = false; log.push('off'); }, log: (t) => log.push(t), changed: () => {},
  };
  return { ctx, log, setSeries: (s: [number, number]) => { series = s; } };
}

test('Next map takes the full-screen graphic off and changes nothing else', async () => {
  const f = fakeCtx();
  await new NextGame(f.ctx).nextMap();
  assert.deepEqual(f.log, ['off', 'Next map · Map 2 · Sunset']);
  const quiet = fakeCtx({ on: false });
  await new NextGame(quiet.ctx).nextMap();
  assert.deepEqual(quiet.log, ['Next map · Map 2 · Sunset'], 'nothing on air: nothing to take off');
  f.setSeries([2, 0]);
  await assert.rejects(new NextGame(f.ctx).nextMap(), /no next map/);
});

test('Next match selects through the guarded path, and says so when game data runs', async () => {
  const f = fakeCtx();
  f.setSeries([2, 1]);
  assert.deepEqual(await new NextGame(f.ctx).nextMatch(), { id: 'm2' });
  assert.deepEqual(f.log, ['select:m2', 'Next match · Night Owls vs Crimson Five']);
  const locked = fakeCtx({ locked: 'running' });
  locked.setSeries([2, 1]);
  await assert.rejects(new NextGame(locked.ctx).nextMatch(), /Stop game data/);
  const mid = fakeCtx();
  await assert.rejects(new NextGame(mid.ctx).nextMatch(), /series is not over/);
});

const results = (ids: string[]) => ids.map((team, i) => ({ team, place: i + 1, elims: i + 1 }));

test('PUBG: Next match arms the next scheduled match of the day, and only when nothing waits for Confirm', async () => {
  const s = await kit({ teams: 4, length: 300, games: 4 });
  try {
    const ids = s.lobby().teams.map((t) => t.id);
    const day = s.lobby().days![0]!;
    // Nothing armed yet: Next match is the first match of the day.
    assert.equal(nextToArm(s.lobby())?.n, 1);
    assert.equal(stripOf(s.lobby()).canArm, true);
    s.run.nextMatch(s.lobbyId);
    assert.equal(s.game(1).state, 'armed');
    assert.equal(stripOf(s.lobby()).canArm, false, 'already armed');
    assert.throws(() => s.run.nextMatch(s.lobbyId), /armed/);
    // A match waiting for Confirm: Next match is previewed, not pressable, and Confirm arms the next one itself.
    s.lobbies.setResult(s.lobbyId, 1, results(ids));
    assert.equal(s.game(1).state, 'provisional');
    const waiting = stripOf(s.lobby());
    assert.equal(waiting.next?.n, 2);
    assert.equal(waiting.canArm, false);
    assert.match(waiting.why!, /Confirm Match 1 first/);
    assert.throws(() => s.run.nextMatch(s.lobbyId), /Confirm Match 1 first/);
    s.run.confirm(s.lobbyId, s.game(1).id!);
    assert.equal(s.game(2).state, 'armed');
    // Disarm: Next match picks the first scheduled match after the last settled one (Match 2), not a later one.
    s.run.disarm(s.lobbyId);
    assert.equal(nextToArm(s.lobby())?.n, 2);
    assert.deepEqual(s.run.nextMatch(s.lobbyId), { matchId: s.game(2).id });
    assert.equal(s.game(2).state, 'armed');
    // Close day is offered for the day in use, and nothing else is lost by pressing Next match.
    assert.equal(stripOf(s.lobby()).closeDay?.id, day.id);
    assert.equal(s.game(1).state, 'confirmed');
    assert.equal(s.game(1).results?.length, 4);
  } finally { await s.close(); }
});

test('PUBG: after the last match there is no Next match, and a closed day offers no Close day', async () => {
  const s = await kit({ teams: 4, length: 300, games: 2 });
  try {
    const ids = s.lobby().teams.map((t) => t.id);
    const day = s.lobby().days![0]!;
    s.run.dayStart(s.lobbyId, day.id, true);
    for (const n of [1, 2]) { s.lobbies.setResult(s.lobbyId, n, results(ids)); s.run.confirm(s.lobbyId, s.game(n).id!); }
    const end = stripOf(s.lobby());
    assert.equal(end.next, null);
    assert.equal(end.canArm, false);
    assert.match(end.why!, /No match left/);
    assert.equal(end.closeDay?.id, day.id, 'every match is confirmed: the day can close');
    s.run.dayClose(s.lobbyId, day.id);
    assert.equal(stripOf(s.lobby()).closeDay, null);
  } finally { await s.close(); }
});

test('PUBG: a day the producer was in is preferred while nothing is being played', async () => {
  const s = await kit({ teams: 4, length: 300, games: 4 });
  try {
    const d2 = s.run.dayAdd(s.lobbyId, { date: '2026-12-07', title: 'Day 2' });
    const ids = s.lobby().games.map((g) => g.id!);
    s.run.dayEdit(s.lobbyId, d2, { matchIds: [ids[2]!, ids[3]!] });
    const d1 = s.lobby().days![0]!.id;
    assert.equal(nextToArm(s.lobby())?.n, 1, 'by default: the first open day');
    assert.equal(nextToArm(s.lobby(), d2)?.n, 3, 'remembered day 2: its first match');
    assert.equal(stripOf(s.lobby(), d2).closeDay?.id, d2);
    assert.equal(stripOf(s.lobby()).closeDay?.id, d1);
    assert.equal(nextToArm(s.lobby(), 'gone')?.n, 1, 'a day that no longer exists is ignored');
  } finally { await s.close(); }
});
