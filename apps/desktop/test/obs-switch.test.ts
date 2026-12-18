// Autopilot switches Air's scenes (17 Dec, S6): opt-in, off by default, Air's three scenes only, never over a crew scene,
// never during the producer's own Take, never streams or records. Pure decisions, then the real ObsLink against FakeObs,
// then both autopilots (Valorant's ShowRunner via Autopilot, PUBG MOBILE's BrAutopilot) wired the way production wires them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { decideSwitch, targetOf, validSceneSwitch } from '../src/shared/obs-switch.ts';
import { ObsSwitcher } from '../src/main/obs-switch.ts';
import { ObsLink } from '../src/main/obs.ts';
import { Autopilot } from '../src/main/autopilot/autopilot.ts';
import { presetRows } from '../src/main/autopilot/rundown.ts';
import { BrAutopilot } from '../src/main/br-autopilot.ts';
import { Store } from '../src/main/store.ts';
import { standardNames } from '../src/shared/scenes.ts';
import { FakeObs } from './fake-obs.ts';

const [LIVE, FULL, BREAK] = ['ESPORTRA · Live', 'ESPORTRA · Full screen', 'ESPORTRA · Break'];
const FORBIDDEN = ['StartStream', 'StopStream', 'StartRecord', 'StopRecord', 'StartReplayBuffer', 'StopReplayBuffer', 'SetCurrentSceneCollection', 'TriggerStudioModeTransition'];
const cuts = (obs: FakeObs) => obs.calls.filter((c) => c.request === 'SetCurrentProgramScene').map((c) => c.data.sceneName as string);

async function rig(opts: { on?: boolean } = {}) {
  const obs = new FakeObs();
  for (const n of [...standardNames(), 'Crew Wide']) obs.scenes.set(n, []);
  obs.program = LIVE;
  const link = new ObsLink(() => obs, { backoffMs: [10] });
  await link.connect('127.0.0.1', 4455, 'secret');
  let on = opts.on ?? false;
  const logs: string[] = [];
  const sw = new ObsSwitcher({
    enabled: () => on, connected: () => link.connected, scenes: () => link.status.scenes,
    program: () => link.currentProgramScene(), cut: (s) => link.cutToScene(s), log: (t) => logs.push(t),
  });
  return { obs, link, sw, logs, set: (v: boolean) => { on = v; } };
}

test('decisions: Air’s three scenes only, back only from where Air cut, nothing when off', () => {
  const scenes = standardNames();
  const base = { on: true, scenes, back: false, cutTo: null as string | null };
  assert.deepEqual(decideSwitch({ ...base, program: LIVE, target: 'fullscreen' }), { do: 'switch', scene: FULL });
  assert.deepEqual(decideSwitch({ ...base, program: LIVE, target: 'break' }), { do: 'switch', scene: BREAK });
  assert.deepEqual(decideSwitch({ ...base, program: FULL, target: 'fullscreen' }), { do: 'skip', why: 'already' });
  assert.deepEqual(decideSwitch({ ...base, program: 'Crew Wide', target: 'fullscreen' }), { do: 'skip', why: 'crew' });
  assert.deepEqual(decideSwitch({ ...base, program: null, target: 'fullscreen' }), { do: 'skip', why: 'unknown' });
  assert.deepEqual(decideSwitch({ ...base, on: false, program: LIVE, target: 'fullscreen' }), { do: 'skip', why: 'off' });
  assert.deepEqual(decideSwitch({ ...base, scenes: [LIVE], program: LIVE, target: 'fullscreen' }), { do: 'skip', why: 'missing' });
  assert.deepEqual(decideSwitch({ ...base, program: FULL, target: 'live', back: true, cutTo: FULL }), { do: 'switch', scene: LIVE });
  assert.deepEqual(decideSwitch({ ...base, program: FULL, target: 'live', back: true, cutTo: null }), { do: 'skip', why: 'moved' }, 'a cut the crew made is not undone');
  assert.deepEqual(decideSwitch({ ...base, program: BREAK, target: 'live', back: true, cutTo: FULL }), { do: 'skip', why: 'moved' });
});

test('which scene a step needs', () => {
  assert.equal(targetOf('map-result', 'full', 'valorant'), 'fullscreen');
  assert.equal(targetOf('map-result', 'band', 'valorant'), null, 'an overlay bar version shows over the game in Live');
  assert.equal(targetOf('holding', 'full', 'valorant'), 'break');
  assert.equal(targetOf(null, undefined, 'valorant'), 'live');
  assert.equal(targetOf('br-lobby', undefined, 'lobby'), 'break', 'Starting soon');
  assert.equal(targetOf('br-wwcd', undefined, 'lobby'), 'fullscreen');
});

test('the saved switch is validated; older saves have none', () => {
  assert.deepEqual(validSceneSwitch(undefined), {});
  assert.deepEqual(validSceneSwitch([true]), {});
  assert.deepEqual(validSceneSwitch({ ev1: true, ev2: false, ev3: 'yes', '': true, [`x${'y'.repeat(100)}`]: true }), { ev1: true });
  const dir = mkdtempSync(join(tmpdir(), 'air-sw-'));
  const store = new Store(join(dir, 'air.json'));
  assert.equal(store.data.sceneSwitch, undefined, 'off by default');
  store.data.sceneSwitch = { ev1: true, junk: 'x' } as never;
  store.save();
  assert.deepEqual(new Store(join(dir, 'air.json')).data.sceneSwitch, { ev1: true });
});

test('off by default: nothing is read or sent to OBS', async () => {
  const { obs, sw } = await rig();
  const before = obs.calls.length;
  await sw.step('fullscreen');
  await sw.back();
  assert.equal(obs.calls.length, before);
  assert.deepEqual(cuts(obs), []);
});

test('on: cuts to Full screen, back to Live after, Break for Starting soon; only SetCurrentProgramScene', async () => {
  const { obs, sw, set } = await rig();
  set(true);
  await sw.step('fullscreen');
  assert.equal(obs.program, FULL);
  await sw.back();
  assert.equal(obs.program, LIVE);
  await sw.step('break');
  assert.equal(obs.program, BREAK);
  await sw.step('fullscreen');
  assert.equal(obs.program, FULL, 'one graphic after another keeps going');
  await sw.back();
  assert.equal(obs.program, LIVE);
  await sw.step(null);
  assert.deepEqual(cuts(obs), [FULL, LIVE, BREAK, FULL, LIVE]);
  assert.ok(obs.calls.some((c) => c.request === 'GetCurrentProgramScene'), 'reads the program scene first');
  for (const f of FORBIDDEN) assert.ok(!obs.requests.includes(f), `never calls ${f}`);
});

test('refuses while OBS is on a crew scene, and never undoes a crew cut', async () => {
  const { obs, sw, logs, set } = await rig({ on: true });
  obs.program = 'Crew Wide';
  await sw.step('fullscreen');
  assert.deepEqual(cuts(obs), [], 'a crew scene is never switched away from');
  assert.ok(logs.some((l) => /not Air’s/.test(l)));
  // Air cut to Full screen, then the crew cut to their own scene: going back leaves it.
  obs.program = LIVE;
  await sw.step('fullscreen');
  obs.program = 'Crew Wide';
  await sw.back();
  assert.deepEqual(cuts(obs), [FULL]);
  // The crew cut to Full screen themselves: autopilot does not take it back to Live.
  obs.program = FULL;
  await sw.back();
  assert.deepEqual(cuts(obs), [FULL]);
  // Turned off mid-show: nothing more.
  set(false);
  obs.program = LIVE;
  await sw.step('fullscreen');
  assert.deepEqual(cuts(obs), [FULL]);
});

test('a producer’s Take is forgotten: Air does not cut back afterwards', async () => {
  const { obs, sw } = await rig({ on: true });
  await sw.step('fullscreen');
  sw.forget();
  await sw.back();
  assert.equal(obs.program, FULL);
});

test('OBS errors never reach autopilot', async () => {
  const { obs, link, sw, logs } = await rig({ on: true });
  obs.scenes.delete(FULL);
  await link.refresh();
  await sw.step('fullscreen');
  assert.deepEqual(cuts(obs), []);
  assert.ok(logs.some((l) => /not in OBS/.test(l)));
  // A scene OBS refuses (removed since the last read) is logged, not thrown.
  obs.scenes.set(FULL, []);
  await link.refresh();
  obs.scenes.delete(FULL);
  await sw.step('fullscreen');
  assert.ok(logs.some((l) => /could not switch/.test(l)));
});

test('Valorant autopilot: a full-screen step cuts to Full screen, Back to the game returns to Live', async () => {
  const { obs, sw, set } = await rig({ on: true });
  const store = new Store(join(mkdtempSync(join(tmpdir(), 'air-sw-')), 'air.json'));
  store.data.rundown = { m1: { rows: presetRows('standard', 1), startedFrom: 'standard' } };
  const screens = ['match-intro', 'halftime', 'map-result', 'champion'].map((id) => ({ id, enabled: true })) as never;
  let showing: string | null = null;
  // The same wiring as Production's Autopilot: back first, the graphic, then the cut for a graphic that covers the game.
  const a = new Autopilot({
    store, match: () => ({ id: 'm1', bestOf: 1 }) as never, screens: () => screens,
    showGraphic: async (id, _t, style) => {
      if (id === null) await sw.back();
      showing = id;
      if (id !== null) await sw.step(targetOf(id, style, 'valorant'));
    },
    showing: () => showing, log: () => {}, changed: () => {},
  });
  a.loadForMatch();
  a.start();
  await a.take(); // intro
  assert.equal(obs.program, FULL);
  await a.take(); // back to the game
  assert.equal(obs.program, LIVE);
  assert.deepEqual(cuts(obs), [FULL, LIVE]);
  // Off: the same rundown cuts nothing.
  set(false);
  a.stopAll();
});

test('PUBG MOBILE autopilot: each screen cuts, Starting soon goes to Break, the end returns to Live', async () => {
  const { obs, sw } = await rig({ on: true });
  const lobby = { id: 'l1', eventId: 'ev', games: [{ n: 1 }, { n: 2 }], show: { autopilot: true, rows: [
    { id: 'a', screen: 'br-wwcd', when: 'game.end', scope: 'every', hold: 5, enabled: true },
    { id: 'b', screen: 'br-lobby', when: 'after', scope: 'every', hold: 5, enabled: true },
  ] } } as never;
  const seen: string[] = [];
  const auto = new BrAutopilot({
    lobby: () => lobby,
    take: async (_l, screen) => {
      if (!screen) await sw.back();
      seen.push(`${screen}:${obs.program}`);
      if (screen) await sw.step(targetOf(screen, undefined, 'lobby'));
    },
    log: () => {}, changed: () => {}, wait: async () => {},
  });
  auto.onMoment('game.end', { game: 1, results: true });
  await new Promise((r) => setTimeout(r, 30));
  assert.deepEqual(cuts(obs), [FULL, BREAK, LIVE]);
  assert.equal(obs.program, LIVE);
});
