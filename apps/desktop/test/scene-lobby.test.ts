import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planStandard, lobbyPages } from '../src/main/scene-plan.ts';
import { buildScenes, emptyOwned, type Owned } from '../src/main/scene-build.ts';
import { obsSceneView } from '../src/main/snapshot-parts.ts';
import { FakeObs } from './fake-obs.ts';

const plan = (code = 'LAAAAAAA', capture: string | null = 'Game Capture') => planStandard({ pages: lobbyPages(5300, code), sponsors: [], capture });

test('building never switches, streams or records, and a crew scene with the same name is left alone', async () => {
  const obs = new FakeObs();
  let owned: Owned = emptyOwned();
  await buildScenes({ socket: obs, scenes: plan(), owned, saveOwned: (o) => { owned = o; } });
  assert.equal(obs.program, 'Scene');
  assert.deepEqual(obs.requests.filter((r) => /Stream|Record|SetCurrent|ReplayBuffer|Transition/.test(r) && r !== 'GetStreamStatus' && r !== 'GetRecordStatus'), []);

  const crew = new FakeObs();
  crew.scenes.set('ESPORTRA · Live', []);
  crew.addSource('ESPORTRA · Live', 'My observer cam');
  await assert.rejects(buildScenes({ socket: crew, scenes: plan(), owned: emptyOwned(), saveOwned: () => {} }), /already has a scene called “ESPORTRA · Live” that Air did not create/);
  assert.deepEqual(crew.scenes.get('ESPORTRA · Live')!.map((i) => i.sourceName), ['My observer cam']);
  assert.equal(crew.scenes.has('ESPORTRA · Break'), false, 'nothing half-built');
});

test('the scenes check follows the Standard plan: three scenes, drift by source', async () => {
  const p = plan();
  const items = Object.fromEntries(p.map((s) => [s.name, [...s.sources.map((x) => x.inputName), ...(s.capture?.inputName ? [s.capture.inputName] : [])]]));
  const status = (scenes: string[], its: Record<string, string[]>) => ({ state: 'connected', scenes, items: its, slots: {} }) as never;
  const names = p.map((s) => s.name);
  const ok = obsSceneView(status(names, items), p);
  assert.equal(ok.installed, true);
  assert.deepEqual(ok.sceneStatus.map((x) => x.key), ['live', 'fullscreen', 'break']);
  items['ESPORTRA · Live'] = items['ESPORTRA · Live']!.filter((n) => n !== 'ESPORTRA · In-game HUD');
  const drift = obsSceneView(status(names, items), p);
  assert.deepEqual([drift.installed, drift.missingSources], [false, ['ESPORTRA · In-game HUD']]);
  const gone = obsSceneView(status(names.filter((n) => n !== 'ESPORTRA · Break'), items), p);
  assert.deepEqual(gone.missingScenes, ['ESPORTRA · Break']);
});
