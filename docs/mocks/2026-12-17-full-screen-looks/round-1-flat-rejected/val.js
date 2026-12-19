// Valorant frames, Esportra look
const VFOOT = 'Esportra Winter Cup · Grand Final · Best of 3';
const F = {};

function holdCard(inner){return `<div class="abs" style="left:1248px;top:300px;width:576px">${inner}</div>`}
function vsCard(o={}){
  const t=(tag,score,win)=>`<div class="flex ac" style="height:136px;gap:28px;border-bottom:1px solid var(--hair)">
     ${logo(tag,96)}<div style="flex:1"><div style="font:800 40px/1 P;text-transform:uppercase;letter-spacing:-.01em">${TEAMS[tag]}</div>
     <div class="mono mut" style="font-size:13px;margin-top:10px">${tag}${win?' · '+win:''}</div></div>
     ${score!=null?`<div class="blk" style="font-size:96px">${score}</div>`:''}</div>`;
  return `<div class="mono mut" style="font-size:14px;padding-bottom:20px;border-bottom:1px solid var(--hair)">${o.label}</div>
    ${t('NWL',o.a,o.wa)}${t('CRF',o.b,o.wb)}
    ${o.foot?`<div class="mono" style="font-size:14px;margin-top:24px;line-height:1.7">${o.foot}</div>`:''}`;
}
function holdLeft(kicker,big,o={}){
  return `<div class="abs" style="left:96px;top:300px;width:1056px">
   <div class="mono" style="font-size:20px;display:flex;align-items:center;gap:16px">${o.cueK?'<i class="dot"></i>':''}${kicker}</div>
   <div class="blk" style="font-size:${o.size||360}px;margin-top:36px;line-height:.82;letter-spacing:-.04em">${big}</div>
   ${o.bar!=null?`<div style="margin-top:56px;width:960px;height:4px;background:var(--w08)"><div style="width:${o.bar}%;height:4px;background:var(--cue)"></div></div>`:''}
   ${o.line?`<div class="mono mut" style="font-size:15px;margin-top:24px">${o.line}</div>`:''}
  </div>`;
}
function topBar(){return `<div class="hd"><div class="eyb">Esportra Winter Cup · Grand Final</div></div><div class="hdr">${emark()}<div class="slot">game logo<br>slot</div></div>`}

F['val-starting-soon']=()=>page(`${bgMark('NWL',940,'left:-260px;top:430px')}${bgMark('CRF',700,'left:1360px;top:730px')}${topBar()}<div class="glow" style="left:-200px;top:120px;width:1400px;height:1000px"></div>
  ${holdLeft('Starting soon','04:59',{bar:62,line:'Broadcast 18:00 CET · Grand Final'})}
  ${holdCard(vsCard({label:'Grand Final · Best of 3',a:null,foot:'<span class="mut">Maps</span> &nbsp;Bind · Lotus · Ascent'}))}
  ${footer(VFOOT)}`);

F['val-break']=()=>page(`${bgMark('NWL',940,'left:-260px;top:430px')}${bgMark('CRF',700,'left:1360px;top:730px')}${topBar()}
  ${holdLeft('Break · back in','08:20',{bar:34,line:'Next · Map 3 · Ascent · decider'})}
  ${holdCard(vsCard({label:'Series after map 2',a:1,b:1,foot:'<span class="mut">Map 1 Bind</span> &nbsp;NWL 13–11<br><span class="mut">Map 2 Lotus</span> CRF 13–9'}))}
  ${footer(VFOOT)}`);

F['val-brb']=()=>page(`${bgMark('NWL',940,'left:-260px;top:430px')}${bgMark('CRF',700,'left:1360px;top:730px')}${topBar()}
  ${holdLeft('Technical pause · Map 3 · Round 14','Be right<br>back',{size:240,cueK:true,line:'Paused 02:14 · the match resumes from round 14'})}
  ${holdCard(vsCard({label:'Map 3 · Ascent · at the pause',a:7,b:6,wa:'Attack',wb:'Defence'}))}
  ${footer(VFOOT)}`);

F['val-ending']=()=>page(`${bgMark('CRF',1000,'left:1100px;top:160px')}${topBar()}<div class="glow" style="left:900px;top:80px;width:1200px;height:1000px"></div>
  ${holdLeft('That is the Winter Cup','Thanks for<br>watching',{size:180,line:'Next · Spring Cup qualifiers · 12 Jan 18:00'})}
  <div class="abs" style="left:1248px;top:300px;width:576px">
    <div class="mono mut" style="font-size:14px;padding-bottom:20px;border-bottom:1px solid var(--hair)">2026 Champions</div>
    <div class="flex ac" style="gap:28px;margin-top:32px">${logo('CRF',150)}<div>
      <div style="font:900 56px/.95 P;text-transform:uppercase;letter-spacing:-.02em">Crimson<br>Five</div>
      <div style="width:64px;height:6px;background:var(--cue);margin-top:18px"></div></div></div>
    <div class="flex" style="margin-top:40px;border-top:1px solid var(--hair)">
      ${[['Series','2–1'],['Maps','Lotus · Ascent'],['MVP','Sable']].map(([k,v],i)=>`<div style="flex:${i==1?1.6:1};padding:20px 0;${i?'padding-left:20px;border-left:1px solid var(--hair)':''}"><div class="mono mut" style="font-size:12px">${k}</div><div style="font:800 26px/1 P;margin-top:12px;text-transform:uppercase">${v}</div></div>`).join('')}
    </div></div>
  ${footer(VFOOT)}`);

// Match intro
F['val-match-intro']=()=>{
  const side=(tag,players,rd,al)=>`<div class="abs col" style="${al=='l'?'left:96px':'right:96px'};top:288px;width:640px;align-items:${al=='l'?'flex-start':'flex-end'};text-align:${al=='l'?'left':'right'}">
    ${logo(tag,200)}
    <div class="blk" style="font-size:88px;margin-top:40px">${TEAMS[tag].replace(' ','<br>')}</div>
    <div class="mono mut" style="font-size:14px;margin-top:24px">${rd}</div>
    <div style="margin-top:40px;display:flex;gap:20px;flex-direction:${al=='l'?'row':'row-reverse'}">${players.map(p=>`<div style="font:700 20px/1 P;text-transform:uppercase">${p}</div>`).join('<span class="faint">/</span>')}</div>
  </div>`;
  return page(`${header({eyb:'Esportra Winter Cup',title:'',sub:null,right:''}).replace('<div class="ttl"></div>','')}
   ${side('NWL',['Kaito','Owlet','Mira','Vanta','Hush'],'Upper bracket winner · 9–2 in maps','l')}
   ${side('CRF',['Sable','Riven','Juno','Tarn','Pike'],'Lower bracket winner · 8–4 in maps','r')}
   <div class="abs col ac" style="left:760px;width:400px;top:330px;text-align:center">
     <div class="mono" style="font-size:16px;display:flex;align-items:center;gap:12px"><i class="sq"></i>Grand Final</div>
     <div class="blk out" style="font-size:200px;margin-top:40px">VS</div>
     <div class="hl" style="width:240px;margin-top:48px"></div>
     <div class="mono mut" style="font-size:14px;margin-top:24px;line-height:1.8">Best of 3<br>18:00 CET</div>
   </div>
   <div class="abs flex ac" style="left:96px;right:96px;top:868px;gap:24px"><div class="hl" style="flex:1"></div><span class="mono mut" style="font-size:13px">Met once this event · Group stage · NWL 13–8 on Bind</span><div class="hl" style="flex:1"></div></div>
   ${footer(VFOOT)}`);
};

// Map veto, Bo3 mid-veto
F['val-map-veto']=()=>{
  const steps=[['Ban','NWL','Haven'],['Ban','CRF','Split'],['Pick','NWL','Bind','CRF picks Defence'],['Pick','CRF','Lotus','NWL picks Attack'],['Ban','NWL','Sunset'],['Ban','CRF',null,'now'],['Decider',null,null]];
  const W=233;
  const card=(s,i)=>{const [a,t,m,x]=s; const ban=a=='Ban'&&m; const now=x=='now';
    return `<div class="abs" style="left:${96+i*(W+16)}px;top:300px;width:${W}px;height:612px;background:${now?'var(--w06)':'var(--w03)'};box-shadow:inset 0 0 0 1px ${now?'var(--ink)':'var(--hair)'}">
     <div class="flex jb ac" style="padding:20px 20px 0"><span class="mono ${now?'':'mut'}" style="font-size:13px">${pad(i+1)} ${a}</span></div>
     <div class="flex ac" style="gap:12px;padding:18px 20px 0;height:72px">${t?logo(t,40,{dim:ban})+`<span style="font:800 22px/1 P;${ban?'color:var(--faint)':''}">${t}</span>`:'<span class="faint" style="font:800 22px/1 P">—</span>'}</div>
     <div class="abs" style="left:0;top:150px;opacity:${ban?.4:m?1:.5}">${mapArt(i+11,W,280)}</div>
     ${ban?`<svg class="abs" style="left:0;top:150px" width="${W}" height="280"><path d="M24 256 L${W-24} 24" stroke="#FAFAFA" stroke-opacity=".5" stroke-width="2"/></svg>`:''}
     <div class="abs" style="left:20px;right:20px;bottom:24px">
       ${now?`<div class="mono cue" style="font-size:13px;display:flex;gap:10px;align-items:center"><i class="dot"></i>Banning</div><div class="blk" style="font-size:56px;margin-top:16px">0:23</div><div class="mut" style="font:600 18px/1.3 P;margin-top:12px">Icebox or Ascent</div>`
        : m?`<div class="blk" style="font-size:40px;${ban?'color:var(--faint);text-decoration:line-through;text-decoration-thickness:3px':''}">${m}</div><div class="mono mut" style="font-size:11px;margin-top:14px;line-height:1.6;min-height:18px">${x||(ban?'Banned':'')}</div>`
        : `<div class="blk faint" style="font-size:40px">TBD</div><div class="mono mut" style="font-size:11px;margin-top:14px">NWL side</div>`}
     </div></div>`};
  return page(`${header({eyb:'Esportra Winter Cup · Grand Final',title:'Map veto',sub:'Best of 3 · step 6 of 7 · Crimson Five to ban'})}
    ${steps.map(card).join('')}${footer(VFOOT)}`);
};

// Agent select 5v5
F['val-agent-select']=()=>{
  const A=[['Kaito','Jett','Duelist'],['Owlet','Sova','Initiator'],['Mira','Omen','Controller'],['Vanta','Killjoy','Sentinel'],['Hush','Skye','Initiator']];
  const B=[['Sable','Raze','Duelist'],['Riven','Fade','Initiator'],['Juno','Viper','Controller'],['Tarn','Cypher','Sentinel'],['Pike',null,'Choosing']];
  const card=(p,x)=>{const choosing=!p[1];
    return `<div class="abs" style="left:${x}px;top:376px;width:152px;height:536px;background:var(--w03);box-shadow:inset 0 0 0 1px ${choosing?'var(--ink)':'var(--hair)'}">
      <div class="abs" style="left:0;top:0;width:152px;height:330px;overflow:hidden;background:repeating-linear-gradient(135deg,var(--w02) 0 2px,transparent 2px 12px)">
        <div class="abs" style="left:6px;bottom:0">${sil(140,250,{tall:true,dim:choosing})}</div></div>
      <div class="abs mono faint" style="left:16px;top:16px;font-size:9px">agent art</div>
      <div class="abs" style="left:16px;right:16px;bottom:20px">
       <div class="blk ${choosing?'faint':''}" style="font-size:26px">${p[1]||'—'}</div>
       <div class="mono ${choosing?'cue':'mut'}" style="font-size:10px;margin-top:12px;letter-spacing:.2em">${choosing?'Choosing':p[2]}</div>
       <div class="hl" style="margin:16px 0"></div>
       <div style="font:700 18px/1 P;text-transform:uppercase">${p[0]}</div>
       <div class="mono" style="font-size:10px;margin-top:10px;letter-spacing:.2em;color:${choosing?'var(--faint)':'var(--ink)'}">${choosing?'Open':'Locked'}</div>
      </div></div>`};
  const th=(tag,side,x,al)=>`<div class="abs flex ac" style="left:${x}px;top:288px;width:816px;gap:16px;${al=='r'?'flex-direction:row-reverse':''}">${logo(tag,56)}<div style="${al=='r'?'text-align:right':''}"><div style="font:800 28px/1 P;text-transform:uppercase">${TEAMS[tag]}</div><div class="mono mut" style="font-size:12px;margin-top:8px">${side}</div></div></div>`;
  return page(`${header({eyb:'Esportra Winter Cup · Grand Final',title:'Agent select',sub:'Map 3 · Ascent · decider'}).replace('font:900 104px','font:900 88px')}
   ${th('NWL','Attack first',96,'l')}${th('CRF','Defence first',1008,'r')}
   ${A.map((p,i)=>card(p,96+i*166)).join('')}${B.map((p,i)=>card(p,1008+i*166)).join('')}
   <div class="abs" style="left:959px;top:376px;width:1px;height:536px;background:var(--hair)"></div>
   ${footer(VFOOT+' · Map 3')}`);
};

// Map result
F['val-map-result']=()=>{const BG=bgMark('CRF',900,'left:-180px;top:380px');
  const st=[['Attack rounds',6,4],['Defence rounds',7,5],['First kills',14,8],['Clutches',3,1],['Pistols won',2,0]];
  return page(`${BG}${header({eyb:'Esportra Winter Cup · Grand Final',title:'Map 2 · Lotus',sub:'Crimson Five win · series 1–1'})}
   <div class="abs" style="left:96px;top:320px;width:900px">
     <div class="flex ac" style="gap:32px">${logo('CRF',140)}<div><div class="mono" style="font-size:14px;display:flex;gap:12px;align-items:center"><i class="sq"></i>Winner</div><div style="font:900 68px/1 P;text-transform:uppercase;margin-top:12px;letter-spacing:-.02em">Crimson Five</div></div></div>
     <div class="flex" style="align-items:flex-end;gap:40px;margin-top:40px">
       <div class="blk" style="font-size:330px;letter-spacing:-.05em">13</div>
       <div class="blk faint" style="font-size:120px;padding-bottom:40px">–</div>
       <div class="blk out-f" style="font-size:330px;letter-spacing:-.05em">9</div>
       <div style="padding-bottom:44px">${logo('NWL',80,{dim:true})}<div class="mono mut" style="font-size:12px;margin-top:12px">NWL</div></div>
     </div>
   </div>
   <div class="abs" style="left:1104px;top:320px;width:720px">
     <div class="flex jb th" style="padding-bottom:16px;border-bottom:1px solid var(--hair)"><span>CRF</span><span>Map stats</span><span>NWL</span></div>
     ${st.map(([k,a,b])=>{const m=Math.max(a,b,1);return `<div style="padding:18px 0;border-bottom:1px solid var(--hair)">
        <div class="flex jb ac"><span class="blk" style="font-size:40px">${a}</span><span class="mono mut" style="font-size:12px">${k}</span><span class="blk ${b<a?'faint':''}" style="font-size:40px">${b}</span></div>
        <div class="flex" style="gap:8px;margin-top:12px"><div style="flex:1;display:flex;justify-content:flex-end;background:var(--w04)"><div style="width:${a/m*100}%;height:6px;background:var(--ink)"></div></div><div style="flex:1;background:var(--w04)"><div style="width:${b/m*100}%;height:6px;background:var(--w16)"></div></div></div></div>`}).join('')}
     <div class="flex ac" style="gap:20px;margin-top:24px"><span class="mono mut" style="font-size:12px">Top player</span><span style="font:800 24px/1 P">SABLE</span><span class="mono" style="font-size:12px">312 ACS · 24/11/6</span></div>
   </div>
   ${footer(VFOOT+' · Map 2')}`);
};

// Series
F['val-series']=()=>{
  const maps=[['Map 1','Bind','NWL',13,11,'NWL pick · CRF defence'],['Map 2','Lotus','CRF',13,9,'CRF pick · NWL attack'],['Map 3','Ascent',null,7,5,'Decider · round 13 · NWL attack']];
  return page(`${header({eyb:'Esportra Winter Cup · Grand Final',title:'Series',sub:'Best of 3 · first to 2 maps'})}
   <div class="abs flex ac" style="left:96px;top:300px;width:1728px;height:240px;justify-content:space-between">
     <div class="flex ac" style="gap:36px">${logo('NWL',160)}<div><div class="blk" style="font-size:64px">Night<br>Owls</div></div></div>
     <div class="flex ac" style="gap:48px"><span class="blk" style="font-size:220px">1</span><span class="blk faint" style="font-size:96px">–</span><span class="blk" style="font-size:220px">1</span></div>
     <div class="flex ac" style="gap:36px;text-align:right"><div class="blk" style="font-size:64px">Crimson<br>Five</div>${logo('CRF',160)}</div>
   </div>
   ${maps.map((m,i)=>{const live=!m[2]; return `<div class="abs" style="left:${96+i*587}px;top:600px;width:554px;height:312px;background:var(--w03);box-shadow:inset 0 0 0 1px ${live?'var(--ink)':'var(--hair)'};overflow:hidden">
     <div class="abs" style="right:-40px;top:-10px;opacity:.45">${mapArt(30+i,360,330)}</div>
     <div class="abs" style="left:28px;top:28px"><div class="mono ${live?'':'mut'}" style="font-size:13px;display:flex;gap:10px;align-items:center">${live?'<i class="dot"></i>Live · ':''}${m[0]}</div>
       <div class="blk" style="font-size:56px;margin-top:16px">${m[1]}</div></div>
     <div class="abs" style="left:28px;bottom:28px;right:28px">
       <div class="flex ac" style="gap:16px">${live?'':logo(m[2],40)}<span class="blk" style="font-size:64px">${m[3]}–${m[4]}</span>${live?'':`<span style="font:800 20px/1 P">${m[2]} WIN</span>`}</div>
       <div class="mono mut" style="font-size:11px;margin-top:16px">${m[5]}</div></div></div>`}).join('')}
   ${footer(VFOOT)}`);
};

// Standings
F['val-standings']=()=>{
  const T=[['CRF',6,1,'13–4',+71,'WWWLW'],['NWL',6,1,'12–3',+64,'WWWWL'],['IRW',5,2,'11–6',+29,'WLWWW'],['STR',4,3,'9–8',+6,'LWWLW'],['PLV',3,4,'8–9',-4,'WLLWL'],['GLC',2,5,'6–11',-31,'LLWLW'],['NSA',1,6,'4–12',-58,'LLLWL'],['BLT',1,6,'3–13',-77,'LWLLL']];
  const cols='72px 72px 1fr 140px 160px 220px 260px';
  return page(`${header({eyb:'Esportra Winter Cup',title:'Group standings',sub:'Group stage final · top 4 to playoffs'})}
   <div class="abs" style="left:96px;top:300px;width:1728px">
    <div class="row th" style="grid-template-columns:${cols};height:44px"><span style="padding-left:24px">#</span><span></span><span>Team</span><span>W–L</span><span>Maps</span><span>Round diff</span><span>Last 5</span></div>
    ${T.map((t,i)=>`${i==4?`<div class="flex ac" style="height:28px;gap:16px"><span class="mono" style="font-size:11px">Playoffs ↑</span><div style="flex:1;border-top:1px dashed var(--w16)"></div></div>`:''}
     <div class="row ${i==0?'lead':''}" style="grid-template-columns:${cols};height:66px;${i%2?'':'background:var(--w02)'}">
      <span class="blk" style="font-size:32px;padding-left:24px">${i+1}</span>${logo(t[0],40,{dim:i>3})}
      <span style="font:800 26px/1 P;text-transform:uppercase;${i>3?'color:var(--mut)':''}">${TEAMS[t[0]]} <span class="mono mut" style="font-size:12px;margin-left:10px">${t[0]}</span></span>
      <span class="blk" style="font-size:30px">${t[1]}–${t[2]}</span><span style="font:700 24px/1 P">${t[3]}</span><span style="font:700 24px/1 P">${t[4]>0?'+':''}${t[4]}</span>
      <span class="flex" style="gap:8px">${[...t[5]].map(c=>`<i style="width:28px;height:28px;display:grid;place-items:center;font:700 11px/1 M;${c=='W'?'background:var(--ink);color:var(--stage)':'box-shadow:inset 0 0 0 1px var(--w16);color:var(--mut)'}">${c}</i>`).join('')}</span>
     </div>`).join('')}
   </div>${footer('Esportra Winter Cup · Group stage')}`);
};

// Player profile
F['val-player-profile']=()=>{const BG=bgMark('CRF',980,'left:900px;top:120px');
  const st=[['ACS',268,'#1 in event',true],['K/D','1.34','#2'],['ADR',171,'#1'],['HS%','31%','#4'],['First kills / round','0.19','#3'],['Rating','1.21','#2']];
  return page(`${BG}<div class="abs" style="left:96px;top:72px;width:560px;height:840px;background:var(--w03);box-shadow:inset 0 0 0 1px var(--hair);overflow:hidden">
     <div class="abs" style="left:20px;bottom:0">${sil(520,760,{tall:true})}</div>
     <div class="abs mono faint" style="left:24px;top:24px;font-size:11px">Player photo</div>
     <div class="abs" style="left:24px;bottom:24px">${logo('CRF',96)}</div></div>
   <div class="hdr">${emark()}<div class="slot">game logo<br>slot</div></div>
   <div class="abs" style="left:720px;top:196px;width:1104px">
     <div class="eyb">Player profile · Crimson Five · Duelist</div>
     <div class="blk" style="font-size:230px;margin-top:24px;letter-spacing:-.04em">Sable</div>
     <div class="flex" style="gap:12px;margin-top:32px">${['Jett','Raze','Neon'].map((a,i)=>`<span class="chip ${i==0?'inv':''}">${a}${i==0?' · 62%':''}</span>`).join('')}</div>
     <div style="display:grid;grid-template-columns:repeat(3,1fr);margin-top:36px;border-top:1px solid var(--hair)">
      ${st.map(([k,v,r,cue],i)=>`<div style="padding:18px 0 18px ${i%3?'28px':'0'};${i%3?'border-left:1px solid var(--hair)':''};${i<3?'border-bottom:1px solid var(--hair)':''}">
        <div class="mono mut" style="font-size:12px">${k}</div><div class="blk" style="font-size:84px;margin-top:14px">${v}</div>
        <div class="mono ${cue?'cue':'mut'}" style="font-size:12px;margin-top:14px">${r}</div></div>`).join('')}
     </div></div>
   ${footer('Esportra Winter Cup · Grand Final · event stats, 11 maps')}`);
};

// Champion (Trophy)
F['val-champion']=()=>page(`${bgMark('CRF',1100,'left:-300px;top:300px',.035)}<div class="glow" style="left:820px;top:-120px;width:1300px;height:1300px;background:radial-gradient(closest-side,rgba(250,250,250,.09),rgba(250,250,250,0))"></div>
   ${topBar()}
   <div class="abs" style="left:1180px;top:208px">${logo('CRF',560,{outline:true,sw:.6})}</div>
   <div class="abs" style="left:96px;top:256px;width:1040px">
     <div class="mono" style="font-size:20px;display:flex;gap:16px;align-items:center"><i style="width:48px;height:4px;background:var(--cue);display:inline-block"></i>2026 Champions</div>
     <div class="blk" style="font-size:184px;margin-top:32px;letter-spacing:-.045em">Crimson<br>Five</div>
     <div class="flex" style="gap:28px;margin-top:40px">${['Sable','Riven','Juno','Tarn','Pike'].map(p=>`<span style="font:700 28px/1 P;text-transform:uppercase">${p}</span>`).join('<span class="faint">/</span>')}</div>
     <div class="flex" style="margin-top:32px;border-top:1px solid var(--hair);width:1040px">
      ${[['Grand Final','2–1 NWL'],['Maps','Lotus · Ascent'],['Event record','14–5'],['Final MVP','Sable']].map(([k,v],i)=>`<div style="flex:${i==1?1.5:1};padding:22px 0 0 ${i?'24px':'0'};${i?'border-left:1px solid var(--hair)':''}"><div class="mono mut" style="font-size:12px">${k}</div><div style="font:800 32px/1 P;margin-top:12px;text-transform:uppercase;white-space:nowrap">${v}</div></div>`).join('')}
     </div></div>
   ${footer('Esportra Winter Cup 2026 · Grand Final')}`);
