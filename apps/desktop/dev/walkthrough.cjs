// Walks the producer journey in Chromium against dev/host.ts and saves screenshots (1600×1000, like the PRD pictures).
//   node dev/walkthrough.cjs <out dir> [host url] [--port N] [--engine-port N]
//   Defaults: dev host http://127.0.0.1:5320 (or --port N) and engine port 5399 (the dev host's defaults).
'use strict';
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const flags = {};
const positional = [];
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a.startsWith('--')) { const [k, v] = a.slice(2).split('='); flags[k] = v ?? process.argv[++i]; } else positional.push(a);
}
const OUT = path.resolve(positional[0] || 'walkthrough');
const HOST_PORT = Number(flags.port) || 5320;
const ENGINE_PORT = Number(flags['engine-port']) || 5399;
const HOST = positional[1] || `http://127.0.0.1:${HOST_PORT}`;
fs.mkdirSync(OUT, { recursive: true });
const call = async (m, ...args) => { const r = await fetch(`${HOST}/call/${m}`, { method: 'POST', body: JSON.stringify(args) }); const b = await r.json(); if (!r.ok) throw new Error(`${m}: ${b.error}`); return b; };

// A small solid-colour PNG, for logo and photo uploads.
function makePng(hex) {
  const zlib = require('node:zlib');
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const w = 64, h = 64, raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = y * (w * 3 + 1) + 1 + x * 3; const edge = x < 6 || y < 6 || x > 57 || y > 57; raw[o] = edge ? 255 : r; raw[o + 1] = edge ? 255 : g; raw[o + 2] = edge ? 255 : b; }
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (buf) => { let c = 0xffffffff; for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

// On failure, a picture of where the journey stopped.
let failShot = async () => {};

(async () => {
  const errors = [];
  const launched = await chromium.launch();
  // Agent/weapon art loads from media.valorant-api.com. Sandboxes without internet refuse it, and the
  // HUD retries failed art on every redraw, so the walkthrough runs as an offline venue: art is aborted.
  // Art not yet on this PC answers 404 at /art/ (the offline venue); any other 404 is a problem.
  const offline = async (p) => {
    await p.route(/media\.valorant-api\.com/, (r) => r.abort('internetdisconnected'));
    await p.route(/vdo\.ninja/, (r) => r.abort('internetdisconnected'));
    p.on('response', (res) => res.status() === 404 && !new URL(res.url()).pathname.startsWith('/art/') && errors.push(`404 ${res.url()}`));
    return p;
  };
  const browser = { newPage: async (o) => offline(await launched.newPage(o)), close: () => launched.close() };
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => errors.push(e.message));
  failShot = async () => { console.error('toasts on screen:', await page.locator('.toast').allInnerTexts()); await page.screenshot({ path: path.join(OUT, 'failure.png') }); };
  // Agent/weapon art loads from media.valorant-api.com; sandboxes without internet cannot fetch it.
  page.on('console', (m) => m.type() === 'error' && !/ERR_TUNNEL_CONNECTION_FAILED|ERR_NAME_NOT_RESOLVED|ERR_INTERNET_DISCONNECTED|status of 400|status of 404/.test(m.text()) && errors.push(m.text()));
  let n = 0;
  const shot = async (name) => { await page.waitForTimeout(450); await page.screenshot({ path: path.join(OUT, `${String(++n).padStart(2, '0')}-${name}.png`) }); };
  // 3 Dec: five menu items; HUD library and Graphics studio are two tabs of Graphics.
  const rail = async (name) => {
    await page.locator('nav.rail').getByRole('button', { name: name === 'Events' ? 'Shows' : name === 'HUD library' || name === 'Graphics studio' ? 'Graphics' : name }).click();
    if (name === 'HUD library' || name === 'Graphics studio') await page.getByRole('tablist', { name: 'Graphics' }).getByRole('tab', { name }).click();
  };
  // 3 Dec: a show is one screen of four cards; Teams, Setup, Connect and Go live open in place, the rest is under More.
  const onShow = async () => {
    if (await page.getByRole('group', { name: 'Show steps' }).count()) return;
    await rail('Shows');
    await page.locator('button.show-card').first().click();
    await page.getByRole('group', { name: 'Show steps' }).waitFor();
  };
  const more = async (item) => { await onShow(); await page.getByRole('button', { name: /^More/ }).click(); await page.getByRole('menuitem', { name: item, exact: true }).click(); await page.waitForTimeout(300); };
  const card = async (name) => { await onShow(); const c = page.getByRole('group', { name: 'Show steps' }).getByRole('button', { name: new RegExp(name) }); if ((await c.getAttribute('aria-expanded')) !== 'true') await c.click(); await page.waitForTimeout(300); };
  // A step of the open match (approved 12 Nov: the match is the hub). From anywhere: Events, the
  // selected match's event, then the match.
  const step = async (name) => {
    if (name === 'Teams/Players') return card('Teams');
    if (name === 'OBS') return more('OBS and vMix');
    if (name === 'Overview') { await onShow(); return; }
    return more(name);
  };
  const btn = (name, opts) => page.getByRole('button', { name, ...opts }).first().click();
  // Types the way a person does, after a pause long enough for live updates to arrive, and checks the
  // text landed in the field that was clicked (a re-render once moved focus back to the first field).
  const typeLikeAPerson = async (scope, label, text) => {
    const field = scope.getByLabel(label, { exact: true });
    await field.click();
    await page.waitForTimeout(2500);
    await page.keyboard.type(text, { delay: 60 });
    const value = await field.inputValue();
    if (value !== text) throw new Error(`typing in ${label} landed elsewhere: "${value}"`);
  };

  await page.goto(`${HOST}/?host=${HOST}`);
  // First run (spec 4A): welcome, guest, game (no default), setup, Connect OBS, then Matches.
  await page.getByRole('heading', { name: 'Broadcast graphics for your tournament.' }).waitFor();
  if (await page.locator('.fr-right, .stagelight').count()) throw new Error('first run has no pictures (15 Nov)');
  await shot('first-run-welcome');
  await btn('Get started');
  await page.getByRole('button', { name: 'Continue as guest' }).waitFor();
  await typeLikeAPerson(page, 'Email', 'producer@example.com');
  await typeLikeAPerson(page, 'Password', 'not sent');
  if ((await page.getByLabel('Email', { exact: true }).inputValue()) !== 'producer@example.com') throw new Error('the email changed while typing the password');
  await shot('first-run-account');
  await btn('Continue as guest');
  const cont = page.getByRole('button', { name: 'Continue', exact: true });
  if (!(await cont.isDisabled())) throw new Error('Continue must wait until a game is chosen');
  if (await page.getByRole('radio', { checked: true }).count()) throw new Error('No game may be chosen by default');
  await page.getByRole('radio', { name: /Valorant/ }).click();
  await shot('first-run-game');
  await cont.click();
  await page.getByRole('radio', { name: /With player PCs/ }).click();
  await shot('first-run-setup');
  await cont.click();
  await page.getByLabel('Password').fill('secret');
  await btn('Connect', { exact: true });
  await page.getByText(/^Connected to OBS/).waitFor();
  await shot('first-run-obs');
  await btn('Finish');
  // No event yet: Air opens on Events, the top of the tree (never on Live).
  await page.getByRole('heading', { name: 'Set up your first show' }).waitFor();
  await shot('first-landing-event');
  // The game for the whole app: a menu beside the product name.
  await page.getByRole('button', { name: /^Valorant/ }).click();
  await page.getByRole('menu', { name: 'Game for the whole app' }).waitFor();
  await shot('game-switcher');
  await page.keyboard.press('Escape');

  // New show (3 Dec): one small dialog makes the event and its match with working defaults, then opens the Show screen.
  const editor = (name) => page.getByRole('dialog', { name });
  const png = (hex) => { const f = path.join(OUT, `img-${hex.slice(1)}.png`); fs.writeFileSync(f, makePng(hex)); return f; };
  await btn('New show', { exact: true });
  await editor('New show').waitFor();
  await shot('new-show');
  await editor('New show').getByLabel('Show name').fill('Community Cup');
  await editor('New show').getByRole('button', { name: 'Create' }).click();
  await page.getByRole('heading', { name: 'Community Cup' }).waitFor();
  await page.getByRole('group', { name: 'Show steps' }).waitFor();
  await shot('show-screen');
  // 4 Dec: a new show starts with placeholder teams, so Start show is blocked until real ones are picked. Each blocker opens its card.
  {
    await page.locator('.golive-cta').click();
    const blocked = page.getByRole('dialog', { name: 'Go live' });
    await blocked.getByText('Before you can start').waitFor();
    await blocked.getByRole('button', { name: /Pick the team for side A/ }).waitFor();
    await blocked.getByRole('button', { name: /Pick the team for side B/ }).waitFor();
    if (!(await blocked.getByRole('button', { name: 'Start show', exact: true }).isDisabled())) throw new Error('Start show must be blocked while a side has no real team');
    await shot('go-live-blocked');
    await blocked.getByRole('button', { name: /Pick the team for side A/ }).click();
    await blocked.waitFor({ state: 'detached' });
    await page.locator('#show-panel').waitFor();
  }
  // The match this journey plays: Night Owls against Crimson Five (made-up teams, generated logos), made inside the event.
  {
    const dataUrl = (hex) => `data:image/png;base64,${makePng(hex).toString('base64')}`;
    const logo = async (hex) => call('uploadImage', dataUrl(hex));
    const roster = [['JUNO', 'MIRA', 'DAX', 'RIKU', 'ECHO'], ['KAIRO', 'SOL', 'VEX', 'NYX', 'ZEN']];
    const players = roster.map((r, t) => r.map((ign, i) => ({ name: ign[0] + ign.slice(1).toLowerCase(), gameId: `${ign}#${t ? 'CRF' : 'NWL'}`, role: i < 5 ? 'Player' : 'Sub', photo: '' })));
    const eventId = (await call('snapshot')).event.id;
    const owl = { name: 'Night Owls', tag: 'NWL', color: '#22d3ee', logo: await logo('#22d3ee') };
    const cr = { name: 'Crimson Five', tag: 'CRF', color: '#f43f5e', logo: await logo('#f43f5e') };
    await call('createMatch', { bestOf: 3, eventId, template: 'standard', stage: 'Playoffs', teams: [owl, cr], players });
    // S6: a second match in the same event, so Next match has somewhere to go once this series is won. This one stays selected.
    const first = (await call('snapshot')).match.id;
    await call('createMatch', { bestOf: 3, eventId, template: 'standard', stage: 'Playoffs', teams: [{ name: 'Iron Wolves', tag: 'IRW', color: '#94a3b8', logo: '' }, { name: 'Solar Drift', tag: 'SOL', color: '#f59e0b', logo: '' }], players: [[], []] });
    await call('selectMatch', first);
  }
  await page.getByText('Night Owls vs Crimson Five').first().waitFor();
  await shot('show-teams-made');
  // Event identity, people and sponsors: More menu.
  await more('Branding');
  await page.getByLabel('Stages').fill('Groups, Playoffs, Grand final');
  await btn('Save', { exact: true });
  await page.getByRole('button', { name: 'Save', exact: true, disabled: true }).waitFor();
  await more('Talent and sponsors');
  await btn('Add person');
  await editor('Add a person').getByLabel('Name on air').fill('Sara Malik');
  await editor('Add a person').getByLabel('Handle').fill('@saram');
  await editor('Add a person').getByRole('button', { name: 'Save' }).click();
  await editor('Add a person').waitFor({ state: 'detached' });
  await btn('Add person');
  await editor('Add a person').getByLabel('Name on air').fill('Omar Sheikh');
  await editor('Add a person').getByLabel('Role').selectOption('analyst');
  await editor('Add a person').getByRole('button', { name: 'OBS source' }).click();
  await editor('Add a person').getByLabel('OBS source').fill('Game Capture');
  await editor('Add a person').getByRole('button', { name: 'Save' }).click();
  await editor('Add a person').waitFor({ state: 'detached' });
  await btn('Add sponsor');
  await editor('Add a sponsor').getByLabel('Name').fill('Acme Energy');
  await editor('Add a sponsor').getByRole('button', { name: 'Title sponsor' }).click();
  await editor('Add a sponsor').getByLabel('Read').fill('This match is brought to you by Acme Energy.');
  await editor('Add a sponsor').getByRole('button', { name: 'Save' }).click();
  await editor('Add a sponsor').waitFor({ state: 'detached' });
  await shot('show-talent');
  await shot('readiness-first-run');
  await step('Teams/Players');
  await shot('match-teams');
  await page.locator('.lineup-pick').first().getByRole('button', { name: /^Edit / }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Make a camera link' }).waitFor();
  await shot('player-editor');
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  // Teams/Players (step 4): the match's teams are already there. Add a team with a logo and a player,
  // assign the player with the team dropdown, then the match picks players from the bench.
  await rail('Teams/Players');
  await page.getByRole('option', { name: /Night Owls/ }).waitFor();
  await btn('Add team');
  const teamDrawer = page.getByRole('dialog', { name: 'Add a team' });
  await teamDrawer.getByLabel('Name', { exact: true }).fill('Paper Tigers');
  await teamDrawer.locator('input[type=file]').setInputFiles(png('#22d3ee'));
  await teamDrawer.locator('.imgpick-btn img').first().waitFor();
  await teamDrawer.getByRole('button', { name: 'Save' }).click();
  await teamDrawer.waitFor({ state: 'detached' });
  await page.getByRole('option', { name: /Night Owls/ }).click();
  await shot('teams');
  await page.getByRole('tab', { name: 'Players' }).click();
  await btn('Add player');
  const playerDrawer = page.getByRole('dialog', { name: 'Add a player' });
  await playerDrawer.getByLabel('Name on air').fill('Vale');
  await playerDrawer.getByLabel(/Riot ID|In-game name/).fill('VALE#EU1');
  await playerDrawer.getByRole('button', { name: 'Save' }).click();
  await playerDrawer.waitFor({ state: 'detached' });
  await page.getByLabel('Team of Vale').selectOption({ label: 'Night Owls' });
  await page.getByLabel('Team of Vale').locator('option:checked', { hasText: 'Night Owls' }).waitFor({ state: 'attached' });
  await shot('players');
  await step('Teams/Players');
  await page.locator('.lineup-pick').filter({ hasText: 'Vale' }).getByRole('button', { name: 'Add to lineup' }).click();
  await page.locator('.lineup-pick').filter({ hasText: 'Vale' }).getByText('Sub').waitFor();
  await shot('match-teams-picked');
  await step('Talent and sponsors');
  await page.getByRole('switch', { name: 'Omar Sheikh on air for this match' }).click();
  await page.getByRole('switch', { name: 'Omar Sheikh on air for this match', checked: false }).waitFor();
  await shot('match-talent');
  await page.getByRole('switch', { name: 'Omar Sheikh on air for this match' }).click();
  await page.getByRole('switch', { name: 'Omar Sheikh on air for this match', checked: true }).waitFor();
  // Match data: the veto entered live on the map tiles, the side chosen after the pick, Swap sides, then undo.
  await step('Match data');
  await page.getByRole('group', { name: 'Map pool' }).waitFor();
  const vetoLen = async () => (await call('snapshot')).matchData.veto.length;
  const tile = async (label) => { const before = await vetoLen(); await page.getByRole('group', { name: 'Map pool' }).getByRole('button', { name: label }).click(); for (let i = 0; i < 40 && (await vetoLen()) === before; i++) await page.waitForTimeout(100); };
  await tile('Ban Bind');
  await tile('Ban Abyss');
  await tile('Pick Lotus');
  await page.getByRole('region', { name: 'Side choice' }).getByRole('button', { name: /DEFENCE/ }).click();
  await page.getByRole('region', { name: 'Side choice' }).waitFor({ state: 'detached' });
  { const v = (await call('snapshot')).matchData.veto[2]; if (v.side !== 'DEF' || v.sideTeam !== 1 - v.team) throw new Error('the pick gets its side from the other team: ' + JSON.stringify(v)); }
  await shot('match-data-veto');
  await page.getByRole('button', { name: 'Swap sides' }).first().click();
  await page.waitForTimeout(500);
  if ((await call('snapshot')).matchData.veto[2].side !== 'ATK') throw new Error('Swap sides flips the side');
  await btn('Undo last');
  await page.waitForTimeout(500);
  if ((await vetoLen()) !== 2) throw new Error('undo takes the pick back');
  // Reset veto (17 Nov): asks first, then clears every step.
  await page.getByRole('button', { name: 'Reset veto' }).first().click();
  await page.getByRole('alertdialog', { name: 'Reset the veto' }).getByRole('button', { name: 'Reset veto' }).click();
  for (let i = 0; i < 30 && (await vetoLen()) !== 0; i++) await page.waitForTimeout(100);
  if ((await vetoLen()) !== 0) throw new Error('Reset veto clears the veto');
  await shot('match-data-veto-reset');
  await page.getByRole('tab', { name: 'Event data' }).click();
  await btn('Add team');
  await page.getByRole('textbox', { name: 'Standings row 1 team' }).fill('NIGHT OWLS');
  await page.getByRole('textbox', { name: 'Standings row 1 W–L' }).fill('3–1');
  await btn('Add line');
  await page.getByRole('textbox', { name: 'Ticker line 1' }).fill('Night Owls lead the group');
  await btn('Save · on air');
  await page.getByRole('button', { name: 'Save · on air', disabled: true }).waitFor();
  await shot('match-data-event');
  await page.getByRole('tab', { name: 'Players' }).click();
  await shot('match-data-players');
  await page.getByRole('tab', { name: 'Show text' }).click();
  await page.getByRole('group', { name: 'Which screen' }).getByRole('button', { name: 'Break' }).click();
  await btn('Save · on air');
  await page.getByRole('button', { name: 'Save · on air', disabled: true }).waitFor();
  if (await page.getByText('Champion', { exact: true }).count()) throw new Error('Show text no longer asks for the champion (17 Nov)');
  await shot('match-data-show');
  // 17 Nov: the countdown is changed on the graphic itself; Enter puts it on air.
  const showFrame = page.frameLocator('iframe[title="Show text preview"]');
  await showFrame.locator('.ho .cd').click();
  await page.keyboard.type('7');
  await page.keyboard.press('Enter');
  await page.getByRole('textbox', { name: 'Countdown · minutes' }).and(page.locator('[value="7"]')).waitFor();
  await shot('match-data-show-edited');
  await btn('← Shows');
  await page.locator('button.show-card').first().waitFor();
  await shot('shows');
  await step('Rehearse');
  await page.getByRole('region', { name: 'Rehearse' }).waitFor();
  await page.waitForTimeout(1500);
  await shot('match-rehearse');
  // (3 Dec: the Overview step and its art notice are gone; the Show screen's cards replace them.)

  // HUD library: live previews with this match's teams.
  await rail('HUD library');
  await page.getByRole('heading', { name: 'Choose what your shows use' }).waitFor();
  await page.getByRole('radiogroup', { name: 'Show template' }).getByRole('radio', { name: /Results only/ }).click();
  await page.waitForTimeout(3000);
  await shot('library');
  await btn('Open ESPORTRA HUD: preview every graphic');
  const pack = page.getByRole('dialog', { name: 'Esportra Broadcast pack' });
  await pack.getByRole('option', { name: /Map result/ }).click();
  await page.waitForTimeout(2500);
  await shot('pack-window');
  // Theatre mode (4 Dec): the same stage made fixed over the window (Full window button; F toggles, Esc closes), not reloaded.
  await pack.getByRole('button', { name: 'Full window' }).first().click();
  await page.locator('.hs-theatre').first().waitFor();
  await page.waitForTimeout(1200);
  await shot('hud-theatre');
  const theatreBox = await page.locator('.hs-theatre').first().boundingBox();
  const vp = page.viewportSize();
  if (!theatreBox || theatreBox.width < vp.width * 0.9 || theatreBox.height < vp.height * 0.9) throw new Error('theatre mode does not fill the window: ' + JSON.stringify(theatreBox));
  await page.keyboard.press('Escape');
  await page.locator('.hs-theatre').first().waitFor({ state: 'detached' });
  await pack.waitFor();
  // Win probability starts out of the HUD: add it, see it under "In the show", remove it again.
  await pack.getByRole('option', { name: /Win probability/ }).click();
  await pack.getByRole('button', { name: 'Add to the HUD' }).click();
  await pack.getByRole('button', { name: /In the HUD ✓/ }).waitFor();
  await pack.getByRole('button', { name: 'In the show', exact: true }).click();
  await pack.getByRole('option', { name: /Win probability/ }).waitFor();
  if (await pack.getByRole('option', { name: /Player cams/ }).count() !== 0) throw new Error('Player cams was not ticked, so it is not in the show');
  // (3 Dec: Results only is applied just above, so Agent select is not in the show; the old check assumed Standard.)
  await shot('pack-in-my-show');
  await pack.getByRole('button', { name: /In the HUD ✓/ }).click();
  await pack.getByRole('option', { name: /Win probability/ }).waitFor({ state: 'detached' });
  // Rehearse this: the match's Rehearse step, playing that screen.
  await pack.getByRole('button', { name: 'All', exact: true }).click();
  await pack.getByRole('option', { name: /Halftime/ }).click();
  await pack.getByRole('button', { name: 'Rehearse this' }).waitFor();
  // Map veto in both looks.
  await pack.getByRole('button', { name: 'All', exact: true }).click();
  await pack.getByRole('option', { name: /Map veto/ }).click();
  await pack.getByRole('group', { name: 'Look', exact: true }).getByRole('button', { name: 'Overlay bar' }).click();
  await page.waitForTimeout(2500);
  // Each graphic lists its looks: the built-in ones to start from.
  await pack.getByRole('region', { name: 'Looks' }).getByRole('button', { name: 'Start from this' }).first().waitFor();
  await shot('pack-over-the-game');
  await pack.getByRole('group', { name: 'Look', exact: true }).getByRole('button', { name: 'Full screen' }).click();
  // A screen goes into this match's Rundown.
  await pack.getByRole('button', { name: 'All', exact: true }).click();
  await pack.getByRole('option', { name: /Player cams/ }).click();
  await pack.getByRole('button', { name: 'Add to this match’s Rundown' }).click();
  await pack.getByRole('button', { name: /In the Rundown ✓/ }).click();
  await pack.getByRole('button', { name: 'Add to this match’s Rundown' }).waitFor();
  await page.keyboard.press('Escape');

  // Settings: connect OBS (software settings), then Scenes: add for me, fill the game-feed slot
  // OBS was connected in first run; Settings shows the connection.
  await rail('Settings');
  await page.getByRole('heading', { name: 'Settings' }).waitFor();
  await shot('settings');
  // Back (top bar) returns to where you were, and comes back with Alt ←.
  await page.getByRole('button', { name: /^Back to / }).click();
  await page.getByRole('heading', { name: 'Settings' }).waitFor({ state: 'detached' });
  await rail('Settings');
  await page.getByRole('heading', { name: 'Settings' }).waitFor();
  await page.keyboard.press('Alt+ArrowLeft');
  await page.getByRole('heading', { name: 'Settings' }).waitFor({ state: 'detached' });
  await rail('Settings');
  await page.getByRole('heading', { name: 'Settings' }).waitFor();
  // 3 Dec (S4): OBS is set up in the Go live sheet: pick the game picture, then Set up OBS (three scenes).
  await rail('Shows');
  await page.locator('button.show-card').first().click();
  await page.getByRole('group', { name: 'Show steps' }).waitFor();
  await page.locator('.golive-cta').click();
  const obsSheet = page.getByRole('dialog', { name: 'Go live' });
  await obsSheet.getByText('Pick your game picture').waitFor();
  await obsSheet.getByLabel('Game picture').selectOption('Game Capture');
  await obsSheet.getByRole('button', { name: 'Set up OBS' }).click();
  await obsSheet.getByText('3 scenes ready').waitFor();
  await shot('scenes');
  await page.keyboard.press('Escape');
  { const sc = (await call('snapshot')).obs;
    if (sc.scenes.map((x) => x.key).join() !== 'live,fullscreen,break' || !sc.scenes.every((x) => x.inObs)) throw new Error('Set up OBS did not make the three scenes');
    if (sc.capture.state !== 'ready') throw new Error('the game picture pick was not kept'); }

  // OBS opens each browser source once
  const snap = await call('snapshot');
  const obsPages = [];
  for (const o of snap.outputs) {
    const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    p.on('pageerror', (e) => errors.push(`${o.title}: ${e.message}`));
    await p.goto(o.url);
    obsPages.push([o, p]);
  }
  await page.waitForTimeout(2500);

  await step('OBS');
  await page.getByRole('button', { name: 'Rebuild', exact: true }).waitFor();
  await page.getByText('Pages for vMix').scrollIntoViewIfNeeded();
  await shot('outputs');

  // Go live (build step 5): My show to OBS, game data only with the consent tick, autopilot off for
  // the manual part of the journey. It never starts the stream.
  await step('Overview');
  await page.getByText(/ready$/).first().waitFor();
  await shot('readiness');
  // Full HD: the top bar's Go live button keeps its label inside it.
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.waitForTimeout(300);
  const cta = page.locator('.golive-cta');
  const fit = await cta.locator('.cta-go').evaluate((b) => {
    const r = b.getBoundingClientRect();
    const t = document.createRange(); t.selectNodeContents(b); const tr = t.getBoundingClientRect();
    return { inside: tr.left >= r.left - 1 && tr.right <= r.right + 1, width: r.width };
  });
  if (!fit.inside) throw new Error(`Go live label outside its button: ${JSON.stringify(fit)}`);
  await shot('readiness-1920');
  await page.setViewportSize({ width: 1600, height: 1000 });
  // 3 Dec: one Go live sheet from the top bar. Nothing starts by itself: Allow game data is off until ticked.
  await cta.click();
  const golive = page.getByRole('dialog', { name: 'Go live' });
  await golive.getByText('3 scenes ready').waitFor(); // Air's scenes were set up in the OBS step above
  await golive.getByRole('switch', { name: 'Autopilot', exact: true, checked: false }).waitFor(); // off until switched on
  await golive.getByRole('switch', { name: 'Allow game data', checked: false }).waitFor(); // consent is never pre-ticked
  if ((await call('snapshot')).feed.state !== 'off') throw new Error('opening the Go live sheet started game data');
  await golive.getByRole('switch', { name: 'Allow game data' }).click();
  await shot('go-live');
  await golive.getByRole('button', { name: 'Start show', exact: true }).click();
  await golive.getByRole('button', { name: 'Open Live' }).waitFor();
  await golive.getByText(/Air never streams or records\. It switches scenes only if you turn that on/).waitFor();
  await shot('go-live-done');
  if (!(await call('snapshot')).obs.scenes.every((x) => x.inObs)) throw new Error('Go live did not put every scene in OBS');

  // Live, graphics only: changes are cued (Cued monitor), Space takes them, F7 takes behind the stinger.
  await golive.getByRole('button', { name: 'Open Live' }).click();
  await page.getByText(/Nothing cued/).waitFor();
  await page.getByText('Waiting for game data').or(page.getByText(/Round \d+/)).first().waitFor();
  await page.waitForTimeout(9000);
  await page.keyboard.press('F5');          // caster lower third -> cued
  await page.locator('.cue-chip', { hasText: 'Caster lower third' }).waitFor();
  // All graphics (Ctrl G): every layer with its key; the layer keys work with it open or closed.
  await page.keyboard.press('Control+g');
  const drawer = page.getByRole('dialog', { name: 'All graphics' });
  await page.keyboard.press('2');           // player cards: on -> cued off
  await drawer.getByRole('button', { name: /^Player cards: on, cued off/ }).waitFor();
  await page.keyboard.press('q');           // economy board -> cued
  await drawer.getByRole('button', { name: /^Economy board: auto, cued/ }).waitFor();
  await shot('all-graphics');
  await page.keyboard.press('Escape');
  await drawer.waitFor({ state: 'detached' });
  await page.waitForTimeout(2500);
  await shot('live-cued');
  await page.keyboard.press(' ');           // Take
  await page.getByText(/Nothing cued/).waitFor();
  await page.getByText('On screen · press again to hide').waitFor();
  await page.keyboard.press('Control+g');
  await drawer.getByRole('button', { name: /^Economy board: \w+, set by hand/ }).first().waitFor();
  await page.keyboard.press('Escape');
  await page.keyboard.press('2');           // player cards back on, cued
  await page.keyboard.press('F4');
  await page.getByLabel(/Short on-screen update/).fill('Map 2 starts in two minutes');
  await page.getByRole('button', { name: 'Show toast' }).click();
  await page.locator('.cue-chip', { hasText: 'Toast' }).waitFor();
  await page.keyboard.press('F7');          // stinger take: the wipe plays, the cue lands behind it
  await page.getByText(/Nothing cued/).waitFor();
  await page.keyboard.press('F1');          // pauses go straight on air
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.querySelectorAll('*').forEach((e) => { if (e.scrollTop) e.scrollTop = 0; }));
  await shot('live');
  // 17 Nov: only what the Rundown has is listed, and every browser source of the show can be copied from Live.
  if (await page.locator('.cp-gi[disabled]').count()) throw new Error('Live lists graphics this match cannot use');
  await page.getByRole('button', { name: /^Copy browser source for / }).first().click();
  await page.getByRole('button', { name: /^Copy browser source for / }).and(page.locator('.done')).first().waitFor();
  if (!/\/o\/[0-9a-f-]{36}\?only=/.test((await (await fetch(`${HOST}/dev/state`)).json()).clipboard ?? '')) throw new Error('the clip beside a graphic copied no browser source');
  await btn('Sources', { exact: true });
  const sources = page.getByRole('dialog', { name: 'Browser sources' });
  await sources.getByRole('button', { name: 'Copy' }).first().click();
  await sources.getByRole('button', { name: 'Copied' }).first().waitFor();
  if (!/\/o\/[0-9a-f-]{36}/.test((await (await fetch(`${HOST}/dev/state`)).json()).clipboard ?? '')) throw new Error('Sources copied no browser source address');
  await shot('live-sources');
  await page.keyboard.press('Escape');
  const ingame = obsPages.find(([o]) => o.screenId === 'in-game')[1];
  await ingame.screenshot({ path: path.join(OUT, `${String(++n).padStart(2, '0')}-obs-in-game-output.png`) });
  await page.keyboard.press('F1');

  await page.keyboard.press('Control+d');
  await page.getByRole('dialog', { name: 'Fix data' }).waitFor();
  await page.getByRole('button', { name: 'Increase Night Owls' }).click();
  await shot('fix-data');
  await btn('Apply · on air now');
  await page.getByRole('dialog', { name: 'Fix data' }).waitFor({ state: 'detached' });

  // Autopilot (S4): start, take two manual segments, let a round going live open a hold window, hold it, take now.
  await rail('Live');
  const code = (await (await fetch(`${HOST}/call/snapshot`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '[]' })).json()).match.code;
  const post = (body) => fetch(`http://127.0.0.1:${ENGINE_PORT}/api/${code}/ingest/valorant`, { method: 'POST', headers: { 'X-Esportra-Key': 'dev-host-key-0123456789abcdef', 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  await btn('Start autopilot');
  await page.locator('.next-card').getByText('Match intro', { exact: true }).waitFor();
  await shot('autopilot-armed');
  await page.keyboard.press(' ');           // Space takes the waiting step: the intro goes up full screen
  // 3 Dec: the show template applied above is Results only, so there is no veto or agent select row: after the intro the show goes back to the game.
  // Back to the game is Now, with Halftime Next.
  await page.waitForFunction(() => /Now\s*Map 1 · Back to the game/.test(document.body.innerText.replace(/\n+/g, ' ')) || /Map 1 · Back to the game/.test(document.querySelector('.next-card')?.textContent ?? ''));
  await page.waitForTimeout(2500);
  await shot('autopilot-intro-on-air');
  await post([{ feature: 'match_info', key: 'round_phase', data: 'shopping' }]);
  await post([{ feature: 'match_info', key: 'round_phase', data: 'combat' }]);
  await page.getByText('Taking when the ring ends').waitFor();
  await shot('autopilot-hold-window');
  await page.keyboard.press('h');
  await page.getByText(/Held by operator/).first().waitFor();
  await shot('autopilot-held');
  await page.keyboard.press('F1');
  await page.getByText(/Technical pause\./).waitFor();
  await shot('autopilot-paused');
  await btn('Resume autopilot');
  await page.getByText(/Technical pause\./).waitFor({ state: 'detached' });
  await btn('Take now');
  await page.waitForFunction(() => /Map 1 · Halftime/.test(document.querySelector('.next-card')?.textContent ?? ''));
  await page.waitForTimeout(1500);
  await shot('autopilot-back-to-game');
  // The match's Rundown (step 5): locked while autopilot runs.
  await step('Rundown');
  await page.getByText('Autopilot is running. Choose Run manually on Live to change the Rundown.').waitFor();
  await shot('autopilot-rules-running');
  await rail('Live');
  await page.getByLabel('Autopilot').getByRole('button', { name: 'Run manually' }).click();
  await step('Rundown');
  // Pre-show, Game, Between maps and Post-show; a starting template replaces the rows.
  const section = (name) => page.getByRole('region', { name, exact: true });
  await btn('Use a starting template');
  await page.getByRole('menuitem', { name: /Results only/ }).click();
  await section('Between maps').getByText('Take', { exact: true }).first().waitFor();
  await btn('Use a starting template');
  await page.getByRole('menuitem', { name: /Standard show/ }).click();
  // Browser source per row (17 Nov): Map result's source follows Air's Take, in the row's look.
  // 3 Dec: a row's details (chevron) hold Edit rule, Move, Browser source and Remove.
  await page.getByRole('button', { name: 'Details for Back to the game' }).click();
  if (await page.getByRole('button', { name: 'Browser source for Back to the game' }).count()) throw new Error('a row without its own graphic has no browser source');
  await page.getByRole('button', { name: 'Details for Back to the game' }).click();
  await page.getByRole('button', { name: 'Details for Map result' }).first().click();
  await page.getByRole('button', { name: 'Browser source for Map result' }).first().click();
  { const url = await page.getByRole('textbox', { name: 'Follows Air address' }).first().inputValue(); if (!/\/o\/[0-9a-f-]{36}\?only=map-result&style=(full|band)$/.test(url)) throw new Error('Map result has its own browser source: ' + url); }
  await page.getByRole('group', { name: 'Browser source' }).getByRole('button', { name: 'Copy' }).first().click();
  await page.getByRole('group', { name: 'Browser source' }).getByRole('button', { name: 'Copied' }).first().waitFor();
  { const st = await (await fetch(`${HOST}/dev/state`)).json(); if (!/only=map-result/.test(st.clipboard ?? '')) throw new Error('the address is on the clipboard: ' + st.clipboard); }
  await shot('rundown-browser-source');
  await page.getByRole('button', { name: 'Browser source for Map result' }).first().click();
  await section('Between maps').locator('.rd-trigger[title^="By itself when the map ends"]').first().waitFor();
  // Graphics › Templates: a look of our own for Map result over the game (approved mock, 13 Nov).
  await rail('Graphics studio');
  await page.getByRole('tab', { name: /Looks/ }).click();
  await page.getByLabel('Graphic for a new template').selectOption('map-result|band');
  await btn('+ New template');
  const ed = page.getByRole('dialog', { name: /Template editor/ });
  await ed.getByLabel('Template name').fill('Gold result');
  await ed.getByRole('option', { name: 'Panel' }).click();
  await ed.getByRole('radiogroup').filter({ hasText: 'Gradient' }).getByRole('radio', { name: 'Gradient' }).click();
  await ed.getByLabel('Y', { exact: true }).fill('-30');
  await ed.getByRole('radiogroup').filter({ hasText: 'Bottom' }).getByRole('radio', { name: 'Top' }).click();
  await ed.getByRole('option', { name: 'Title' }).click();
  await ed.getByRole('button', { name: 'Brand secondary' }).first().click();
  await ed.getByLabel('Font', { exact: true }).selectOption('barlow');
  await ed.getByRole('radiogroup').filter({ hasText: 'Wipe' }).getByRole('radio', { name: 'Wipe' }).click();
  const entrance = ed.getByRole('radiogroup').filter({ hasText: 'Wipe' });
  await page.keyboard.press('Control+z');
  await entrance.getByRole('radio', { name: 'None', checked: true }).waitFor();
  await page.keyboard.press('Control+y');
  await entrance.getByRole('radio', { name: 'Wipe', checked: true }).waitFor();
  await page.waitForTimeout(2500);
  await shot('template-editor');
  await page.keyboard.press('Control+s');
  await ed.getByText('Saved', { exact: true }).first().waitFor();
  { const t = (await call('snapshot')).templates.find((x) => x.name === 'Gold result'); if (!t || t.parts.panel?.y !== -30 || t.parts.title?.color !== 'brand.secondary' || t.parts.title?.entrance?.kind !== 'wipe') throw new Error('the template was not saved as edited: ' + JSON.stringify(t)); }
  await ed.getByRole('button', { name: 'Esc · Close' }).click();
  await ed.waitFor({ state: 'detached' });
  await page.locator('.tpl-card').filter({ hasText: 'Gold result' }).waitFor();
  await page.waitForTimeout(2000);
  await shot('templates');
  // A HUD template from the built-in HUD: the Scoreboard sample shows the scoreboard so it can be styled.
  await page.getByRole('button', { name: 'Start from this: In-game HUD' }).click();
  const hudEd = page.getByRole('dialog', { name: /Template editor/ });
  await hudEd.getByLabel('Template name').fill('Cup HUD');
  await hudEd.getByRole('button', { name: /^Sample:/ }).click();
  await hudEd.getByRole('menuitemradio', { name: 'Scoreboard' }).click();
  await hudEd.getByRole('option', { name: 'Scoreboard' }).click();
  await hudEd.getByLabel('px', { exact: true }).last().fill('14');
  await hudEd.getByRole('radiogroup').filter({ hasText: 'Wipe' }).getByRole('radio', { name: 'Fade' }).click();
  await page.waitForTimeout(2500);
  await shot('template-hud-sample');
  await page.keyboard.press('Control+s');
  await hudEd.getByText('Saved', { exact: true }).first().waitFor();
  { const t = (await call('snapshot')).templates.find((x) => x.name === 'Cup HUD'); if (!t || t.graphic !== 'hud' || t.parts.scoreboard?.radius !== 14 || t.parts.scoreboard?.entrance?.kind !== 'fade') throw new Error('the HUD template was not saved as edited: ' + JSON.stringify(t)); }
  await hudEd.getByRole('button', { name: 'Esc · Close' }).click();
  await hudEd.waitFor({ state: 'detached' });
  // Your own graphics (approved mock, 14 Nov): a design from Photoshop, data boxes on it, then used in the match.
  const designFile = path.join(OUT, 'neon-cup-map-result.png');
  { const art = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    await art.setContent('<body style="margin:0;background:transparent"><div style="position:absolute;left:260px;top:220px;width:1400px;height:520px;background:#1d0f2b;box-shadow:0 0 0 3px #ffb22e inset"></div><div style="position:absolute;left:260px;top:160px;width:520px;height:60px;background:#ffb22e"></div></body>');
    await art.screenshot({ path: designFile, omitBackground: true });
    await art.close(); }
  await page.getByRole('tab', { name: /Your designs/ }).click();
  await btn('+ Import a design');
  const own = page.getByRole('dialog', { name: /Your graphic/ });
  await own.getByLabel('Design PNG').setInputFiles(designFile);
  await own.getByRole('img', { name: 'Your design' }).waitFor();
  await own.getByLabel('Graphic name').fill('Neon Cup · Map result');
  await shot('own-import');
  await own.getByRole('button', { name: 'Next: place the data' }).click();
  for (const [field, x, y] of [['Team A name', 560, 510], ['Team B map score', 1000, 300], ['Map MVP K/D/A', 900, 600]]) {
    await own.getByRole('button', { name: new RegExp(`^${field.replace('/', '\\/')}`) }).first().click();
    await own.getByLabel('X', { exact: true }).fill(String(x));
    await own.getByLabel('Y', { exact: true }).fill(String(y));
  }
  await own.getByLabel('Size').fill('120');
  await shot('own-boxes');
  // Esc with unsaved boxes asks first, never loses work.
  await page.keyboard.press('Escape');
  await own.getByRole('alertdialog', { name: 'Unsaved changes' }).waitFor();
  await own.getByRole('button', { name: 'Keep editing' }).click();
  await own.getByRole('button', { name: 'With data' }).click();
  await page.waitForTimeout(2500);
  await shot('own-with-data');
  await own.getByRole('button', { name: 'Save', exact: true }).click();
  await own.getByText('Saved', { exact: true }).waitFor();
  { const snap = await call('snapshot'); const g = snap.ownGraphics.find((x) => x.name === 'Neon Cup · Map result');
    if (!g || g.boxes.length !== 3 || !g.boxes.some((b) => b.field === 'mvp.kda' && b.size === 120 && b.x === 900)) throw new Error('the own graphic was not saved as placed: ' + JSON.stringify(g)); }
  await own.getByRole('button', { name: 'Esc · Close' }).click();
  await own.waitFor({ state: 'detached' });
  await page.getByRole('button', { name: 'Use in this match' }).first().click();
  await page.getByText('In this match').first().waitFor();
  await page.waitForTimeout(1500);
  await shot('own-graphics');
  await step('Rundown');
  // Add a screen to Between maps with its own rule.
  await section('Between maps').getByRole('button', { name: 'Add screen' }).click();
  const addDrawer = page.getByRole('dialog', { name: 'Add to Between maps' });
  await addDrawer.getByRole('radiogroup', { name: 'Screen' }).getByRole('radio', { name: 'Map result', exact: true }).click();
  await addDrawer.getByRole('radiogroup', { name: 'When' }).getByRole('radio', { name: 'I press Take' }).click();
  await addDrawer.getByRole('radiogroup', { name: 'Map' }).getByRole('radio', { name: 'Map 2' }).click();
  await addDrawer.getByRole('radiogroup', { name: 'On screen' }).getByRole('radio', { name: '20 s' }).click();
  await addDrawer.getByText('Map result, on map 2, when you press Take, for 20 s, via the stinger.').waitFor();
  // The look: one of the built-in looks or a template (here our own, over the game).
  await addDrawer.getByRole('radiogroup', { name: 'Look' }).getByRole('radio', { name: /Gold result/ }).click();
  await addDrawer.getByText(/An overlay bar over the game feed/).waitFor();
  await page.waitForTimeout(2500);
  await shot('add-screen');
  await addDrawer.getByRole('button', { name: 'Add to rundown' }).click();
  await addDrawer.waitFor({ state: 'detached' });
  await section('Between maps').getByText(/Map 2 · 20 s/).waitFor();
  { const snap = await call('snapshot'); const gold = snap.templates.find((x) => x.name === 'Gold result'); if (!snap.rundown.some((r) => r.show === 'map-result' && r.style === 'band' && r.template === gold.id)) throw new Error('the row did not keep its look'); }
  // Desk in Post-show is an OBS scene: no rule, Air never switches to it.
  await section('Post-show').getByRole('button', { name: 'Add screen' }).click();
  const postDrawer = page.getByRole('dialog', { name: 'Add to Post-show' });
  await postDrawer.getByRole('radiogroup', { name: 'Screen' }).getByRole('radio', { name: 'Desk' }).click();
  await postDrawer.getByText(/is its own OBS scene/).waitFor();
  await postDrawer.getByRole('button', { name: 'Add to rundown' }).click();
  await postDrawer.waitFor({ state: 'detached' });
  await section('Post-show').getByText('In OBS', { exact: true }).waitFor();
  // The in-game HUD is one row; its parts are switches.
  const parts = page.getByRole('group', { name: 'Parts of the in-game HUD' });
  const winProb = parts.getByRole('button', { name: /Win probability/ });
  const wasOn = (await winProb.getAttribute('aria-pressed')) === 'true';
  await winProb.click();
  await parts.getByRole('button', { name: /Win probability/, pressed: !wasOn }).waitFor();
  await shot('rundown');
  await winProb.click();
  await parts.getByRole('button', { name: /Win probability/, pressed: wasOn }).waitFor();
  // The HUD's look: the built-in HUD or a HUD template, and the pause style.
  await page.getByText('Look of the HUD, banners and the pause').click();
  await page.getByRole('radiogroup', { name: 'Look of the in-game HUD' }).getByRole('radio', { name: /Default HUD/, checked: true }).waitFor();
  await page.waitForTimeout(1500);
  await shot('hud-look');
  // Break's look: add Starting soon with the frame look, then switch it back to the classic screen on its row.
  await section('Pre-show').getByRole('button', { name: 'Add screen' }).click();
  const preDrawer = page.getByRole('dialog', { name: 'Add to Pre-show' });
  await preDrawer.getByRole('radiogroup', { name: 'Screen' }).getByRole('radio', { name: /Starting soon/ }).click();
  await preDrawer.getByRole('radiogroup', { name: 'Look' }).getByRole('radio', { name: /Default frame/ }).click();
  await page.waitForTimeout(1500);
  await shot('break-look');
  await preDrawer.getByRole('button', { name: 'Add to rundown' }).click();
  await preDrawer.waitFor({ state: 'detached' });
  if ((await call('snapshot')).rundown.find((r) => r.show === 'holding')?.style !== 'band') throw new Error('Break did not take the frame');
  await page.getByText('Look of Starting soon, Break and Ending').click();
  await page.getByText(/The two see-through windows show whatever you put behind ESPORTRA · Break/).waitFor();
  await page.getByRole('radiogroup', { name: /Look of Starting soon/ }).getByRole('radio', { name: /Default classic/ }).click();
  await page.getByText(/The two see-through windows show/).waitFor({ state: 'detached' });
  if ((await call('snapshot')).rundown.find((r) => r.show === 'holding')?.style !== 'full') throw new Error('Break did not go back to classic');
  await section('Pre-show').getByRole('button', { name: /^Details for Starting soon/ }).click();
  await section('Pre-show').getByRole('button', { name: /^Remove Starting soon/ }).click();
  await section('Pre-show').getByText('Look of Starting soon, Break and Ending').waitFor({ state: 'detached' });
  await section('Post-show').getByRole('button', { name: 'Details for Desk' }).click();
  await section('Post-show').getByRole('button', { name: 'Remove Desk' }).click();
  await section('Post-show').getByText('In OBS', { exact: true }).waitFor({ state: 'detached' });
  await step('Overview');
  // A played match keeps the teams it was played with; Reopen makes it follow Teams/Players again.
  // 3 Dec: the item switcher in the Show header says finished (the old note moved with the redesign); the match keeps its teams.
  await more('Mark this match as finished');
  await page.locator('option', { hasText: '· finished' }).first().waitFor({ state: 'attached' });
  await shot('match-finished');
  await more('Reopen this match');
  await page.locator('option', { hasText: '· finished' }).first().waitFor({ state: 'detached' });

  // Player cameras (S5): make links, copy one, 10-up; the overlay pages show the streams and report connection.
  await step('Player PCs and cameras');
  await page.getByRole('tab', { name: 'Cameras' }).click();
  await page.getByLabel('Player cameras').getByRole('button', { name: 'Make link' }).first().click();
  await page.getByLabel('Player cameras').getByRole('button', { name: 'Copy link' }).first().waitFor();
  await page.getByLabel('Player cameras').getByRole('button', { name: 'Make link' }).first().click();
  await page.getByLabel('Player cameras').getByRole('button', { name: 'Make link' }).first().click();
  await page.getByLabel('Player cameras').getByRole('button', { name: 'Copy link' }).first().click();
  await page.getByLabel('Player cameras').getByRole('button', { name: 'Copied' }).waitFor();
  await page.getByLabel('Player cameras').getByRole('button', { name: '10-up' }).click();
  await page.getByLabel('Player cameras').getByRole('button', { name: '10-up' }).and(page.locator('[aria-pressed=true]')).waitFor();
  await page.getByLabel('Player cameras').scrollIntoViewIfNeeded();
  await shot('cameras');
  for (const [name, selector] of [['cam-grid', '.camwall .cam iframe'], ['ingame', '.player-cams .cam iframe']]) {
    if (name === 'ingame') await fetch(`http://127.0.0.1:${ENGINE_PORT}/control/action`, { method: 'POST', headers: { 'X-Esportra-Key': 'dev-host-key-0123456789abcdef', 'Content-Type': 'application/json' }, body: JSON.stringify({ match: code, name: 'cams.set', args: { layout: 'ingame' } }) });
    const overlay = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    await overlay.goto(`http://127.0.0.1:${ENGINE_PORT}/overlays/${name === 'ingame' ? 'ingame' : 'cam-grid'}.html?match=${code}&screen=1`);
    await overlay.waitForSelector(selector, { state: 'attached' });
    const srcs = await overlay.$$eval(selector, (f) => f.map((x) => x.src));
    if (srcs.length !== 3 || !srcs.every((u) => u.startsWith('https://vdo.ninja/?view=') && u.includes('noaudio'))) throw new Error(`${name}: expected 3 camera views, got ${JSON.stringify(srcs)}`);
    // A camera reporting in through VDO.Ninja's iframe API turns its window live and reaches the engine.
    await overlay.evaluate((sel) => { const f = document.querySelector(sel); window.dispatchEvent(new MessageEvent('message', { data: { action: 'view-connection', value: true }, source: f.contentWindow })); }, selector);
    await overlay.waitForTimeout(400);
    const status = await (await fetch(`http://127.0.0.1:${ENGINE_PORT}/control/status`, { headers: { 'X-Esportra-Key': 'dev-host-key-0123456789abcdef' } })).json();
    const cams = status.rooms.find((r) => r.match === code.toUpperCase()).cams;
    if (cams.flat().filter(Boolean).length !== 1) throw new Error(`${name}: one camera should report connected, got ${JSON.stringify(cams)}`);
    if (name === 'cam-grid') { await overlay.locator('.camwall-title').waitFor({ state: 'visible' }); await overlay.waitForTimeout(1500); }
    if (name === 'cam-grid') await overlay.screenshot({ path: path.join(OUT, `${String(++n).padStart(2, '0')}-cam-wall-output.png`) });
    if (name === 'cam-grid') await page.getByLabel('Player cameras').locator('.cdot.connected').first().waitFor();
    await overlay.close();
  }
  await page.getByLabel('Player cameras').getByRole('button', { name: 'In-game cams' }).click();

  await step('Player PCs and cameras');
  await page.getByRole('tab', { name: 'Game data' }).click();
  await btn('Stop capture');
  await page.getByRole('button', { name: '4×' }).click();
  await btn('Play', { exact: true });
  await page.getByText(/^\d+:\d\d \/ /).waitFor();
  await page.waitForTimeout(3500);
  await shot('capture');
  await step('Rundown');
  await page.getByRole('region', { name: 'Pre-show', exact: true }).waitFor();
  await shot('my-show');
  // 3 Dec: the event's identity and brand kit are More › Branding on the Show screen.
  await more('Branding');
  await page.getByLabel('Name', { exact: true }).fill('Community Cup Finals');
  await btn('Save', { exact: true });
  await page.getByRole('heading', { name: 'Community Cup Finals' }).waitFor();
  // The brand kit: every graphic and template reads these colours.
  await page.getByLabel('Secondary colour').fill('#ffc83d');
  await page.getByLabel('Attack colour').fill('#e8452c');
  await page.waitForTimeout(2000);
  await shot('brand-kit');
  await btn('Save kit');
  await page.getByRole('button', { name: 'Save kit', disabled: true }).waitFor();
  { const ev = (await call('snapshot')).events.find((e) => e.name === 'Community Cup Finals'); if (ev?.brand?.atk !== '#e8452c') throw new Error('the kit was not saved: ' + JSON.stringify(ev?.brand)); }
  await page.getByRole('heading', { name: 'Community Cup Finals' }).waitFor();
  await shot('match-event');

  // Esportra (Stage 2): sign in against the stand-in backend, pick a scheduled match.
  await rail('Settings');
  await page.getByText('Not signed in').first().waitFor();
  await page.locator('#set-account').scrollIntoViewIfNeeded();
  await shot('sync-signed-out');
  await btn('Sign in');
  await page.getByRole('dialog', { name: 'Sign in to Esportra' }).waitFor();
  await page.getByRole('dialog').getByLabel('Email').fill('producer@example.com');
  // The bug you reported: clicking Password jumped back to Email. Type the way a person does.
  await typeLikeAPerson(page.getByRole('dialog'), 'Password', 'wrong password');
  if ((await page.getByRole('dialog').getByLabel('Email').inputValue()) !== 'producer@example.com') throw new Error('the email changed while typing the password');
  await page.getByRole('dialog').getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByText(/Check your email and password/).waitFor();
  await page.getByRole('dialog').getByLabel('Password').fill('correct horse battery');
  await shot('sign-in');
  await page.getByRole('dialog').getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('dialog').waitFor({ state: 'detached' });
  await page.getByText('Your scheduled matches').waitFor();
  await page.getByText('Community Cup').first().waitFor();
  await shot('sync-signed-in');
  // Esportra's tournament shows in Events until one of its matches is opened.
  await rail('Events');
  await page.getByRole('button', { name: 'Open Community Cup', exact: true }).click();
  const paper = page.locator('.ev-match').filter({ hasText: 'Vanguard Esports' }).first();
  await paper.waitFor();
  await shot('matches-with-esportra');
  // Switching match changes every graphic on air, so it is refused while game data or a test round runs.
  const callWith = (m, args = []) => fetch(`${HOST}/call/${m}`, { method: "POST", body: JSON.stringify(args) });
  await callWith('testRound', ['start']);
  for (let i = 0; i < 50 && !(await call('snapshot')).gameLocked; i++) await page.waitForTimeout(200);
  await paper.getByRole('button', { name: 'Open' }).click();
  await page.getByText('Stop game data or the test round before switching matches.').first().waitFor();
  await callWith("testRound", ["stop"]);
  await callWith("stopCapture");
  for (let i = 0; i < 50 && (await call('snapshot')).gameLocked; i++) await page.waitForTimeout(200);
  await paper.getByRole('button', { name: 'Open' }).click();
  await page.getByRole('group', { name: 'Show steps' }).waitFor();
  await card('Teams');
  await page.getByText('Vanguard Esports').first().waitFor();
  await page.locator('.topbar').getByText('Signed in').first().waitFor(); // the Esportra chip in the top bar
  await shot('readiness-esportra');
  // 3 Dec: deleting a show asks first (More › Delete show). A new show is made, deleted, and the Esportra match is opened again.
  await rail('Events');
  await page.getByRole('button', { name: 'New show' }).first().click();
  await page.getByRole('dialog', { name: 'New show' }).waitFor();
  await page.getByLabel('Show name').fill('Scratch show');
  await page.getByRole('button', { name: 'Create' }).click();
  await page.getByRole('heading', { name: 'Scratch show' }).waitFor();
  await page.getByRole('button', { name: /^More/ }).click();
  await page.getByRole('menuitem', { name: 'Delete show' }).click();
  await page.getByRole('group', { name: 'Delete this show?' }).waitFor();
  await shot('delete-event-confirm');
  await page.getByRole('group', { name: 'Delete this show?' }).getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('heading', { name: 'Shows', exact: true }).waitFor();
  await page.locator('button.show-card').filter({ hasText: 'Scratch show' }).waitFor({ state: 'detached' });
  await shot('events');
  await page.getByRole('button', { name: 'Open Community Cup', exact: true }).click();
  await page.getByRole('group', { name: 'Show steps' }).waitFor();
  await page.locator('select').filter({ hasText: 'Vanguard' }).first().selectOption({ label: await page.locator('option', { hasText: 'Vanguard' }).first().innerText() }).catch(() => {});

  // Observer and player PCs (Stage 3): allow joining, then act as the capture-only PC against ourselves.
  await step('Player PCs and cameras');
  await page.getByRole('switch', { name: 'Allow other PCs to join' }).click();
  await page.locator('.joincode strong').waitFor();
  const joinCode = (await page.locator('.joincode strong').innerText()).replace('-', '');
  if (!/^[A-Z2-9]{6}$/.test(joinCode)) throw new Error('unexpected join code ' + joinCode);

  // Check-in (build step 6): the observer's game lists ten players; Juno's own PC joins and sends her
  // health. Her seat turns live by itself, matched by her player id; the other nine say why not.
  const roomCode = (await call('snapshot')).match.code;
  const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  const names = [['Juno', 'Mira', 'Dax', 'Riku', 'Echo'], ['Kairo', 'Sol', 'Vex', 'Nyx', 'Zen']];
  const board = names.flatMap((team, t) => team.map((name, i) => ({ feature: 'match_info', key: `scoreboard_${t * 5 + i}`, data: JSON.stringify({ player_id: uuid(t * 5 + i), name: `${name} #EU1`, character: 'Clay', team: t, alive: true, money: 800 }) })));
  const WebSocket = require('ws');
  // Juno's PC joins before the match: it shows as a detected PC (by its own name and address), never as a player.
  const juno = new WebSocket(`ws://127.0.0.1:5301/join?code=${joinCode}&role=player&name=JUNO-PC`);
  await new Promise((r) => juno.once('message', r));
  const sendMe = () => juno.send(JSON.stringify({ type: 'valorant', message: { feature: 'me', info: { me: { health: '80' } }, playerId: uuid(0) } }));
  sendMe();
  const beat = setInterval(sendMe, 1000);
  const detected = page.getByLabel('Detected player PCs');
  await detected.getByText('JUNO-PC').waitFor();
  await detected.getByText(/PC detected · ready/).waitFor();
  await page.getByText(/Player PCs · 1 detected/).waitFor();
  if ((await detected.innerText()).includes('Juno')) throw new Error('a player name was shown before pairing');
  await shot('devices-detected');
  // The match starts: the observer's game lists its ten players and the PC pairs with its seat by itself.
  await fetch(`http://127.0.0.1:${ENGINE_PORT}/api/${roomCode}/ingest/valorant`, { method: 'POST', headers: { 'X-Esportra-Key': 'dev-host-key-0123456789abcdef', 'Content-Type': 'application/json' }, body: JSON.stringify(board) });
  await page.locator('.seat.live').filter({ hasText: 'JUNO' }).or(page.locator('.seat.live').filter({ hasText: 'Juno' })).first().waitFor();
  await page.getByText(/Player PCs · 1 of 10 checked in/).waitFor();
  await page.locator('.seat').filter({ hasText: 'JUNO-PC' }).waitFor();
  await detected.getByText(/Paired with Juno/i).waitFor();
  // Earlier steps failed on purpose (a wrong password, a refused switch); clear their notes.
  for (const close of await page.locator('.toast button').all()) await close.click().catch(() => {});
  await shot('devices-checkin');
  await page.getByRole('tab', { name: 'Cameras' }).click();
  await shot('devices-cameras');
  await page.getByRole('tab', { name: 'Check-in' }).click();
  clearInterval(beat);
  juno.close();
  await page.getByText('Joined PCs · 0').scrollIntoViewIfNeeded();
  await shot('join-panel');
  await rail('Settings');
  await page.getByRole('button', { name: 'Capture-only' }).click();
  await page.getByText('Observer PC').first().waitFor();
  await page.getByLabel('Producer’s address').fill('127.0.0.1:5301');
  await page.getByLabel('Join code').fill('WRONG2');
  await btn('Connect', { exact: true });
  await page.getByText(/join code was not accepted/).waitFor();
  await page.getByLabel('Join code').fill(joinCode.toLowerCase());
  await btn('Connect', { exact: true });
  await page.locator('.tally', { hasText: 'Connected' }).waitFor();
  await shot('capture-only');
  await btn('Disconnect');
  await btn('Switch this PC back to Production');
  await page.getByRole('button', { name: 'Capture-only' }).waitFor();
  await step('Player PCs and cameras');
  await page.getByRole('switch', { name: 'Allow other PCs to join' }).click();
  await page.getByText('Joined PCs').waitFor({ state: 'detached' });
  await page.locator('.topbar').getByRole('button', { name: /^OBS:/ }).click();
  await page.getByRole('dialog').waitFor();
  await shot('status-drawer');
  await page.keyboard.press('Escape');

  // Search and go to anything (Ctrl+K), and the keyboard help (?).
  await page.keyboard.press('Control+k');
  await page.getByRole('combobox', { name: 'Search' }).fill('rehe');
  await shot('command-palette');
  await page.keyboard.press('Enter');
  await page.getByRole('region', { name: 'Rehearse' }).waitFor();
  await page.keyboard.press('?');
  await page.getByRole('dialog', { name: 'Keyboard shortcuts' }).waitFor();
  await shot('keyboard-help');
  await page.keyboard.press('Escape');

  // Help: the manual by situation, with this PC's keys; Save as PDF prints the same source.
  await page.getByRole('button', { name: 'Help and keyboard shortcuts' }).click(); // 3 Dec: Help is the top bar's ?, then Open the manual
  await page.getByRole('button', { name: 'Open the manual' }).click();
  await page.getByRole('heading', { name: 'Running a show' }).waitFor();
  await page.getByRole('button', { name: 'When something breaks' }).click();
  await page.getByText(/A player PC drops/).waitFor();
  await shot('manual');
  await btn('Save as PDF');
  await page.getByText(/^Saved: .*manual\.pdf$/).waitFor({ timeout: 30_000 });
  const pdf = (await page.getByText(/^Saved: /).innerText()).replace('Saved: ', '');
  const head = fs.readFileSync(pdf).subarray(0, 5).toString();
  if (head !== '%PDF-' || fs.statSync(pdf).size < 20_000) throw new Error(`the manual PDF looks wrong: ${head} ${fs.statSync(pdf).size} bytes`);

  // Settings › Keyboard: Tech pause moves to F10; Timeout cannot take it without a swap; F10 works on Live.
  await rail('Settings');
  await page.locator('#set-keys').scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: 'Change the key for Tech pause' }).click();
  await page.keyboard.press('F10');
  await page.locator('#set-keys').getByText('F10', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Change the key for Timeout' }).click();
  await page.keyboard.press('F10');
  await page.getByRole('alert').filter({ hasText: 'F10 is already Tech pause' }).waitFor();
  await shot('keyboard');
  await page.getByRole('button', { name: 'Pick another' }).click();
  await rail('Live');
  await page.keyboard.press('F10');
  await page.getByText('On screen · press again to resume').waitFor();
  await page.keyboard.press('F10');
  await page.getByText('On screen · press again to resume').waitFor({ state: 'detached' });
  await call('resetKeys');

  // Keys over the game (step 6): F-keys and Ctrl/Alt keys are registered with the PC; the others work in Air.
  const press = async (key) => (await fetch(`${HOST}/dev/press?key=${encodeURIComponent(key)}`, { method: 'POST' })).status;
  const keyRow = (label) => page.locator('#set-keys .key-row').filter({ hasText: label }).first();
  await rail('Settings');
  await page.locator('#set-keys').scrollIntoViewIfNeeded();
  await keyRow('Tech pause').getByText('Over the game').waitFor();
  await keyRow('Take what is waiting').getByText('Inside Air only').waitFor();
  await page.getByRole('button', { name: 'Change the key for Player spotlight' }).click();
  await page.keyboard.press('F12');
  await keyRow('Player spotlight').getByText('Taken by another app').waitFor();
  await page.getByText(/F12 is taken by another app on this PC/).waitFor();
  await page.locator('#set-keys').scrollIntoViewIfNeeded();
  await shot('keys-global');
  await call('resetKeys');
  // F1 while another app has focus (pressed through the dev host): the pause goes up on Live.
  await rail('Teams/Players');
  if (await press('F1') !== 200) throw new Error('F1 is not registered over the game');
  await rail('Live');
  await page.getByText('On screen · press again to resume').waitFor();
  await press('F1');
  await page.getByText('On screen · press again to resume').waitFor({ state: 'detached' });
  // Switched off, nothing is held over the game.
  await rail('Settings');
  const overSwitch = page.getByRole('switch', { name: 'Keys work over the game and other apps' });
  await overSwitch.click();
  await keyRow('Tech pause').getByText('Inside Air only').waitFor();
  if (await press('F1') !== 404) throw new Error('F1 still held with keys over the game switched off');
  await overSwitch.click();
  await keyRow('Tech pause').getByText('Over the game').waitFor();
  // The Settings menu follows the page down to the last section.
  await page.evaluate(() => { let el = document.getElementById('set-about'); while (el && el.scrollHeight <= el.clientHeight + 2) el = el.parentElement; if (el) el.scrollTop = el.scrollHeight; });
  await page.locator('.settings-nav a[aria-current="true"]', { hasText: 'About' }).waitFor();
  await page.locator('.settings-nav a', { hasText: 'Keyboard' }).click();
  await page.locator('.settings-nav a[aria-current="true"]', { hasText: 'Keyboard' }).waitFor();
  await shot('settings-nav');

  // S6: Next map after a map ends, Next match once the series is won, and a Valorant and a PUBG MOBILE show on the same day.
  {
    const unlocked = async () => { for (let i = 0; i < 60 && (await call('snapshot')).gameLocked; i++) await page.waitForTimeout(200); };
    await callWith('testRound', ['stop']);
    await callWith('stopCapture');
    await unlocked();
    for (const close of await page.locator('.toast button').all()) await close.click().catch(() => {});
    await call('newShow', { game: 'valorant', name: 'Night Cup' });
    const cup = await call('snapshot');
    const firstId = cup.match.id;
    const eventId = cup.event.id;
    await call('createMatch', { bestOf: 3, eventId, template: 'standard', teams: [{ name: 'Iron Wolves', tag: 'IRW', color: '#94a3b8', logo: '' }, { name: 'Solar Drift', tag: 'SOL', color: '#f59e0b', logo: '' }], players: [[], []] });
    await call('selectMatch', firstId);
    // Game data stays off while the maps are played in through the engine (the dev host's simulated capture would replay its own match over them).
    await rail('Live');
    const room = (await call('snapshot')).match.code;
    const ingest = (body) => fetch(`http://127.0.0.1:${ENGINE_PORT}/api/${room}/ingest/valorant`, { method: 'POST', headers: { 'X-Esportra-Key': 'dev-host-key-0123456789abcdef', 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const score = (a, b) => ingest([{ info: { match_info: { match_score: JSON.stringify({ team_0: a, team_1: b }) } }, feature: 'match_info' }]);
    const playTo = async (a, b) => { for (let i = 1; i <= Math.max(a, b); i++) { await score(Math.min(i, a), Math.min(i, b)); await page.waitForTimeout(50); } };
    const next = page.getByRole('region', { name: 'Next', exact: true });
    await score(0, 0);
    await page.waitForTimeout(600);
    if (await next.count()) throw new Error('Next shows before any map has ended');
    // Map 1 ends 13-9: Next map. Pressing it takes any full-screen graphic off; records and series stay.
    await playTo(13, 9);
    await ingest([{ events: [{ name: 'match_end', data: '' }] }]);
    await next.getByRole('button', { name: /^Next map/ }).waitFor();
    await next.getByText(/Team A lead 1–0/).waitFor();
    await next.getByText(/Map 2/).waitFor();
    await shot('live-next-map');
    await next.getByRole('button', { name: /^Next map/ }).click();
    await page.getByText(/Next map · Map 2/).first().waitFor();
    { const st = await call('snapshot'); if (st.mapRecords.maps.length !== 1 || st.readout.series[0] !== 1) throw new Error('Next map lost the map record or the series: ' + JSON.stringify([st.mapRecords.maps, st.readout.series])); }
    // Map 2 begins (the card goes), then Night Owls win it 13-5: the series is over, Next match is the event's other match.
    await ingest([{ events: [{ name: 'match_start', data: '' }] }]);
    await score(0, 0);
    await next.waitFor({ state: 'detached' });
    await playTo(13, 5);
    await ingest([{ events: [{ name: 'match_end', data: '' }] }]);
    await next.getByText(/Team A win 2–0/).waitFor();
    const go = next.getByRole('button', { name: /^Next match/ });
    await go.getByText(/Iron Wolves vs Solar Drift/).waitFor();
    // Game data starts, so switching match is refused: the button says so and nothing moves.
    await call('startCapture', { consent: true });
    await page.waitForFunction(() => document.querySelector('.next-game .next-go')?.disabled === true, null, { timeout: 8000 }).catch(() => { throw new Error('Next match must wait while game data runs'); });
    await next.getByText(/Stop game data first/).waitFor();
    await shot('live-next-match');
    await callWith('stopCapture');
    await unlocked();
    await go.waitFor();
    await page.waitForFunction(() => !document.querySelector('.next-game .next-go[disabled]'));
    await go.click();
    await page.getByText('Iron Wolves vs Solar Drift').first().waitFor();
    if ((await call('snapshot')).match.teams[0].name !== 'Iron Wolves') throw new Error('Next match did not select the next match');
    // Nothing was lost: the first match is as it was left, series won, both maps kept.
    await call('selectMatch', firstId);
    { const st = await call('snapshot'); if (st.mapRecords.maps.length !== 2 || !st.match.finishedAt) throw new Error('Next match lost records of the first match: ' + JSON.stringify(st.mapRecords.maps)); }
    // A PUBG MOBILE show on the same day. Opening it switches the game (nothing is live) and each show remembers where it was.
    await call('newShow', { game: 'pubgm', name: 'Night Lobby' });
    { const st = await call('snapshot'); if (st.game.id !== 'pubgm' || !st.selectedLobbyId) throw new Error('New PUBG MOBILE show did not open'); }
    await rail('Shows');
    const cards = page.locator('button.show-card');
    await cards.filter({ hasText: 'Night Cup' }).getByText('Valorant', { exact: true }).waitFor();
    await cards.filter({ hasText: 'Night Lobby' }).getByText('PUBG MOBILE', { exact: true }).waitFor();
    await shot('shows-both-games');
    await page.getByRole('button', { name: 'Open Night Cup', exact: true }).click();
    await page.getByRole('group', { name: 'Show steps' }).waitFor();
    { const st = await call('snapshot'); if (st.game.id !== 'valorant') throw new Error('Opening a Valorant show did not switch the game'); if (st.match.id !== firstId) throw new Error('Night Cup did not resume on the match it was left on (the finished first match), got ' + st.match.title); }
    // While game data runs, the other game's show says so.
    await call('startCapture', { consent: true });
    await rail('Shows');
    await page.getByRole('button', { name: 'Open Night Lobby', exact: true }).click();
    await page.getByText('Stop game data first: this show is for another game.').first().waitFor();
    if ((await call('snapshot')).game.id !== 'valorant') throw new Error('the game switched while game data ran');
    await callWith('stopCapture');
    await unlocked();
    for (const close of await page.locator('.toast button').all()) await close.click().catch(() => {});
    await page.getByRole('button', { name: 'Open Night Lobby', exact: true }).click();
    await page.getByRole('group', { name: 'Show steps' }).waitFor();
    if ((await call('snapshot')).game.id !== 'pubgm') throw new Error('Opening a PUBG MOBILE show did not switch the game back');
    await shot('show-pubg-again');
    // Back to Valorant for the laptop pages below.
    await rail('Shows');
    await page.getByRole('button', { name: 'Open Night Cup', exact: true }).click();
    await page.getByRole('group', { name: 'Show steps' }).waitFor();
  }

  // A laptop screen: every main page at 1280x800.
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const [name, label] of [['laptop-live', 'Live'], ['laptop-events', 'Events'], ['laptop-graphics', 'HUD library'], ['laptop-settings', 'Settings']]) {
    await rail(label);
    await page.waitForTimeout(900);
    await shot(name);
  }
  for (const [name, label] of [['laptop-match-overview', 'Overview'], ['laptop-match-obs', 'OBS'], ['laptop-match-devices', 'Player PCs and cameras']]) {
    await step(label);
    await page.waitForTimeout(900);
    await shot(name);
  }

  // Compared with the outputs the match has now (the Rundown changed during the walk).
  const end = await call('snapshot');
  const loading = end.outputs.filter((o) => o.connections > 0).length;
  if (loading !== end.outputs.length) errors.push(`only ${loading} of ${end.outputs.length} outputs connected`);
  await browser.close();
  if (errors.length) { console.error('Problems:\n' + errors.join('\n')); process.exit(1); }
  console.log(`Walkthrough complete: ${n} screenshots in ${OUT}`);
})().catch(async (e) => { console.error(e); await failShot().catch(() => {}); process.exit(1); });
