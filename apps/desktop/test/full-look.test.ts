// The full screens' look per show (17 Dec): game, esportra or classic. Checked, migration-safe (a show saved before
// keeps the current look), new shows start on the Game look, a match or lobby added to a show keeps the show's look,
// show templates carry it and the rooms get it as `layout.look`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer } from 'node:net';
import { EventEmitter } from 'node:events';
import { FULL_LOOKS, NEW_SHOW_LOOK, fullLookOf, isFullLook, validFullLook } from '../src/shared/look.ts';
import { BrGraphics, heroFirst, mapKey, packField, validLook } from '../src/main/br-graphics.ts';
import { loadShowTemplates } from '../src/main/show-templates.ts';
import { Lobbies } from '../src/main/br-lobbies.ts';
import { Store } from '../src/main/store.ts';
import type { GameAsset } from '../src/shared/game-assets.ts';
import { validAsset } from '../src/shared/game-assets.ts';

const ROOT = resolve(import.meta.dirname, '../../..');
const BINARY = join(ROOT, 'engine/target/release', process.platform === 'win32' ? 'air-engine.exe' : 'air-engine');

test('a look is game, esportra or classic; anything else is refused; none (older saves) is classic', () => {
  assert.deepEqual([...FULL_LOOKS], ['game', 'esportra', 'classic']);
  assert.equal(NEW_SHOW_LOOK, 'game');
  assert.equal(fullLookOf({}), 'classic');
  assert.equal(fullLookOf(null), 'classic');
  assert.equal(fullLookOf({ fullLook: 'esportra' }), 'esportra');
  assert.equal(fullLookOf({ full: 'game' }), 'game');
  assert.equal(fullLookOf({ fullLook: 'neon' }), 'classic');
  assert.equal(isFullLook('game'), true);
  assert.throws(() => validFullLook('sky'), /Game, Esportra or Current/);
  assert.equal(validFullLook('esportra'), 'esportra');
});

test('a lobby look keeps a valid full-screen look and refuses another; the room gets it as layout.look', () => {
  assert.equal(validLook({ hud: 'grid', full: 'esportra' }, () => null).full, 'esportra');
  assert.equal(validLook({ hud: 'grid' }, () => null).full, undefined);
  assert.throws(() => validLook({ full: 'pink' }, () => null), /Game, Esportra or Current/);
  const g = new BrGraphics({ action: async () => {}, assets: () => [], templates: () => ({}), templateGraphic: () => null, eventName: () => 'Cup' });
  const base = { id: 'l', code: 'LABC', eventId: 'e', game: 'pubgm' as const, title: 'A', stage: '', teams: [], games: [], scoring: { placement: [10], perElim: 1, tiebreak: [] } as never, createdAt: 1 };
  assert.equal((g.roomFields(base).layout as { look: string }).look, 'classic', 'a lobby saved before 17 Dec stays on the current look');
  assert.equal((g.roomFields({ ...base, look: { hud: 'rail', popup: false, templates: {}, full: 'game' } }).layout as { look: string }).look, 'game');
});

test('new lobbies start on the Game look; a lobby added to a show keeps the show look', async () => {
  const store = new Store(join(mkdtempSync(join(tmpdir(), 'look-')), 'air.json'));
  store.data.events = [{ id: 'ev', name: 'Cup', stages: [], logo: '', logoLight: '', accent: '#ffb60e', talent: [], sponsors: [], tournamentId: null }, { id: 'ev2', name: 'Old', stages: [], logo: '', logoLight: '', accent: '#ffb60e', talent: [], sponsors: [], tournamentId: null }];
  const lobbies = new Lobbies({ store, patch: async () => {}, live: () => false, log: () => {}, changed: () => {} });
  const a = await lobbies.create({ eventId: 'ev', game: 'pubgm' });
  assert.equal(lobbies.find(a.id).look?.full, 'game');
  lobbies.setLook(a.id, { ...lobbies.find(a.id).look!, full: 'esportra' });
  const b = await lobbies.create({ eventId: 'ev', game: 'pubgm', title: 'Group B' });
  assert.equal(lobbies.find(b.id).look?.full, 'esportra', 'same show, same look');
  // A show saved before 17 Dec: its lobby has no look; a new lobby there stays on the current look.
  store.data.lobbies = [...(store.data.lobbies ?? []), { ...lobbies.find(a.id), id: 'old', code: 'LOLD0001', eventId: 'ev2', look: undefined, createdAt: 5 }];
  const c = await lobbies.create({ eventId: 'ev2', game: 'pubgm' });
  assert.equal(lobbies.find(c.id).look?.full, 'classic');
});

test('show templates carry the look; older ones load without one', () => {
  const [t, old] = loadShowTemplates([{ id: 'a', name: 'Mine', rows: [], theme: 'broadcast', pause: 'box', fullLook: 'esportra' }, { id: 'b', name: 'Old', rows: [], theme: 'broadcast', pause: 'box' }]);
  assert.equal(t!.fullLook, 'esportra');
  assert.equal(old!.fullLook, undefined);
  assert.equal(loadShowTemplates([{ id: 'c', name: 'Bad', rows: [], theme: 'broadcast', pause: 'box', fullLook: 'disco' }])[0]!.fullLook, undefined);
});

test('the pack field: the yellow Esports logo, scenes by map, standing characters first', () => {
  const asset = (id: string, kind: GameAsset['kind'], name: string, c: string, more: Record<string, unknown> = {}) =>
    validAsset({ id, kind, name, w: 100, h: 100, file: { sha256: c.repeat(64), ext: 'png', bytes: 1 }, ...more }, 'kit');
  const f = packField('pubgm', [
    asset('a', 'logo-esports', 'Esports', 'a', { variant: 'white' }), asset('b', 'logo-esports', 'Esports', 'b', { variant: 'yellow' }),
    asset('c', 'wallpaper', 'Scene', 'c', { map: 'erangel' }), asset('d', 'wallpaper', 'Key art', 'd'),
    asset('e', 'character', 'Small', 'e'), asset('f', 'character', 'Tall', 'f', { w: 1800, h: 3600 }),
    asset('g', 'map', 'Erangel 2.0', '0'),
  ]);
  assert.equal(f.esports, `/packs/pubgm/${'a'.repeat(64)}.png`);
  assert.equal(f.esportsYellow, `/packs/pubgm/${'b'.repeat(64)}.png`);
  assert.deepEqual(f.scenes, { erangel: [`/packs/pubgm/${'c'.repeat(64)}.png`] });
  assert.deepEqual(f.wallpaper, [`/packs/pubgm/${'d'.repeat(64)}.png`], 'scenes of a map are not general wallpapers');
  assert.deepEqual(f.character, [`/packs/pubgm/${'f'.repeat(64)}.png`, `/packs/pubgm/${'e'.repeat(64)}.png`]);
  assert.equal(f.maps.erangel, `/packs/pubgm/${'0'.repeat(64)}.png`);
  assert.equal(mapKey('Livik_Aftermath'), 'livik');
  assert.deepEqual(heroFirst([{ w: 1, h: 1 }, { w: 1000, h: 3000 }]).map((x) => x.h), [3000, 1]);
  assert.equal(validAsset({ id: 'x', kind: 'wallpaper', name: 'W', w: 1, h: 1, file: { sha256: 'a'.repeat(64), ext: 'png', bytes: 1 }, map: '<b>' }, 'kit').map, undefined);
});

const freePort = () => new Promise<number>((r) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = (s.address() as { port: number }).port; s.close(() => r(p)); }); });
class FakeCapture extends EventEmitter { state: 'off' = 'off'; reason = null; start() {} stop() {} }

test('a new Valorant show starts on the Game look, keeps it for its next match, and the room gets layout.look', { skip: !existsSync(BINARY) && 'build the engine first', timeout: 60_000 }, async () => {
  const { EngineSupervisor } = await import('../src/main/engine-supervisor.ts');
  const { realProcess, engineEnv } = await import('../src/main/process.ts');
  const { ObsLink } = await import('../src/main/obs.ts');
  const { Production } = await import('../src/main/production.ts');
  const { FakeObs } = await import('./fake-obs.ts');
  const dir = mkdtempSync(join(tmpdir(), 'air-look-'));
  mkdirSync(join(dir, 'engine'), { recursive: true });
  const port = await freePort();
  const engine = new EngineSupervisor({ binary: BINARY, hudRoot: join(ROOT, 'esportra-valorant-hud'), dataDir: join(dir, 'engine'), port, key: 'full-look-key-0123456789abcdef0', env: engineEnv(), monitorEveryMs: 200, ...realProcess });
  await engine.start();
  const store = new Store(join(dir, 'air.json'));
  const production = new Production({ store, engine, obs: new ObsLink(() => new FakeObs()), capture: new FakeCapture() as never, ingest: { target: () => {} }, version: 'test' });
  production.setup.game = 'valorant';
  try {
    await production.createQuickMatch({ teamA: 'Alpha', teamB: 'Bravo', bestOf: 1 });
    const first = production.match!;
    assert.equal(first.fullLook, 'game');
    const room = async () => (await engine.client.get<any>(`/api/${production.match!.code}`)).state;
    assert.equal((await room()).layout.look, 'game');
    await production.updateMatch(first.id, { fullLook: 'esportra' });
    assert.equal((await room()).layout.look, 'esportra');
    await assert.rejects(production.updateMatch(first.id, { fullLook: 'neon' as never }), /Game, Esportra or Current/);
    // The next match of the same show keeps the show's look.
    await production.createQuickMatch({ teamA: 'Cobra', teamB: 'Dune', bestOf: 1, eventId: first.eventId });
    assert.equal(production.match!.fullLook, 'esportra');
    // A match saved before 17 Dec (no look) stays on the current look.
    const saved = store.data.matches.find((m) => m.id === first.id)!;
    delete saved.fullLook;
    await production.selectMatch(first.id);
    assert.equal((await room()).layout.look, 'classic');
  } finally {
    production.log.stop();
    await engine.stop(true);
  }
});
