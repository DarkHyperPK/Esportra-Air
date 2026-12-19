// Shared helpers for the immersive mocks (mock use only).
const TEAMS=[
 ['NWL','Night Owls','shield'],['CRF','Crimson Five','hex'],['IRW','Iron Wolves','cut'],['STR','Storm Riders','diamond'],
 ['PLV','Polar Vipers','chev'],['GLC','Glass Cannons','circle'],['NSA','Neon Saints','shield'],['BLT','Black Lantern','hex'],
 ['RGT','Rogue Tide','diamond'],['EMB','Ember Unit','cut'],['FRL','Frost Line','chev'],['SLO','Silent Order','circle'],
 ['ATN','Atlas Nine','shield'],['HWK','Hollow Kings','hex'],['STB','Static Bloom','cut'],['ECM','Echo Mantis','diamond']];
const T=Object.fromEntries(TEAMS.map(t=>[t[0],{tag:t[0],name:t[1],shape:t[2]}]));

function rng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return((s>>>0)%100000)/100000}}

const SHAPES={
 shield:'M50 4 L92 16 L92 52 C92 76 72 90 50 98 C28 90 8 76 8 52 L8 16 Z',
 hex:'M50 3 L93 27 L93 73 L50 97 L7 73 L7 27 Z',
 cut:'M22 4 H96 V78 L74 96 H4 V22 Z',
 diamond:'M50 2 L98 50 L50 98 L2 50 Z',
 chev:'M4 8 H96 V64 L50 96 L4 64 Z',
 circle:'M50 4 A46 46 0 1 1 49.9 4 Z'};
// Original team monogram: shape + first letter + small notch. mode: 'line' | 'solid' | 'rose'
function mono(tag,size=64,mode='line'){
 const t=T[tag]||{shape:'shield'};const d=SHAPES[t.shape];const L=tag[0];
 const fill=mode==='rose'?'var(--cue)':mode==='solid'?'var(--ink)':'rgba(var(--bg-rgb),.55)';
 const ink=mode==='solid'?'var(--bg)':'var(--ink)';
 const stroke=mode==='line'?'var(--ink)':'none';
 return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" style="display:block;overflow:visible"><path d="${d}" style="fill:${fill};stroke:${stroke}" stroke-width="4"/>`+
 `<path d="${d}" fill="none" style="stroke:${ink}" stroke-opacity=".25" stroke-width="2" transform="translate(50 50) scale(.78) translate(-50 -50)"/>`+
 `<text x="50" y="${t.shape==='chev'?60:66}" text-anchor="middle" font-family="P" font-weight="900" font-size="48" style="fill:${ink}">${L}</text>`+
 `</svg>`;
}

// Backlit soldier silhouette (original vector; stands in for a kit character slot)
let SOLDIER_N=0;
function soldier(w=360,{rim='left',pose=0}={}){
 const id='sg'+(SOLDIER_N++);const x1=rim==='left'?0:1,x2=rim==='left'?1:0;
 const gun=pose===1?'<path d="M40 470 L330 300 L346 318 L70 500 Z" fill="#0a0a0c"/><path d="M300 318 L392 262 L398 272 L308 330 Z" fill="#0a0a0c"/>'
  :'<path d="M360 470 L80 330 L66 346 L330 500 Z" fill="#0a0a0c"/><path d="M98 340 L6 290 L0 300 L90 352 Z" fill="#0a0a0c"/>';
 return `<svg width="${w}" height="${w*1.4}" viewBox="0 0 400 560" style="display:block;overflow:visible;-webkit-mask:linear-gradient(180deg,#000 62%,transparent 96%)">
 <defs><linearGradient id="${id}" x1="${x1}" y1="0" x2="${x2}" y2=".3"><stop offset="0" stop-color="#4a4a52"/><stop offset=".12" stop-color="#1e1e23"/><stop offset=".5" stop-color="#0e0e11"/><stop offset="1" style="stop-color:var(--bg)"/></linearGradient>
 <linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" style="stop-color:var(--bg)" stop-opacity="0"/><stop offset="1" style="stop-color:var(--bg)"/></linearGradient></defs>
 <path d="M200 262 C130 266 84 284 62 318 C42 350 34 420 30 560 H370 C366 420 358 350 338 318 C316 284 270 266 200 262 Z" fill="url(#${id})"/>
 <path d="M124 300 C140 360 150 440 150 560 M276 300 C260 360 250 440 250 560" stroke="#060607" stroke-width="16" fill="none" opacity=".7"/>
 <path d="M128 380 H272 V470 H128 Z" fill="#060607" opacity=".5"/>
 ${gun}
 <path d="M170 228 H230 V284 H170 Z" fill="url(#${id})"/>
 <path d="M152 160 H248 L242 230 C230 256 170 256 158 230 Z" fill="url(#${id})"/>
 <path d="M148 174 H252 L246 196 C222 206 178 206 154 196 Z" fill="#050506"/><path d="M160 178 H200 L196 190 H164 Z" fill="#fff" opacity=".06"/>
 <path d="M120 192 C110 82 290 82 280 192 L266 190 L262 172 H138 L134 190 Z" fill="url(#${id})"/><path d="M146 138 C175 126 225 126 254 138" stroke="#050506" stroke-width="4" fill="none" opacity=".6"/>
 </svg>`;
}

// Particles: n pieces in a box. kind 'spark' | 'shard' | 'dust'
function particles(n,seed,{x0=0,y0=0,w=1920,h=1080,kind='dust',rose=.35,max=6}={}){
 const r=rng(seed);let s='';
 for(let i=0;i<n;i++){const x=x0+r()*w,y=y0+r()*h,c=r()<rose?'var(--cue)':'var(--ink)',o=(.15+r()*.75).toFixed(2);
  let ww,hh,rot=Math.floor(r()*360),blur='';
  if(kind==='shard'){ww=4+r()*max*2;hh=2+r()*max*.6}
  else if(kind==='spark'){ww=1.5+r()*2;hh=8+r()*max*5;rot=20+Math.floor(r()*20);}
  else {ww=hh=1+r()*max*.5; if(r()<.25)blur='filter:blur(1.5px);'}
  s+=`<i style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;width:${ww.toFixed(1)}px;height:${hh.toFixed(1)}px;opacity:${o};background:${c};transform:rotate(${rot}deg);${blur}${c==='var(--cue)'?'box-shadow:0 0 8px var(--cue);':''}"></i>`;}
 return `<div class="L particles" style="pointer-events:none">${s}</div>`;
}

// Graded agent portrait with rose rim light. size/pos like background-size/position
function agent(src,{l,t,w,h,size='cover',pos='center top',rim='left',light=.9,gray=1,dark=0,rimw=5}={}){
 const m=`-webkit-mask:url(${src}) ${pos}/${size} no-repeat;mask:url(${src}) ${pos}/${size} no-repeat;`;
 const dir=rim==='left'?'90deg':'270deg';const off=rim==='left'?-rimw:rimw;
 return `<div style="position:absolute;left:${l}px;top:${t}px;width:${w}px;height:${h}px">
  <div style="position:absolute;inset:0;${m}background:var(--cue);transform:translate(${off}px,-2px);filter:blur(1px);opacity:calc(${light} * var(--rim,1))"></div>
  <div style="position:absolute;inset:0;${m}background:var(--cue);transform:translate(${off*2}px,0);filter:blur(14px);opacity:calc(${light*.55} * var(--rimglow,1))"></div>
  <div style="position:absolute;inset:0;${m}isolation:isolate">
   <div style="position:absolute;inset:0;background:url(${src}) ${pos}/${size} no-repeat;filter:grayscale(calc(var(--gray,1) * ${gray})) contrast(1.15) brightness(${.95-dark})"></div>
   <div style="position:absolute;inset:0;mix-blend-mode:overlay;opacity:var(--agtint,1);background:linear-gradient(${dir},rgba(var(--cue-rgb),.85),rgba(var(--cue-rgb),.15) 35%,transparent 60%)"></div>
   <div style="position:absolute;inset:0;mix-blend-mode:multiply;background:linear-gradient(180deg,transparent 45%,rgba(var(--bg-rgb),.95) 92%)"></div>
  </div></div>`;
}

function chromeTop(right=''){
 return `<div class="top"><img class="logo" src="tex/esportra-wordmark-white.png" style="height:26px"><div class="sep"></div>
 <div class="mono" style="color:var(--i70)">Esportra Winter Cup</div><div style="flex:1"></div>${right}</div>`;
}
function setAnim(t){document.getAnimations().forEach(a=>{a.pause();a.currentTime=t*1000});if(window.onT)window.onT(t)}

// ---------- Kit slots ----------
// Licensed partner-kit art (PUBG MOBILE characters, wallpapers, logos) is dropped into KIT_DIR
// and the frames are re-shot; no layout changes. Missing file = the graded fallback stays.
// KIT_DIR: ?kit=<folder> on the URL, else window.KIT_DIR, else ./kit
const KIT_DIR=new URLSearchParams(location.search).get('kit')||window.KIT_DIR||'kit';
const KIT={char:n=>`${KIT_DIR}/character-${n}.png`,wallpaper:n=>`${KIT_DIR}/wallpaper-${n}.jpg`,logoGame:`${KIT_DIR}/logo-game.png`,item:n=>`${KIT_DIR}/item-${n}.png`};
// Character slot: transparent PNG cut-out (~1200 px tall, arms crossed), drawn 'contain', anchored bottom centre,
// graded like the agents (grayscale, rose rim on the light side, rose overlay, fade to stage black at the feet).
function charSlot(file,{w,h,rim='right',dark=0,fallback='',size='auto 100%',light=1}){
 return `<div data-kit="${file}" style="position:relative;width:${w}px;height:${h}px">
  <div class="kfb" style="position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:center">${fallback}</div>
  <div class="kart" style="display:none">${agent(file,{l:0,t:0,w,h,size,pos:'50% 100%',rim,dark,light,rimw:5})}</div></div>`;
}
// Wallpaper slot: full-bleed key art graded over the map art (same filter as .art.gr2)
function wallSlot(file,extra=''){return `<div data-kit="${file}" style="position:absolute;inset:0;display:none"><div class="kart art" style="background-image:url(${file});filter:grayscale(var(--gray,1)) contrast(1.3) brightness(.45);${extra}"></div></div>`}
// Logo slot: the kit's game logo in the footer; dashed label until the file exists
function logoSlot(label='Game kit logo slot'){return `<div data-kit="${KIT.logoGame}" style="display:flex;align-items:center"><div class="kfb kit">${label}</div><img class="kart" src="${KIT.logoGame}" style="display:none;height:44px"></div>`}
function kitResolve(){const els=[...document.querySelectorAll('[data-kit]')];
 return Promise.all(els.map(el=>new Promise(res=>{const im=new Image();im.onload=()=>{el.style.display=el.style.display==='none'?'block':el.style.display;
  el.querySelectorAll(':scope>.kfb').forEach(x=>x.style.display='none');el.querySelectorAll(':scope>.kart').forEach(x=>x.style.display='');res(1)};im.onerror=()=>res(0);im.src=el.dataset.kit})))}
