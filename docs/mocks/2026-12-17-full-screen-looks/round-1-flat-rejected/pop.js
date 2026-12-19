// PUBG MOBILE pop-ups, bands, comparisons
function gameBg(){
  return `<div class="game"></div>
  <svg class="abs" style="left:0;top:0" width="1920" height="1080"><path d="M0 560 C240 470 420 520 620 480 C820 440 980 520 1200 470 C1420 420 1640 500 1920 450 V1080 H0Z" fill="rgba(250,250,250,.04)"/>
   <path d="M0 680 C300 620 520 700 820 650 C1120 600 1400 690 1920 620 V1080 H0Z" fill="rgba(0,0,0,.25)"/>
   <rect x="1640" y="40" width="240" height="240" fill="none" stroke="rgba(250,250,250,.14)" stroke-dasharray="4 6"/>
   <text x="1760" y="166" text-anchor="middle" font-family="M" font-size="11" fill="rgba(250,250,250,.3)" letter-spacing="2">GAME MINIMAP</text>
   <rect x="760" y="24" width="400" height="44" fill="none" stroke="rgba(250,250,250,.14)" stroke-dasharray="4 6"/>
   <text x="960" y="51" text-anchor="middle" font-family="M" font-size="11" fill="rgba(250,250,250,.3)" letter-spacing="2">GAME COMPASS</text>
   <rect x="1560" y="300" width="320" height="140" fill="none" stroke="rgba(250,250,250,.14)" stroke-dasharray="4 6"/>
   <text x="1720" y="376" text-anchor="middle" font-family="M" font-size="11" fill="rgba(250,250,250,.3)" letter-spacing="2">GAME KILLFEED</text></svg>
  <div class="abs mono" style="left:24px;bottom:20px;font-size:12px;color:rgba(250,250,250,.3)">Game picture · placeholder</div>`;
}
function popFrame(note,card){return `${gameBg()}<div class="note" style="color:rgba(250,250,250,.5);top:auto;bottom:64px">Mock · ${note}</div>${card}`}
// standard pop-up card
function pop(o){
  return `<div data-keep class="abs flex" style="transform:scale(1.4);transform-origin:0 100%;left:${o.x??96}px;top:${o.y??720}px;height:${o.h??152}px;background:rgba(9,9,11,.94);box-shadow:inset 0 0 0 1px var(--w12)">
   <div style="width:${o.h??152}px;display:grid;place-items:center;border-right:1px solid var(--hair);background:var(--w04)">${o.lead}</div>
   <div style="padding:24px 32px 0;width:${o.w??420}px">
     <div class="mono" style="font-size:13px;display:flex;gap:12px;align-items:center"><i class="sq"></i>${o.kick}</div>
     <div class="blk" style="font-size:${o.hs??48}px;margin-top:16px;white-space:nowrap">${o.head}</div>
     <div style="font:600 17px/1.2 P;margin-top:14px;white-space:nowrap" class="mut">${o.sub}</div></div>
   ${o.right?`<div class="flex" style="border-left:1px solid var(--hair)">${o.right}</div>`:''}
  </div>`;
}
const stat=(v,k,w=124)=>`<div style="width:${w}px;display:flex;flex-direction:column;justify-content:center;align-items:center;border-left:1px solid var(--hair);margin-left:-1px"><div class="blk" style="font-size:44px">${v}</div><div class="mono mut" style="font-size:12px;margin-top:12px;letter-spacing:.2em">${k}</div></div>`;

F['pop-first-blood']=()=>popFrame('First blood · first observed elim of the match · 6 s',pop({lead:logo('NWL',88),kick:'First blood · Match 10',head:'Kaito',sub:'Night Owls → Vex, Iron Wolves',right:stat('142','Metres')+stat('01:46','Time',140)}));

F['pop-team-eliminated']=()=>popFrame('Team eliminated · place, elims and points gained · 6 s',
  `<div data-keep class="abs flex" style="transform:scale(1.4);transform-origin:0 100%;left:96px;top:744px;height:168px;background:rgba(9,9,11,.94);box-shadow:inset 0 0 0 1px var(--w12)">
    <div style="width:168px;display:grid;place-items:center;border-right:1px solid var(--hair);background:var(--w04)">${logo('ATN',96,{dim:true})}</div>
    <div style="padding:26px 28px 0;width:360px"><div class="mono" style="font-size:13px;display:flex;gap:12px;align-items:center;white-space:nowrap"><i class="sq"></i>Eliminated · M10</div>
      <div class="blk" style="font-size:48px;margin-top:18px;white-space:nowrap">Atlas Nine</div><div class="mono mut" style="font-size:13px;margin-top:16px">ATN · overall 13th</div></div>
    <div class="flex" style="border-left:1px solid var(--hair)">${stat('#12<span class="faint" style="font-size:22px">/16</span>','Place',140)}${stat('3','Elims',112)}${stat('+3','Points',112)}</div>
    <div class="flex" style="border-left:1px solid var(--hair)">${['Atlas','Brine','Cove','Dusk'].map(n=>`<div style="width:84px;border-left:1px solid var(--hair);margin-left:-1px;position:relative;overflow:hidden"><div class="abs" style="left:2px;bottom:36px">${sil(80,112,{strike:true,dim:true})}</div><div class="abs mono faint" style="left:0;right:0;bottom:12px;text-align:center;font-size:12px;letter-spacing:.12em;text-decoration:line-through">${n}</div></div>`).join('')}</div>
  </div>`);

F['pop-domination']=()=>popFrame('Domination · a player reaches 5 elims, once per player · 6 s',pop({lead:logo('CRF',88),kick:'Domination',head:'Sable · 5 elims',sub:'Crimson Five · most in the lobby',
  right:`<div style="display:flex;align-items:center;gap:8px;padding:0 32px">${[1,1,1,1,1,0,0].map(f=>`<i style="width:22px;height:56px;${f?'background:var(--ink)':'box-shadow:inset 0 0 0 1px var(--w16)'}"></i>`).join('')}</div>`}));

F['pop-rampage']=()=>{
  const tl=`<div style="padding:30px 32px 0;width:300px"><div class="mono mut" style="font-size:12px">3 elims in 41 s</div>
    <svg width="236" height="60" style="margin-top:18px;display:block"><line x1="0" y1="30" x2="236" y2="30" stroke="rgba(250,250,250,.16)"/>
    <rect x="0" y="24" width="${236*41/60}" height="12" fill="rgba(250,250,250,.08)"/>
    ${[0,22,41].map(s=>`<rect x="${s/60*236-3}" y="14" width="6" height="32" fill="#FAFAFA"/>`).join('')}
    <text x="0" y="60" font-family="M" font-size="12" fill="rgba(250,250,250,.4)">0 s</text><text x="236" y="60" text-anchor="end" font-family="M" font-size="12" fill="rgba(250,250,250,.4)">60 s</text></svg></div>`;
  return popFrame('Rampage · 3 elims inside 60 s by one player · 6 s',pop({lead:logo('STR',88),kick:'Rampage',head:'Brisk',sub:'Storm Riders · wiped Ember Unit',right:tl}));
};
const icon={
  nade:'<svg width="80" height="80" viewBox="0 0 80 80"><rect x="24" y="22" width="32" height="44" fill="#FAFAFA"/><rect x="30" y="12" width="20" height="10" fill="#FAFAFA"/><path d="M50 16 h14 v6" stroke="#FAFAFA" stroke-width="4" fill="none"/><path d="M24 36H56M24 50H56" stroke="#09090B" stroke-width="3"/></svg>',
  car:'<svg width="88" height="80" viewBox="0 0 88 80"><path d="M8 52 V40 L20 26 H60 L74 40 H82 V52Z" fill="#FAFAFA"/><rect x="26" y="31" width="14" height="9" fill="#09090B"/><rect x="44" y="31" width="16" height="9" fill="#09090B"/><rect x="16" y="50" width="16" height="16" fill="#FAFAFA" stroke="#09090B" stroke-width="3"/><rect x="58" y="50" width="16" height="16" fill="#FAFAFA" stroke="#09090B" stroke-width="3"/></svg>',
  drop:'<svg width="80" height="88" viewBox="0 0 80 88"><path d="M10 34 Q40 0 70 34" fill="none" stroke="#FAFAFA" stroke-width="3"/><path d="M12 34 L32 54 M68 34 L48 54 M40 20 V54" stroke="#FAFAFA" stroke-width="2"/><rect x="24" y="54" width="32" height="28" fill="#FAFAFA"/><path d="M24 64H56" stroke="#09090B" stroke-width="3"/></svg>',
  dmg:'<svg width="80" height="80" viewBox="0 0 80 80"><circle cx="40" cy="40" r="30" fill="none" stroke="#FAFAFA" stroke-width="4"/><path d="M40 4V22M40 58V76M4 40H22M58 40H76" stroke="#FAFAFA" stroke-width="4"/><rect x="35" y="35" width="10" height="10" fill="#FAFAFA"/></svg>'
};
F['pop-grenadier']=()=>popFrame('Grenadier · a grenade elim (killNumByGrenade goes up) · 6 s',pop({lead:icon.nade,kick:'Grenadier',head:'Owlet',sub:'Night Owls · grenade elim on Rogue Tide',right:stat('2','Grenade elims',160)}));
F['pop-vehicle-elim']=()=>popFrame('Vehicle elim · killNumInVehicle goes up · 6 s',pop({lead:icon.car,kick:'Vehicle elim',head:'Tarn',sub:'Crimson Five · from a moving vehicle',right:stat('1','This match',150)}));
F['pop-airdrop-looted']=()=>popFrame('Air drop looted · gotAirDropNum goes up · 6 s',pop({lead:icon.drop,kick:'Air drop looted',head:'Polar Vipers',sub:'PLV · Juniper opened drop 2 of the match',right:stat('2','Drop',120)}));
F['pop-damage-milestone']=()=>popFrame('Damage milestone · crosses 600 · 6 s',pop({lead:icon.dmg,kick:'Damage milestone',head:'Kaito · 600',sub:'Night Owls · first in the lobby past 600',
  right:`<div style="padding:34px 32px 0;width:300px"><div class="flex jb"><span class="mono mut" style="font-size:12px">Damage</span><span style="font:900 22px/1 P">612</span></div>
   <div style="position:relative;height:10px;background:var(--w06);margin-top:16px"><div style="width:76%;height:10px;background:var(--ink)"></div><i class="abs" style="left:75%;top:-8px;width:2px;height:26px;background:var(--ink)"></i></div>
   <div class="mono faint" style="font-size:12px;margin-top:14px;position:relative;height:14px"><span class="abs" style="left:0">0</span><span class="abs" style="left:75%;transform:translateX(-50%)">600</span><span class="abs" style="right:0">800</span></div></div>`}));

F['pop-last-teams']=()=>{
  const T=[['NWL',4],['CRF',3],['IRW',2],['GLC',1]];
  return popFrame('Last teams · four teams left (threshold set per show) · 8 s',
  `<div data-keep class="abs" style="transform:scale(1.4);transform-origin:0 100%;left:96px;top:540px;width:560px;background:rgba(9,9,11,.94);box-shadow:inset 0 0 0 1px var(--w12)">
    <div class="flex jb ac" style="padding:24px 28px;border-bottom:1px solid var(--hair)"><span class="mono" style="font-size:13px;display:flex;gap:12px;align-items:center"><i class="sq"></i>Final 4 teams</span><span class="mono mut" style="font-size:12px">10 alive · Zone 6</span></div>
    ${T.map(([t,a],i)=>`<div class="flex ac" style="height:72px;padding:0 28px;gap:20px;${i?'border-top:1px solid var(--hair)':''}">${logo(t,44)}<span style="font:800 24px/1 P;text-transform:uppercase;flex:1">${TEAMS[t]}</span>
      <span class="flex" style="gap:6px">${[0,1,2,3].map(k=>`<i style="width:10px;height:28px;${k<a?'background:var(--ink)':'box-shadow:inset 0 0 0 1px var(--w16)'}"></i>`).join('')}</span><span class="blk" style="font-size:28px;width:28px;text-align:right">${a}</span></div>`).join('')}
  </div>`)};

F['pop-zone-closing']=()=>popFrame('Zone closing · from zone 3, under the game compass · while it moves',
  `<div data-keep class="abs flex ac" style="transform:scale(1.4);transform-origin:50% 0;left:660px;top:96px;width:600px;height:96px;background:rgba(9,9,11,.94);box-shadow:inset 0 0 0 1px var(--w12)">
    <div style="width:96px;height:96px;display:grid;place-items:center;border-right:1px solid var(--hair);background:var(--w04)"><svg width="56" height="56" viewBox="0 0 56 56"><circle cx="28" cy="28" r="25" fill="none" stroke="#FAFAFA" stroke-width="3"/><circle cx="31" cy="25" r="12" fill="none" stroke="#FAFAFA" stroke-width="2" stroke-dasharray="4 4"/></svg></div>
    <div style="padding:0 28px;flex:1"><div class="mono" style="font-size:12px">Zone 5 closing</div><div style="height:6px;background:var(--w06);margin-top:14px"><div style="width:58%;height:6px;background:var(--ink)"></div></div></div>
    <div style="padding:0 28px;border-left:1px solid var(--hair);height:100%;display:flex;align-items:center;gap:14px"><i class="dot"></i><span class="blk" style="font-size:52px">0:45</span></div>
  </div>`);

F['pop-spectated-player']=()=>popFrame('Spectated player · from the observer feed, optional · stays while watched',
  `<div data-keep class="abs flex" style="transform:scale(1.4);transform-origin:0 100%;left:96px;top:712px;height:200px;background:rgba(9,9,11,.94);box-shadow:inset 0 0 0 1px var(--w12)">
    <div style="width:168px;position:relative;overflow:hidden;border-right:1px solid var(--hair);background:var(--w04)"><div class="abs" style="left:4px;bottom:0">${sil(160,190,{tall:true})}</div><div class="abs" style="left:10px;top:10px">${logo('NWL',36)}</div></div>
    <div style="padding:24px 32px 0;width:360px"><div class="mono" style="font-size:12px;display:flex;gap:12px;align-items:center"><i class="dot"></i>Now watching</div>
      <div class="blk" style="font-size:56px;margin-top:16px">Kaito</div><div style="font:600 17px/1 P;margin-top:14px" class="mut">Night Owls · 4 of 4 alive</div>
      <div class="mono faint" style="font-size:12px;margin-top:20px">UID 5120 3388 04</div></div>
    <div class="flex" style="border-left:1px solid var(--hair)">${stat('4','Elims')}${stat('612','Damage',140)}${stat('5','Knocks')}</div>
  </div>`);

// bands
function ticker(){
  const st=[['CRF',119],['NWL',113],['IRW',103],['STR',95],['PLV',88]];
  return `<div class="flex ac" style="width:1920px;height:56px;background:rgba(9,9,11,.96);box-shadow:inset 0 1px 0 var(--w12)">
    <div style="height:56px;padding:0 24px;background:var(--ink);color:var(--stage);display:flex;align-items:center;gap:12px;font:900 18px/1 P;text-transform:uppercase;letter-spacing:-.01em">Winter Cup</div>
    <div class="flex ac" style="padding:0 28px;gap:16px;height:56px;border-right:1px solid var(--hair)"><span class="mono mut" style="font-size:12px">Standings</span>
      ${st.map(([t,p],i)=>`<span style="font:800 18px/1 P;white-space:nowrap;display:flex;align-items:center;gap:8px">${i==0?'<i class="sq" style="width:8px;height:8px"></i>':''}<span class="mut" style="font-weight:600">${i+1}</span>${t} <span>${p}</span></span>`).join('<span class="faint">·</span>')}</div>
    <div class="flex ac" style="padding:0 28px;gap:16px;flex:1;height:56px;border-right:1px solid var(--hair);overflow:hidden;white-space:nowrap"><span class="mono mut" style="font-size:12px">News</span><span style="font:600 18px/1 P">3 matches left today · Night Owls 6 behind</span></div>
    <div class="flex ac" style="padding:0 28px;gap:16px;height:56px"><span class="mono mut" style="font-size:12px">Next</span><span style="font:800 18px/1 P;text-transform:uppercase;white-space:nowrap">Match 11 · Rondo · 20:40</span></div>
  </div>`;
}
F['band-ticker']=()=>`${gameBg()}<div class="note" style="color:rgba(250,250,250,.5);top:auto;bottom:64px">Mock · Ticker · bottom band, messages edited in Live</div>
  <div class="abs" style="left:96px;top:520px;width:1728px;height:150px;overflow:hidden;box-shadow:0 0 0 1px var(--w16);background:rgba(9,9,11,.7)">
    <div class="mono abs" style="left:16px;top:14px;font-size:12px;color:var(--mut)">Detail · left part at 1.5×</div>
    <div style="transform:scale(1.5);transform-origin:0 0;position:absolute;left:0;top:50px">${ticker()}</div></div>
  <div class="abs" style="left:0;top:1024px">${ticker()}</div>`;

function bug(){
  return `<div class="flex" style="width:312px;height:88px;background:rgba(9,9,11,.94);box-shadow:inset 0 0 0 1px var(--w12)">
    <div style="flex:1;padding:16px 20px 0"><div class="mono mut" style="font-size:12px">Presented by</div><div style="margin-top:12px">${sponsor().replace('22px/1','28px/1')}</div></div>
    <div class="col" style="justify-content:center;gap:6px;padding:0 16px;border-left:1px solid var(--hair)">${[1,0,0,0].map(a=>`<i style="width:6px;height:12px;background:${a?'var(--cue)':'var(--w16)'}"></i>`).join('')}</div>
  </div>`;
}
F['band-sponsor-bug']=()=>`${gameBg()}<div class="note" style="color:rgba(250,250,250,.5);top:auto;bottom:64px">Mock · Sponsor bug · rotates the event's rotator sponsors every 12 s (1 of 4 shown)</div>
  <div class="abs" style="left:96px;top:300px;width:760px;height:300px;box-shadow:0 0 0 1px var(--w16);background:rgba(9,9,11,.7)">
    <div class="mono abs" style="left:16px;top:14px;font-size:12px;color:var(--mut)">Detail · 2×</div>
    <div class="abs" style="left:68px;top:62px;transform:scale(2);transform-origin:0 0">${bug()}</div></div>
  <div class="abs" style="left:1512px;top:920px">${bug()}</div>`;

// comparisons
function vs(z,ours,title,zn,on){
  return `<div class="abs" style="left:24px;top:40px;right:24px" ><div class="eyb">Comparison · ${title}</div></div>
   <div class="abs" style="left:24px;top:96px;width:924px"><div class="mono mut" style="font-size:18px;margin-bottom:18px">Zenith</div>
     <img src="${z}" style="width:924px;height:520px;object-fit:cover;display:block;box-shadow:0 0 0 1px var(--w16)">
     <div style="margin-top:28px">${zn.map(t=>`<div class="mut" style="font:500 19px/1.4 P;padding:10px 0;border-top:1px solid var(--hair)">${t}</div>`).join('')}</div></div>
   <div class="abs" style="left:972px;top:96px;width:924px"><div class="mono" style="font-size:18px;margin-bottom:18px;display:flex;gap:12px;align-items:center"><i class="sq"></i>Esportra Air</div>
     <img src="${ours}" style="width:924px;height:520px;display:block;box-shadow:0 0 0 1px var(--w16)">
     <div style="margin-top:28px">${on.map(t=>`<div style="font:500 19px/1.4 P;padding:10px 0;border-top:1px solid var(--hair)">${t}</div>`).join('')}</div></div>`;
}
F['vs-wwcd']=()=>vs('../zpng/1.png','png/pubg-wwcd.png','Winner winner chicken dinner',
  ['Centred badge, four game-character renders','Team totals only: elims, points, place','No sign whether the result is checked'],
  ['Team first: name and logo lead, read in one look','Each player\'s elims and damage, photos or a neutral shadow','Overall rank after the match; shown only once confirmed']);
F['vs-standings']=()=>vs('../zpng/6.png','png/pubg-overall-standings.png','Overall standings',
  ['Podium plus table; WWCD shows only dashes','Heavy teal fills on every total','No movement between matches'],
  ['Podium plus table with real WWCD counts','Moves ▲▼ since the last match on every team','One rose cue for the leader; totals stay readable at 720p']);
F['vs-schedule']=()=>vs('../zpng/4.png','png/pubg-map-schedule.png','Map schedule',
  ['Six cards: played, live now, up next','Winner tag without points','No start times or live state'],
  ['Winner with points, marked confirmed from the run sheet','Live card shows time played and teams alive','Start time on every match still to come']);
F['vs-mvp']=()=>vs('../zpng/5.png','png/pubg-match-mvp.png','Match MVP',
  ['Six stat bars, one "best" tag','Bars have no reference point','Rating in a corner'],
  ['Every bar measured against the lobby best, with the lobby average','Best in lobby marked on each stat it applies to','MVP rating is the one rose cue']);
