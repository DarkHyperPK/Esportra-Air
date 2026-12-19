/* PUBG MOBILE full screens in the Game and Esportra looks (17 Dec, approved mocks "immersive" and "immersive-game").
   One layout system, two identities on `data-look`:
   · game      PUBG MOBILE Esports yellow #FFB60E on near-black, Roboto Condensed (stand-in for the kit's licensed
               font), full-colour kit art drawn unchanged; the Esports logo top left and the CI set (with its legal
               line) whole at the bottom left, as the kit's guideline asks (docs/games/pubg-mobile-visual-rules.md).
   · esportra  Esportra's stage black, ink and one rose cue, Poppins and JetBrains Mono; game art graded into the
               stage light; the ESPORTRA wordmark top left and the PUBG MOBILE Esports logo (white) bottom left.
   Data is the room's own (`br`, `brLive`, `brStats`, `brDay`, `brPick`); pictures only through the pack slots
   (`airPack`: esports and CI logos, wallpapers, per-map scenes, characters, items, maps). A player photo from
   Teams/Players wins over a kit character; no photo and no kit leaves a graded silhouette. Motion: transform,
   opacity and clip-path only; nothing that moves carries a filter or blend. Load after br.js. */
(function () {
  const HUD = window.HUD;
  if (!HUD) return;
  const IM = HUD.brIm = {};
  const K = () => HUD.brKit;
  const esc = v => K().esc(v);
  const up = v => String(v == null ? '' : v).toUpperCase();
  const pad2 = n => String(n).padStart(2, '0');
  const fmtT = sec => `${Math.floor((sec || 0) / 60)}:${pad2(Math.round((sec || 0) % 60))}`;
  const mapKey = name => String(name || '').toLowerCase().trim().split(/[\s_]+/)[0] || '';

  // ── Pictures ──
  const P = src => (K().pic(src) ? `--pic:url('${esc(src)}')` : '');
  /** The background of a full screen: the producer's theme picture, else a scene of this map, else the map, else a wallpaper. */
  function backdrop(d, map, k) {
    const pack = d.pack || {}, key = mapKey(map);
    const scenes = pack.scenes && Array.isArray(pack.scenes[key]) ? pack.scenes[key] : [];
    return d.th.background || scenes[k % Math.max(1, scenes.length)] || K().packOf(pack, 'wallpaper', k) || '';
  }
  const mapArt = (d, map) => { const m = (d.pack || {}).maps || {}; return m[mapKey(map)] || ''; };
  const charPic = (d, i) => K().packOf(d.pack, 'character', i);

  /** Team logo or an original monogram (shape by the tag, first letter) when the team has none. */
  const SHAPES = ['M50 4 L92 16 L92 52 C92 76 72 90 50 98 C28 90 8 76 8 52 L8 16 Z', 'M50 3 L93 27 L93 73 L50 97 L7 73 L7 27 Z', 'M22 4 H96 V78 L74 96 H4 V22 Z', 'M50 2 L98 50 L50 98 L2 50 Z', 'M4 8 H96 V64 L50 96 L4 64 Z', 'M50 4 A46 46 0 1 1 49.9 4 Z'];
  const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  function mono(t, mode) {
    if (K().logoOk(t.logo)) return `<span class="im-mono lg ${mode || ''}"><img src="${esc(t.logo)}" alt=""></span>`;
    const d = SHAPES[hash(t.tag || t.name) % SHAPES.length], L = esc(String(t.tag || t.name || '?').charAt(0));
    return `<span class="im-mono ${mode || 'line'}"><svg viewBox="0 0 100 100"><path class="f" d="${d}"/><path class="i" d="${d}" transform="translate(50 50) scale(.78) translate(-50 -50)"/><text x="50" y="66">${L}</text></svg></span>`;
  }

  /** An original backlit soldier silhouette: the stand-in when a slot has neither a photo nor a kit character. */
  function soldier(rim, pose) {
    const gun = pose ? '<path d="M40 470 L330 300 L346 318 L70 500 Z"/><path d="M300 318 L392 262 L398 272 L308 330 Z"/>' : '<path d="M360 470 L80 330 L66 346 L330 500 Z"/><path d="M98 340 L6 290 L0 300 L90 352 Z"/>';
    return `<svg class="im-sol ${rim === 'left' ? 'l' : 'r'}" viewBox="0 0 400 560" preserveAspectRatio="xMidYMax meet"><path class="b" d="M200 262 C130 266 84 284 62 318 C42 350 34 420 30 560 H370 C366 420 358 350 338 318 C316 284 270 266 200 262 Z"/><g class="g">${gun}</g><path class="b" d="M170 228 H230 V284 H170 Z"/><path class="b" d="M152 160 H248 L242 230 C230 256 170 256 158 230 Z"/><path class="v" d="M148 174 H252 L246 196 C222 206 178 206 154 196 Z"/><path class="b" d="M120 192 C110 82 290 82 280 192 L266 190 L262 172 H138 L134 190 Z"/></svg>`;
  }
  /** A figure slot: the player's photo, else the kit character, else the silhouette. `rim` is the lit side. */
  function figure(cls, o) {
    const photo = o.photo && K().photoOk(o.photo) ? o.photo : '';
    const src = photo || (K().pic(o.kit) ? o.kit : '');
    const style = src ? ` style="--pic:url('${esc(src)}')"` : '';
    const rim = o.rim === 'left' ? 'l' : 'r';
    return `<div class="im-fig ${cls} ${rim}${photo ? ' photo' : ''}"${o.style ? ` data-pos="1" style="${o.style}"` : ''}><i class="im-glow"></i><i class="im-rim"${style}></i><i class="im-art"${style}></i>${soldier(o.rim, o.pose)}</div>`;
  }

  /** Dust, shards and sparks: placed once from a seed; the layer drifts as a whole (transform only). */
  function particles(n, seed, o) {
    o = o || {};
    let s = seed >>> 0 || 1;
    const r = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
    const x0 = o.x0 || 0, y0 = o.y0 || 0, w = o.w || 1920, h = o.h || 1080, cue = o.cue == null ? 0.35 : o.cue, max = o.max || 6;
    let out = '';
    for (let i = 0; i < n; i++) {
      const x = x0 + r() * w, y = y0 + r() * h, c = r() < cue ? 'c' : '', op = (0.15 + r() * 0.75).toFixed(2);
      let ww, hh, rot = Math.floor(r() * 360);
      if (o.kind === 'shard') { ww = 4 + r() * max * 2; hh = 2 + r() * max * 0.6; } else { ww = hh = 1 + r() * max * 0.5; }
      out += `<i class="${c}" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;width:${ww.toFixed(1)}px;height:${hh.toFixed(1)}px;opacity:${op};transform:rotate(${rot}deg)"></i>`;
    }
    return `<div class="im-pt ${o.kind || 'dust'}">${out}</div>`;
  }

  // ── Chrome: top bar, footer, the game's own marks ──
  function top(s, d, look, right) {
    const ev = esc(up(K().eventName(s) || d.br.title || ''));
    const pack = d.pack || {};
    const logo = look === 'game' ? (pack.esportsYellow || pack.esports) : '';
    const left = look === 'game'
      ? `${K().pic(logo) ? `<i class="im-klogo" style="${P(logo)}"></i><i class="im-sep"></i>` : ''}<span class="im-ev">${ev}</span>`
      : `<img class="im-word" src="../core/brand/wordmark-white.png" alt="ESPORTRA"><i class="im-sep"></i><span class="im-ev">${ev}</span>`;
    return `<header class="im-top">${left}<span class="im-sp"></span>${right ? `<span class="im-trc">${right}</span>` : ''}</header>`;
  }
  function bottom(s, d, look, line) {
    const pack = d.pack || {};
    const sp = Array.isArray(s.brSponsors) ? s.brSponsors.slice(0, 3) : [];
    // Game look: the CI set whole (its three logos and the legal line), bottom left. Esportra look: the Esports logo.
    const left = look === 'game' ? (K().pic(pack.ci) ? `<i class="im-ci" style="${P(pack.ci)}"></i>` : '')
      : (K().pic(pack.esports) ? `<i class="im-klogo im-ks" style="${P(pack.esports)}"></i>` : '');
    const spons = sp.length ? `<span class="im-pres"><span class="im-pl">PRESENTED BY</span>${sp.map(x => K().logoOk(x.logo) ? `<img class="im-spl" src="${esc(x.logo)}" alt="">` : `<span class="im-spn">${esc(x.name)}</span>`).join('')}</span>` : '';
    return `<footer class="im-bot">${left}${line ? `<span class="im-fl">${esc(up(line))}</span>` : ''}<i class="im-rule"></i>${spons}</footer>`;
  }
  const deco = look => (look === 'game' ? '<div class="im-deco"><i class="im-haz"></i><i class="im-cnr a"></i><i class="im-cnr b"></i></div>' : '');
  const kick = (text, cls) => `<div class="im-kick ${cls || ''}"><i class="im-tick"></i>${esc(up(text))}</div>`;
  const fx = (o) => `<div class="im-fx">${o.parts || ''}${o.sweep === false ? '' : `<i class="im-sweep" style="--sx:${o.sweep || '50%'}"></i>`}<i class="im-vig"></i><i class="im-grain"></i></div>`;

  /** One full screen: background, art, light and particles, the body, then the chrome on top. */
  function frame(s, d, look, name, o) {
    return `<div class="im imf-${name}" data-look="${look}"><div class="im-bg">${o.bg || ''}</div>${o.art || ''}${fx(o)}<div class="im-body">${o.body || ''}</div>${top(s, d, look, o.right)}${bottom(s, d, look, o.foot)}${deco(look)}</div>`;
  }
  const empty = (s, d, look, name, title, note) => frame(s, d, look, name, { bg: `<i class="im-wall" style="${P(backdrop(d, '', 0))}"></i><i class="im-shade lr"></i>`, body: `<div class="im-head">${kick(d.br.title || '')}<h1 class="im-h">${esc(title)}</h1></div><p class="im-none">${esc(note)}</p>` });

  // ── Shared numbers ──
  const games = br => br.games || [];
  const confirmed = g => (g.state ? g.state === 'confirmed' : !!(g.done || (g.results && g.results.length))) && g.results && g.results.length;
  const dayOf = br => (/DAY\s*(\d+)/i.exec(br.stage || '') || [])[1] || '';
  const ctx = (br, extra) => [dayOf(br) ? `DAY ${dayOf(br)}` : '', br.title, ...(extra || [])].filter(Boolean).join(' · ');
  const statsGame = (d, n) => { const g = d.stats && Array.isArray(d.stats.games) ? d.stats.games : []; return (n ? g.find(x => x.n === n) : null) || g[g.length - 1] || null; };
  /** Each team's rank before the last confirmed match, to show who moved. */
  function moves(br) {
    const done = games(br).filter(confirmed), last = done[done.length - 1];
    if (!last || done.length < 2) return new Map();
    const before = new Map((br.standings || []).map(r => [r.team, r.total]));
    last.results.forEach(x => before.set(x.team, (before.get(x.team) || 0) - K().placePts(br, x.place) - K().elimPts(br, x.elims)));
    const prev = [...before.entries()].sort((a, b) => b[1] - a[1]).map(e => e[0]);
    return new Map((br.standings || []).map((r, i) => [r.team, prev.indexOf(r.team) - i]));
  }
  const lastPts = br => { const done = games(br).filter(confirmed), last = done[done.length - 1]; const m = new Map(); if (last) last.results.forEach(x => m.set(x.team, K().placePts(br, x.place) + K().elimPts(br, x.elims))); return { m, n: last ? last.n : 0 }; };
  const mv = v => (v > 0 ? `<span class="im-mv up">▲${v}</span>` : v < 0 ? `<span class="im-mv dn">▼${-v}</span>` : '<span class="im-mv eq">–</span>');
  const num = (v, cls) => `<b class="${cls || ''}" data-n="${esc(v)}">${esc(v)}</b>`;

  // ═════════ Starting soon (hero mock): countdown, leader, today's matches, the tilted map with the flight path ═════════
  IM.brlobby = (s, d, look) => {
    const br = d.br, list = games(br), nextIdx = Math.max(0, list.findIndex(g => !(g.results && g.results.length)));
    const next = list[nextIdx] || list[list.length - 1] || { n: 1, map: '' };
    const m = /^(\d{1,2}):(\d{2})$/.exec(next.startsAt || '');
    let cd = '--:--';
    if (m) { const t = new Date(HUD.now()); t.setHours(+m[1], +m[2], 0, 0); let left = Math.max(0, Math.round((t - HUD.now()) / 1000));
      // The sample's times have passed: previews show a running clock.
      if (!left && K().PREVIEW) left = 402;
      cd = left > 5999 ? next.startsAt : `${pad2(Math.floor(left / 60))}:${pad2(left % 60)}`; }
    const [mm, ss] = cd.split(':');
    const st = br.standings || [], lead = st[0], lt = lead ? K().team(br, lead.team) : null, gap = lead && st[1] ? lead.total - st[1].total : 0;
    const from = Math.max(0, Math.min(nextIdx - 1, list.length - 7)), rows = list.slice(from, from + 7);
    const rowHtml = rows.map((g, i) => {
      const done = confirmed(g), isNext = g === next && !done, w = done ? g.results.find(r => r.place === 1) : null, wt = w ? K().team(br, w.team) : null;
      return `<div class="im-mrow${done ? ' done' : ''}${isNext ? ' next' : ''}" style="--i:${i}"><i class="im-mth" style="${P(mapArt(d, g.map))}"></i><span class="no">${pad2(g.n)}</span><span class="nm">${esc(up(g.map || 'TBC'))}</span><span class="tm">${done ? `${esc(wt ? wt.tag : '')} ✓` : `${isNext ? '<em>NEXT</em>' : ''}${esc(g.startsAt || '')}`}</span></div>`;
    }).join('');
    const body = `<div class="im-ss">${kick(ctx(br, [`${br.teams.length} TEAMS`]), 'cue')}<h1 class="im-h im-ss-t">STARTING<br>SOON</h1>
      <div class="im-count"><span class="d">${esc(mm || '--')}</span><span class="col"><i></i><i></i></span><span class="d">${esc(ss || '--')}</span></div>
      <div class="im-cap im-ss-w">WHEELS UP · ${esc(d.word.game)} ${esc(next.n)} · ${esc(up(next.map || ''))}${next.startsAt ? ` · ${esc(next.startsAt)}` : ''}</div>
      ${lt ? `<div class="im-lead im-glass"><div><span class="im-cap">LEADER</span><span class="im-ln">${mono(lt, 'line')}<b>${esc(up(lt.name))}</b></span></div><div><span class="im-cap">POINTS</span>${num(lead.total, 'im-lv')}</div><div><span class="im-cap">LEAD</span><b class="im-lv cue">+${gap}</b></div></div>` : ''}</div>
      <div class="im-mlist"><div class="im-mhd im-cap"><span>TODAY'S MATCHES</span><span>${esc(br.played || 0)} OF ${list.length}</span></div>${rowHtml}</div>`;
    const map = `<div class="im-plane3d"><i class="im-mapimg" style="${P(mapArt(d, next.map) || backdrop(d, next.map, 0))}"></i><i class="im-maplit"></i><i class="im-mapgrid"></i>
      <svg class="im-mapfx" viewBox="0 0 1300 1300"><circle class="z1" cx="760" cy="560" r="330"/><circle class="z2" cx="720" cy="600" r="150"/><path class="fp" d="M -100 1150 L 1400 120"/><path class="fw" d="M -100 1150 L 1400 120"/><g transform="translate(560 676)"><circle class="j" r="16"/><circle class="jr" r="34"/></g></svg></div>
      <div class="im-planeic"><svg viewBox="0 0 100 100"><path d="M50 4 C54 4 56 10 56 18 V40 L94 58 V66 L56 56 V80 L68 90 V96 L50 91 L32 96 V90 L44 80 V56 L6 66 V58 L44 40 V18 C44 10 46 4 50 4 Z"/></svg></div>`;
    return frame(s, d, look, 'lobby', {
      bg: `<i class="im-amb"></i><i class="im-wall sky" style="${P(backdrop(d, next.map, 2))}"></i>${map}<i class="im-shade tb"></i><i class="im-shade ss"></i>`,
      parts: particles(80, 31, { cue: 0.35 }), sweep: '52%', body,
      right: `<span class="im-live">LOBBY OPEN</span>`, foot: [K().eventName(s), br.title].filter(Boolean).join(' · '),
    });
  };

  // ═════════ WWCD (hero mock): the word, the four players with plates, the team band ═════════
  IM.brwwcd = (s, d, look) => {
    const br = d.br, g = K().lastDone(br), win = g && g.results.find(r => r.place === 1);
    if (!g || !win) return empty(s, d, look, 'wwcd', d.word.win, 'The winner shows here once a match is saved.');
    const t = K().team(br, win.team), pts = K().placePts(br, 1) + K().elimPts(br, win.elims);
    const sg = statsGame(d, g.n), stat = name => (sg && sg.players.find(p => p.name === name)) || (d.live && Array.isArray(d.live.players) && d.live.players.find(p => p.name === name)) || null;
    const names = (t.players || []).slice(0, 4);
    const overall = (br.standings || []).findIndex(r => r.team === t.id) + 1, moved = moves(br).get(t.id) || 0;
    const ord = n => (n % 10 === 1 && n !== 11 ? 'ST' : n % 10 === 2 && n !== 12 ? 'ND' : n % 10 === 3 && n !== 13 ? 'RD' : 'TH');
    const POS = [[-10, 520, 560, 150, 'left'], [280, 580, 640, 110, 'left'], [1060, 580, 640, 110, 'right'], [1410, 520, 560, 150, 'right']];
    const PLATE = [[135, 262], [460, 236], [1220, 236], [1540, 262]];
    const art = POS.map(([l, w, h, b, rim], i) => `<div class="im-stand s${i + 1}" style="left:${l}px;bottom:${b}px;width:${w}px;height:${h}px;--i:${i}">${figure(`p${i + 1}`, { photo: t.photos && t.photos[i], kit: charPic(d, i), rim, pose: i < 2 ? 1 : 0 })}</div>`).join('');
    const plates = names.map((n, i) => { const x = stat(n); const k = x ? (x.kills ?? x.elims ?? 0) : null; return `<div class="im-plate im-glass p${i + 1}" style="left:${PLATE[i][0]}px;bottom:${PLATE[i][1]}px;--i:${i}"><b class="n">${esc(up(n))}</b>${x ? `<span class="s"><span><b>${esc(k)}</b><em>${esc(d.word.elims)}</em></span><span><b>${esc(x.damage ?? 0)}</b><em>DMG</em></span></span>` : ''}</div>`; }).join('');
    const line = String(d.word.line || '').split(' ');
    const half = Math.ceil(line.length / 2), l1 = line.slice(0, half).join(' '), l2 = line.slice(half).join(' ');
    const body = `<div class="im-wtitle">${kick(`${d.word.game} ${g.n} · ${up(g.map || '')}${dayOf(br) ? ` · DAY ${dayOf(br)}` : ''}`)}<div class="im-ww">${esc(l1)}</div>${l2 ? `<div class="im-cd">${esc(l2)}${look === 'game' && /CHICKEN DINNER/.test(l2) ? '<sup>®</sup>' : ''}</div>` : ''}</div>
      <div class="im-emb"><i class="im-ring"></i><i class="im-embglow"></i><span class="im-embm">${mono(t, 'solid')}</span></div>
      ${plates}
      <div class="im-band"><div class="im-bnm">${mono(t, look === 'game' ? 'cue' : 'dark')}<span class="x">${esc(up(t.name))}</span><span class="tg">${esc(t.tag)}</span></div><div class="im-bst im-glass"><div class="im-bx"><b>#1</b><span>PLACE</span></div><div class="im-bx">${num(win.elims)}<span>${esc(d.word.elims)}</span></div><div class="im-bx hi">${num(pts)}<span>POINTS</span></div>${overall ? `<div class="im-bx"><b>${overall}<small>${ord(overall)}</small></b><span>OVERALL${moved ? ` ${moved > 0 ? '▲' : '▼'}${Math.abs(moved)}` : ''}</span></div>` : ''}</div></div>`;
    return frame(s, d, look, 'wwcd', {
      bg: `<div class="im-bgw"><i class="im-wall" style="${P(backdrop(d, g.map, 1))}"></i><i class="im-map3d" style="${P(mapArt(d, g.map))}"></i><i class="im-lit c"></i><i class="im-burst"></i></div><i class="im-rays"></i><i class="im-shade wt"></i>`,
      art: `<div class="im-art-l">${art}</div><i class="im-shade floor"></i>`,
      parts: particles(140, 3, { kind: 'shard', cue: 0.55, max: 7, y0: -200, h: 1000 }), sweep: '0%', body,
      right: `<span class="im-cap">${esc(d.word.game)} ${esc(g.n)} OF ${games(br).length}</span>`, foot: [K().eventName(s), br.title].filter(Boolean).join(' · '),
    });
  };

  // ═════════ Overall standings (hero mock): podium of three, the table, match point ═════════
  function podium(d, br, rows, label) {
    const order = [[rows[1], 2, 520], [rows[0], 1, 610], [rows[2], 3, 470]].filter(x => x[0]);
    return `<div class="im-pod">${order.map(([r, rank, h], k) => {
      const t = K().team(br, r.team);
      return `<div class="im-pc${rank === 1 ? ' first' : ''}" style="height:${h}px;--i:${k}"><i class="im-pcart" style="${P(mapArt(d, games(br)[rank - 1] ? games(br)[rank - 1].map : '') || backdrop(d, '', rank + 2))}"></i><i class="im-pclt"></i>
        <div class="im-pcfig">${figure(`pod${rank}`, { photo: t.photos && t.photos[0], kit: charPic(d, 3 + rank), rim: rank === 3 ? 'left' : 'right' })}</div>
        <i class="im-pcfd"></i>${rank === 1 ? '<i class="im-pcedge"></i>' : ''}<span class="im-rk">${rank}</span>
        <div class="im-pci">${mono(t, rank === 1 ? 'cue' : 'line')}<b class="nm">${esc(up(t.name))}</b><div class="pts">${num(r.total)} <small>PTS</small></div><div class="mini"><span><b>${esc(r.wins || 0)}</b> ${esc(label.win)}</span><span><b>${esc(r.elims ?? r.elimPts ?? 0)}</b> ${esc(label.elims)}</span></div></div></div>`;
    }).join('')}</div>`;
  }
  /** The standings table beside the podium: rows from the fourth on, a bar of points with the last match lit. */
  function table(br, rows, offset, o) {
    const max = Math.max(1, br.scoring.matchPoint || 0, ...rows.map(r => r.total)) * 1.02;
    const n = rows.length, rh = Math.max(34, Math.min(51, Math.floor(o.space / Math.max(1, n))));
    return `<div class="im-tbl" style="--rh:${rh}px"><div class="im-th"><span>#</span><span>±</span><span></span><span>TEAM</span><span>${esc(o.word.win)}</span><span>PLACE</span><span>${esc(o.word.elims)}</span><span>POINTS${o.lastN ? ` · <i class="sq"></i> M${o.lastN}` : ''}</span><span>TOTAL</span></div>${rows.map((r, i) => {
      const t = K().team(br, r.team), g = o.last.get(r.team) || 0;
      return `<div class="im-tr" style="--i:${i}"><span class="r">${offset + i + 1}</span>${mv(o.moves.get(r.team) || 0)}${mono(t, 'line')}<span class="n">${esc(up(t.name))}${r.matchPoint ? '<em>MP</em>' : ''}</span><span class="c">${esc(r.wins || 0)}</span><span class="c">${esc(r.placementPts ?? 0)}</span><span class="c">${esc(r.elims ?? r.elimPts ?? 0)}</span><span class="bar"><i style="width:${((r.total - g) / max * 100).toFixed(1)}%"></i><i class="l" style="width:${(g / max * 100).toFixed(1)}%"></i></span><span class="t">${num(r.total)}</span></div>`;
    }).join('')}</div>`;
  }
  IM.broverall = (s, d, look) => {
    const br = d.br, prov = br.markProvisional === true && !!(br.provisional && br.provisional.standings);
    const st = (prov ? br.provisional.standings : br.standings) || [];
    if (!st.length) return empty(s, d, look, 'overall', 'OVERALL STANDINGS', 'Standings show here once a match is confirmed.');
    const played = br.played || 0, lp = lastPts(br);
    const tb = (br.scoring.tiebreak || []).map(x => ({ wins: d.word.win, placementPts: 'PLACE', elims: d.word.elims, lastGame: 'LAST MATCH' })[x] || '').filter(Boolean).join(' · ');
    const body = `<div class="im-head">${kick(ctx(br, [`AFTER ${d.word.game} ${played} OF ${games(br).length}`]), 'cue')}<h1 class="im-h one">OVERALL STANDINGS${prov ? '<span class="im-prov">PROVISIONAL</span>' : ''}</h1></div>
      ${br.scoring.matchPoint ? `<div class="im-mp"><span class="im-cap">MATCH POINT</span><b>${esc(br.scoring.matchPoint)}<small>PTS</small></b></div>` : ''}
      ${podium(d, br, st, d.word)}${table(br, st.slice(3, 20), 3, { space: 680, word: d.word, last: lp.m, lastN: lp.n, moves: moves(br) })}`;
    return frame(s, d, look, 'overall', {
      bg: `<i class="im-map3d ov" style="${P(mapArt(d, (K().lastDone(br) || {}).map) || backdrop(d, '', 0))}"></i><i class="im-wall half" style="${P(backdrop(d, (K().lastDone(br) || {}).map, 3))}"></i><i class="im-lit l"></i><i class="im-shade ov"></i>`,
      parts: '<div class="im-beams"><i style="left:360px;transform:rotate(-14deg)"></i><i style="left:410px;width:120px;transform:rotate(-4deg)"></i><i style="left:460px;width:150px;transform:rotate(8deg)"></i></div>' + particles(60, 17, { cue: 0.5, w: 860 }), sweep: '18%', body,
      right: `<span class="im-cap">${esc(up(br.title || ''))}${br.title ? ' · ' : ''}${br.teams.length} TEAMS</span>`, foot: tb ? `TIEBREAK ${tb}` : '',
    });
  };

  // ═════════ Match MVP (hero mock): the hero, the name, the rating, stat bars against the lobby ═════════
  /** Stat bars: the player's number, the lobby's average (tick) and best; the row is lit when the player is the lobby's best. */
  function statRows(rows) {
    return rows.map(([label, v, all, fmt], i) => {
      const max = Math.max(1, ...all, v), avg = all.length ? all.reduce((a, b) => a + b, 0) / all.length : 0, best = v >= Math.max(...all, 0) && v > 0;
      return `<div class="im-srow${best ? ' hi' : ''}" style="--i:${i}"><span class="k">${esc(label)}</span><span class="trk"><i class="f" style="width:${(v / max * 100).toFixed(1)}%"></i><i class="avg" style="left:${(avg / max * 100).toFixed(1)}%"></i></span><span class="v">${esc(fmt ? fmt(v) : v)}</span></div>`;
    }).join('');
  }
  IM.brmvp = (s, d, look) => {
    const br = d.br, g = K().lastDone(br), sg = statsGame(d, g && g.n);
    const list = sg ? sg.players.slice().sort((a, b) => (b.rating || 0) - (a.rating || 0)) : ((d.live && d.live.mvp) || []).map(p => ({ ...p, kills: p.elims, survival: p.survived }));
    const p = list[0];
    if (!p) return empty(s, d, look, 'mvp', 'MATCH MVP', 'MVP numbers arrive from the observer feed when the match ends.');
    const f = K().playerOf(br, p.name) || { t: K().team(br, p.team), i: -1 }, t = f.t;
    const col = k => list.map(x => Number(x[k]) || 0);
    const rows = [[d.word.elims, p.kills || 0, col('kills')], ['DAMAGE', p.damage || 0, col('damage')], ['KNOCKS', p.knockouts || 0, col('knockouts')], ['ASSISTS', p.assists || 0, col('assists')], ['SURVIVED', p.survival || 0, col('survival'), fmtT], ['LONGEST ELIM', p.maxKillDistance || 0, col('maxKillDistance'), v => `${v} m`]].filter(r => sg || ['DAMAGE', 'SURVIVED', d.word.elims].includes(r[0]));
    const role = f.i >= 0 && t.roles && t.roles[f.i] ? up(t.roles[f.i]) : '';
    const won = g && g.results.find(r => r.place === 1 && r.team === t.id);
    const rating = p.rating != null ? p.rating : '';
    const bestRating = rating !== '' && list.every(x => (x.rating || 0) <= rating);
    const body = `<div class="im-mvpb">${kick(`MATCH MVP${g ? ` · ${d.word.game} ${g.n} · ${up(g.map || '')}` : ''}`, 'cue')}
      <div class="im-mvph"><div><div class="im-h big" style="--nl:${Math.max(4, String(p.name).length)}">${esc(up(p.name))}</div><div class="im-mvt">${mono(t, 'line')}<b>${esc(up(t.name))}</b>${[role, won ? d.word.win : ''].filter(Boolean).map(x => `<span class="im-cap">· ${esc(x)}</span>`).join('')}</div></div>
      ${rating !== '' ? `<div class="im-rate"><b>${esc(rating)}</b><span class="im-cap">MVP RATING${bestRating ? ' · LOBBY BEST' : ''}</span></div>` : ''}</div>
      <div class="im-srows">${statRows(rows)}</div><div class="im-cap im-skey"><i class="a"></i>LOBBY AVERAGE <i class="b"></i>LOBBY BEST</div></div>`;
    return frame(s, d, look, 'mvp', {
      bg: `<i class="im-amb mvp"></i><i class="im-map3d mv" style="${P(mapArt(d, g ? g.map : ''))}"></i><i class="im-wall half" style="${P(backdrop(d, g ? g.map : '', 2))}"></i><i class="im-lit hero"></i><span class="im-ghost">MVP</span>`,
      art: `<div class="im-beams"><i style="left:380px;transform:rotate(-20deg)"></i><i style="left:440px;width:140px;transform:rotate(-8deg)"></i><i style="left:500px;transform:rotate(6deg)"></i><i style="left:560px;width:140px;transform:rotate(18deg)"></i></div><div class="im-hero">${figure('mvp', { photo: t.photos && t.photos[f.i], kit: charPic(d, 1), rim: 'right', pose: 1 })}</div><i class="im-shade mvp"></i>`,
      parts: particles(70, 9, { cue: 0.45, w: 1000 }), sweep: '26%', body,
      right: g ? `<span class="im-cap">${esc(d.word.game)} ${esc(g.n)} OF ${games(br).length}</span>` : '', foot: ctx(br, [K().eventName(s)]).split(' · ').reverse().join(' · '),
    });
  };

  // ═════════ Today's matches: one card per match (map art, played with its confirmed winner, live, up next) ═════════
  IM.brtoday = (s, d, look) => {
    const br = d.br, list = games(br).slice(0, 12), nextIdx = list.findIndex(g => !(g.results && g.results.length));
    const per = list.length > 6 ? Math.ceil(list.length / 2) : list.length, w = Math.min(290, Math.floor((1776 - (per - 1) * 16) / Math.max(1, per))), h = list.length > 6 ? 330 : 560;
    const cards = list.map((g, i) => {
      const done = confirmed(g), prov = !done && g.results && g.results.length, isNext = i === nextIdx, live = g.state === 'live' || g.state === 'finishing';
      const wn = done ? g.results.find(r => r.place === 1) : null, wt = wn ? K().team(br, wn.team) : null;
      const tag = live ? '<span class="im-tag live">LIVE</span>' : isNext ? '<span class="im-tag next">UP NEXT</span>' : prov ? '<span class="im-tag">NOT CONFIRMED</span>' : done ? '<span class="im-tag done">FINAL</span>' : '';
      return `<div class="im-dc${done ? ' done' : ''}${isNext ? ' next' : ''}" style="width:${w}px;height:${h}px;--i:${i}"><i class="im-dcart" style="${P(mapArt(d, g.map) || backdrop(d, g.map, i))}"></i><i class="im-dcfd"></i>${isNext ? '<i class="im-dcedge"></i>' : ''}
        <span class="no">${pad2(g.n)}</span>${tag}<div class="im-dci"><b class="nm">${esc(up(g.map || 'TBC'))}</b><span class="tm">${esc(g.startsAt || '')}</span>${wt ? `<span class="wn">${mono(wt, 'line')}<span><small>${esc(d.word.win)}</small><b>${esc(up(wt.name))}</b></span></span>` : ''}</div></div>`;
    }).join('');
    const body = `<div class="im-head">${kick(ctx(br, [`${br.teams.length} TEAMS`]), 'cue')}<h1 class="im-h one">TODAY'S MATCHES</h1></div><div class="im-days" style="--rows:${list.length > 6 ? 2 : 1}">${cards}</div>`;
    return frame(s, d, look, 'today', {
      bg: `<i class="im-amb"></i><i class="im-wall sky" style="${P(backdrop(d, list[Math.max(0, nextIdx)] ? list[Math.max(0, nextIdx)].map : '', 5))}"></i><i class="im-shade tb"></i>`,
      parts: particles(60, 21, { cue: 0.35 }), sweep: '40%', body,
      right: `<span class="im-cap">${esc(br.played || 0)} OF ${list.length} PLAYED</span>`, foot: 'ALL TIMES LOCAL',
    });
  };

  // ═════════ Teams in this lobby: a grid of logo, tag and name with the seed ═════════
  IM.brteams = (s, d, look) => {
    const br = d.br, seeded = (br.standings || []).length ? br.standings.map(r => K().team(br, r.team)) : br.teams;
    const n = seeded.length, cols = n > 20 ? 6 : n > 12 ? 4 : 3, rows = Math.ceil(n / cols), ch = Math.min(150, Math.floor((720 - (rows - 1) * 12) / Math.max(1, rows)));
    const body = `<div class="im-head">${kick(ctx(br, [`${games(br).length} MATCHES`]), 'cue')}<h1 class="im-h one">PLAYING TEAMS</h1></div>
      <div class="im-teams" style="--cols:${cols};--ch:${ch}px">${seeded.map((t, i) => `<div class="im-tc im-glass" style="--i:${i}"><span class="seed">${pad2(i + 1)}</span>${mono(t, 'line')}<div class="im-tci"><b>${esc(up(t.name))}</b><span>${esc(t.tag)}${(t.players || []).length ? ` · ${(t.players || []).slice(0, 4).map(esc).join(' · ')}` : ''}</span></div></div>`).join('')}</div>`;
    return frame(s, d, look, 'teams', {
      bg: `<i class="im-wall" style="${P(backdrop(d, '', 1))}"></i><i class="im-shade full"></i><i class="im-lit tr"></i>`,
      parts: particles(50, 41, { cue: 0.35 }), sweep: '70%', body,
      right: `<span class="im-cap">${n} TEAMS · ${n * 4} PLAYERS</span>`, foot: (br.standings || []).length ? 'SEEDED BY OVERALL STANDINGS' : '',
    });
  };

  // ═════════ Match results: the winner's card and the match's table ═════════
  IM.brrankings = (s, d, look) => {
    const br = d.br, g = K().lastDone(br);
    if (!g) return empty(s, d, look, 'rank', `${d.word.game} RESULTS`, 'Results show here once a match is saved.');
    const rows = g.results.slice().sort((a, b) => a.place - b.place), w = K().team(br, rows[0].team);
    const pts = r => K().placePts(br, r.place) + K().elimPts(br, r.elims);
    const max = Math.max(1, ...rows.map(pts));
    const n = rows.length, rh = Math.max(26, Math.min(46, Math.floor(660 / Math.max(1, n))));
    const tbl = `<div class="im-tbl res" style="--rh:${rh}px"><div class="im-th"><span>#</span><span></span><span>TEAM</span><span>PLACE</span><span>${esc(d.word.elims)}</span><span>POINTS</span><span>TOTAL</span></div>${rows.slice(0, 20).map((r, i) => { const t = K().team(br, r.team); return `<div class="im-tr${i === 0 ? ' w' : ''}" style="--i:${i}"><span class="r">${r.place}</span>${mono(t, i === 0 ? 'cue' : 'line')}<span class="n">${esc(up(t.name))}</span><span class="c">${K().placePts(br, r.place)}</span><span class="c">${r.elims}</span><span class="bar"><i class="l" style="width:${(pts(r) / max * 100).toFixed(1)}%"></i></span><span class="t">${num(pts(r))}</span></div>`; }).join('')}</div>`;
    const card = `<div class="im-pod one"><div class="im-pc first" style="height:640px"><i class="im-pcart" style="${P(mapArt(d, g.map) || backdrop(d, g.map, 0))}"></i><i class="im-pclt"></i><div class="im-pcfig">${figure('pod1', { photo: w.photos && w.photos[0], kit: charPic(d, 2), rim: 'right' })}</div><i class="im-pcfd"></i><i class="im-pcedge"></i><span class="im-rk">1</span>
      <div class="im-pci">${mono(w, 'cue')}<b class="nm">${esc(up(w.name))}</b><div class="pts">${num(pts(rows[0]))} <small>PTS</small></div><div class="mini"><span><b>${esc(d.word.win)}</b></span><span><b>${esc(rows[0].elims)}</b> ${esc(d.word.elims)}</span></div></div></div></div>`;
    const body = `<div class="im-head">${kick(ctx(br, [up(g.map || '')]), 'cue')}<h1 class="im-h one">${esc(d.word.game)} ${esc(g.n)} RESULTS</h1></div>${card}${tbl}`;
    return frame(s, d, look, 'rank', {
      bg: `<i class="im-map3d ov" style="${P(mapArt(d, g.map))}"></i><i class="im-wall half" style="${P(backdrop(d, g.map, 4))}"></i><i class="im-lit l"></i><i class="im-shade ov"></i>`,
      parts: particles(50, 23, { cue: 0.5, w: 700 }), sweep: '20%', body,
      right: `<span class="im-cap">${esc(d.word.game)} ${esc(g.n)} OF ${games(br).length}</span>`, foot: `${d.word.game} ${g.n} · ${g.map || ''}${g.startsAt ? ` · ${g.startsAt}` : ''}`,
    });
  };

  // ═════════ Day standings: Air's day table (brDay), points by day, moves since the previous day ═════════
  IM.brday = (s, d, look) => {
    const br = d.br, dy = d.day;
    if (!dy || !dy.rows || !dy.rows.length) return empty(s, d, look, 'day', 'DAY STANDINGS', 'Day standings show here once a match of the day is confirmed.');
    const rows = dy.rows.slice(0, 24), n = dy.n, prov = (dy.provisionalGames || []).length > 0;
    const max = Math.max(1, ...rows.map(r => r.total)) * 1.02, rh = Math.max(26, Math.min(46, Math.floor(620 / rows.length)));
    const after = dy.confirmed >= dy.matches && dy.matches ? `AFTER ALL ${dy.matches} MATCHES TODAY` : dy.confirmed ? `AFTER MATCH ${dy.confirmed} OF ${dy.matches} TODAY` : 'NO MATCH CONFIRMED YET TODAY';
    const tbl = `<div class="im-tbl day" style="--rh:${rh}px"><div class="im-th"><span>#</span><span>±</span><span></span><span>TEAM</span><span>POINTS BY DAY · <i class="sq"></i> DAY ${n}</span><span>DAY ${n}</span><span>${esc(d.word.win)}</span><span>${esc(d.word.elims)}</span><span>TOTAL</span></div>${rows.map((r, i) => {
      const t = K().team(br, r.team), before = r.total - r.today;
      return `<div class="im-tr${i < 3 ? ' top' : ''}" style="--i:${i}"><span class="r">${r.rank}</span>${r.move === null ? mv(0) : mv(r.move)}${mono(t, 'line')}<span class="n">${esc(up(t.name))}</span><span class="bar"><i style="width:${(before / max * 100).toFixed(1)}%"></i><i class="l" style="width:${((r.today - r.prov) / max * 100).toFixed(1)}%"></i>${r.prov > 0 ? `<i class="pv" style="width:${(r.prov / max * 100).toFixed(1)}%"></i>` : ''}</span><span class="c">${esc(r.today)}</span><span class="c">${esc(r.wins || 0)}</span><span class="c">${esc(r.elims)}</span><span class="t">${num(r.total)}</span></div>`;
    }).join('')}</div>`;
    const lead = rows[0], lt = K().team(br, lead.team), gap = rows[1] ? lead.total - rows[1].total : 0;
    const body = `<div class="im-head">${kick(ctx(br, [after]), 'cue')}<h1 class="im-h one">DAY ${esc(n)} STANDINGS${prov ? '<span class="im-prov">PROVISIONAL</span>' : ''}</h1></div>
      <div class="im-mp"><span class="im-cap">LEADER</span><b class="im-msm">${esc(up(lt.name))}</b><span class="im-cap">${lead.total} PTS${gap ? ` · +${gap}` : ''}</span></div>${tbl}`;
    return frame(s, d, look, 'day', {
      bg: `<i class="im-wall" style="${P(backdrop(d, '', 0))}"></i><i class="im-shade full"></i><i class="im-lit tl"></i>`,
      parts: particles(40, 29, { cue: 0.4, w: 600 }), sweep: '12%', body,
      right: `<span class="im-cap">${esc(dy.played)} ${dy.played === 1 ? 'MATCH' : 'MATCHES'} IN TOTAL</span>`, foot: prov ? `${(dy.provisionalGames || []).length === 1 ? 'MATCH' : 'MATCHES'} ${(dy.provisionalGames || []).join(', ')} NOT CONFIRMED · POINTS CAN STILL CHANGE` : '',
    });
  };

  // ═════════ Champions: the word, the squad, the team band ═════════
  IM.brchampion = (s, d, look) => {
    const br = d.br, c = br.champion, st = br.standings || [];
    const id = c ? c.team : st[0] && st[0].team;
    if (!id) return empty(s, d, look, 'champ', 'CHAMPIONS', 'The champions show here at the end of the last match.');
    const t = K().team(br, id), row = st.find(r => r.team === id) || {};
    const POS = [[-10, 520, 560, 150, 'left'], [280, 580, 640, 110, 'left'], [1060, 580, 640, 110, 'right'], [1410, 520, 560, 150, 'right']];
    const art = POS.map(([l, w, h, b, rim], i) => `<div class="im-stand s${i + 1}" style="left:${l}px;bottom:${b}px;width:${w}px;height:${h}px;--i:${i}">${figure(`p${i + 1}`, { photo: t.photos && t.photos[i], kit: charPic(d, i + 4), rim, pose: i < 2 ? 1 : 0 })}</div>`).join('');
    const names = (t.players || []).slice(0, 4);
    const body = `<div class="im-wtitle">${kick([K().eventName(s), br.title].filter(Boolean).join(' · ') || 'FINAL STANDINGS')}<div class="im-ww">CHAMPIONS</div></div>
      <div class="im-emb"><i class="im-ring"></i><i class="im-embglow"></i><span class="im-embm">${mono(t, 'solid')}</span></div>
      <div class="im-names">${names.map((n, i) => `<span style="--i:${i}">${esc(up(n))}</span>`).join('')}</div>
      <div class="im-band"><div class="im-bnm">${mono(t, look === 'game' ? 'cue' : 'dark')}<span class="x">${esc(up(t.name))}</span><span class="tg">${esc(t.tag)}</span></div><div class="im-bst im-glass"><div class="im-bx hi">${num(row.total || 0)}<span>POINTS</span></div><div class="im-bx">${num(row.wins || 0)}<span>${esc(d.word.win)}</span></div><div class="im-bx">${num(row.elims || 0)}<span>${esc(d.word.elims)}</span></div></div></div>`;
    return frame(s, d, look, 'champ', {
      bg: `<div class="im-bgw"><i class="im-wall" style="${P(backdrop(d, '', 6))}"></i><i class="im-lit c"></i><i class="im-burst"></i></div><i class="im-rays"></i><i class="im-shade wt"></i>`,
      art: `<div class="im-art-l">${art}</div><i class="im-shade floor"></i>`,
      parts: particles(160, 7, { kind: 'shard', cue: 0.6, max: 8, y0: -200, h: 1000 }), sweep: '0%', body,
      right: `<span class="im-cap">FINAL STANDINGS</span>`, foot: [K().eventName(s), br.title].filter(Boolean).join(' · '),
    });
  };

  // ═════════ Top fraggers: five players, kills large ═════════
  const scope = d => { const st = d.stats || {}, pick = d.pick, gs = st.games || []; const g = (pick && pick.game && gs.find(x => x.n === pick.game)) || gs[gs.length - 1]; return { st, g }; };
  IM.brfraggers = (s, d, look) => {
    const br = d.br, { st, g } = scope(d), day = (d.pick && d.pick.scope === 'day') || K().Q.get('scope') === 'day';
    const list = ((day ? st.day : g && g.players) || []).slice().sort((a, b) => b.kills - a.kills || b.damage - a.damage).slice(0, 5);
    if (!list.length) return empty(s, d, look, 'frag', 'TOP FRAGGERS', 'After the first match saved from the game.');
    const cards = list.map((p, i) => { const f = K().playerOf(br, p.name) || { t: K().team(br, p.team), i: -1 };
      return `<div class="im-fc${i === 0 ? ' first' : ''}" style="--i:${i}"><i class="im-pcart" style="${P(backdrop(d, g ? g.map : '', i))}"></i><i class="im-pclt"></i><div class="im-pcfig">${figure(`f${i + 1}`, { photo: f.t.photos && f.t.photos[f.i], kit: charPic(d, i + 2), rim: i % 2 ? 'left' : 'right' })}</div><i class="im-pcfd"></i>${i === 0 ? '<i class="im-pcedge"></i>' : ''}<span class="im-rk">${i + 1}</span>
        <div class="im-pci"><div class="pts">${num(p.kills)} <small>${esc(d.word.elims)}</small></div><b class="nm">${esc(up(p.name))}</b><span class="tm">${mono(f.t, 'line')}${esc(up(f.t.name))}</span><div class="mini"><span><b>${esc(p.damage)}</b> DMG</span><span><b>${esc(p.knockouts)}</b> KNOCKS</span></div></div></div>`; }).join('');
    const body = `<div class="im-head">${kick(day ? ctx(br, [`AFTER ${br.played} MATCHES`]) : `${d.word.game} ${g ? g.n : ''} · ${up(g ? g.map : '')}`, 'cue')}<h1 class="im-h one">TOP FRAGGERS${day ? ' · DAY' : ''}</h1></div><div class="im-frag">${cards}</div>`;
    return frame(s, d, look, 'frag', {
      bg: `<i class="im-wall" style="${P(backdrop(d, g ? g.map : '', 2))}"></i><i class="im-shade full"></i><i class="im-lit c"></i>`,
      parts: particles(60, 13, { cue: 0.45 }), sweep: '30%', body, foot: `${d.word.elims}, THEN DAMAGE · FROM THE OBSERVER FEED`,
    });
  };

  // ═════════ Team of the match: four players with plates, the team band ═════════
  IM.brtom = (s, d, look) => {
    const br = d.br, { g } = scope(d);
    if (!g) return empty(s, d, look, 'tom', 'TEAM OF THE MATCH', 'After the first match saved from the game.');
    const best = g.results.slice().sort((a, b) => b.pts - a.pts)[0], t = K().team(br, best.team);
    const ps = g.players.filter(p => p.team === best.team).slice(0, 4), tt = (g.teams || []).find(x => x.team === best.team) || {};
    const POS = [[60, 400, 560, 230, 'left'], [470, 400, 600, 210, 'left'], [1050, 400, 600, 210, 'right'], [1460, 400, 560, 230, 'right']];
    const art = POS.map(([l, w, h, b, rim], i) => { const f = ps[i] ? (K().playerOf(br, ps[i].name) || { i: -1 }) : { i: i }; return `<div class="im-stand s${i + 1}" style="left:${l}px;bottom:${b}px;width:${w}px;height:${h}px;--i:${i}">${figure(`p${i + 1}`, { photo: t.photos && t.photos[f.i], kit: charPic(d, i), rim, pose: i % 2 })}</div>`; }).join('');
    const plates = ps.map((p, i) => `<div class="im-plate im-glass p${i + 1}" style="left:${POS[i][0] + 60}px;bottom:240px;--i:${i}"><b class="n">${esc(up(p.name))}</b><span class="s"><span><b>${esc(p.kills)}</b><em>${esc(d.word.elims)}</em></span><span><b>${esc(p.damage)}</b><em>DMG</em></span></span></div>`).join('');
    const body = `<div class="im-wtitle im-wsm">${kick(`${d.word.game} ${g.n} · ${up(g.map || '')}`)}<div class="im-ww im-wsm">TEAM OF THE MATCH</div></div>${plates}
      <div class="im-band"><div class="im-bnm">${mono(t, look === 'game' ? 'cue' : 'dark')}<span class="x">${esc(up(t.name))}</span><span class="tg">${esc(t.tag)}</span></div><div class="im-bst im-glass"><div class="im-bx"><b>#${esc(best.place)}</b><span>PLACE</span></div><div class="im-bx">${num(best.elims)}<span>${esc(d.word.elims)}</span></div><div class="im-bx hi">${num(best.pts)}<span>POINTS</span></div><div class="im-bx">${num(tt.damage || 0)}<span>DAMAGE</span></div></div></div>`;
    return frame(s, d, look, 'tom', {
      bg: `<div class="im-bgw"><i class="im-wall" style="${P(backdrop(d, g.map, 1))}"></i><i class="im-lit c"></i></div><i class="im-shade wt"></i>`,
      art: `<div class="im-art-l">${art}</div><i class="im-shade floor"></i>`,
      parts: particles(70, 5, { kind: 'shard', cue: 0.4, max: 6, y0: -200, h: 1000 }), sweep: '60%', body,
      right: `<span class="im-cap">MOST POINTS THIS MATCH</span>`, foot: [K().eventName(s), br.title].filter(Boolean).join(' · '),
    });
  };

  // ═════════ Player profile: the MVP system for one player's day ═════════
  IM.brprofile = (s, d, look) => {
    const br = d.br, st = d.stats || {}, who = (d.pick && d.pick.player) || K().Q.get('player') || (st.day && st.day[0] && st.day[0].name) || '';
    const p = (st.day || []).find(x => x.name === who);
    if (!p) return '';
    const f = K().playerOf(br, p.name) || { t: K().team(br, p.team), i: -1 }, t = f.t, day = st.day || [];
    const col = k => day.map(x => Number(x[k]) || 0);
    const g = x => Math.max(1, x.games || 1);
    const rows = [[d.word.elims, p.kills, col('kills')], ['DAMAGE', p.damage, col('damage')], ['KNOCKS', p.knockouts, col('knockouts')], ['ASSISTS', p.assists, col('assists')], ['AVG SURVIVAL', Math.round(p.survival / g(p)), day.map(x => Math.round(x.survival / g(x))), fmtT], ['LONGEST ELIM', p.maxKillDistance, col('maxKillDistance'), v => `${v} m`]];
    const body = `<div class="im-mvpb">${kick(`PLAYER PROFILE · ${p.games} ${p.games === 1 ? 'MATCH' : 'MATCHES'}${p.wins ? ` · ${p.wins} ${d.word.win}` : ''}`, 'cue')}
      <div class="im-mvph"><div><div class="im-h big" style="--nl:${Math.max(4, String(p.name).length)}">${esc(up(p.name))}</div><div class="im-mvt">${mono(t, 'line')}<b>${esc(up(t.name))}</b></div></div><div class="im-rate"><b>${esc(p.rating)}</b><span class="im-cap">MVP RATING</span></div></div>
      <div class="im-srows">${statRows(rows)}</div><div class="im-cap im-skey"><i class="a"></i>LOBBY AVERAGE <i class="b"></i>LOBBY BEST</div></div>`;
    return frame(s, d, look, 'prof', {
      bg: `<i class="im-amb mvp"></i><i class="im-wall half" style="${P(backdrop(d, '', 3))}"></i><i class="im-lit hero"></i><span class="im-ghost">${esc(up(t.tag))}</span>`,
      art: `<div class="im-hero">${figure('mvp', { photo: t.photos && t.photos[f.i], kit: charPic(d, 5), rim: 'right', pose: 0 })}</div><i class="im-shade mvp"></i>`,
      parts: particles(60, 19, { cue: 0.45, w: 1000 }), sweep: '26%', body, foot: 'NUMBERS FROM THE OBSERVER FEED',
    });
  };

  // ═════════ Match stats: every team's damage, knocks, heals and survival ═════════
  IM.brmstats = (s, d, look) => {
    const br = d.br, { g } = scope(d);
    if (!g) return '';
    const rows = (g.teams || []).slice().sort((a, b) => b.damage - a.damage), max = Math.max(1, ...rows.map(r => r.damage));
    const place = id => (g.results.find(r => r.team === id) || {}).place || '—';
    const rh = Math.max(26, Math.min(46, Math.floor(620 / Math.max(1, rows.length))));
    const tbl = `<div class="im-tbl ms" style="--rh:${rh}px"><div class="im-th"><span>#</span><span></span><span>TEAM</span><span>DAMAGE</span><span>PLACE</span><span>${esc(d.word.elims)}</span><span>KNOCKS</span><span>HEALS</span><span>SURVIVAL</span></div>${rows.slice(0, 20).map((r, i) => { const t = K().team(br, r.team); return `<div class="im-tr${i === 0 ? ' w' : ''}" style="--i:${i}"><span class="r">${i + 1}</span>${mono(t, 'line')}<span class="n">${esc(up(t.name))}</span><span class="bar"><i class="l" style="width:${(r.damage / max * 100).toFixed(1)}%"></i><b>${esc(r.damage)}</b></span><span class="c">${esc(place(r.team))}</span><span class="c">${esc(r.kills)}</span><span class="c">${esc(r.knockouts)}</span><span class="c">${esc(r.heal)}</span><span class="c">${fmtT(r.survival / 4)}</span></div>`; }).join('')}</div>`;
    const body = `<div class="im-head">${kick(`${up(g.map || '')} · RANKED BY DAMAGE`, 'cue')}<h1 class="im-h one">${esc(d.word.game)} ${esc(g.n)} STATS</h1></div>${tbl}`;
    return frame(s, d, look, 'ms', {
      bg: `<i class="im-wall" style="${P(backdrop(d, g.map, 2))}"></i><i class="im-shade full"></i><i class="im-lit tl"></i>`,
      parts: particles(40, 37, { cue: 0.4, w: 600 }), sweep: '14%', body, foot: 'TEAM TOTALS FROM THE OBSERVER FEED · SURVIVAL IS THE TEAM AVERAGE',
    });
  };

  // ═════════ Player vs player: two heroes, mirrored bars between ═════════
  IM.brpvp = (s, d, look) => {
    const br = d.br, { st, g } = scope(d), day = (d.pick && d.pick.scope === 'day') || K().Q.get('scope') === 'day' || !g;
    const list = ((day ? st.day : g && g.players) || []).slice().sort((a, b) => (b.rating || 0) - (a.rating || 0));
    const find = n => (n ? list.find(x => x.name === n) : null);
    const a = find(d.pick && d.pick.player) || find(K().Q.get('player')) || list[0];
    const b = find(d.pick && d.pick.vs) || find(K().Q.get('vs')) || list.find(x => x !== a);
    if (!a || !b) return empty(s, d, look, 'pvp', 'PLAYER VS PLAYER', 'After the first match saved from the game.');
    const side = p => K().playerOf(br, p.name) || { t: K().team(br, p.team), i: -1 };
    const fa = side(a), fb = side(b), gm = p => Math.max(1, p.games || 1);
    const rows = [[d.word.elims, p => p.kills, v => v], ['DAMAGE', p => p.damage, v => v], ['KNOCKS', p => p.knockouts, v => v], ['ASSISTS', p => p.assists, v => v], ['AVG SURVIVAL', p => p.survival / gm(p), fmtT], ['LONGEST ELIM', p => p.maxKillDistance, v => `${v} m`]];
    const bars = rows.map(([label, get, fmt], k) => { const va = Number(get(a)) || 0, vb = Number(get(b)) || 0, max = Math.max(1, va, vb);
      return `<div class="im-pvrow" style="--i:${k}"><b class="${va >= vb ? 'win' : ''}">${esc(fmt(Math.round(va)))}</b><span class="im-pvb l"><i style="width:${Math.round(va / max * 100)}%"></i></span><em>${esc(label)}</em><span class="im-pvb r"><i style="width:${Math.round(vb / max * 100)}%"></i></span><b class="${vb >= va ? 'win' : ''}">${esc(fmt(Math.round(vb)))}</b></div>`; }).join('');
    const name = (p, f, cls) => `<div class="im-pvn ${cls}"><b>${esc(up(p.name))}</b><span>${mono(f.t, 'line')}${esc(up(f.t.name))}</span><span class="im-cap">MVP RATING <em>${esc(p.rating)}</em></span></div>`;
    const body = `<div class="im-head c">${kick(day ? 'WHOLE DAY' : `${d.word.game} ${g.n} · ${up(g.map || '')}`, 'cue')}<h1 class="im-h one">PLAYER VS PLAYER</h1></div>${name(a, fa, 'a')}${name(b, fb, 'b')}<div class="im-pvs"><div class="im-vs">VS</div>${bars}</div>`;
    return frame(s, d, look, 'pvp', {
      bg: `<i class="im-wall" style="${P(backdrop(d, g ? g.map : '', 1))}"></i><i class="im-shade full"></i><i class="im-lit l2"></i><i class="im-lit r2"></i>`,
      art: `<div class="im-hero a">${figure('pa', { photo: fa.t.photos && fa.t.photos[fa.i], kit: charPic(d, 2), rim: 'right' })}</div><div class="im-hero b">${figure('pb', { photo: fb.t.photos && fb.t.photos[fb.i], kit: charPic(d, 3), rim: 'left' })}</div><i class="im-shade floor"></i>`,
      parts: particles(60, 27, { cue: 0.4 }), sweep: '48%', body, foot: 'NUMBERS FROM THE OBSERVER FEED',
    });
  };

  // ═════════ Drop map: the next match's map tilted, the flight path ═════════
  IM.brdrop = (s, d, look) => {
    const br = d.br, g = games(br).find(x => !(x.results && x.results.length)) || games(br)[0] || { n: 1, map: '' };
    const body = `<div class="im-ss drop">${kick(`${d.word.game} ${g.n} OF ${games(br).length}${g.startsAt ? ` · ${g.startsAt}` : ''}`, 'cue')}<h1 class="im-h im-ss-t">DROP<br>MAP</h1><div class="im-dropmap">${esc(up(g.map || 'TBC'))}</div>
      <div class="im-legend im-cap"><span><i class="pl"></i>FLIGHT PATH</span><span><i class="bl"></i>FIRST ZONE</span><span><i class="sf"></i>SAFE ZONE</span></div></div>`;
    const map = `<div class="im-plane3d drop"><i class="im-mapimg" style="${P(mapArt(d, g.map) || backdrop(d, g.map, 0))}"></i><i class="im-maplit"></i><i class="im-mapgrid"></i>
      <svg class="im-mapfx" viewBox="0 0 1300 1300"><circle class="z1" cx="760" cy="560" r="330"/><circle class="z2" cx="720" cy="600" r="150"/><path class="fp" d="M -100 1150 L 1400 120"/><path class="fw" d="M -100 1150 L 1400 120"/><g transform="translate(560 676)"><circle class="j" r="16"/><circle class="jr" r="34"/></g></svg></div>
      <div class="im-planeic"><svg viewBox="0 0 100 100"><path d="M50 4 C54 4 56 10 56 18 V40 L94 58 V66 L56 56 V80 L68 90 V96 L50 91 L32 96 V90 L44 80 V56 L6 66 V58 L44 40 V18 C44 10 46 4 50 4 Z"/></svg></div>`;
    return frame(s, d, look, 'drop', {
      bg: `<i class="im-amb"></i><i class="im-wall sky" style="${P(backdrop(d, g.map, 3))}"></i>${map}<i class="im-shade tb"></i><i class="im-shade ss"></i>`,
      parts: particles(70, 33, { cue: 0.35 }), sweep: '52%', body, foot: 'FLIGHT PATH FROM THE OBSERVER CLIENT',
    });
  };
})();
