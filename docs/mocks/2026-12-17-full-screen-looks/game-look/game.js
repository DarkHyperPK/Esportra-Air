// Variant B chrome: the game's own identity (loaded after lib.js, overrides chromeTop / logoSlot)
const GAME=document.documentElement.dataset.game;
function chromeTop(right=''){
 if(GAME==='pubg') return `<div class="top"><img src="kit/logo-esports-yellow.png" style="height:64px;margin:-12px 0"><div class="sep" style="background:var(--cue);height:36px;transform:skewX(-18deg);width:3px"></div>
  <div class="mono" style="color:var(--ink);font-size:22px">Esportra Winter Cup</div><div style="flex:1"></div>${right}</div>`;
 return `<div class="top"><div style="width:30px;height:30px;background:var(--cue);clip-path:polygon(0 0,100% 0,100% 70%,70% 100%,0 100%)"></div>
  <div class="mono" style="color:var(--ink);font-size:24px;letter-spacing:.2em">Esportra Winter Cup</div><div class="vticks" style="position:static;margin-left:14px">${'<i></i>'.repeat(10)}</div><div style="flex:1"></div>${right}
  <img src="tex/esportra-wordmark-white.png" style="height:18px;opacity:.6;margin-left:24px"></div>`;
}
function logoSlot(){
 if(GAME==='pubg') return `<div style="display:flex;align-items:center;gap:18px"><div style="height:30px;width:396px;background:url(kit/logo-ci-white.png) 0 -${Math.round(62*396/1855)}px/396px auto no-repeat"></div><div class="cap" style="font-size:13px;letter-spacing:.06em;color:var(--i50);max-width:330px;line-height:1.3">© 2026 KRAFTON, Inc. · © 2019–2026 Proxima Beta Pte. Limited. All rights reserved.</div></div>`;
 return '';
}
document.addEventListener('DOMContentLoaded',()=>{
 const f=document.querySelector('.frame');if(!f)return;const d=document.createElement('div');d.className='gdeco';
 if(GAME==='pubg') d.innerHTML=`<div class="hazard" style="right:72px;top:118px;width:150px"></div>
  <div style="position:absolute;left:0;bottom:0;width:0;height:0;border-left:46px solid var(--cue);border-top:46px solid transparent"></div>
  <div style="position:absolute;right:0;top:0;width:0;height:0;border-right:46px solid var(--cue);border-bottom:46px solid transparent"></div>`;
 else d.innerHTML=`<div class="vbr" style="left:26px;top:26px;border-width:3px 0 0 3px"></div><div class="vbr" style="right:26px;top:26px;border-width:3px 3px 0 0"></div>
  <div class="vbr" style="left:26px;bottom:26px;border-width:0 0 3px 3px"></div><div class="vbr" style="right:26px;bottom:26px;border-width:0 3px 3px 0"></div>
  <div style="position:absolute;left:0;top:50%;width:8px;height:120px;margin-top:-60px;background:var(--cue)"></div>`;
 f.appendChild(d);
});
// condensed display faces set narrower than Poppins: scale the display type up so the hero keeps its weight
document.addEventListener('DOMContentLoaded',()=>{
 const k=GAME==='pubg'?{big:1.16,count:1.1}:{big:1.22,count:1.12};
 document.querySelectorAll('.huge,.xb,.ww').forEach(e=>{const fs=parseFloat(getComputedStyle(e).fontSize);if(fs>=40)e.style.fontSize=(fs*k.big)+'px'});
 document.querySelectorAll(GAME==='val'?'.score .w,.score .l':'.count').forEach(e=>{const fs=parseFloat(getComputedStyle(e).fontSize);e.style.fontSize=(fs*k.count)+'px'});
});
