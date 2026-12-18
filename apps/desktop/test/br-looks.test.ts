import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

// PUBG MOBILE full screens in the Game and Esportra looks (17 Dec, core/br-im.js): every screen draws in both looks
// with no script error, no undefined/NaN, nothing outside the canvas (light and tilted maps bleed on purpose); the
// page carries data-look; without a look the current (classic) screens draw as before; kit pictures fill their
// slots, a player's photo wins over a kit character, no photo and no kit leaves the silhouette; the Game look draws
// the kit's logos whole (Esports logo top left, the CI set bottom left); entrances move only transform, opacity and
// clip-path, and nothing that moves carries a filter or blend.
const OVERLAYS = resolve(import.meta.dirname, '../../../esportra-valorant-hud/overlays');
const PAGES = ['br-lobby', 'br-today', 'br-teams', 'br-rankings', 'br-overall', 'br-day', 'br-wwcd', 'br-mvp', 'br-champion', 'br-fraggers', 'br-tom', 'br-profile', 'br-mstats', 'br-pvp', 'br-drop'];
const P = (c: string, ext = 'png') => `/packs/pubgm/${c.repeat(64)}.${ext}`;

let chromium: any = null;
try { chromium = createRequire(import.meta.url)('playwright').chromium; } catch { /* no browser here */ }

const push = (page: any, patch: string) => page.evaluate((code: string) => {
  const HUD = (window as any).HUD;
  new Function('s', code)(HUD.state);
  HUD.subs.forEach((f: (s: unknown) => void) => f(HUD.state));
}, patch);

test('every PUBG MOBILE full screen draws in the Game and Esportra looks', { skip: !chromium && 'needs Playwright' }, async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    for (const look of ['game', 'esportra']) for (const name of PAGES) {
      const errors: string[] = [];
      const onError = (e: Error) => errors.push(e.message);
      page.on('pageerror', onError);
      await page.goto(`file://${OVERLAYS}/${name}.html?preview=1&look=${look}`);
      await page.waitForFunction(() => (window as any).HUD_READY === true, null, { timeout: 10_000 });
      await page.waitForTimeout(400);
      // Entrances done: measure the resting layout.
      await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.finish(); } catch { /* endless loops keep running */ } }));
      const r = await page.evaluate(() => {
        const im = document.querySelector('.im') as HTMLElement | null;
        const bleed = '.im-plane3d, .im-planeic, .im-rays, .im-map3d, .im-sweep, .im-pt, .im-beams, .im-wall, .im-ghost, .im-bg, .im-fx, .im-art-l, .im-hero, .im-stand, .im-fig, .im-cnr, .im-embglow, .im-pcfig';
        const out = im ? [...im.querySelectorAll('*')].filter((e) => !e.closest(bleed)).filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && (b.right > 1925 || b.bottom > 1085 || b.left < -5); }).map((e) => String((e as HTMLElement).className)) : [];
        // Text cut by its own box (not on purpose): wider than it shows and not ellipsised.
        const cut = im ? [...im.querySelectorAll<HTMLElement>('*')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) && e.scrollWidth > e.clientWidth + 4 && getComputedStyle(e).overflow === 'hidden' && getComputedStyle(e).textOverflow !== 'ellipsis' && getComputedStyle(e).webkitLineClamp === 'none').map((e) => e.className + ':' + e.textContent) : [];
        return { look: im?.dataset.look, body: document.body.dataset.look, text: im ? im.innerText : '', out, cut, n: im ? im.querySelectorAll('*').length : 0 };
      });
      page.off('pageerror', onError);
      const at = `${name} [${look}]`;
      assert.deepEqual(errors, [], `${at}: no script errors`);
      assert.equal(r.look, look, `${at}: drawn in the look`);
      assert.equal(r.body, look, `${at}: the page carries data-look`);
      assert.ok(r.n > 20, `${at}: draws the sample`);
      assert.doesNotMatch(r.text, /undefined|NaN|\[object|null/, `${at}: no missing values`);
      assert.deepEqual(r.out, [], `${at}: stays inside the canvas`);
      assert.deepEqual(r.cut, [], `${at}: no text cut by its box`);
    }
  } finally { await browser.close(); }
});

test('without a look the current screens draw; the room\'s layout.look switches the look on the host', { skip: !chromium && 'needs Playwright' }, async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    await page.goto(`file://${OVERLAYS}/br-wwcd.html?preview=1`);
    await page.waitForFunction(() => (window as any).HUD_READY === true, null, { timeout: 10_000 });
    assert.equal(await page.evaluate(() => [!!document.querySelector('.im'), !!document.querySelector('.brf-wwcd'), document.body.dataset.look]).then((x: unknown[]) => JSON.stringify(x)), JSON.stringify([false, true, 'classic']));
    const errors: string[] = [];
    page.on('pageerror', (e: Error) => errors.push(e.message));
    await page.goto(`file://${OVERLAYS}/fullscreen.html`);
    await page.waitForFunction(() => (window as any).HUD_READY === true, null, { timeout: 10_000 });
    const lobby = JSON.stringify({ teams: [{ id: 'a', name: 'ALPHA', tag: 'ALP', color: '#fff', logo: '', players: ['A1', 'A2', 'A3', 'A4'], photos: [] }, { id: 'b', name: 'BRAVO', tag: 'BRV', color: '#fff', logo: '', players: [], photos: [] }], games: [{ n: 1, map: 'Erangel', state: 'confirmed', done: true, results: [{ team: 'a', place: 1, elims: 5 }, { team: 'b', place: 2, elims: 1 }] }, { n: 2, map: 'Miramar', done: false, results: [] }], scoring: { placement: [10, 6], perElim: 1, tiebreak: ['wins'] }, standings: [{ team: 'a', total: 15, wins: 1, elims: 5, placementPts: 10, elimPts: 5 }, { team: 'b', total: 7, wins: 0, elims: 1, placementPts: 6, elimPts: 1 }], current: 2, played: 1, champion: null, title: 'GROUP A', game: 'pubgm' });
    for (const look of ['game', 'esportra', 'classic']) for (const id of ['br-wwcd', 'br-overall', 'br-lobby']) {
      await push(page, `s.br = ${lobby}; s.layout = Object.assign({}, s.layout, { look: '${look}' }); s.airFullscreen = '${id}'; s.airFullscreenStyle = 'full';`);
      await page.waitForTimeout(120);
      const r = await page.evaluate(() => { const im = document.querySelector('.fs-slot:not([style*="none"]) .im') as HTMLElement | null; return { body: document.body.dataset.look, im: im ? im.dataset.look : null }; });
      assert.equal(r.body, look, `${id} ${look}: host carries data-look`);
      assert.equal(r.im, look === 'classic' ? null : look, `${id} ${look}: drawn in that look`);
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('kit pictures and photos: the photo wins, then the kit character, else the silhouette; Game draws the kit logos whole', { skip: !chromium && 'needs Playwright' }, async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    await page.route(/\/packs\//, (r: any) => r.fulfill({ status: 404, body: '' }));
    await page.goto(`file://${OVERLAYS}/br-wwcd.html?preview=1&look=game`);
    await page.waitForFunction(() => (window as any).HUD_READY === true, null, { timeout: 10_000 });
    const pack = JSON.stringify({ esports: P('1'), esportsYellow: P('2'), ci: P('3'), wallpaper: [P('4', 'jpg')], character: [P('5'), P('6'), P('7'), P('8')], item: [], maps: { vikendi: P('9', 'jpg') }, scenes: { vikendi: [P('a', 'jpg')] } });
    const winner = await page.evaluate(() => { const br = (window as any).BR_SAMPLE.br; const g = br.games.filter((x: any) => x.done).slice(-1)[0]; return g.results.find((r: any) => r.place === 1).team; });
    await push(page, `s.airPack = ${pack}; const S = window.BR_SAMPLE.br; s.br = JSON.parse(JSON.stringify(S)); s.br.teams.find(t => t.id === '${winner}').photos = ['https://example.com/p1.png'];`);
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => {
      const bg = (sel: string) => [...document.querySelectorAll<HTMLElement>(sel)].map((e) => e.getAttribute('style') || '');
      return {
        logo: bg('.im-top .im-klogo'), ci: bg('.im-bot .im-ci'),
        p1: bg('.im-fig.p1 .im-art'), p2: bg('.im-fig.p2 .im-art'), wall: bg('.im-wall'),
        photo: document.querySelector('.im-fig.p1')!.classList.contains('photo'),
        artFilter: getComputedStyle(document.querySelector('.im-fig.p2 .im-art')!).filter,
        logoFilter: getComputedStyle(document.querySelector('.im-top .im-klogo')!).filter,
      };
    });
    assert.match(r.logo[0]!, /2{64}\.png/, 'the yellow Esports logo top left');
    assert.match(r.ci[0]!, /3{64}\.png/, 'the CI set bottom left');
    assert.match(r.p1[0]!, /example\.com\/p1\.png/, 'the photo wins');
    assert.equal(r.photo, true);
    assert.match(r.p2[0]!, /6{64}\.png/, 'player 2: the kit character for that position');
    assert.ok(r.wall.some((x: string) => /a{64}\.jpg/.test(x)), 'the background follows the match\'s map');
    assert.equal(r.artFilter, 'none', 'Game look: kit art unchanged');
    assert.equal(r.logoFilter, 'none', 'Game look: logos unchanged');
    // No photo and no kit: the silhouette.
    await push(page, 's.airPack = {}; s.br = JSON.parse(JSON.stringify(window.BR_SAMPLE.br));');
    await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('.im-fig')].every((f) => !f.querySelector('.im-art') || !f.querySelector('.im-art')!.getAttribute('style')) && document.querySelectorAll('.im-sol').length >= 4), true);
    // Esportra grades the art and shows its own wordmark; no kit logo at the top.
    await page.goto(`file://${OVERLAYS}/br-wwcd.html?preview=1&look=esportra`);
    await page.waitForFunction(() => (window as any).HUD_READY === true, null, { timeout: 10_000 });
    await push(page, `s.airPack = ${pack};`);
    await page.waitForTimeout(300);
    const e = await page.evaluate(() => ({ word: !!document.querySelector('.im-top .im-word'), topLogo: !!document.querySelector('.im-top .im-klogo'), foot: document.querySelector('.im-bot .im-klogo')?.getAttribute('style') || '', art: getComputedStyle(document.querySelector('.im-fig.p2 .im-art')!).filter }));
    assert.equal(e.word, true);
    assert.equal(e.topLogo, false);
    assert.match(e.foot, /1{64}\.png/, 'the white Esports logo bottom left');
    assert.match(e.art, /grayscale/);
  } finally { await browser.close(); }
});

test('the looks animate only transform, opacity and clip-path; nothing moving has a filter or blend', { skip: !chromium && 'needs Playwright' }, async () => {
  const ALLOWED = new Set(['transform', 'opacity', 'clipPath', 'strokeDashoffset']);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    for (const look of ['game', 'esportra']) for (const name of PAGES) {
      await page.goto(`file://${OVERLAYS}/${name}.html?preview=1&look=${look}`);
      await page.waitForFunction(() => (window as any).HUD_READY === true, null, { timeout: 10_000 });
      await page.waitForTimeout(150);
      const r = await page.evaluate(() => {
        const props = new Set<string>(); const heavy: string[] = []; let n = 0;
        for (const a of document.getAnimations()) {
          const t = (a.effect as KeyframeEffect | null)?.target as HTMLElement | null;
          if (!t?.closest?.('.im')) continue;
          n++;
          for (const k of (a.effect as KeyframeEffect).getKeyframes()) for (const key of Object.keys(k)) if (!['offset', 'easing', 'composite', 'computedOffset'].includes(key)) props.add(key);
          const cs = getComputedStyle(t);
          if (cs.filter !== 'none' || cs.mixBlendMode !== 'normal' || ((cs as any).backdropFilter && (cs as any).backdropFilter !== 'none')) heavy.push(String(t.className));
        }
        return { props: [...props], heavy, n };
      });
      assert.ok(r.n > 3, `${name} [${look}]: has an entrance`);
      assert.deepEqual(r.props.filter((p: string) => !ALLOWED.has(p)), [], `${name} [${look}]: only cheap properties move`);
      assert.deepEqual(r.heavy, [], `${name} [${look}]: nothing moving has a filter or blend`);
    }
  } finally { await browser.close(); }
});
