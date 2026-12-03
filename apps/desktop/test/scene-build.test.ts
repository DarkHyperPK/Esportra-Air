import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FakeObs } from './fake-obs.ts';
import { buildScenes, emptyOwned, type Owned } from '../src/main/scene-build.ts';
import { planStandard, matchPages, lobbyPages, sourcesMissing, vmixPages } from '../src/main/scene-plan.ts';
import { DEFAULT_SCREENS } from '../src/main/store.ts';
import { STANDARD_KEYS, STANDARD } from '../src/shared/scenes.ts';

const FULL = { x: 0, y: 0, width: 1920, height: 1080 };

test('a name OBS already uses for something else stops the build before anything is created', async () => {
  const obs = new FakeObs();
  obs.inputs.set('ESPORTRA · Full screen', { inputKind: 'image_source', settings: {} });
  const scenes = [{ name: 'ESPORTRA · Break', sources: [] }, { name: 'ESPORTRA · Full screen', sources: [] }];
  await assert.rejects(buildScenes({ socket: obs, scenes, owned: emptyOwned(), saveOwned: () => {} }), /already has a source called “ESPORTRA · Full screen”/);
  assert.equal(obs.scenes.has('ESPORTRA · Break'), false, 'nothing half-built');
  const clash = [{ name: 'ESPORTRA · Full screen', sources: [{ id: 'fullscreen', inputName: 'ESPORTRA · Full screen', url: 'http://x', frame: FULL, enabled: true }] }];
  await assert.rejects(buildScenes({ socket: new FakeObs(), scenes: clash, owned: emptyOwned(), saveOwned: () => {} }), /same name as a scene/);
});

test('the Standard plan is three scenes of plain data, the same for a match and a lobby', () => {
  const screens = DEFAULT_SCREENS.map((s, i) => ({ ...s, outputId: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}` }));
  const sponsors = [{ id: 's1', name: 'Acme', video: 'C:\\acme.mp4' }, { id: 's2', name: 'NoVideo', video: '' }] as never;
  for (const pages of [matchPages(5300, '127.0.0.1', screens), lobbyPages(5300, 'LAAAAAAA')]) {
    const plan = planStandard({ pages, sponsors, capture: 'Game Capture' });
    assert.deepEqual(plan.map((s) => s.name), STANDARD_KEYS.map((k) => STANDARD[k].name), 'exactly Live, Full screen, Break');
    const [live, full, brk] = plan;
    assert.deepEqual(live!.sources.map((x) => x.inputName), ['ESPORTRA · In-game HUD', 'ESPORTRA · Full screen over game'], 'HUD, then the graphics over the game');
    assert.ok(live!.sources[1]!.url.includes('over=1'));
    assert.deepEqual(live!.capture, { inputName: 'Game Capture' });
    assert.deepEqual(full!.sources.map((x) => x.inputName), ['ESPORTRA · Full screen graphics'], 'never the scene’s own name');
    assert.equal(full!.capture, undefined);
    const loops = brk!.sources.filter((x) => x.kind === 'media');
    assert.deepEqual(loops.map((x) => [x.inputName, x.enabled]), [['ESPORTRA · Sponsor video · Acme', false]], 'only sponsors with a video, hidden');
    assert.equal(vmixPages(plan).length, 4, 'vMix gets four pages');
  }
  const none = planStandard({ pages: lobbyPages(5300, 'L'), sponsors: [], capture: null });
  assert.deepEqual(none[0]!.capture, { inputName: null });
});

test('drift is what Air put in its scenes that is gone, the picked capture included', () => {
  const plan = planStandard({ pages: lobbyPages(5300, 'L1'), sponsors: [], capture: 'Game Capture' });
  const items = Object.fromEntries(plan.map((s) => [s.name, [...s.sources.map((x) => x.inputName), ...(s.capture?.inputName ? [s.capture.inputName] : [])]]));
  assert.deepEqual(sourcesMissing(plan, items), []);
  items['ESPORTRA · Live'] = items['ESPORTRA · Live']!.filter((n) => n !== 'ESPORTRA · In-game HUD' && n !== 'Game Capture');
  delete items['ESPORTRA · Break'];
  assert.deepEqual(sourcesMissing(plan, items), ['ESPORTRA · In-game HUD', 'Game Capture'], 'a scene not in OBS is the missing-scenes check’s job');
});

test('Rebuild repoints the same sources and never duplicates', async () => {
  const obs = new FakeObs();
  let owned: Owned = emptyOwned();
  const run = (code: string) => buildScenes({ socket: obs, scenes: planStandard({ pages: lobbyPages(5300, code), sponsors: [], capture: 'Game Capture' }), owned, saveOwned: (o) => { owned = o; } });
  const first = await run('LAAAAAAA');
  assert.deepEqual(first.created.sort(), ['ESPORTRA · Break', 'ESPORTRA · Full screen', 'ESPORTRA · Live']);
  const before = obs.scenes.get('ESPORTRA · Live')!.length;
  await run('LBBBBBBB');
  assert.equal(obs.scenes.get('ESPORTRA · Live')!.length, before);
  assert.ok((obs.inputs.get('ESPORTRA · In-game HUD')!.settings.url as string).includes('match=LBBBBBBB'));
});
