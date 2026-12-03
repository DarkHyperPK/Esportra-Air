import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Store } from '../src/main/store.ts';
import { planTidy } from '../src/main/obs-tidy.ts';
import { validCapturePick } from '../src/shared/obs-capture.ts';

test('a save from before the Standard template loads: old scene records stay, removed flags build nothing', () => {
  const dir = mkdtempSync(join(tmpdir(), 'air-mig-'));
  const old = new Store(join(dir, 'seed.json'));
  const data = { ...old.data, owned: { scenes: { 'ESPORTRA · Gameplay': { items: { 'slot:game': { sceneItemId: 3, geometry: '[]' } } }, 'ESPORTRA · Desk': { items: {} } } }, obsCapture: '  ' };
  writeFileSync(join(dir, 'air.json'), JSON.stringify(data));
  const store = new Store(join(dir, 'air.json'));
  assert.deepEqual(Object.keys(store.data.owned.scenes).sort(), ['ESPORTRA · Desk', 'ESPORTRA · Gameplay'], 'Air still remembers what it made, so Tidy up can remove it');
  assert.equal(store.data.obsCapture, undefined, 'a blank pick is no pick');
  const tidy = planTidy({ scenes: { 'ESPORTRA · Gameplay': [], 'ESPORTRA · Desk': [] }, inputs: {} }, store.data.owned);
  assert.deepEqual(tidy.scenes.sort(), ['ESPORTRA · Desk', 'ESPORTRA · Gameplay']);
});

test('the saved pick is validated', () => {
  assert.equal(validCapturePick('Game Capture'), 'Game Capture');
  for (const bad of ['', '   ', null, 5, undefined, 'x'.repeat(201)]) assert.equal(validCapturePick(bad), null);
});
