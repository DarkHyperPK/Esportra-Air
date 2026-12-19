// Each show remembers where you were (3 Dec redesign, S6): the saved shape, migration safety, noting the selection
// before a save, and a Valorant show and a PUBG MOBILE show sharing a day.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { noteShow, resumeOf, validShowMemory } from '../src/shared/show-memory.ts';
import { ShowMemoryKeeper } from '../src/main/show-memory.ts';
import { Store } from '../src/main/store.ts';
import { NewShow, type NewShowContext } from '../src/main/new-show.ts';
import type { GameId } from '../src/shared/games.ts';

test('a saved memory is read tolerantly: odd entries are dropped, never thrown', () => {
  assert.deepEqual(validShowMemory(undefined), {});
  assert.deepEqual(validShowMemory('x'), {});
  assert.deepEqual(validShowMemory([1, 2]), {});
  const ok = validShowMemory({
    e1: { matchId: 'm1', at: 5 },
    e2: { lobbyId: 'l1', dayId: 'd2', at: 7, junk: true },
    e3: { at: 3 },
    e4: 'nope',
    e5: { matchId: 12, lobbyId: 'x'.repeat(200), at: 'late' },
    '': { matchId: 'm' },
  });
  assert.deepEqual(ok, { e1: { matchId: 'm1', at: 5 }, e2: { lobbyId: 'l1', dayId: 'd2', at: 7 } });
  const many = Object.fromEntries(Array.from({ length: 400 }, (_, i) => [`e${i}`, { matchId: 'm', at: i }]));
  const kept = validShowMemory(many);
  assert.equal(Object.keys(kept).length, 300);
  assert.ok(kept.e399 && !kept.e0, 'the newest shows are kept');
});

test('noting changes nothing when nothing changed, and a new lobby forgets the old lobby’s day', () => {
  const a = noteShow({}, 'e1', { lobbyId: 'l1', dayId: 'd1' }, 10);
  assert.deepEqual(a.e1, { lobbyId: 'l1', dayId: 'd1', at: 10 });
  assert.equal(noteShow(a, 'e1', { lobbyId: 'l1', dayId: 'd1' }, 99), a, 'the same object: nothing to save');
  const b = noteShow(a, 'e1', { lobbyId: 'l1', dayId: 'd2' }, 20);
  assert.equal(b.e1!.dayId, 'd2');
  const c = noteShow(b, 'e1', { lobbyId: 'l2' }, 30);
  assert.equal(c.e1!.dayId, undefined);
  assert.equal(a.e1!.dayId, 'd1', 'earlier objects are never changed');
});

test('resume gives back only what still exists and belongs to the event', () => {
  const from = { matches: [{ id: 'm1', eventId: 'e1' }, { id: 'm9', eventId: 'e2' }], lobbies: [{ id: 'l1', eventId: 'e1', days: [{ id: 'd1', date: '', title: '', matchIds: [], closedAt: 5 }, { id: 'd2', date: '', title: '', matchIds: [] }] }] };
  assert.deepEqual(resumeOf(undefined, 'e1', from), {});
  assert.deepEqual(resumeOf({ matchId: 'm1', lobbyId: 'l1', dayId: 'd2', at: 1 }, 'e1', from), { matchId: 'm1', lobbyId: 'l1', dayId: 'd2' });
  assert.deepEqual(resumeOf({ matchId: 'm9', at: 1 }, 'e1', from), {}, 'a match of another event');
  assert.deepEqual(resumeOf({ matchId: 'gone', at: 1 }, 'e1', from), {}, 'a deleted match');
  assert.deepEqual(resumeOf({ lobbyId: 'l1', dayId: 'd1', at: 1 }, 'e1', from), { lobbyId: 'l1' }, 'a closed day is not resumed');
  assert.deepEqual(resumeOf({ lobbyId: 'l1', dayId: 'zz', at: 1 }, 'e1', from), { lobbyId: 'l1' });
});

test('the keeper notes the selected match and lobby with its day, and only touches the data when something changed', () => {
  const data: any = {
    selectedMatchId: 'm1', selectedLobbyId: 'l1', matches: [{ id: 'm1', eventId: 'e1' }],
    lobbies: [{ id: 'l1', eventId: 'e2', days: [{ id: 'd1', date: '', title: 'Day 1', matchIds: ['g1'] }], games: [{ id: 'g1', n: 1, dayId: 'd1', state: 'scheduled' }] }],
  };
  const k = new ShowMemoryKeeper(() => data, () => 42);
  k.note();
  assert.deepEqual(data.showMemory, { e1: { matchId: 'm1', at: 42 }, e2: { lobbyId: 'l1', dayId: 'd1', at: 42 } });
  const first = data.showMemory;
  k.note();
  assert.equal(data.showMemory, first, 'unchanged');
  data.selectedMatchId = null;
  k.note();
  assert.equal(data.showMemory.e1.matchId, 'm1', 'leaving a show keeps where it was left');
  assert.deepEqual(k.resume('e1'), { matchId: 'm1' });
  assert.deepEqual(k.resume('e2'), { lobbyId: 'l1', dayId: 'd1' });
});

test('the store carries the memory through a save and load, and an older save without it loads unchanged', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mem-'));
  const file = join(dir, 'air.json');
  const a = new Store(file);
  a.onBeforeSave(() => { a.data.showMemory = noteShow(a.data.showMemory ?? {}, 'e1', { matchId: 'm1' }, 5); });
  a.save();
  const b = new Store(file);
  assert.deepEqual(b.data.showMemory, { e1: { matchId: 'm1', at: 5 } });
  // An older save: no memory at all.
  const saved = JSON.parse(readFileSync(file, 'utf8'));
  delete saved.showMemory;
  writeFileSync(file, JSON.stringify(saved));
  assert.equal(new Store(file).data.showMemory, undefined);
  // A damaged one: junk is dropped, the file still loads.
  saved.showMemory = { e1: 7, e2: { matchId: 'm', at: 1 } };
  writeFileSync(file, JSON.stringify(saved));
  const c = new Store(file);
  assert.deepEqual(c.data.showMemory, { e2: { matchId: 'm', at: 1 } });
  assert.equal(c.recovered, null);
});

// A Valorant show and a PUBG MOBILE show on the same day, one on air at a time.
function twoGames(over: { locked?: string | null } = {}) {
  const log: string[] = [];
  let game: GameId | null = 'valorant';
  let matchId: string | null = null, lobbyId: string | null = null;
  const matches = [
    { id: 'v1', eventId: 'val', game: 'valorant' as GameId, createdAt: 1 },
    { id: 'v2', eventId: 'val', game: 'valorant' as GameId, createdAt: 2 },
  ];
  const lobbies = [
    { id: 'p1', eventId: 'pub', game: 'pubgm' as GameId, days: [] },
    { id: 'p2', eventId: 'pub', game: 'pubgm' as GameId, days: [] },
  ];
  const memory: Record<string, { matchId?: string; lobbyId?: string }> = {};
  const c: NewShowContext = {
    gameLocked: () => over.locked ?? null, game: () => game,
    chooseGame: async (g) => { log.push(`game:${g}`); game = g; matchId = null; },
    createEvent: async () => ({ id: 'x' } as never), deleteEvent: async () => {}, createMatch: async () => {},
    selectMatch: async (id) => { log.push(`match:${id}`); matchId = id; memory.val = { matchId: id }; },
    selectedMatchId: () => matchId, matches: () => matches,
    lobbies: { list: () => lobbies as never, create: async () => ({}) as never, select: async (id) => { log.push(`lobby:${id}`); lobbyId = id; memory.pub = { lobbyId: id ?? undefined }; } },
    selectedLobbyId: () => lobbyId, format: () => {}, resume: (e) => memory[e] ?? {},
  };
  return { c, log, memory };
}

test('returning to a show resumes where it was left, across the other game', async () => {
  const t = twoGames();
  const show = new NewShow(t.c);
  await show.open('val');
  await t.c.selectMatch('v2'); // the producer moved on to the second match
  await show.open('pub');
  await t.c.lobbies.select('p2');
  assert.deepEqual(t.log.slice(-1), ['lobby:p2']);
  // Back to Valorant: the game switches (nothing is live) and match 2 is selected again, not the default first one.
  await show.open('val');
  assert.deepEqual(t.log.slice(-2), ['game:valorant', 'match:v2']);
  // And PUBG is still on its second lobby.
  await show.open('pub');
  assert.equal(t.log.at(-1), 'game:pubgm');
  assert.equal(t.c.selectedLobbyId(), 'p2');
  // The lobby was deselected meanwhile: the memory brings p2 back (the first lobby is only the default).
  await t.c.lobbies.select(null);
  t.memory.pub = { lobbyId: 'p2' };
  await show.open('pub');
  assert.equal(t.c.selectedLobbyId(), 'p2');
});

test('while game data runs, the other game’s show says Stop game data first and nothing changes', async () => {
  const t = twoGames({ locked: 'Game data is running' });
  await assert.rejects(new NewShow(t.c).open('pub'), /Stop game data first/);
  assert.deepEqual(t.log, []);
});
