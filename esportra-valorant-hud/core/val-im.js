/* VALORANT full screens in the Game and Esportra looks (18 Dec, approved mocks "immersive-game" and "immersive").
   The same layout system as the PUBG MOBILE looks (core/br-im.css: the .im frame, chrome, light, grain, particles,
   figures), with VALORANT's own identity on data-look:
   · game      VALORANT red #FF4655 on navy #0F1923 with off-white #ECE8E1, Barlow Condensed (stand-in for Riot's
               Tungsten/DIN), full-colour map splashes and agent art, tick rulers, corner brackets and notched cards.
               No Riot logo is drawn.
   · esportra  Esportra's stage black, ink and one rose cue, Poppins and JetBrains Mono; the art graded into the stage light.
   Each full-screen module keeps its current (classic) version: a page shows it when the look is classic (no ?look=
   and no layout.look, as before). Data is the room's own (teams, players, series, veto through HUD.vetoSteps, agent
   select through HUD.lockState, map records through HUD.withRecord, post-game through HUD.pg); pictures only from
   the catalog (map splashes and agent portraits, served from the engine's /art/ cache) and the teams' own logos.
   Redraws morph in place (HUD.morph): only a new element plays its entrance. Motion: transform, opacity and
   clip-path; nothing that moves carries a filter or blend. Load after hud.js (and postgame.js, bracket-presentation.js). */
(function () {
  const HUD = window.HUD;
  if (!HUD || !HUD.modules) return;
  const M = HUD.modules, E = HUD.el, Q = new URLSearchParams(location.search);
  const SHOW_EDIT = Q.get('preview') === '1' && Q.get('showEdit') === '1' && !!Q.get('editorKey');
  const IM = HUD.valIm = {};
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const up = v => String(v == null ? '' : v).toUpperCase();
  const pad2 = n => String(n).padStart(2, '0');
  const n0 = v => (Number.isFinite(+v) ? +v : 0);
  const has = v => v !== null && v !== undefined && v !== '' && !(typeof v === 'number' && !Number.isFinite(v));
  const dash = v => (has(v) ? esc(v) : '—');
  const agent = n => (n ? HUD.agent(n) : null);
  const mapA = n => (n ? HUD.mapA(n) : null);
  const mapName = n => up(HUD.mapName ? HUD.mapName(n) : n || 'TBD');
  const P = url => (url ? `--pic:url('${esc(url)}')` : '');
  const tag = (s, t) => esc((s.teams[t] && (s.teams[t].tag || s.teams[t].name)) || (t ? 'TEAM B' : 'TEAM A'));
  const tname = (s, t) => esc(up((s.teams[t] && (s.teams[t].name || s.teams[t].tag)) || (t ? 'TEAM B' : 'TEAM A')));
  const need = s => Math.max(1, Math.ceil((n0(s.event && s.event.bestOf) || 1) / 2));
  const SIDE = v => (v === 'ATK' ? 'ATTACK' : v === 'DEF' ? 'DEFENCE' : up(v));

  /** A team's logo, or an original monogram (a shape chosen by the tag and its first letter). Never a game logo. */
  const SHAPES = ['M50 4 L92 16 L92 52 C92 76 72 90 50 98 C28 90 8 76 8 52 L8 16 Z', 'M50 3 L93 27 L93 73 L50 97 L7 73 L7 27 Z', 'M22 4 H96 V78 L74 96 H4 V22 Z', 'M50 2 L98 50 L50 98 L2 50 Z', 'M4 8 H96 V64 L50 96 L4 64 Z', 'M50 4 A46 46 0 1 1 49.9 4 Z'];
  const hash = v => { let h = 7; for (const c of String(v)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  function mono(t, mode) {
    t = t || {};
    if (HUD.logoOk && HUD.logoOk(t.logo)) return `<span class="im-mono lg ${mode || ''}"><img src="${esc(t.logo)}" alt=""></span>`;
    const key = t.tag || t.name || '?', d = SHAPES[hash(key) % SHAPES.length];
    return `<span class="im-mono ${mode || 'line'}"><svg viewBox="0 0 100 100"><path class="f" d="${d}"/><path class="i" d="${d}" transform="translate(50 50) scale(.78) translate(-50 -50)"/><text x="50" y="66">${esc(String(key).charAt(0))}</text></svg></span>`;
  }
  const monoOf = (s, t) => mono(s.teams[t], t ? 'cue' : 'line');

  /** An agent (or the player's photo) as a lit figure: rim light, the art, a glow. `pos` and `size` place the art. */
  function figure(cls, src, o) {
    o = o || {};
    const st = src ? ` style="${P(src)}${o.size ? `;--bs:${o.size}` : ''}${o.pos ? `;--bp:${o.pos}` : ''}"` : '';
    return `<div class="im-fig vi-ag ${cls || ''} ${o.rim === 'left' ? 'l' : 'r'}${o.photo ? ' photo' : ''}"${o.style ? ` style="${o.style}"` : ''}><i class="im-glow"></i><i class="im-rim"${st}></i><i class="im-art"${st}></i></div>`;
  }
  const agentArt = p => { const A = p && agent(p.agent); return A ? A.full : ''; };
  const photoOr = p => (p && HUD.photoOk && HUD.photoOk(p.photo) ? p.photo : agentArt(p));

  /** Dust and sparks, placed once from a seed; the layer drifts as a whole (transform only). */
  function particles(n, seed, o) {
    o = o || {};
    let x = seed >>> 0 || 1;
    const r = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 100000) / 100000; };
    let out = '';
    for (let i = 0; i < n; i++) {
      const px = (o.x0 || 0) + r() * (o.w || 1920), py = (o.y0 || 0) + r() * (o.h || 1080), c = r() < (o.cue == null ? 0.3 : o.cue) ? 'c' : '', op = (0.15 + r() * 0.75).toFixed(2);
      const spark = o.kind === 'spark', w = spark ? 1.5 + r() * 2 : 1 + r() * 3.5, h = spark ? 10 + r() * 30 : w, rot = spark ? 20 + Math.floor(r() * 20) : 0;
      out += `<i class="${c}" style="left:${px.toFixed(0)}px;top:${py.toFixed(0)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;opacity:${op}${rot ? `;transform:rotate(${rot}deg)` : ''}"></i>`;
    }
    return `<div class="im-pt ${o.kind || 'dust'}">${out}</div>`;
  }

  // ── Chrome: the top bar, the footer and VALORANT's own marks ──
  const sponsorOf = (s, space) => { const x = space && s.airSpaces && s.airSpaces[space]; return x && x.name ? x : null; };
  function top(s, look, right) {
    const ev = esc(up(s.event && s.event.name));
    const left = look === 'game'
      ? `<i class="vi-mk"></i><span class="im-ev">${ev}</span><span class="vi-ticks">${'<i></i>'.repeat(10)}</span>`
      : `<img class="im-word" src="../core/brand/wordmark-white.png" alt="ESPORTRA"><i class="im-sep"></i><span class="im-ev">${ev}</span>`;
    const word = look === 'game' ? '<img class="vi-wm" src="../core/brand/wordmark-white.png" alt="ESPORTRA">' : '';
    return `<header class="im-top vi-top">${left}<span class="im-sp"></span>${right ? `<span class="im-trc">${right}</span>` : ''}${word}</header>`;
  }
  function bottom(s, line, space) {
    const sp = sponsorOf(s, space);
    const spons = sp ? `<span class="im-pres"><span class="im-pl">PRESENTED BY</span>${HUD.logoOk(sp.logo) ? `<img class="im-spl" src="${esc(sp.logo)}" alt="">` : `<span class="im-spn">${esc(up(sp.name))}</span>`}</span>` : '';
    return `<footer class="im-bot">${line ? `<span class="im-fl">${esc(up(line))}</span>` : ''}<i class="im-rule"></i>${spons}</footer>`;
  }
  const deco = look => (look === 'game' ? '<div class="im-deco vi-deco"><i class="vi-br a"></i><i class="vi-br b"></i><i class="vi-br c"></i><i class="vi-br d"></i><i class="vi-lbar"></i></div>' : '');
  const kick = (text, cls) => `<div class="im-kick ${cls || ''}"><i class="im-tick"></i>${esc(up(text))}</div>`;
  const live = text => `<span class="im-live">${esc(up(text))}</span>`;
  const capR = text => `<span class="im-cap">${esc(up(text))}</span>`;
  /** A backdrop: a map splash (or nothing), drifting slowly; light, shade and grain over it. */
  const bgArt = (url, cls) => `<div class="vi-bgw ${cls || ''}"><i class="vi-bga" style="${P(url)}"></i></div>`;
  function frame(s, look, name, o) {
    const fx = `<div class="im-fx">${o.parts || ''}${o.sweep === false ? '' : `<i class="im-sweep" style="--sx:${o.sweep || '0%'}"></i>`}<i class="im-vig"></i><i class="im-grain"></i></div>`;
    return `<div class="im vim vif-${name}" data-look="${look}"><div class="im-bg">${o.bg || ''}</div>${o.art || ''}${fx}<div class="im-body">${o.body || ''}</div>${top(s, look, o.right)}${bottom(s, o.foot, o.space)}${deco(look)}</div>`;
  }
  const lit = (x, y) => `<i class="im-lit" style="--x:${x};--y:${y}"></i><i class="vi-bloom" style="--x:${x};--y:${y}"></i>`;
  const evLine = s => [s.event && s.event.name, s.event && s.event.stage, s.event && s.event.bestOf ? `BEST OF ${s.event.bestOf}` : ''].filter(Boolean).join(' · ');
  const curMap = s => (s.map && s.map.name) || ((s.series || [])[0] || {}).map || '';
  const seriesLine = s => `SERIES ${n0(s.teams[0].series)}–${n0(s.teams[1].series)}`;
  const diamonds = (s, t, hi) => Array.from({ length: need(s) }, (_, i) => `<i class="vi-dia${i < n0(s.teams[t].series) ? ` on${hi ? ' cue' : ''}` : ''}"></i>`).join('');
  const sideTag = (v, cls) => (v === 'ATK' || v === 'DEF' ? `<span class="vi-side ${v === 'ATK' ? 'atk' : 'def'} ${cls || ''}">${v}</span>` : '');
  /** The team's record from the event's standings ([name, W–L, maps, ±]), when the event has one. */
  const recordOf = (s, t) => { const T = s.teams[t] || {}; const r = (s.standings || []).find(x => Array.isArray(x) && [up(T.name), up(T.tag)].includes(up(x[0]))); return r ? r[1] : ''; };
  const all = s => s.players.flatMap((ps, t) => (ps || []).slice(0, 5).map((p, i) => ({ ...p, t, i })));
  const byAcs = list => { const acs = list.some(p => n0(p.acs) > 0); return list.slice().sort((a, b) => (acs ? n0(b.acs) - n0(a.acs) : n0(b.k) - n0(a.k)) || n0(a.d) - n0(b.d)); };
  /** Both teams' players who have an agent, best first and alternating sides (A1, B1, A2, B2, …), one per agent. */
  const cast = s => {
    const side = [0, 1].map(t => byAcs((s.players[t] || []).slice(0, 5).map((p, i) => ({ ...p, t, i }))).filter(p => agent(p.agent)));
    const out = [], seen = new Set();
    for (let k = 0; k < 5; k++) for (const t of [0, 1]) { const p = side[t][k]; if (p && !seen.has(up(p.agent))) { seen.add(up(p.agent)); out.push(p); } }
    return out;
  };
  /** The hero of a scene screen: Starting soon, Break and Ending each take the next agent of the cast, moved on by
      three for every map, so consecutive scene screens (and the same screen on the next map) never repeat a hero. */
  const SCENE = { starting: 0, brb: 1, ending: 2 };
  const sceneHero = (s, mode) => { const c = cast(s); if (!c.length) return null; const map = Math.max(0, (n0(s.map && s.map.number) || 1) - 1); return c[((SCENE[mode] || 0) + 3 * map) % c.length]; };
  /** The player in the spotlight (Player profile), so other screens can leave that hero to it. */
  const spotlit = s => { const sp = s.spotlight || {}; return (s.players[sp.team] || [])[sp.player] || null; };

  // ═════════ Starting soon · Break · Ending (hero mock: Starting soon) ═════════
  const WORDS = { starting: ['STARTING', 'SOON', 'BROADCAST BEGINS', 'LIVE SOON'], brb: ['BE RIGHT', 'BACK', 'WE RETURN', 'BREAK'], ending: ['THANKS FOR', 'WATCHING', 'SEE YOU NEXT TIME', 'FINAL'] };
  IM.holding = (s, look) => {
    const mode = Q.get('mode') || document.body.dataset.mode || (s.holding && s.holding.mode) || 'starting';
    const W = WORDS[mode] || WORDS.starting, h = s.holding || {};
    const left = h.target ? Math.max(0, Math.ceil((h.target - HUD.now()) / 1000)) : n0(h.minutes) * 60;
    const mm = pad2(Math.min(99, Math.floor(left / 60))), ss = pad2(left % 60);
    const at = h.target ? new Date(h.target) : null;
    const series = (s.series || []).filter(x => x && x.map);
    const msg = h.mode === mode && h.message ? h.message : '';
    const clock = mode === 'ending'
      ? `<div class="im-count vi-count fin"><span class="d">${n0(s.teams[0].series)}</span><span class="vi-dash"></span><span class="d">${n0(s.teams[1].series)}</span></div><div class="im-cap vi-cl">FINAL · ${tag(s, 0)} ${n0(s.teams[0].series)}–${n0(s.teams[1].series)} ${tag(s, 1)}</div>`
      : `<div class="im-count vi-count"><span class="d">${mm}</span><span class="col"><i></i><i></i></span><span class="d">${ss}</span></div><div class="im-cap vi-cl">${esc([W[2], at ? `${pad2(at.getHours())}:${pad2(at.getMinutes())}` : '', ...series.map(x => mapName(x.map))].filter(Boolean).join(' · '))}</div>`;
    const team = t => `<div class="vi-vt">${monoOf(s, t)}<div><b class="vi-tn">${tname(s, t)}</b><span class="im-cap">${esc([s.teams[t].tag, recordOf(s, t)].filter(Boolean).join(' · '))}</span></div></div>`;
    const pool = series.length ? `<div class="vi-pool"><span class="im-cap">${mode === 'ending' ? 'MAPS PLAYED' : 'MAP POOL TONIGHT'}</span><div class="vi-maps">${series.slice(0, 5).map((x, i) => { const Mm = mapA(x.map); const cur = mode !== 'ending' && i === (n0(s.map && s.map.number) || 1) - 1;
      return `<div class="vi-mp${cur ? ' cur' : ''}" style="--i:${i}"><i class="vi-mpa" style="${P(Mm && Mm.list)}"></i><i class="vi-mps"></i><span class="im-cap">MAP ${i + 1}</span><b>${mapName(x.map)}</b></div>`; }).join('')}</div></div>` : '';
    const f = sceneHero(s, mode);
    return frame(s, look, 'hold', {
      bg: `${bgArt((mapA(curMap(s)) || {}).splash)}${lit('78%', '12%')}<i class="vi-glow r"></i>`,
      art: `${f ? `<div class="vi-hero r" data-agent="${esc(up(f.agent))}">${figure('hero', agentArt(f), { rim: 'right', size: 'auto 118%', pos: '50% 0%' })}</div>` : ''}<i class="im-shade vi-ss"></i><i class="im-shade vi-floor"></i>`,
      parts: particles(90, 7, { cue: 0.3 }), sweep: '0%',
      body: `<div class="vi-hl">${kick(evLine(s).replace(/^[^·]*· /, '') || W[3], 'cue')}<h1 class="im-h vi-hh">${W[0]}<br>${W[1]}</h1>${msg ? `<div class="im-cap vi-msg">${esc(up(msg))}</div>` : ''}${clock}</div>
        <div class="vi-vs im-glass vi-cut">${team(0)}<b class="vi-vsw">VS</b>${team(1)}</div>${pool}`,
      right: live(W[3]), foot: [s.event && s.event.handle, s.event && s.event.site].filter(Boolean).join(' · '),
    });
  };

  // ═════════ Map veto (hero mock) ═════════
  IM.veto = (s, look) => {
    const bo = n0(s.event.bestOf) || 3, steps = HUD.vetoSteps(s.veto, bo, s.vetoOrder, s.vetoTurn, s.vetoFirst);
    const first = (steps.find(x => x.team === 0 || x.team === 1) || { team: 0 }).team;
    const n = steps.length, gap = 16, w = Math.floor((1776 - (n - 1) * gap) / (n + 1));
    const cap = HUD.vetoCaption ? HUD.vetoCaption(s, steps) : '';
    const card = st => {
      const T = st.team === 0 || st.team === 1 ? s.teams[st.team] : null, no = pad2(st.i + 1);
      const kind = st.action === 'ban' ? 'ban' : st.action === 'decider' ? 'dec' : 'pick', label = kind === 'dec' ? 'DECIDER' : kind === 'pick' ? 'PICK' : 'BAN';
      const big = kind === 'dec' ? ' big' : '';
      if (st.state !== 'done') {
        const now = st.state === 'now', word = now ? (T ? `${esc(T.tag)} ${st.action === 'pick' ? 'PICKING' : 'BANNING'}` : 'DECIDER') : kind === 'dec' ? 'LAST MAP STANDING' : 'UP NEXT';
        return `<div class="vi-vc open ${now ? 'now' : 'next'} ${kind}${big}" style="--i:${st.i}"><i class="vi-vart"></i><i class="vi-vsh"></i><span class="vi-no im-cap">${no}</span><span class="vi-stamp">${label}</span><b class="vi-vmn">${word}</b><div class="vi-vft">${T ? `${mono(T, st.team ? 'cue' : 'line')}<span><b>${esc(T.tag)}</b><em>${now ? 'CHOOSING NOW' : 'WAITING'}</em></span>` : `<span><b>DECIDER</b><em>${now ? 'CHOOSING NOW' : 'WAITING'}</em></span>`}</div></div>`;
      }
      const Mm = mapA(st.map), mapNo = (s.series || []).findIndex(x => up(x.map) === up(st.map)) + 1;
      const by = st.sideTeam === 0 || st.sideTeam === 1 ? s.teams[st.sideTeam] : T ? s.teams[1 - st.team] : null;
      const side = st.side ? (by ? `${esc(by.tag)} ${SIDE(st.side)}` : `${SIDE(st.side)} FIRST`) : st.sideBy !== undefined ? `${tag(s, st.sideBy)} CHOOSING SIDE` : '';
      const note = kind === 'ban' ? 'BANNED' : [mapNo ? (kind === 'pick' ? `PICKED · MAP ${mapNo}` : `MAP ${mapNo}`) : kind === 'pick' ? 'PICKED' : '', side].filter(Boolean).join(' · ');
      const who = T ? `${mono(T, st.team ? 'cue' : 'line')}<span><b>${esc(T.tag)}</b><em>${note}</em></span>` : `<span class="vi-dno">${mapNo || '—'}</span><span><b>Decider</b><em>${note}</em></span>`;
      return `<div class="vi-vc ${kind}${big}" style="--i:${st.i}"><i class="vi-vart" style="${P(Mm && Mm.splash)}"></i><i class="vi-vsh"></i>${kind === 'ban' ? '<i class="vi-strike"></i>' : ''}<span class="vi-no im-cap">${no}</span><span class="vi-stamp">${label}</span><b class="vi-vmn">${mapName(st.map)}</b><div class="vi-vft">${who}</div></div>`;
    };
    const head = t => `<div class="vi-vh ${t ? 'r' : 'l'}"><div><b class="vi-tn">${tname(s, t)}</b><span class="im-cap">TEAM ${t ? 'B' : 'A'}${t === first ? ' · WENT FIRST' : ''}</span></div>${monoOf(s, t)}</div>`;
    const cur = (s.series || [])[Math.max(0, n0(s.map && s.map.number) - 1)] || (s.series || [])[0];
    return frame(s, look, 'veto', {
      bg: `${bgArt((mapA(curMap(s)) || {}).splash, 'dim')}${lit('70%', '8%')}`,
      art: '<i class="im-shade vi-vtb"></i><i class="vi-floorgrid"></i>',
      parts: particles(40, 11, { cue: 0.4, h: 600 }), sweep: '40%',
      body: `<div class="im-head vi-head">${kick([s.event.stage, `BEST OF ${bo}`, cap].filter(Boolean).join(' · '), 'cue')}<h1 class="im-h">MAP VETO</h1></div>
        <div class="vi-vhs">${head(0)}<i class="vi-vdiv"></i>${head(1)}</div>
        <div class="vi-vrow" style="--w:${w}px;--g:${gap}px">${steps.map(card).join('')}</div>`,
      right: live('LIVE'), foot: [seriesLine(s), cur ? `MAP ${(s.series || []).indexOf(cur) + 1} ${mapName(cur.map)}` : ''].filter(Boolean).join(' · '), space: 'map-veto',
    });
  };

  // ═════════ Agent select (hero mock) ═════════
  IM.lineups = (s, look, c) => {
    const states = s.players.map(t => (t || []).slice(0, 5).map(HUD.lockState));
    const key = JSON.stringify(states);
    if (c.lockKey !== key) { c.just = c.lockKey ? states.map((t, i) => t.map((x, j) => x === 'locked' && JSON.parse(c.lockKey)[i] && JSON.parse(c.lockKey)[i][j] !== 'locked')) : null; c.lockKey = key; }
    const col = t => (s.players[t] || []).slice(0, 5).map((p, j) => {
      const A = agent(p.agent), st = states[t][j], just = c.just && c.just[t] && c.just[t][j];
      const word = st === 'locked' ? 'LOCKED' : st === 'choosing' ? 'CHOOSING' : 'PICKING';
      return `<div class="vi-pc ${st}${just ? ' just' : ''} ${t ? 'b' : 'a'}" style="--i:${t * 5 + j}"><i class="vi-pcbg"></i>${A ? figure('pcf', photoOr({ ...p, photo: '' }) || A.full, { rim: t ? 'right' : 'left', size: 'auto 128%', pos: '50% 8%' }) : ''}<i class="vi-pcsh"></i>
        <span class="vi-pch im-cap"><span>${word}</span><span>${j + 1}</span></span><div class="vi-pcn"><b>${esc(up(p.name || `PLAYER ${j + 1}`))}</b><span class="im-cap">${A ? esc(up(A.name)) + (st === 'choosing' ? '?' : '') : '—'}</span></div><i class="vi-pcl"></i></div>`;
    }).join('');
    const locked = t => states[t].filter(x => x === 'locked').length;
    const head = t => `<div class="vi-lh ${t ? 'r' : 'l'}">${monoOf(s, t)}<div><span class="vi-lhn"><b class="vi-tn">${tname(s, t)}</b>${sideTag(s.teams[t].side)}</span><span class="im-cap">${locked(t)} OF ${states[t].length || 5} LOCKED</span></div></div>`;
    const Mm = mapA(s.map && s.map.name), no = n0(s.map && s.map.number) || 1;
    const mid = `<div class="vi-lm"><i class="vi-lma" style="${P(Mm && (Mm.tall || Mm.splash))}"></i><i class="vi-lms"></i><span class="im-cap cue vi-lmt">AGENT SELECT</span><span class="im-cap vi-lmn">MAP ${no} OF ${n0(s.event.bestOf) || 1}</span><b class="vi-lmm">${mapName(s.map && s.map.name)}</b>
      <div class="vi-lsc"><b>${n0(s.teams[0].series)}</b><i class="vi-colon"></i><b class="cue">${n0(s.teams[1].series)}</b></div><span class="im-cap">SERIES</span><div class="vi-dias"><span>${diamonds(s, 0)}</span><span>${diamonds(s, 1, true)}</span></div></div>`;
    return frame(s, look, 'agents', {
      bg: `${bgArt((Mm || {}).splash, 'dim blur')}${lit('50%', '20%')}`,
      art: '<i class="im-shade vi-vtb"></i>', parts: particles(50, 5, { cue: 0.35 }), sweep: '60%',
      body: `${head(0)}${head(1)}<div class="vi-lrow"><div class="vi-lc a">${col(0)}</div>${mid}<div class="vi-lc b">${col(1)}</div></div>`,
      right: live('LIVE'), foot: [s.event.stage, `BEST OF ${n0(s.event.bestOf) || 1}`, seriesLine(s)].filter(Boolean).join(' · '), space: 'agent-select',
    });
  };

  // ═════════ Map result (hero mock) ═════════
  const roundsBySide = (s, t, side) => (s.rounds || []).filter((r, i) => r && r.w === t && HUD.sideOf(s, t, i + 1) === side).length;
  IM.mapresult = (s, look) => {
    s = HUD.withRecord(s);
    const [a, b] = s.teams.map(t => n0(t.score)), w = a === b ? 1 : a > b ? 0 : 1, l = 1 - w, T = s.teams[w];
    const map = mapName(s.map && s.map.name), no = n0(s.map && s.map.number) || 1;
    const won = n0(s.teams[w].series), lost = n0(s.teams[l].series), done = won >= need(s);
    const next = (s.series || [])[no], narr = done ? 'WIN THE SERIES' : won === lost ? (next && next.pick === -1 ? 'FORCE THE DECIDER' : 'LEVEL THE SERIES') : won > lost ? `LEAD THE SERIES ${won}–${lost}` : `CLOSE IT TO ${won}–${lost}`;
    const nextLine = done ? `${tag(s, w)} WIN ${won}–${lost}` : next && next.map ? `${next.pick === -1 ? 'DECIDER' : 'MAP ' + (no + 1)} NEXT: ${mapName(next.map)}` : '';
    const team = (s.players[w] || []).slice(0, 5), mvp = byAcs(all(s))[0], MA = mvp ? agent(mvp.agent) : null;
    const order = byAcs(team.map((p, i) => ({ ...p, i }))).map(p => p.i);
    // The squad stands right of the score's reserved area (--mrx, per look) and behind the stats bar (the squad box
    // ends at its top), so no agent ever covers a number. [centre % of the squad box, top, width, height, z]
    const POS = [[47, 70, 560, 940, 5], [30, 120, 500, 860, 4], [64, 110, 500, 860, 3], [25, 60, 540, 780, 2], [80, 40, 480, 780, 1]];
    const figs = order.map((pi, k) => { const p = team[pi]; const src = agentArt(p); if (!src) return ''; const [cx, y, fw, fh, z] = POS[k];
      return `<div class="vi-st" style="left:calc(${cx}% - ${fw / 2}px);top:${y}px;width:${fw}px;height:${fh}px;z-index:${z};--i:${k}">${figure('rf' + k, src, { rim: k % 2 ? 'left' : 'right', size: 'auto 100%', pos: '50% 0%' })}</div>`; }).join('');
    const S = s.teamStats || [{}, {}], st = (t, k) => (S[t] && has(S[t][k]) ? n0(S[t][k]) : null);
    const pair = (x, y) => (has(x) ? `<b>${esc(x)}</b><small>/ ${dash(y)}</small>` : '<b>—</b>');
    const rounds = (s.rounds || []).length > 0;
    const cell = (label, v) => `<div class="vi-rs"><span class="im-cap">${label}</span><div class="vi-rv">${v}</div></div>`;
    const mvpCell = mvp ? `<div class="vi-mvp">${MA ? `<i class="vi-mvpi" style="${P(MA.icon)}"></i>` : ''}<div><span class="im-cap cue">MAP MVP${MA ? ` · ${esc(up(MA.name))}` : ''}</span><b class="vi-mvpn">${esc(up(mvp.name))}</b><span class="im-cap">${esc([n0(mvp.acs) > 0 ? `${mvp.acs} ACS` : '', `${n0(mvp.k)} / ${n0(mvp.d)} / ${n0(mvp.a)}`].filter(Boolean).join(' · '))}</span></div></div>` : '';
    return frame(s, look, 'result', {
      bg: `${bgArt((mapA(s.map && s.map.name) || {}).splash)}${lit('70%', '25%')}`,
      art: `<div class="vi-squad mr">${figs}</div><i class="im-shade vi-ss2"></i><i class="im-shade vi-floor"></i>`,
      parts: particles(70, 21, { kind: 'spark', cue: 0.6, x0: 900, w: 1000, h: 900 }), sweep: '30%',
      body: `<div class="vi-mr">${kick(`MAP ${no} · ${map} · FINAL`, 'cue')}<div class="vi-wt">${mono(T, 'cue')}<div><b class="vi-wn">${esc(up(T.name || T.tag))}</b><span class="im-cap">${esc(`TAKE ${map} · ${narr}`)}</span></div></div>
        <div class="vi-sc"><span class="w">${Math.max(a, b)}</span><i class="vi-sl"></i><span class="l">${Math.min(a, b)}</span></div>
        <div class="vi-ser"><span class="im-cap">SERIES</span><b>${tag(s, 0)}</b>${diamonds(s, 0)}<b class="vi-sn">${n0(s.teams[0].series)}–${n0(s.teams[1].series)}</b>${diamonds(s, 1, true)}<b>${tag(s, 1)}</b>${nextLine ? `<span class="im-cap">· ${esc(nextLine)}</span>` : ''}</div></div>
        <div class="vi-rbar im-glass">${mvpCell}${cell('FIRST BLOODS', pair(st(w, 'firstKills'), st(l, 'firstKills')))}${cell('PISTOL ROUNDS', pair(st(w, 'pistols'), st(l, 'pistols')))}${cell('CLUTCHES', pair(st(w, 'clutches'), st(l, 'clutches')))}
        ${cell('ATTACK · DEFENCE', rounds ? `<b>${roundsBySide(s, w, 'ATK')}</b><small>–${roundsBySide(s, l, 'ATK')}</small><b class="sp">${roundsBySide(s, w, 'DEF')}</b><small>–${roundsBySide(s, l, 'DEF')}</small>` : '<b>—</b>')}</div>`,
      right: capR('MAP RESULT'), foot: evLine(s), space: 'victory',
    });
  };

  // ═════════ Match intro ═════════
  IM.intro = (s, look) => {
    const series = (s.series || []).filter(x => x && x.map), cur = (n0(s.map && s.map.number) || 1) - 1;
    const side = t => { const f = byAcs((s.players[t] || []).slice(0, 5)).find(p => agent(p.agent));
      return `<div class="vi-is ${t ? 'r' : 'l'}">${f ? `<div class="vi-isf">${figure('i' + t, agentArt(f), { rim: t ? 'left' : 'right', size: 'auto 110%', pos: '50% 0%' })}</div>` : ''}<div class="vi-isb">${mono(s.teams[t], t ? 'cue' : 'line')}<b class="vi-itn">${tname(s, t)}</b><span class="im-cap">${esc([s.teams[t].tag, recordOf(s, t)].filter(Boolean).join(' · '))}</span></div></div>`; };
    const maps = series.length ? `<div class="vi-imaps">${series.map((x, k) => { const Mm = mapA(x.map), done = x.winner === 0 || x.winner === 1;
      const what = done ? `${tag(s, x.winner)} ${(x.score || []).join('–')}` : k === cur ? 'LIVE' : x.pick === 0 || x.pick === 1 ? `${tag(s, x.pick)} PICK` : 'DECIDER';
      return `<div class="vi-mp${k === cur && !done ? ' cur' : ''}" style="--i:${k}"><i class="vi-mpa" style="${P(Mm && Mm.list)}"></i><i class="vi-mps"></i><span class="im-cap">MAP ${k + 1}</span><b>${mapName(x.map)}</b><em class="im-cap">${esc(what)}</em></div>`; }).join('')}</div>` : '';
    return frame(s, look, 'intro', {
      bg: `${bgArt((mapA(curMap(s)) || {}).splash, 'dim')}${lit('50%', '30%')}`,
      art: `${side(0)}${side(1)}<i class="im-shade vi-floor"></i>`, parts: particles(60, 13, { cue: 0.35 }), sweep: '45%',
      body: `<div class="im-head c vi-ih">${kick(evLine(s), 'cue')}<h1 class="im-h">${esc(up(s.event.stage || 'MATCH'))}</h1></div><b class="vi-ivs">VS</b>${maps}`,
      right: live('LIVE'), foot: [s.event.handle, s.event.site].filter(Boolean).join(' · '),
    });
  };

  // ═════════ Series ═════════
  IM.series = (s, look) => {
    const series = (s.series || []).filter(x => x && x.map), cur = (n0(s.map && s.map.number) || 1) - 1;
    const cards = series.map((x, k) => { const Mm = mapA(x.map), done = x.winner === 0 || x.winner === 1, isLive = !done && k === cur;
      const sc = isLive ? [n0(s.teams[0].score), n0(s.teams[1].score)] : x.score || null;
      const pk = x.pick === 0 || x.pick === 1 ? `${tag(s, x.pick)} PICK` : 'DECIDER';
      return `<div class="vi-sc2${done ? ' done' : ''}${isLive ? ' live' : ''}${!done && !isLive ? ' wait' : ''}" style="--i:${k}"><i class="vi-sca" style="${P(Mm && Mm.splash)}"></i><i class="vi-scs"></i><span class="im-cap vi-sno">MAP ${k + 1}</span>${isLive ? '<span class="vi-tag cue">LIVE</span>' : ''}
        <b class="vi-scm">${mapName(x.map)}</b><span class="im-cap">${pk}</span><div class="vi-scr">${[0, 1].map(t => `<span class="${done && x.winner !== t ? 'lo' : ''}${done && x.winner === t ? ' hi' : ''}"><em>${tag(s, t)}</em><b>${sc ? n0(sc[t]) : '—'}</b></span>`).join('')}</div></div>`; }).join('');
    return frame(s, look, 'series', {
      bg: `${bgArt((mapA(curMap(s)) || {}).splash, 'dim')}${lit('50%', '0%')}`, art: '<i class="im-shade vi-vtb"></i>', parts: particles(40, 17), sweep: '55%',
      body: `<div class="im-head vi-head">${kick(evLine(s).replace(/^[^·]*· /, ''), 'cue')}<h1 class="im-h">SERIES</h1></div>
        <div class="vi-sbig">${monoOf(s, 0)}<b class="vi-tn">${tname(s, 0)}</b><b class="vi-sbn">${n0(s.teams[0].series)}<i class="vi-colon"></i>${n0(s.teams[1].series)}</b><b class="vi-tn">${tname(s, 1)}</b>${monoOf(s, 1)}</div>
        <div class="vi-scards" style="--n:${Math.max(1, series.length)}">${cards || '<p class="im-none">The maps show here once the veto has picked them.</p>'}</div>`,
      right: capR('SERIES'), foot: evLine(s),
    });
  };

  // ═════════ Standings ═════════
  IM.standings = (s, look) => {
    const rows = (s.standings || []).filter(Array.isArray).slice(0, 10);
    const team = name => s.teams.find(t => [up(t.name), up(t.tag)].includes(up(name)));
    const top = byAcs(all(s))[0];
    // The hero is the leading team's best player, leaving the player in the spotlight to Player profile; a leader
    // not playing in this room shows the map's art alone.
    const lead = rows[0] ? s.teams.indexOf(team(rows[0][0])) : -1, spot = spotlit(s);
    const leadCast = lead >= 0 ? cast(s).filter(p => p.t === lead) : [];
    const hero = leadCast.find(p => !spot || up(p.agent) !== up(spot.agent)) || leadCast[0] || null;
    const tr = (r, i) => { const T = team(r[0]) || { name: r[0], tag: r[0] };
      return `<div class="vi-tr${i === 0 ? ' top' : ''}" style="--i:${i}"><span class="vi-r">${pad2(i + 1)}</span>${mono(T, i === 0 ? 'cue' : 'line')}<span class="vi-n">${esc(up(r[0]))}</span><span class="vi-c">${dash(r[1])}</span><span class="vi-c">${dash(r[2])}</span><span class="vi-c${String(r[3]).startsWith('-') ? ' neg' : ''}">${dash(r[3])}</span></div>`; };
    return frame(s, look, 'stand', {
      bg: `${bgArt((mapA(curMap(s)) || {}).splash, hero ? 'dim' : '')}${lit('80%', '30%')}`,
      art: `${hero ? `<div class="vi-hero r vi-small" data-agent="${esc(up(hero.agent))}">${figure('hero', photoOr(hero), { rim: 'right', size: 'auto 112%', pos: '50% 0%', photo: HUD.photoOk(hero.photo) })}</div>` : ''}<i class="im-shade vi-ss"></i><i class="im-shade vi-floor"></i>`,
      parts: particles(40, 23), sweep: '20%',
      body: `<div class="im-head vi-head">${kick(s.event.name || '', 'cue')}<h1 class="im-h">STANDINGS</h1></div>
        <div class="vi-tbl"><div class="vi-th"><span>#</span><span></span><span>TEAM</span><span>W–L</span><span>MAPS</span><span>RND ±</span></div>${rows.map(tr).join('') || '<p class="im-none">Add the standings in Match data › Event data.</p>'}</div>
        ${top ? `<div class="vi-race im-glass vi-cut"><span class="im-cap cue">EVENT MVP RACE</span><b class="vi-rn">${esc(up(top.name))}</b><span class="im-cap">${esc([tname(s, top.t), n0(top.acs) > 0 ? `${top.acs} ACS` : `${n0(top.k)} KILLS`].join(' · '))}</span></div>` : ''}`,
      right: capR('STANDINGS'), foot: evLine(s),
    });
  };

  // ═════════ Player profile ═════════
  IM.profile = (s, look) => {
    const sp = s.spotlight || {}, p = s.players[sp.team] && s.players[sp.team][sp.player];
    if (!p) return frame(s, look, 'prof', { bg: '', body: `<div class="im-head vi-head">${kick(s.event.stage || '')}<h1 class="im-h">PLAYER</h1></div><p class="im-none">Pick a player in Air.</p>` });
    const A = agent(p.agent), T = s.teams[sp.team] || {}, se = sp.season || {};
    const tiles = [[p.acs, 'ACS THIS MAP'], [`${n0(p.k)}/${n0(p.d)}/${n0(p.a)}`, 'K / D / A'], [p.adr, 'ADR'], [se.rating, 'EVENT RATING'], [se.kpr, 'KILLS PER ROUND'], [se.clutches, 'CLUTCHES WON']];
    return frame(s, look, 'prof', {
      bg: `${bgArt((mapA(curMap(s)) || {}).splash)}${lit('72%', '20%')}<i class="vi-glow r"></i>`,
      art: `${photoOr(p) ? `<div class="vi-hero r" data-agent="${esc(up(p.agent))}">${figure('hero', photoOr(p), { rim: 'right', size: HUD.photoOk(p.photo) ? 'cover' : 'auto 118%', pos: '50% 0%', photo: HUD.photoOk(p.photo) })}</div>` : ''}<i class="im-shade vi-ss"></i><i class="im-shade vi-floor"></i>`,
      parts: particles(60, 29, { cue: 0.35 }), sweep: '10%',
      body: `<div class="vi-pf">${kick([T.name, A && A.role].filter(Boolean).join(' · '), 'cue')}<div class="vi-pfn">${mono(T, sp.team ? 'cue' : 'line')}<h1 class="im-h big">${esc(up(p.name))}</h1></div><span class="im-cap">${esc([A && up(A.name), s.event.stage].filter(Boolean).join(' · '))}</span>
        <div class="vi-tiles">${tiles.map(([v, l], i) => `<div class="vi-tile" style="--i:${i}"><b>${dash(v)}</b><span class="im-cap">${l}</span></div>`).join('')}</div>${sp.quote ? `<p class="vi-q">“${esc(sp.quote)}”</p>` : ''}</div>`,
      right: capR('PLAYER SPOTLIGHT'), foot: evLine(s),
    });
  };

  // ═════════ Champion ═════════
  IM.champion = (s, look) => {
    const w = s.champion && s.champion.team >= 0 ? s.champion.team : n0(s.teams[0].series) === n0(s.teams[1].series) ? (n0(s.teams[0].score) >= n0(s.teams[1].score) ? 0 : 1) : n0(s.teams[0].series) > n0(s.teams[1].series) ? 0 : 1;
    const T = s.teams[w], L = s.teams[1 - w], team = (s.players[w] || []).slice(0, 5);
    const POS = [[750, 70, 420, 700], [500, 110, 390, 660], [1030, 110, 390, 660], [260, 150, 370, 620], [1290, 150, 370, 620]];
    const order = byAcs(team.map((p, i) => ({ ...p, i })));
    const figs = order.map((p, k) => { const src = photoOr(p); if (!src || !POS[k]) return ''; const [x, y, fw, fh] = POS[k];
      return `<div class="vi-st" style="left:${x}px;top:${y}px;width:${fw}px;height:${fh}px;z-index:${5 - k};--i:${k}">${figure('cf' + k, src, { rim: k % 2 ? 'left' : 'right', size: 'auto 100%', pos: '50% 0%', photo: HUD.photoOk(p.photo) })}</div>`; }).join('');
    return frame(s, look, 'champ', {
      bg: `${bgArt((mapA(curMap(s)) || {}).splash, 'dim')}<i class="im-burst"></i>`, art: `<i class="im-rays"></i><div class="vi-squad c">${figs}</div><i class="im-shade vi-floor hi"></i>`,
      parts: particles(140, 3, { kind: 'spark', cue: 0.55, h: 1000 }), sweep: '0%',
      body: `<div class="vi-ch">${kick(`${s.event.name || ''} · CHAMPIONS`, 'cue')}<div class="vi-chw">${mono(T, 'cue')}<h1 class="im-h big">${esc(up(T.name || T.tag))}</h1></div>
        <span class="im-cap vi-chl">${esc(`DEFEAT ${up(L.name || L.tag)} ${Math.max(n0(T.series), need(s))}–${Math.min(n0(L.series), need(s) - 1)}${s.event.stage ? ` IN THE ${up(s.event.stage)}` : ''}`)}</span>
        <div class="vi-roster">${team.map((p, i) => `<span style="--i:${i}">${esc(up(p.name || ''))}</span>`).join('')}</div></div>`,
      right: capR('CHAMPIONS'), foot: evLine(s), space: 'victory',
    });
  };

  // ═════════ Map breakdown · Halftime ═════════
  const GLYPH = { elim: '✕', defuse: '◆', boom: '✸', time: '◷' };
  const breakdown = half => (s, look) => {
    if (!half) s = HUD.withRecord(s);
    const R = half ? (s.rounds || []).slice(0, 12) : s.rounds || [];
    const won = (t, a, b) => R.slice(a, b).filter(r => r && r.w === t).length, total = t => R.filter(r => r && r.w === t).length;
    const S = s.teamStats || [{}, {}];
    const rowsT = [0, 1].map(t => `<div class="vi-hr" style="--i:${t}">${monoOf(s, t)}<span class="vi-n">${tname(s, t)}</span><span class="vi-c">${won(t, 0, 12)}<small>${HUD.sideOf(s, t, 1)}</small></span><span class="vi-c">${half ? '—' : won(t, 12, 24)}${half ? '' : `<small>${HUD.sideOf(s, t, 13)}</small>`}</span><span class="vi-c">${R.length > 24 ? won(t, 24, 99) : '—'}</span></div>`).join('');
    const cells = R.map((r, i) => `${i === 12 ? '<i class="vi-half"></i>' : ''}<span class="vi-rc ${r && r.w === 1 ? 'b' : 'a'}" style="--i:${i}"><em>${i + 1}</em><b>${GLYPH[r && r.how] || '•'}</b></span>`).join('');
    const stats = [['ATTACK ROUNDS', t => roundsBySide(s, t, 'ATK')], ['DEFENCE ROUNDS', t => roundsBySide(s, t, 'DEF')], ['SPIKE PLANTS', t => S[t] && S[t].plants], ['CLUTCHES', t => S[t] && S[t].clutches]];
    const bars = stats.map(([l, f], i) => { const x = n0(f(0)), y = n0(f(1)), m = Math.max(1, x + y);
      return `<div class="vi-br2" style="--i:${i}"><b>${dash(f(0))}</b><div class="vi-bt"><span class="im-cap">${l}</span><div class="vi-bb"><i class="a" style="width:${(x / m * 100).toFixed(1)}%"></i><i class="b" style="width:${(y / m * 100).toFixed(1)}%"></i></div></div><b class="cue">${dash(f(1))}</b></div>`; }).join('');
    const no = n0(s.map && s.map.number) || 1;
    return frame(s, look, half ? 'half' : 'break', {
      bg: `${bgArt((mapA(s.map && s.map.name) || {}).splash, 'map')}${lit('80%', '30%')}`, art: '<i class="im-shade vi-bks"></i>', parts: particles(40, half ? 41 : 43), sweep: '35%',
      body: `<div class="im-head vi-head">${kick(`MAP ${no} · ${mapName(s.map && s.map.name)}`, 'cue')}<h1 class="im-h">${half ? 'HALFTIME' : 'MAP BREAKDOWN'}</h1></div>
        <div class="vi-bsc">${tag(s, 0)}<b>${total(0)}<i class="vi-colon"></i>${total(1)}</b>${tag(s, 1)}</div>
        <div class="vi-halves im-glass"><div class="vi-hr h"><span></span><span>TEAM</span><span>FIRST HALF</span><span>SECOND HALF</span><span>OVERTIME</span></div>${rowsT}</div>
        <div class="vi-rounds"><span class="im-cap">ROUND BY ROUND</span><div class="vi-strip">${cells || '<span class="im-cap">No rounds yet.</span>'}</div></div>
        <div class="vi-bars">${half ? `<div class="vi-note im-glass vi-cut"><span class="im-cap cue">SIDES SWITCH</span><b>${tag(s, 0)} TO ${HUD.sideOf(s, 0, 13)} · ${tag(s, 1)} TO ${HUD.sideOf(s, 1, 13)}</b></div>` : ''}${bars}</div>`,
      right: capR(half ? 'HALFTIME' : 'MAP BREAKDOWN'), foot: evLine(s), space: half ? '' : 'breakdown',
    });
  };
  IM.mapbreakdown = breakdown(false);
  IM.halftime = breakdown(true);

  // ═════════ Post-game player · Matchup (the map record Air kept) ═════════
  const pgEmpty = (s, look, name, title) => frame(s, look, name, { body: `<div class="im-head vi-head">${kick(s.event.stage || '')}<h1 class="im-h">${title}</h1></div><p class="im-none">Shows once a map has ended (or is closed in Air).</p>` });
  IM.pgplayer = (s, look) => {
    const G = HUD.pg, r = G && G.record(s);
    if (!r) return pgEmpty(s, look, 'pgp', 'PLAYER OF THE MAP');
    const top = G.topFrag(r), p = G.chosen(r, s.airPostPlayer, top);
    if (!p) return pgEmpty(s, look, 'pgp', 'PLAYER OF THE MAP');
    const A = agent(p.agent), T = r.teams[p.t] || {};
    return frame(s, look, 'pgp', {
      bg: `${bgArt((mapA(r.name) || {}).splash)}${lit('30%', '20%')}<i class="vi-glow l"></i>`,
      art: `${A ? `<div class="vi-hero l">${figure('hero', A.full, { rim: 'left', size: 'auto 118%', pos: '50% 0%' })}</div>` : ''}<i class="im-shade vi-ssr"></i><i class="im-shade vi-floor"></i>`,
      parts: particles(60, 31, { cue: 0.35 }), sweep: '60%',
      body: `<div class="vi-pg">${kick(`${G.mapTitle(r)} · ${p === top ? 'TOP FRAGGER' : 'PLAYER OF THE MAP'}`, 'cue')}<div class="vi-pfn">${mono(T, p.t ? 'cue' : 'line')}<h1 class="im-h big">${esc(up(p.name))}</h1></div><span class="im-cap">${esc([T.name, A && A.name].filter(Boolean).map(up).join(' · '))}</span>
        <div class="vi-tiles">${G.statList(s).map((k, i) => `<div class="vi-tile" style="--i:${i}"><b>${dash(G.STATS[k][1](p))}</b><span class="im-cap">${G.STATS[k][0]}</span></div>`).join('')}</div></div>`,
      right: capR('PLAYER OF THE MAP'), foot: evLine(s), space: 'breakdown',
    });
  };
  IM.matchup = (s, look) => {
    const G = HUD.pg, r = G && G.record(s);
    if (!r) return pgEmpty(s, look, 'pgm', 'MATCHUP');
    const tops = [0, 1].map(t => (r.players[t] || []).map((p, i) => ({ ...p, t, i })).sort((x, y) => y.k - x.k)[0]);
    const pick = Array.isArray(s.airMatchup) ? s.airMatchup : [];
    const a = G.chosen(r, pick[0], tops[0]), b = G.chosen(r, pick[1], tops[1]);
    if (!a || !b) return pgEmpty(s, look, 'pgm', 'MATCHUP');
    const lower = { d: 1, fd: 1 };
    const rows = G.statList(s).map((k, i) => { const x = G.STATS[k][1](a), y = G.STATS[k][1](b), nx = parseFloat(x), ny = parseFloat(y), ok = Number.isFinite(nx) && Number.isFinite(ny) && nx !== ny;
      const ha = ok && (lower[k] ? nx < ny : nx > ny), hb = ok && !ha, m = Math.max(1e-9, Math.abs(nx || 0) + Math.abs(ny || 0));
      return `<div class="vi-pvr" style="--i:${i}"><b class="${ha ? 'hi' : ''}">${dash(x)}</b><div class="vi-pvt"><span class="im-cap">${G.STATS[k][0]}</span><div class="vi-bb"><i class="a" style="width:${ok || nx ? (Math.abs(nx || 0) / m * 100).toFixed(1) : 50}%"></i><i class="b" style="width:${ok || ny ? (Math.abs(ny || 0) / m * 100).toFixed(1) : 50}%"></i></div></div><b class="${hb ? 'hi' : ''}">${dash(y)}</b></div>`; }).join('');
    const who = (p, side) => { const A = agent(p.agent), T = r.teams[p.t] || {};
      return `<div class="vi-mus ${side}">${A ? `<div class="vi-musf">${figure('m' + side, A.full, { rim: side === 'l' ? 'left' : 'right', size: 'auto 112%', pos: '50% 0%' })}</div>` : ''}<div class="vi-musn">${mono(T, p.t ? 'cue' : 'line')}<b>${esc(up(p.name))}</b><span class="im-cap">${esc([T.tag, A && A.name].filter(Boolean).map(up).join(' · '))}</span></div></div>`; };
    return frame(s, look, 'pgm', {
      bg: `${bgArt((mapA(r.name) || {}).splash, 'dim')}${lit('50%', '25%')}`, art: `${who(a, 'l')}${who(b, 'r')}<i class="im-shade vi-floor"></i>`, parts: particles(50, 37), sweep: '50%',
      body: `<div class="im-head c vi-ih">${kick(G.mapTitle(r), 'cue')}<h1 class="im-h">MATCHUP</h1></div><div class="vi-pv im-glass">${rows}</div>`,
      right: capR('MATCHUP'), foot: evLine(s), space: 'breakdown',
    });
  };

  // ═════════ Today's schedule ═════════
  IM.schedule = (s, look) => {
    const list = (s.schedule || []).slice(0, 7), next = list.findIndex(x => !x.done);
    const team = v => s.teams.find(t => [up(t.tag), up(t.name)].includes(up(v)));
    const side = v => { const T = team(v); return `<span class="vi-sct">${T ? mono(T, T === s.teams[1] ? 'cue' : 'line') : ''}<b>${esc(up(v))}</b></span>`; };
    const rows = list.map((x, i) => `<div class="vi-scr2${x.done ? ' done' : ''}${i === next ? ' next' : ''}" style="--i:${i}"><span class="vi-tm">${esc(x.time || '')}</span><div class="vi-scm2">${x.a && x.b ? `${side(x.a)}<i class="vi-v">VS</i>${side(x.b)}` : `<b class="vi-lab">${esc(up(x.label || ''))}</b>`}</div>${i === next ? '<span class="vi-tag cue">NEXT UP</span>' : x.done ? '<span class="vi-tag">DONE</span>' : '<span></span>'}<span class="im-cap">${x.a && x.b ? esc(up(x.label || '')) : ''}</span></div>`).join('');
    return frame(s, look, 'sched', {
      bg: `${bgArt((mapA(curMap(s)) || {}).splash, 'dim')}${lit('85%', '10%')}`, art: '<i class="im-shade vi-ov"></i>', parts: particles(40, 47), sweep: '65%',
      body: `<div class="im-head vi-head">${kick(s.event.name || '', 'cue')}<h1 class="im-h">TODAY</h1></div><div class="vi-sched">${rows || '<p class="im-none">Add today\'s schedule in Match data › Event data.</p>'}</div>`,
      right: capR('SCHEDULE'), foot: [s.event.handle, s.event.site].filter(Boolean).join(' · '),
    });
  };

  // ═════════ Bracket (the event's own; Esportra's broadcast bracket keeps its own page) ═════════
  IM.bracket = (s, look) => {
    const B = s.bracket || {}, qf = B.qf || [], sf = B.sf || [], gf = B.gf || [];
    const best = n0(s.event.bestOf) || 3, needR = r => (r === 'qf' ? Math.ceil(best / 2) : need(s));
    const match = (m, r, k) => { m = m || ['', 0, '', 0]; const d = !!(m[0] && m[2]) && Math.max(n0(m[1]), n0(m[3])) >= needR(r);
      return `<div class="vi-bm${d ? ' done' : ''}" style="--i:${k}">${[0, 1].map(j => { const win = d && n0(m[j * 2 + 1]) > n0(m[(1 - j) * 2 + 1]);
        return `<div class="vi-bmr${win ? ' w' : d ? ' l' : ''}"><span>${esc(up(m[j * 2] || 'TBD'))}</span><b>${m[j * 2] ? n0(m[j * 2 + 1]) : '—'}</b></div>`; }).join('')}</div>`; };
    const g = gf[0] || ['', 0, '', 0], gd = !!(g[0] && g[2]) && Math.max(n0(g[1]), n0(g[3])) >= need(s), champ = gd ? (n0(g[1]) > n0(g[3]) ? g[0] : g[2]) : '';
    const col = (title, list, r, cls) => `<div class="vi-bcol ${cls}"><span class="im-cap">${title}</span><div class="vi-bms">${list.map((m, k) => match(m, r, k)).join('')}</div></div>`;
    return frame(s, look, 'bracket', {
      bg: `${bgArt((mapA(curMap(s)) || {}).splash, 'dim')}${lit('85%', '50%')}`, art: '<i class="im-shade vi-ov"></i>', parts: particles(40, 53), sweep: '75%',
      body: `<div class="im-head vi-head">${kick(s.event.name || '', 'cue')}<h1 class="im-h">PLAYOFFS</h1></div>
        <div class="vi-brk">${col('QUARTERFINALS', qf.length ? qf : [null, null, null, null], 'qf', 'q')}${col('SEMIFINALS', sf.length ? sf : [null, null], 'sf', 's')}${col('GRAND FINAL', [g], 'gf', 'g')}
        <div class="vi-bcol c"><span class="im-cap cue">CHAMPION</span><div class="vi-champ im-glass vi-cut${gd ? ' on' : ''}"><b>${esc(up(champ || 'TO BE DECIDED'))}</b></div></div></div>`,
      right: capR('PLAYOFFS'), foot: evLine(s),
    });
  };

  // ── One module per screen: the current (classic) version, or the look drawn here ──
  const NAMES = ['holding', 'intro', 'veto', 'lineups', 'mapresult', 'series', 'standings', 'profile', 'champion', 'mapbreakdown', 'halftime', 'pgplayer', 'matchup', 'schedule', 'bracket'];
  function lookable(root, name, original) {
    const cbox = E('div', 'vim-c', root);
    const layer = E('div', 'mod on vim-l', root), panel = E('div', 'vim-p', layer);
    layer.style.display = 'none';
    let classic = null, sig = '', was = '';
    const ctx = {};
    const lookOf = s => {
      if (name === 'holding' && SHOW_EDIT) return 'classic';
      if (name === 'bracket' && s.broadcastBracket && Array.isArray(s.broadcastBracket.stages) && s.broadcastBracket.stages.length) return 'classic';
      return HUD.fullLook ? HUD.fullLook(s) : 'classic';
    };
    const part = {
      update(s, opts) {
        const look = lookOf(s);
        if (look === 'classic') {
          if (!classic) classic = original(cbox);
          if (cbox.style.display) cbox.style.display = '';
          if (layer.style.display !== 'none') layer.style.display = 'none';
          if (was && was !== 'classic' && classic.play) classic.play(s);
          was = 'classic'; sig = '';
          classic.update(s, opts);
          return;
        }
        if (cbox.style.display !== 'none') cbox.style.display = 'none';
        if (layer.style.display) layer.style.display = '';
        const html = IM[name](s, look, ctx);
        if (html === sig && look === was) return;
        const first = !sig || look !== was;
        sig = html; was = look;
        if (first) { panel.innerHTML = html; panel.classList.remove('vim-show'); void panel.offsetWidth; panel.classList.add('vim-show'); }
        else HUD.morph(panel, html);
      },
      tick(s) { if (was === 'classic') { if (classic && classic.tick) classic.tick(s); } else if (was) part.update(s); },
      frame(s) { if (was === 'classic' && classic && classic.frame) classic.frame(s); },
      play(s) { sig = ''; if (classic && classic.play) classic.play(s); },
    };
    return part;
  }
  for (const name of NAMES) {
    const original = M[name];
    if (typeof original === 'function' && IM[name]) M[name] = root => lookable(root, name, original);
  }
})();
