// New show and Open show against a fake context (3 Dec redesign).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NewShow, defaultFormat, type NewShowContext } from '../src/main/new-show.ts';
import type { GameId } from '../src/shared/games.ts';

function ctx(over: Partial<NewShowContext> & { locked?: string | null } = {}) {
  const log: string[] = [];
  let game: GameId | null = 'valorant';
  let matchId: string | null = null;
  let lobbyId: string | null = null;
  const matches: ReturnType<NewShowContext['matches']> = [];
  const lobbies: never[] = [];
  const c: NewShowContext = {
    gameLocked: () => over.locked ?? null,
    game: () => game,
    chooseGame: async (g) => { log.push(`game:${g}`); game = g; },
    createEvent: async (name) => { log.push(`event:${name}`); return { id: 'ev1', name } as never; },
    deleteEvent: async (id) => { log.push(`delete:${id}`); },
    createMatch: async (i) => { log.push(`match:${i.template}:${i.bestOf}:${i.eventId}`); if (over.createMatch) await over.createMatch(i); },
    selectMatch: async (id) => { log.push(`select:${id}`); matchId = id; },
    selectedMatchId: () => matchId,
    matches: () => matches,
    lobbies: {
      list: () => lobbies,
      create: async (i) => { log.push(`lobby:${i.title}:${i.games}`); const l = { id: 'lb1', eventId: i.eventId, game: i.game, days: [{ id: 'd1' }] } as never; (lobbies as unknown[]).push(l); return l; },
      select: async (id) => { log.push(`lobbysel:${id}`); lobbyId = id; },
    },
    selectedLobbyId: () => lobbyId,
    format: (l, d, spec) => { log.push(`format:${l}:${d}:${spec.count}`); },
  };
  return { c, log, matches, lobbies };
}

test('a Valorant show is an event and a Standard best-of-3 match', async () => {
  const { c, log } = ctx();
  assert.deepEqual(await new NewShow(c).create({ game: 'valorant', name: 'Finals' }), { eventId: 'ev1' });
  assert.deepEqual(log, ['event:Finals', 'match:standard:3:ev1']);
});

test('a PUBG MOBILE show switches the game, makes Group A with six matches and its day format', async () => {
  const { c, log } = ctx();
  await new NewShow(c).create({ game: 'pubgm', name: 'Clash' });
  assert.deepEqual(log, ['game:pubgm', 'event:Clash', 'lobby:Group A:6', 'lobbysel:lb1', 'format:lb1:d1:6']);
  assert.equal(defaultFormat('pubgm').count, 6);
  assert.ok(defaultFormat('pubgm').maps.length > 0);
});

test('new show refuses while game data runs, and for a game that is not pickable', async () => {
  await assert.rejects(new NewShow(ctx({ locked: 'Game data is running' }).c).create({ game: 'valorant', name: 'x' }), /Stop game data/);
  await assert.rejects(new NewShow(ctx().c).create({ game: 'cs2' as never, name: 'x' }), /Choose Valorant or PUBG MOBILE/);
});

test('a failed match leaves no half-made show', async () => {
  const { c, log } = ctx({ createMatch: async () => { throw new Error('boom'); } });
  await assert.rejects(new NewShow(c).create({ game: 'valorant', name: 'X' }), /boom/);
  assert.equal(log.at(-1), 'delete:ev1');
});

test('open switches the game when nothing is live, and says why when something is', async () => {
  const a = ctx();
  (a.lobbies as unknown[]).push({ id: 'lb9', eventId: 'e9', game: 'pubgm', days: [] });
  assert.deepEqual(await new NewShow(a.c).open('e9'), { game: 'pubgm' });
  assert.deepEqual(a.log, ['game:pubgm', 'lobbysel:lb9']);
  const b = ctx({ locked: 'running' });
  (b.lobbies as unknown[]).push({ id: 'lb9', eventId: 'e9', game: 'pubgm', days: [] });
  await assert.rejects(new NewShow(b.c).open('e9'), /Stop game data first/);
  const m = ctx();
  m.matches.push({ id: 'm1', eventId: 'e1', game: 'valorant', createdAt: 1 }, { id: 'm2', eventId: 'e1', game: 'valorant', createdAt: 2, finishedAt: 5 });
  await new NewShow(m.c).open('e1');
  assert.deepEqual(m.log, ['select:m1'], 'the unfinished match is chosen');
});
