import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

// VALORANT full screens in the Game and Esportra looks (18 Dec, core/val-im.js): every screen draws in both looks
// with no script error, no undefined/NaN, nothing outside the canvas (art and light bleed on purpose) and no text cut
// by its box; without a look the current (classic) screens draw as before; the host follows the room's layout.look
// and still shows the overlay bar versions and nothing full-screen over the game (?over=1); pictures come only from
// the catalog or the teams' logos; entrances move only transform, opacity and clip-path, and nothing moving carries
// a filter or blend; Map veto and Agent select redraw in place in the looks (no entrance replays, no lost elements).
const OVERLAYS = resolve(import.meta.dirname, '../../../esportra-valorant-hud/overlays');
const PAGES = ['starting-soon', 'brb', 'ending', 'holding', 'match-intro', 'map-veto', 'agent-select', 'map-result', 'series', 'halftime', 'map-breakdown', 'standings', 'player-profile', 'champion', 'postgame-player', 'postgame-matchup', 'schedule', 'bracket'];
// Screens that preview with no game data at all (Air's Received match data before a match): hud.js hides the rest.
const STATIC = ['starting-soon', 'brb', 'ending', 'holding', 'match-intro'];
const BLEED = '.vi-bgw, .vi-hero, .vi-st, .vi-squad, .vi-is, .vi-mus, .im-sweep, .im-pt, .im-rays, .im-fx, .im-bg, .vi-floorgrid, .im-shade, .im-deco';

let chromium: any = null;
try { chromium = createRequire(import.meta.url)('playwright').chromium; } catch { /* no browser here */ }

const open = async (page: any, url: string) => {
  await page.goto(`file://${OVERLAYS}/${url}`);
  await page.waitForFunction(() => (window as any).HUD_READY === true, null, { timeout: 10_000 });
};
const push = (page: any, patch: string) => page.evaluate((code: string) => {
  const HUD = (window as any).HUD;
  const s = JSON.parse(JSON.stringify(HUD.state));
  new Function('s', code)(s);
  HUD.commit(s, { local: true });
}, patch);

test('every VALORANT full screen draws in the Game and Esportra looks', { skip: !chromium && 'needs Playwright' }, async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    await page.route(/media\.valorant-api\.com/, (r: any) => r.fulfill({ status: 404, body: '' }));
    for (const look of ['game', 'esportra']) for (const name of PAGES) for (const q of ['', ...(STATIC.includes(name) ? ['&empty=1'] : [])]) {
      const errors: string[] = [];
      const onError = (e: Error) => errors.push(e.message);
      page.on('pageerror', onError);
      await open(page, `${name}.html?preview=1&look=${look}${q}`);
      await page.waitForTimeout(250);
      await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.finish(); } catch { /* endless loops keep running */ } }));
      const r = await page.evaluate((bleed: string) => {
        const im = document.querySelector('.vim') as HTMLElement | null;
        const out = im ? [...im.querySelectorAll('*')].filter((e) => !e.closest(bleed)).filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && (b.right > 1925 || b.bottom > 1085 || b.left < -5 || b.top < -5); }).map((e) => String((e as HTMLElement).className)) : [];
        const cut = im ? [...im.querySelectorAll<HTMLElement>('*')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) && e.scrollWidth > e.clientWidth + 4 && getComputedStyle(e).overflow === 'hidden' && getComputedStyle(e).textOverflow !== 'ellipsis').map((e) => e.className + ':' + e.textContent) : [];
        // Every picture is a catalog picture (agents, maps) or a team logo; nothing else is drawn.
        const pics = im ? [...im.querySelectorAll<HTMLElement>('[style*="--pic"]')].map((e) => /--pic:\s*url\(["']?([^"')]+)/.exec(e.getAttribute('style') || '')?.[1] || '') : [];
        const cat = JSON.stringify((window as any).VCAT);
        const foreign = pics.filter((u) => u && !cat.includes(u));
        return { look: im?.dataset.look, body: document.body.dataset.look, text: im ? im.innerText : '', out, cut, foreign, n: im ? im.querySelectorAll('*').length : 0, classic: !!document.querySelector('.vim-c > .mod') };
      }, BLEED);
      page.off('pageerror', onError);
      const at = `${name} [${look}]${q}`;
      assert.deepEqual(errors, [], `${at}: no script errors`);
      assert.equal(r.look, look, `${at}: drawn in the look`);
      assert.equal(r.body, look, `${at}: the page carries data-look`);
      assert.equal(r.classic, false, `${at}: the current screen is not built`);
      assert.ok(r.n > 20, `${at}: draws something (${r.n})`);
      assert.doesNotMatch(r.text, /undefined|NaN|\[object|null/, `${at}: no missing values`);
      assert.deepEqual(r.out, [], `${at}: stays inside the canvas`);
      assert.deepEqual(r.cut, [], `${at}: no text cut by its box`);
      assert.deepEqual(r.foreign, [], `${at}: catalog art only`);
    }
  } finally { await browser.close(); }
});

test('without a look the current screens draw; the host follows layout.look and keeps the overlay bar and ?over=1 rules', { skip: !chromium && 'needs Playwright' }, async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    await page.route(/media\.valorant-api\.com/, (r: any) => r.fulfill({ status: 404, body: '' }));
    await open(page, 'map-veto.html?preview=1');
    assert.equal(JSON.stringify(await page.evaluate(() => [!!document.querySelector('.vim'), !!document.querySelector('.vt .card'), document.body.dataset.look])), JSON.stringify([false, true, 'classic']));
    const errors: string[] = [];
    page.on('pageerror', (e: Error) => errors.push(e.message));
    await open(page, 'fullscreen.html');
    const shown = () => page.evaluate(() => { const sl = [...document.querySelectorAll<HTMLElement>('.fs-slot')].find((x) => x.style.display !== 'none'); if (!sl) return 'none';
      const im = sl.querySelector<HTMLElement>('.vim-l'); return im && im.style.display !== 'none' ? 'look:' + sl.querySelector<HTMLElement>('.vim')!.dataset.look : sl.querySelector('.bd, [class*="bd-"]') ? 'band' : 'classic'; });
    for (const look of ['game', 'esportra', 'classic']) for (const id of ['map-veto', 'agent-select', 'map-result', 'champion']) {
      await push(page, `s.layout = Object.assign({}, s.layout, { look: '${look}' }); s.airFullscreen = '${id}'; s.airFullscreenStyle = 'full';`);
      await page.waitForTimeout(100);
      assert.equal(await page.evaluate(() => document.body.dataset.look), look);
      assert.equal(await shown(), look === 'classic' ? 'classic' : `look:${look}`, `${id} ${look}`);
    }
    // The overlay bar version is untouched by the look.
    await push(page, `s.layout = Object.assign({}, s.layout, { look: 'game' }); s.airFullscreen = 'map-veto'; s.airFullscreenStyle = 'band';`);
    await page.waitForTimeout(100);
    assert.equal(await shown(), 'band');
    // Over the game (?over=1) a full-screen look never shows.
    await open(page, 'fullscreen.html?over=1');
    await push(page, `s.layout = Object.assign({}, s.layout, { look: 'game' }); s.airFullscreen = 'map-result'; s.airFullscreenStyle = 'full';`);
    await page.waitForTimeout(100);
    assert.equal(await shown(), 'none');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('map veto and agent select redraw in place in the looks: nothing replays, only a new card enters', { skip: !chromium && 'needs Playwright' }, async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    await page.route(/media\.valorant-api\.com/, (r: any) => r.fulfill({ status: 404, body: '' }));
    for (const look of ['game', 'esportra']) {
      await open(page, `map-veto.html?preview=1&look=${look}`);
      await push(page, 's.veto = []; s.event.bestOf = 3;');
      await page.waitForTimeout(1500);
      const r = await page.evaluate(async () => {
        const H = (window as any).HUD; const started: string[] = []; const swapped: string[] = [];
        document.addEventListener('animationstart', (e) => started.push((e.target as HTMLElement).className), true);
        const cards = () => [...document.querySelectorAll('.vi-vc')];
        const steps = [{ map: 'ABYSS', action: 'ban', team: 0 }, { map: 'BIND', action: 'ban', team: 1 }, { map: 'LOTUS', action: 'pick', team: 0, side: 'DEF' }];
        for (let i = 0; i < 6; i++) {
          const before = cards();
          const s = JSON.parse(JSON.stringify(H.state));
          s.veto = steps.slice(0, Math.min(3, Math.floor(i / 2) + 1));
          s.vetoTurn = { team: 1, action: 'pick', endsAt: Date.now() + 30_000 - i * 1000 };
          H.commit(s, { local: true });
          cards().forEach((c, k) => { if (before[k] && before[k] !== c) swapped.push(`update ${i}: card ${k} replaced`); });
          await new Promise((res) => setTimeout(res, 120));
        }
        return { started, swapped, n: cards().length };
      });
      assert.equal(r.n, 7, `${look}: seven steps`);
      assert.deepEqual(r.swapped, [], `${look}: cards stay the same elements`);
      assert.deepEqual(r.started.filter((c: string) => /vi-vc|vim|im-top|vi-bgw/.test(c)), [], `${look}: no entrance replays on a veto step`);
      await open(page, `agent-select.html?preview=1&look=${look}`);
      await push(page, 's.players[1][4].locked = false;');
      await page.waitForTimeout(1500);
      const a = await page.evaluate(async () => {
        const H = (window as any).HUD; const started: string[] = [];
        document.addEventListener('animationstart', (e) => started.push((e.target as HTMLElement).className + '/' + (e as AnimationEvent).animationName), true);
        const before = [...document.querySelectorAll('.vi-pc')];
        const s = JSON.parse(JSON.stringify(H.state)); s.players[1][4].locked = true; H.commit(s, { local: true });
        await new Promise((res) => setTimeout(res, 200));
        const after = [...document.querySelectorAll('.vi-pc')];
        return { started, same: before.every((x, i) => x === after[i]), just: after[9]!.classList.contains('just'), locked: after[9]!.classList.contains('locked') };
      });
      assert.equal(a.same, true, `${look}: player cards stay the same elements`);
      assert.equal(a.locked && a.just, true, `${look}: the card that locked flashes`);
      assert.deepEqual(a.started.filter((x: string) => !x.includes('vi-flash')), [], `${look}: only the lock flash plays`);
    }
  } finally { await browser.close(); }
});

test('the VALORANT looks animate only transform, opacity and clip-path; nothing moving has a filter or blend', { skip: !chromium && 'needs Playwright' }, async () => {
  const ALLOWED = new Set(['transform', 'opacity', 'clipPath']);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    await page.route(/media\.valorant-api\.com/, (r: any) => r.fulfill({ status: 404, body: '' }));
    for (const look of ['game', 'esportra']) for (const name of PAGES) {
      await open(page, `${name}.html?preview=1&look=${look}`);
      await page.waitForTimeout(150);
      const r = await page.evaluate(() => {
        const props = new Set<string>(); const heavy: string[] = []; let n = 0;
        for (const a of document.getAnimations()) {
          const t = (a.effect as KeyframeEffect | null)?.target as HTMLElement | null;
          if (!t?.closest?.('.vim')) continue;
          n++;
          for (const k of (a.effect as KeyframeEffect).getKeyframes()) for (const key of Object.keys(k)) if (!['offset', 'easing', 'composite', 'computedOffset'].includes(key)) props.add(key);
          const cs = getComputedStyle(t);
          if (cs.filter !== 'none' || cs.mixBlendMode !== 'normal') heavy.push(String(t.className));
        }
        return { props: [...props], heavy, n };
      });
      assert.ok(r.n > 3, `${name} [${look}]: has an entrance`);
      assert.deepEqual(r.props.filter((p: string) => !ALLOWED.has(p)), [], `${name} [${look}]: only cheap properties move`);
      assert.deepEqual(r.heavy, [], `${name} [${look}]: nothing moving has a filter or blend`);
    }
  } finally { await browser.close(); }
});

test('map result keeps every number clear of the agents, with 1- and 2-digit scores, in both looks', { skip: !chromium && 'needs Playwright' }, async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    await page.route(/media\.valorant-api\.com/, (r: any) => r.fulfill({ status: 404, body: '' }));
    for (const look of ['game', 'esportra']) {
      await open(page, `map-result.html?preview=1&look=${look}`);
      for (const [a, b] of [[13, 11], [13, 9], [9, 13], [24, 22], [13, 1]]) {
        await push(page, `s.teams[0].score = ${a}; s.teams[1].score = ${b};`);
        await page.waitForTimeout(120);
        const r = await page.evaluate(() => {
          const squad = document.querySelector('.vi-squad.mr') as HTMLElement;
          const clip = squad.getBoundingClientRect();
          // An agent's art never leaves its box, and the squad is cut at its own bottom edge (the stats bar's top).
          const art = [...squad.querySelectorAll('.vi-st')].map((e) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: Math.min(b.bottom, clip.bottom) }; });
          const nums = [...document.querySelectorAll<HTMLElement>('.vi-sc span, .vi-ser b, .vi-rv b, .vi-rv small, .vi-mvp b, .vi-wn')].map((e) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, text: e.textContent }; });
          const hits: string[] = [];
          for (const n of nums) for (const x of art) if (n.l < x.r && n.r > x.l && n.t < x.b && n.b > x.t) hits.push(`${n.text} under art at ${Math.round(x.l)}`);
          return { hits, art: art.length, score: document.querySelector('.vi-sc')!.textContent };
        });
        assert.equal(r.art, 5, `${look} ${a}–${b}: five agents`);
        assert.deepEqual(r.hits, [], `${look} ${a}–${b}: no agent over a number`);
      }
    }
  } finally { await browser.close(); }
});

test('each scene screen and the standings pick their own hero from the room', { skip: !chromium && 'needs Playwright' }, async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    await page.route(/media\.valorant-api\.com/, (r: any) => r.fulfill({ status: 404, body: '' }));
    const hero = async (name: string, look: string, map?: number) => {
      await open(page, `${name}.html?preview=1&look=${look}`);
      if (map) { await push(page, `s.map = Object.assign({}, s.map, { number: ${map} });`); await page.waitForTimeout(100); }
      return page.evaluate(() => (document.querySelector('.vi-hero[data-agent]') as HTMLElement | null)?.dataset.agent || '');
    };
    for (const look of ['game', 'esportra']) {
      const seen: string[] = [];
      for (const map of [1, 2, 3]) for (const name of ['starting-soon', 'brb', 'ending']) seen.push(await hero(name, look, map));
      assert.ok(seen.every(Boolean), `${look}: every scene screen has a hero (${seen})`);
      seen.forEach((h, i) => { if (i) assert.notEqual(h, seen[i - 1], `${look}: scene screens ${i - 1} and ${i} differ (${seen})`); });
      assert.equal(new Set(seen.slice(0, 3)).size, 3, `${look}: Starting soon, Break and Ending differ on one map`);
      const profile = await hero('player-profile', look), standings = await hero('standings', look);
      // Player profile = the spotlight player's agent (KAIRO, Jett); Standings = the leader's (Crimson Five) next best.
      assert.equal(profile, 'JETT', `${look}: the spotlight player's agent`);
      assert.equal(standings, 'OMEN', `${look}: the leading team's player, not the spotlight's hero`);
      assert.ok(!seen.slice(6).includes(profile), `${look}: the scene screens leave the spotlight hero to Player profile (map 3)`);
    }
  } finally { await browser.close(); }
});
