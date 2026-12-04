import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pagesForScene, STANDARD } from '../src/shared/scenes.ts';
import { DEFAULT_SCREENS } from '../src/main/store.ts';

const screens = DEFAULT_SCREENS.map((x) => ({ ...x, enabled: ['holding', 'in-game', 'fullscreen', 'casters'].includes(x.id) }));

test('the program preview draws only the Air pages of the scene on air', () => {
  assert.deepEqual(pagesForScene(STANDARD.break.name, screens), [{ overlay: 'holding' }], 'Break shows the break page, never the HUD over it');
  assert.deepEqual(pagesForScene(STANDARD.live.name, screens), [{ overlay: 'ingame' }, { overlay: 'fullscreen', over: true }], 'Live: the HUD and overlay bars');
  assert.deepEqual(pagesForScene(STANDARD.fullscreen.name, screens), [{ overlay: 'fullscreen' }]);
  assert.equal(pagesForScene('My observer cam', screens), null, 'a crew scene is the OBS picture alone');
  assert.deepEqual(pagesForScene('Esportra · Holding', screens), [{ overlay: 'holding' }], 'a scene with its old name still counts as Air’s');
  assert.deepEqual(pagesForScene('ESPORTRA · Gameplay', screens)!.map((p) => p.overlay), ['ingame', 'fullscreen'], 'an earlier layout still previews');
  assert.deepEqual(pagesForScene(null, screens), [{ overlay: 'ingame' }, { overlay: 'fullscreen', over: true }], 'without OBS: the sample over the game');
});
