import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ObsLink } from '../src/main/obs.ts';
import { emptyOwned, type BuildScene, type Owned } from '../src/main/scene-build.ts';
import { planStandard, lobbyPages } from '../src/main/scene-plan.ts';
import { planTidy, tidyUp } from '../src/main/obs-tidy.ts';
import { captureInputs, captureState } from '../src/shared/obs-capture.ts';
import { FakeObs } from './fake-obs.ts';

const FORBIDDEN = ['StartStream', 'StopStream', 'StartRecord', 'StopRecord', 'SetCurrentSceneCollection', 'StartReplayBuffer', 'StopReplayBuffer'];
const FULL = { x: 0, y: 0, width: 1920, height: 1080 };
const plan = (capture: string | null = 'Game Capture', sponsors: never = [] as never): BuildScene[] => planStandard({ pages: lobbyPages(5300, 'LAAAAAAA'), sponsors, capture });

async function connected(setup: (obs: FakeObs) => void = () => {}) {
  const obs = new FakeObs();
  setup(obs);
  const link = new ObsLink(() => obs, { backoffMs: [10, 10] });
  await link.connect('127.0.0.1', 4455, 'secret');
  return { obs, link };
}

test('connects, reads status, and rejects a wrong password without retrying', async () => {
  const obs = new FakeObs();
  const link = new ObsLink(() => obs, { backoffMs: [5] });
  await assert.rejects(link.connect('localhost', 4455, 'wrong'), /rejected the password/);
  assert.equal(link.status.state, 'error');
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(obs.requests.length, 0, 'no automatic retry with a wrong password');
  await link.connect('localhost', 4455, 'secret');
  assert.equal(link.status.state, 'connected');
  assert.equal(link.status.version, '31.0.0');
  assert.equal(link.status.collection, 'Test collection');
  assert.deepEqual(link.status.captures.map((c) => [c.name, c.group]), [['Game Capture', 'game']], 'only capture inputs are listed');
  assert.deepEqual(link.status.transitions.map((t) => t.kind), ['cut', 'fade', 'stinger']);
  await assert.rejects(link.connect('bad host', 4455, ''), /address/);
});

test('builds Live, Full screen and Break, puts the picked game picture at the bottom and never switches', async () => {
  const { obs, link } = await connected();
  let owned: Owned = emptyOwned();
  const result = await link.build(plan(), owned, (o) => { owned = o; });
  assert.deepEqual(result.created.sort(), ['ESPORTRA · Break', 'ESPORTRA · Full screen', 'ESPORTRA · Live']);
  const live = obs.scenes.get('ESPORTRA · Live')!;
  assert.deepEqual(live.map((i) => i.sourceName).sort(), ['ESPORTRA · Full screen over game', 'ESPORTRA · In-game HUD', 'Game Capture']);
  const cap = live.find((i) => i.sourceName === 'Game Capture')!;
  assert.equal(cap.index, 0, 'the game picture sits below the HUD');
  assert.deepEqual(cap.transform, { positionX: 0, positionY: 0, alignment: 5, boundsAlignment: 0, boundsType: 'OBS_BOUNDS_SCALE_INNER', boundsWidth: 1920, boundsHeight: 1080 }, 'fitted to 1920x1080');
  assert.equal(obs.inputs.get('Game Capture')!.inputKind, 'game_capture', 'the input itself is untouched');
  assert.deepEqual(obs.requests.filter((r) => FORBIDDEN.includes(r) || r.startsWith('SetCurrent') || ['RemoveInput', 'SetInputName', 'CreateInput'].includes(r) && false), []);
  assert.equal(obs.program, 'Scene');
  // Rebuilding keeps layout edits and adds nothing twice.
  const hud = live.find((i) => i.sourceName === 'ESPORTRA · In-game HUD')!;
  hud.transform = { edited: 'in OBS' };
  await link.build(plan(), owned, (o) => { owned = o; });
  assert.deepEqual(hud.transform, { edited: 'in OBS' });
  assert.equal(obs.scenes.get('ESPORTRA · Live')!.length, 3);
});

test('with nothing picked the scenes are still built and the pick is reported missing', async () => {
  const { obs, link } = await connected();
  const result = await link.build(plan(null), emptyOwned(), () => {});
  assert.equal(result.captureMissing, null);
  assert.deepEqual(obs.scenes.get('ESPORTRA · Live')!.map((i) => i.sourceName).sort(), ['ESPORTRA · Full screen over game', 'ESPORTRA · In-game HUD']);
  const other = await connected();
  const gone = await other.link.build(plan('Deleted capture'), emptyOwned(), () => {});
  assert.equal(gone.captureMissing, 'Deleted capture', 'a pick that no longer exists in OBS is named, not an error');
});

test('changing the pick swaps only Air’s scene item; the inputs stay', async () => {
  const { obs, link } = await connected((o) => o.inputs.set('Window A', { inputKind: 'window_capture', settings: {} }));
  let owned: Owned = emptyOwned();
  await link.build(plan('Game Capture'), owned, (o) => { owned = o; });
  await link.build(plan('Window A'), owned, (o) => { owned = o; });
  assert.deepEqual(obs.scenes.get('ESPORTRA · Live')!.map((i) => i.sourceName).filter((n) => !n.startsWith('ESPORTRA')), ['Window A']);
  assert.ok(obs.inputs.has('Game Capture') && obs.inputs.has('Window A'), 'neither input removed');
  assert.equal(obs.requests.includes('RemoveInput'), false);
});

test('capture kinds fall into four plain groups and the pick has a state', () => {
  const list = captureInputs([
    { inputName: 'G', inputKind: 'game_capture' }, { inputName: 'W', inputKind: 'window_capture' }, { inputName: 'M', inputKind: 'monitor_capture' },
    { inputName: 'C', inputKind: 'dshow_input' }, { inputName: 'D', inputKind: 'display_capture' }, { inputName: 'Mac', inputKind: 'av_capture_input_v2', unversionedInputKind: 'av_capture_input' },
    { inputName: 'Audio', inputKind: 'wasapi_output_capture' }, { inputName: 'Page', inputKind: 'browser_source' },
  ]);
  assert.deepEqual(list.map((c) => [c.name, c.group]), [['G', 'game'], ['W', 'window'], ['M', 'display'], ['C', 'device'], ['D', 'display'], ['Mac', 'device']]);
  assert.equal(captureState(null, true, list), 'none');
  assert.equal(captureState('G', true, list), 'ready');
  assert.equal(captureState('Old', true, list), 'gone');
  assert.equal(captureState('G', false, list), 'offline');
});

test('refuses collisions, foreign sources and building while streaming', async () => {
  const { obs, link } = await connected((o) => o.scenes.set('ESPORTRA · Live', []));
  await assert.rejects(link.build(plan(), emptyOwned(), () => {}), /did not create/);
  obs.scenes.delete('ESPORTRA · Live');
  obs.inputs.set('ESPORTRA · In-game HUD', { inputKind: 'image_source', settings: {} });
  await assert.rejects(link.build(plan(), emptyOwned(), () => {}), /already exists/);
  obs.inputs.delete('ESPORTRA · In-game HUD');
  obs.streaming = true;
  await assert.rejects(link.build(plan(), emptyOwned(), () => {}), /Stop streaming and recording/);
  assert.equal(obs.scenes.has('ESPORTRA · Live'), false, 'nothing created when a check fails');
});

test('reconnects by itself after OBS drops', async () => {
  const { obs, link } = await connected();
  obs.drop();
  assert.equal(link.status.state, 'error');
  assert.match(link.status.error ?? '', /lost/);
  await new Promise((r) => setTimeout(r, 120));
  assert.equal(link.status.state, 'connected');
  await link.disconnect();
  obs.drop();
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(link.status.state, 'disconnected', 'an intentional disconnect stays disconnected');
});

test('the link has no way to switch scenes', async () => {
  const { link } = await connected();
  for (const name of ['take', 'setPreview', 'setStudioMode', 'cutChoice', 'stingerChoice', 'showFullscreen', 'useSource']) assert.equal(name in link, false, name);
});

test('Air’s earlier Esportra · names are renamed in place: nothing duplicated', async () => {
  const { obs, link } = await connected();
  let owned: Owned = emptyOwned();
  obs.scenes.set('Esportra · Fullscreen', []);
  obs.inputs.set('Esportra · Full screen graphics', { inputKind: 'browser_source', settings: { url: 'http://old' } });
  obs.scenes.get('Esportra · Fullscreen')!.push({ sceneItemId: 900, sourceName: 'Esportra · Full screen graphics' });
  owned = { scenes: { 'Esportra · Fullscreen': { items: { 'src:fullscreen': { sceneItemId: 900, geometry: JSON.stringify([0, 0, 1920, 1080]) } } } } };
  const result = await link.build(plan(), owned, (o) => { owned = o; });
  assert.ok(!result.created.includes('ESPORTRA · Full screen'), 'renamed, not created again');
  assert.ok(obs.scenes.has('ESPORTRA · Full screen') && !obs.scenes.has('Esportra · Fullscreen'));
  assert.ok(obs.inputs.has('ESPORTRA · Full screen graphics') && !obs.inputs.has('Esportra · Full screen graphics'));
  assert.deepEqual(obs.requests.filter((r) => FORBIDDEN.includes(r) || r.startsWith('SetCurrent')), []);
});

test('a scene the crew made with Air’s old name is never renamed', async () => {
  const { obs, link } = await connected((o) => o.scenes.set('Esportra · Holding', []));
  const p: BuildScene[] = [{ name: 'ESPORTRA · Break', formerly: 'Esportra · Holding', sources: [] }];
  await link.build(p, emptyOwned(), () => {});
  assert.ok(obs.scenes.has('Esportra · Holding') && obs.scenes.has('ESPORTRA · Break'), 'the crew’s scene is left alone; Air makes its own');
});

test('sponsor videos are looping media sources, hidden until shown', async () => {
  const { obs, link } = await connected();
  const p: BuildScene[] = [{ name: 'ESPORTRA · Break', sources: [
    { id: 'holding', inputName: 'ESPORTRA · Holding', url: 'http://127.0.0.1:5300/o/holding', frame: FULL, enabled: true },
    { id: 'sponsor:nova', inputName: 'ESPORTRA · Sponsor video · Nova', kind: 'media', url: 'C:\\Sponsors\\nova.mp4', frame: FULL, enabled: false },
  ] }];
  let owned = emptyOwned();
  await link.build(p, owned, (o) => { owned = o; });
  const video = obs.inputs.get('ESPORTRA · Sponsor video · Nova')!;
  assert.equal(video.inputKind, 'ffmpeg_source');
  assert.deepEqual([video.settings.local_file, video.settings.looping], ['C:\\Sponsors\\nova.mp4', true]);
  assert.equal(obs.scenes.get('ESPORTRA · Break')!.find((i) => i.sourceName === 'ESPORTRA · Sponsor video · Nova')!.enabled, false);
  p[0]!.sources[1]!.url = 'C:\\Sponsors\\nova-2.mp4';
  await link.build(p, owned, (o) => { owned = o; });
  assert.equal(obs.inputs.get('ESPORTRA · Sponsor video · Nova')!.settings.local_file, 'C:\\Sponsors\\nova-2.mp4');
});

/** An OBS the way earlier Air layouts left it, plus the crew's own things. */
function oldLayout(obs: FakeObs): Owned {
  const sc = (name: string, items: string[]) => { obs.scenes.set(name, items.map((sourceName, i) => ({ sceneItemId: 500 + obs.scenes.size * 10 + i, sourceName }))); };
  const web = (name: string) => obs.inputs.set(name, { inputKind: 'browser_source', settings: { url: 'http://x' } });
  for (const n of ['ESPORTRA · Ticker', 'ESPORTRA · Stinger (live)', 'Esportra · Replay bug', 'ESPORTRA · Camera · Sara', 'ESPORTRA · Full screen over desk']) web(n);
  sc('ESPORTRA · Gameplay', ['ESPORTRA · Game feed', 'ESPORTRA · Stinger (live)']);
  sc('ESPORTRA · Game feed', []);
  sc('ESPORTRA · Desk', ['ESPORTRA · Full screen over desk', 'ESPORTRA · Desk camera 1']);
  sc('ESPORTRA · Desk camera 1', ['ESPORTRA · Camera · Sara']);
  sc('ESPORTRA · Desk camera 2', ['My crew cam']);   // the crew put their own source in
  sc('Esportra · Replay', ['Esportra · Replay bug']);
  sc('Crew Gameplay', []);                              // the crew's own scene, never Air's
  obs.inputs.set('My crew cam', { inputKind: 'dshow_input', settings: {} });
  const owned: Owned = { scenes: {} };
  for (const n of ['ESPORTRA · Gameplay', 'ESPORTRA · Game feed', 'ESPORTRA · Desk', 'ESPORTRA · Desk camera 1', 'ESPORTRA · Desk camera 2', 'Esportra · Replay']) owned.scenes[n] = { items: {} };
  return owned;
}

test('tidy up lists only Air’s old scenes and sources, keeps the crew’s own, and counts them', () => {
  const obs = new FakeObs();
  const owned = oldLayout(obs);
  const inv = { scenes: Object.fromEntries([...obs.scenes].map(([n, items]) => [n, items.map((i) => i.sourceName)])), inputs: Object.fromEntries([...obs.inputs].map(([n, i]) => [n, i.inputKind])) };
  const p = planTidy(inv, owned);
  assert.deepEqual(p.scenes.sort(), ['ESPORTRA · Desk', 'ESPORTRA · Desk camera 1', 'ESPORTRA · Game feed', 'ESPORTRA · Gameplay', 'Esportra · Replay']);
  assert.deepEqual(p.inputs.sort(), ['ESPORTRA · Camera · Sara', 'ESPORTRA · Full screen over desk', 'ESPORTRA · Stinger (live)', 'ESPORTRA · Ticker', 'Esportra · Replay bug'].sort());
  assert.deepEqual(p.kept.map((k) => k.name), ['ESPORTRA · Desk camera 2'], 'a scene holding the crew’s source stays');
  assert.ok(![...p.scenes, ...p.inputs].includes('Crew Gameplay') && ![...p.scenes, ...p.inputs].includes('My crew cam'));
  const standard = planTidy({ scenes: { 'ESPORTRA · Live': ['ESPORTRA · In-game HUD'] }, inputs: { 'ESPORTRA · In-game HUD': 'browser_source' } }, { scenes: { 'ESPORTRA · Live': { items: {} } } });
  assert.deepEqual([standard.scenes, standard.inputs], [[], []], 'the Standard template is never tidied');
  const unowned = planTidy({ scenes: { 'ESPORTRA · Gameplay': [] }, inputs: {} }, { scenes: {} });
  assert.deepEqual(unowned.scenes, [], 'a scene Air did not create is never listed');
});

test('tidy up removes the plan, never streams, and refuses while OBS streams', async () => {
  const obs = new FakeObs();
  let owned = oldLayout(obs);
  await tidyUp({ socket: obs, owned, saveOwned: (o) => { owned = o; } });
  assert.ok(!obs.scenes.has('ESPORTRA · Gameplay') && !obs.scenes.has('Esportra · Replay') && !obs.inputs.has('ESPORTRA · Ticker'));
  assert.ok(obs.scenes.has('Crew Gameplay') && obs.scenes.has('ESPORTRA · Desk camera 2') && obs.inputs.has('My crew cam'), 'crew content stays');
  assert.equal(owned.scenes['ESPORTRA · Gameplay'], undefined, 'Air forgets what it removed');
  assert.equal(obs.program, 'Scene');
  const busy = new FakeObs();
  const o2 = oldLayout(busy);
  busy.streaming = true;
  await assert.rejects(tidyUp({ socket: busy, owned: o2, saveOwned: () => {} }), /Stop streaming and recording/);
  assert.ok(busy.scenes.has('ESPORTRA · Gameplay'));
});

test('a failed OBS connection says why, in the producer’s words', async () => {
  const { whyNotConnected } = await import('../src/main/obs.ts');
  const err = (code: number, message: string) => Object.assign(new Error(message), { code });
  assert.match(whyNotConnected(err(-1, 'connect ECONNREFUSED 127.0.0.1:4455'), '127.0.0.1', 4455).message, /Nothing is answering on 127\.0\.0\.1, port 4455\. Open OBS, then .* tick Enable WebSocket server/);
  assert.deepEqual(whyNotConnected(err(4009, 'Authentication failed.'), '127.0.0.1', 4455).auth, true);
  assert.match(whyNotConnected(err(4010, ''), '127.0.0.1', 4455).message, /version 28 or newer/);
  assert.match(whyNotConnected(err(-1, 'getaddrinfo ENOTFOUND obs-pc'), 'obs-pc', 4455).message, /No computer called obs-pc/);
  assert.match(whyNotConnected(err(-1, 'connect ETIMEDOUT 192.168.1.9:4455'), '192.168.1.9', 4455).message, /same network .* Firewall/);
  assert.match(whyNotConnected(err(1006, 'weird'), '127.0.0.1', 4455).message, /\(weird\)$/, 'anything else keeps the library’s words');
});

test('the real OBS library: nothing listening is reported as such', async () => {
  const { ObsLink } = await import('../src/main/obs.ts');
  const { OBSWebSocket } = await import('obs-websocket-js');
  const link = new ObsLink(() => new OBSWebSocket() as never, { backoffMs: [60_000] });
  await assert.rejects(link.connect('127.0.0.1', 1, ''), /Nothing is answering on 127\.0\.0\.1, port 1/);
  await link.disconnect();
});
