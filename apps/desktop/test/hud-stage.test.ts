// The HUD stage (3 Dec, S5): the pure helpers, and the preview pages taking its messages only with the one-off key.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import {
  BR_SAMPLE_MS, STAGE_MOMENTS, barControls, clockText, newStageKey, nextMoment, parseStagePos, parseStageRound, stageBrand, stageSet, stageUrl,
} from '../src/shared/hud-stage.ts';

const OVERLAYS = resolve(import.meta.dirname, '../../../esportra-valorant-hud/overlays');
let chromium: any = null;
try { chromium = createRequire(import.meta.url)('playwright').chromium; } catch { /* no browser here */ }

const KIT = { primary: '#ff5500', secondary: '#ffc83d', panel: '#101820', text: '#ffffff', atk: '#c83452', def: '#169684' };

test('the bar offers only controls that do something here', () => {
  const all = ['layout', 'look', 'backdrop', 'moments', 'sample', 'brand'] as const;
  assert.deepEqual(barControls('br', all, { hasBand: false, hasBrand: true, hasLayouts: true }), ['layout', 'backdrop', 'brand', 'moments', 'sample']);
  assert.deepEqual(barControls('valorant', all, { hasBand: true, hasBrand: true, hasLayouts: true }), ['look', 'backdrop', 'brand', 'moments', 'sample']);
  assert.deepEqual(barControls('br', ['backdrop'], { hasBand: true, hasBrand: false, hasLayouts: true }), ['backdrop']);
});

test('moments toggle, the clock reads mm:ss, a page position is checked', () => {
  assert.equal(nextMoment(null, 'fb'), 'fb');
  assert.equal(nextMoment('fb', 'fb'), null);
  assert.equal(nextMoment('fb', 'ace'), 'ace');
  assert.deepEqual(STAGE_MOMENTS.br.map(([id]) => id), ['elim', 'first.blood', 'final.teams']);
  assert.equal(clockText(684_000), '11:24');
  assert.equal(clockText(-5), '0:00');
  assert.deepEqual(parseStagePos({ type: 'AIR_PREVIEW_POS', pos: 5000, dur: BR_SAMPLE_MS, playing: true, speed: 2 }), { pos: 5000, dur: BR_SAMPLE_MS, playing: true, speed: 2 });
  assert.equal(parseStagePos({ type: 'AIR_PREVIEW_POS', pos: 'x', dur: 10 }), null);
  assert.equal(parseStagePos({ type: 'OTHER', pos: 1, dur: 10 }), null);
  assert.equal(parseStageRound({ type: 'AIR_PREVIEW_INFO', round: 15 }), 15);
  assert.equal(parseStageRound({ type: 'AIR_PREVIEW_INFO', round: 0 }), null);
});

test('a stage address is a preview page with the stage key, transparent, and follows a room only when asked', () => {
  const key = newStageKey();
  assert.notEqual(key, newStageKey());
  const own = new URL(stageUrl('http://127.0.0.1:5300/overlays/br-hud.html?preview=1&mode=grid', { key }));
  assert.equal(own.searchParams.get('preview'), '1');
  assert.equal(own.searchParams.get('editorKey'), key);
  assert.equal(own.searchParams.get('clear'), '1');
  assert.equal(own.searchParams.get('mode'), 'grid');
  assert.equal(own.searchParams.get('follow'), null);
  const room = new URL(stageUrl('http://127.0.0.1:5300/overlays/ingame.html?match=__ESA_SIM_LIB&screen=1', { key, follow: true }));
  assert.equal(room.searchParams.get('follow'), '1');
  assert.equal(room.searchParams.get('match'), '__ESA_SIM_LIB');
});

test('the brand message carries the kit, and the logo only as an Air upload', () => {
  assert.equal(stageBrand(null, '/air-assets/x'), null);
  assert.equal(stageBrand(KIT, 'https://evil.example/x.png')?.emblem, undefined);
  const logo = '/air-assets/0f0f0f0f-0f0f-4f0f-8f0f-0f0f0f0f0f0f';
  assert.equal(stageBrand(KIT, logo)?.emblem, logo);
  assert.equal(stageSet('k', { moment: 'fb' }).type, 'AIR_PREVIEW_SET');
});

/** The overlay in a frame with a one-off key, as the stage loads it; messages are posted by the parent. */
async function framed(page: any, name: string, query: string) {
  await page.goto(`file://${OVERLAYS}/${name}.html?preview=1`);
  await page.setContent(`<iframe id="f" style="width:1920px;height:1080px;border:0" src="file://${OVERLAYS}/${name}.html?${query}"></iframe>`);
  const frame = () => page.frames().find((f: any) => f !== page.mainFrame());
  for (let i = 0; i < 50 && !(await frame()?.evaluate(() => (window as any).HUD_READY === true).catch(() => false)); i++) await page.waitForTimeout(200);
  return frame()!;
}
const post = (page: any, msg: object) => page.evaluate((m: object) => (document.getElementById('f') as HTMLIFrameElement).contentWindow!.postMessage(m, '*'), msg);

test('the PUBG MOBILE page takes layout, moment, brand and the sample clock only with the key', { skip: !chromium && 'needs Playwright' }, async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    const errors: string[] = [];
    page.on('pageerror', (e: Error) => errors.push(e.message));
    const f = await framed(page, 'br-hud', 'preview=1&editorKey=k1&mode=rail');
    const what = () => f.evaluate(() => ({
      grid: !!document.querySelector('.v-grid'), strip: !!document.querySelector('.v-strip'), rail: !!document.querySelector('.v-rail'),
      first: !!document.querySelector('.brh-mo.fb'), final: !!document.querySelector('.brh-mo.final'), elim: !!document.querySelector('.brh-elim'),
      alive: (document.querySelector('.brh-ghead .c')?.textContent ?? '').trim(),
    }));
    assert.equal((await what()).rail, true);
    // Wrong key and no key: nothing changes.
    await post(page, { type: 'AIR_PREVIEW_SET', key: 'nope', set: { layout: 'grid', moment: 'first.blood' } });
    await post(page, { type: 'AIR_PREVIEW_SET', set: { layout: 'grid' } });
    await page.waitForTimeout(400);
    assert.equal((await what()).rail, true, 'a wrong key changes nothing');
    assert.equal((await what()).first, false);
    // Right key.
    await post(page, { type: 'AIR_PREVIEW_SET', key: 'k1', set: { layout: 'grid', moment: 'first.blood' } });
    await page.waitForTimeout(500);
    let now = await what();
    assert.equal(now.grid, true);
    assert.equal(now.first, true, 'first blood shows');
    assert.equal(now.elim, false, 'only the chosen moment shows');
    await post(page, { type: 'AIR_PREVIEW_SET', key: 'k1', set: { moment: 'final.teams' } });
    await page.waitForTimeout(400);
    assert.equal((await what()).final, true);
    await post(page, { type: 'AIR_PREVIEW_SET', key: 'k1', set: { moment: 'elim' } });
    await page.waitForTimeout(400);
    assert.equal((await what()).elim, true, 'Team eliminated shows');
    await post(page, { type: 'AIR_PREVIEW_SET', key: 'k1', set: { moment: null } });
    await page.waitForTimeout(400);
    now = await what();
    assert.equal(now.elim || now.first || now.final, false, 'no moment');
    // The sample game: the start has every team in, the end is the sample's own state.
    await post(page, { type: 'AIR_PREVIEW_SEEK', key: 'k1', ms: 0 });
    await page.waitForTimeout(400);
    assert.match((await what()).alive, /16 ALIVE/);
    await post(page, { type: 'AIR_PREVIEW_SEEK', key: 'k1', ms: BR_SAMPLE_MS });
    await page.waitForTimeout(400);
    assert.match((await what()).alive, /12 ALIVE/);
    // Brand: Primary becomes the highlight.
    await post(page, { type: 'AIR_PREVIEW_SET', key: 'k1', set: { brand: KIT } });
    await page.waitForTimeout(400);
    assert.match(await f.evaluate(() => document.querySelector('.brh-gridbox')?.closest('.br-layer')?.getAttribute('style') ?? ''), /--hud-acc:#ff5500/);
    await post(page, { type: 'AIR_PREVIEW_SET', key: 'k1', set: { brand: null } });
    await page.waitForTimeout(400);
    assert.doesNotMatch(await f.evaluate(() => document.querySelector('.brh-gridbox')?.closest('.br-layer')?.getAttribute('style') ?? ''), /--hud-acc:#ff5500/);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('the sample clock plays, reports its position to the parent and stops at the end', { skip: !chromium && 'needs Playwright' }, async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    const f = await framed(page, 'br-hud', 'preview=1&editorKey=k2');
    await page.evaluate(() => { (window as any).__pos = []; addEventListener('message', (e) => { if (e.data?.type === 'AIR_PREVIEW_POS') (window as any).__pos.push(e.data); }); });
    await post(page, { type: 'AIR_PREVIEW_SEEK', key: 'k2', ms: 1000 });
    await post(page, { type: 'AIR_PREVIEW_PLAY', key: 'k2', playing: true, speed: 4 });
    await page.waitForTimeout(900);
    const got: Array<{ pos: number; playing: boolean }> = await page.evaluate(() => (window as any).__pos);
    assert.ok(got.length > 0, 'the page reports its position');
    assert.ok(got[got.length - 1]!.pos > 1000, 'and it moves');
    assert.equal(got[got.length - 1]!.playing, true);
    await post(page, { type: 'AIR_PREVIEW_PLAY', key: 'k2', playing: false, speed: 4 });
    await page.waitForTimeout(300);
    const after: Array<{ playing: boolean }> = await page.evaluate(() => (window as any).__pos);
    assert.equal(after[after.length - 1]!.playing, false);
    void f;
  } finally { await browser.close(); }
});

test('a page that is not a preview, or has no key, ignores the stage', { skip: !chromium && 'needs Playwright' }, async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    // Not a preview page (an output looks like this): moments and brand never apply.
    const out = await framed(page, 'br-hud', 'editorKey=k3');
    await post(page, { type: 'AIR_PREVIEW_SET', key: 'k3', set: { layout: 'grid', moment: 'first.blood', brand: KIT } });
    await page.waitForTimeout(300);
    assert.equal(await out.evaluate(() => JSON.stringify((window as any).HUD.pv)), '{}');
    // A preview page without a key in its address.
    const nokey = await framed(page, 'br-hud', 'preview=1');
    await post(page, { type: 'AIR_PREVIEW_SET', key: undefined, set: { layout: 'strip' } });
    await post(page, { type: 'AIR_PREVIEW_SET', key: '', set: { layout: 'strip' } });
    await page.waitForTimeout(300);
    assert.equal(await nokey.evaluate(() => JSON.stringify((window as any).HUD.pv)), '{}');
  } finally { await browser.close(); }
});

test('the Valorant page shows its moments, and an invalid brand is dropped', { skip: !chromium && 'needs Playwright' }, async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    const errors: string[] = [];
    page.on('pageerror', (e: Error) => errors.push(e.message));
    const f = await framed(page, 'ingame', 'preview=1&editorKey=k4');
    await post(page, { type: 'AIR_PREVIEW_SET', key: 'k4', set: { moment: 'fb' } });
    await page.waitForTimeout(500);
    assert.match(await f.evaluate(() => document.querySelector('.mo')?.textContent ?? ''), /FIRST BLOOD/);
    await post(page, { type: 'AIR_PREVIEW_SET', key: 'k4', set: { moment: 'fb', brand: { primary: 'javascript:alert(1)' } } });
    await page.waitForTimeout(300);
    assert.equal(await f.evaluate(() => JSON.stringify((window as any).HUD.pv.brand)), 'null');
    await post(page, { type: 'AIR_PREVIEW_SET', key: 'k4', set: { moment: null } });
    await page.waitForTimeout(500);
    assert.doesNotMatch(await f.evaluate(() => document.querySelector('.mo')?.textContent ?? ''), /FIRST BLOOD/);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
