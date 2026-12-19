// PUBG MOBILE frames, Esportra look
const PFOOT='Esportra Winter Cup · Grand Final · Day 2';
// overall after 9 of 12: tag, wwcd, place, elims, prevRank
const OV=[['CRF',3,62,57,1],['NWL',2,55,58,2],['IRW',2,49,54,4],['STR',1,44,51,3],['PLV',1,41,47,5],['GLC',0,38,44,7],['NSA',0,36,41,6],['BLT',0,33,39,8],['RGT',0,30,37,10],['EMB',0,27,35,9],['FRL',0,26,31,11],['SLO',0,22,30,13],['ATN',0,21,26,12],['HWK',0,18,24,14],['STB',0,14,22,16],['ECM',0,12,19,15]];
const mv=(prev,now)=>{const d=prev-now; return d>0?`<span style="font:700 13px/1 M">▲${d}</span>`:d<0?`<span class="mut" style="font:700 13px/1 M">▼${-d}</span>`:`<span class="faint" style="font:700 13px/1 M">–</span>`};

F['pubg-starting-soon']=()=>{
  const M=[[7,'Erangel','18:00'],[8,'Miramar','18:40'],[9,'Sanhok','19:20'],[10,'Erangel','20:00'],[11,'Rondo','20:40'],[12,'Miramar','21:20']];
  return page(`${bgEvent(1100,'left:-280px;top:260px',.04)}${topBar().replace('Grand Final','Grand Final · Day 2')}<div class="glow" style="left:-200px;top:120px;width:1400px;height:1000px"></div>
   ${holdLeft('Starting soon','06:42',{bar:48,line:'Day 2 of 2 · 16 teams · 6 matches'})}
   <div class="abs" style="left:1248px;top:300px;width:576px">
     <div class="mono mut" style="font-size:14px;padding-bottom:20px;border-bottom:1px solid var(--hair)">Today's matches</div>
     ${M.map(m=>`<div class="flex ac" style="height:88px;border-bottom:1px solid var(--hair);gap:24px">
        <span class="blk" style="font-size:48px;width:84px">${pad(m[0])}</span><span style="font:800 30px/1 P;text-transform:uppercase;flex:1">${m[1]}</span><span class="mono" style="font-size:16px">${m[2]}</span></div>`).join('')}
   </div>${footer(PFOOT)}`);
};

F['pubg-map-schedule']=()=>{
  const C=[[7,'Erangel','p','STR',21,'18:00'],[8,'Miramar','p','CRF',26,'18:40'],[9,'Sanhok','p','NWL',24,'19:20'],[10,'Erangel','l',null,null,'17:42 in'],[11,'Rondo','n',null,null,'20:40'],[12,'Miramar','n',null,null,'21:20']];
  const W=268;
  return page(`${header({eyb:'Esportra Winter Cup · Grand Final',title:'Map schedule',sub:'Day 2 · 6 matches · 3 played'})}
   ${C.map((c,i)=>{const [n,map,s,w,pts,t]=c; const live=s=='l', played=s=='p';
    return `<div class="abs" style="left:${96+i*(W+24)}px;top:296px;width:${W}px;height:616px;background:${live?'var(--w06)':'var(--w03)'};box-shadow:inset 0 0 0 1px ${live?'var(--ink)':'var(--hair)'};overflow:hidden">
      <div class="abs" style="left:24px;top:24px"><div class="mono ${played?'mut':''}" style="font-size:12px">Match</div>
        <div class="blk ${live?'':'out'}" style="font-size:112px;margin-top:10px;${played?'-webkit-text-stroke-color:var(--faint)':''}">${pad(n)}</div></div>
      <div class="abs" style="left:-20px;top:168px;opacity:${live?1:played?.55:.75}">${mapArt(n*5+1,W+40,250)}</div>
      <div class="abs" style="left:24px;top:400px"><div class="blk" style="font-size:40px">${map}</div>
        <div class="mono ${live?'':'mut'}" style="font-size:12px;margin-top:14px;display:flex;gap:10px;align-items:center">${live?'<i class="dot"></i>Live now':played?'Played':'Up next'}</div>
        <div style="font:700 22px/1 P;margin-top:10px" class="${live?'':'mut'}">${t}</div></div>
      <div class="abs" style="left:0;right:0;bottom:0;height:96px;border-top:1px solid var(--hair);display:flex;align-items:center;gap:16px;padding:0 24px;${played?'background:var(--w04)':''}">
        ${played?`${logo(w,48)}<div><div class="mono mut" style="font-size:10px">WWCD · pts</div><div style="font:900 30px/1 P;margin-top:8px;white-space:nowrap">${w} <span class="mut" style="font:700 24px/1 P">${pts}</span></div></div>`
        : live?`<div><div class="mono mut" style="font-size:10px">Teams alive</div><div class="blk" style="font-size:36px;margin-top:8px">10<span class="faint" style="font-size:22px"> /16</span></div></div>`
        : `<div class="mono faint" style="font-size:11px">${n==12?'Last match':'16 teams'}</div>`}
      </div></div>`}).join('')}
   ${footer(PFOOT)}`);
};

F['pubg-playing-teams']=()=>{
  const tags=Object.keys(TEAMS);
  return page(`${header({eyb:'Esportra Winter Cup · Grand Final',title:'Playing teams',sub:'Day 2 · 16 teams · 64 players'})}
   ${tags.map((t,i)=>{const c=i%4,r=Math.floor(i/4); const champ=t=='NSA';
     return `<div class="abs flex ac" style="left:${96+c*438}px;top:${296+r*156}px;width:414px;height:140px;background:var(--w03);box-shadow:inset 0 0 0 1px var(--hair);gap:24px;padding:0 24px">
      <span class="mono faint abs" style="right:20px;top:18px;font-size:12px">${pad(i+1)}</span>
      ${logo(t,88)}<div style="min-width:0"><div style="font:900 40px/1 P;letter-spacing:-.01em">${t}</div>
       <div style="font:600 18px/1 P;margin-top:10px;text-transform:uppercase;white-space:nowrap" class="mut">${TEAMS[t]}</div>
       ${champ?`<div class="mono" style="font-size:10px;margin-top:10px;display:flex;gap:8px;align-items:center"><i class="sq" style="width:8px;height:8px"></i>Title holder</div>`:''}</div></div>`}).join('')}
   ${footer(PFOOT)}`);
};

const PLACE=[15,12,10,8,6,4,2,1,1,1,1,1,0,0,0,0];
F['pubg-match-results']=()=>{
  const R=[['NWL',9],['CRF',7],['STR',6],['IRW',4],['PLV',5],['NSA',3],['GLC',4],['BLT',2],['EMB',3],['RGT',1],['SLO',2],['FRL',1],['ATN',2],['HWK',0],['ECM',1],['STB',0]].map((r,i)=>({t:r[0],e:r[1],p:PLACE[i],tot:PLACE[i]+r[1],pl:i+1}));
  const S=[...R].sort((a,b)=>b.tot-a.tot||a.pl-b.pl);
  const cols='72px 56px 1fr 96px 96px 112px';
  const tbl=(rows,off)=>`<div class="abs" style="left:${off}px;top:296px;width:840px">
    <div class="row th" style="grid-template-columns:${cols};height:44px"><span style="padding-left:20px">#</span><span></span><span>Team</span><span style="text-align:center">Place</span><span style="text-align:center">Elims</span><span style="text-align:center">Total</span></div>
    ${rows.map((r,i)=>{const k=S.indexOf(r);const first=k==0;return `<div class="row ${first?'lead':''}" style="grid-template-columns:${cols};height:70px;${k%2?'':'background:var(--w02)'}">
      <span class="blk" style="font-size:32px;padding-left:20px">${k+1}</span>${logo(r.t,40)}
      <span style="font:800 24px/1 P;text-transform:uppercase;white-space:nowrap;display:flex;align-items:center">${TEAMS[r.t]}${first?' <span class="chip inv" style="height:24px;margin-left:12px;font-size:10px">WWCD</span>':''}</span>
      <span style="text-align:center;font:700 24px/1 P">#${r.pl}</span><span style="text-align:center;font:700 24px/1 P">${r.e}</span><span class="cell-t"><span class="blk" style="font-size:32px">${r.tot}</span></span></div>`}).join('')}</div>`;
  return page(`${header({eyb:'Esportra Winter Cup · Grand Final',title:'Match 9 results',sub:'Sanhok · confirmed · 15-12-10-8-6-4-2-1 + 1 per elim'})}
   ${tbl(S.slice(0,8),96)}${tbl(S.slice(8),984)}${footer(PFOOT)}`);
};

F['pubg-overall-standings']=()=>{
  const pod=[[1,OV[1],560],[0,OV[0],624],[2,OV[2],520]];
  const cols='64px 48px 44px 1fr 88px 88px 88px 104px';
  return page(`${header({eyb:'Esportra Winter Cup · Grand Final',title:'Overall standings',sub:'Day 2 · after match 9 of 12'})}
   ${pod.map(([rk,t,h],i)=>{const tot=t[2]+t[3]; const lead=rk==0; return `<div class="abs" style="left:${96+i*264}px;top:${296+624-h}px;width:248px;height:${h}px;background:${lead?'var(--w06)':'var(--w03)'};box-shadow:inset 0 0 0 1px ${lead?'var(--w16)':'var(--hair)'}">
      <div class="abs" style="left:0;right:0;top:0;height:4px;background:${lead?'var(--cue)':'var(--w16)'}"></div>
      <div class="abs blk out" style="left:24px;top:28px;font-size:120px">${rk+1}</div>
      <div class="abs" style="right:24px;top:40px">${mv(t[4],rk+1)}</div>
      <div class="abs col ac" style="left:0;right:0;bottom:108px;text-align:center">${logo(t[0],lead?120:96)}
        <div style="font:800 24px/1.05 P;text-transform:uppercase;margin-top:24px">${TEAMS[t[0]]}</div>
        <div class="blk" style="font-size:${lead?104:88}px;margin-top:20px">${tot}</div><div class="mono mut" style="font-size:11px;margin-top:10px">Points</div></div>
      <div class="abs flex" style="left:0;right:0;bottom:0;height:84px;border-top:1px solid var(--hair)">${[['WWCD',t[1]],['Place',t[2]],['Elims',t[3]]].map(([k,v],j)=>`<div style="flex:1;text-align:center;padding-top:18px;${j?'border-left:1px solid var(--hair)':''}"><div style="font:800 26px/1 P">${v}</div><div class="mono mut" style="font-size:9px;margin-top:10px;letter-spacing:.2em">${k}</div></div>`).join('')}</div>
     </div>`}).join('')}
   <div class="abs" style="left:928px;top:296px;width:896px">
     <div class="row th" style="grid-template-columns:${cols};height:40px"><span style="padding-left:16px">#</span><span></span><span></span><span>Team</span><span style="text-align:center">WWCD</span><span style="text-align:center">Place</span><span style="text-align:center">Elims</span><span style="text-align:center">Total</span></div>
     ${OV.slice(3).map((t,i)=>`<div class="row" style="grid-template-columns:${cols};height:44.9px;${i%2?'':'background:var(--w02)'}">
       <span style="font:900 22px/1 P;padding-left:16px">${i+4}</span>${mv(t[4],i+4)}${logo(t[0],28)}
       <span style="font:700 19px/1 P;text-transform:uppercase;padding-left:8px">${TEAMS[t[0]]}</span>
       <span style="text-align:center;font:600 19px/1 P" class="${t[1]?'':'faint'}">${t[1]||'–'}</span><span style="text-align:center;font:600 19px/1 P">${t[2]}</span><span style="text-align:center;font:600 19px/1 P">${t[3]}</span>
       <span class="cell-t"><span style="font:900 22px/1 P">${t[2]+t[3]}</span></span></div>`).join('')}
   </div>${footer(PFOOT+' · ▲▼ moves since match 8')}`);
};

F['pubg-day-standings']=()=>{
  const D={CRF:[68,51],NWL:[70,43],IRW:[55,48],STR:[52,43],PLV:[46,42],GLC:[49,33],NSA:[40,37],BLT:[41,31],RGT:[35,32],EMB:[30,32],FRL:[33,24],SLO:[26,26],ATN:[25,22],HWK:[20,22],STB:[21,15],ECM:[15,16]};
  const rows=Object.entries(D).map(([t,d])=>({t,d,tot:d[0]+d[1]})).sort((a,b)=>b.tot-a.tot);
  const d1=[...rows].sort((a,b)=>b.d[0]-a.d[0]).map(r=>r.t);
  const max=rows[0].tot; const cols='64px 48px 44px 340px 1fr 96px 96px 112px';
  return page(`${header({eyb:'Esportra Winter Cup · Grand Final',title:'Day 2 standings',sub:'After match 3 of 6 today · 9 of 12 in total'})}
   <div class="abs flex ac" style="right:96px;top:250px;gap:24px"><span class="flex ac mono mut" style="gap:10px;font-size:11px"><i style="width:24px;height:10px;background:var(--w16)"></i>Day 1</span><span class="flex ac mono mut" style="gap:10px;font-size:11px"><i style="width:24px;height:10px;background:var(--ink)"></i>Day 2</span></div>
   <div class="abs" style="left:96px;top:288px;width:1728px">
    <div class="row th" style="grid-template-columns:${cols};height:40px"><span style="padding-left:16px">#</span><span></span><span></span><span>Team</span><span>Points by day</span><span style="text-align:center">Day 1</span><span style="text-align:center">Day 2</span><span style="text-align:center">Total</span></div>
    ${rows.map((r,i)=>`<div class="row ${i==0?'lead':''}" style="grid-template-columns:${cols};height:36.5px;${i%2?'':'background:var(--w02)'}">
      <span style="font:900 20px/1 P;padding-left:16px">${i+1}</span>${mv(d1.indexOf(r.t)+1,i+1)}${logo(r.t,24)}
      <span style="font:700 18px/1 P;text-transform:uppercase;padding-left:6px">${TEAMS[r.t]}</span>
      <span class="flex" style="height:10px;padding-right:32px"><i style="width:${r.d[0]/max*92}%;background:var(--w16)"></i><i style="width:${r.d[1]/max*92}%;background:var(--ink)"></i></span>
      <span class="mut" style="text-align:center;font:600 18px/1 P">${r.d[0]}</span><span style="text-align:center;font:700 18px/1 P">${r.d[1]}</span>
      <span class="cell-t"><span style="font:900 20px/1 P">${r.tot}</span></span></div>`).join('')}
   </div>${footer(PFOOT+' · ▲▼ vs end of Day 1')}`);
};

F['pubg-wwcd']=()=>{
  const P=[['Kaito',4,812],['Owlet',3,544],['Mira',1,402],['Vanta',1,287]];
  return page(`${bgMark('NWL',1000,'left:-240px;top:380px',.04)}${topBar().replace('Grand Final','Grand Final · Day 2')}<div class="glow" style="left:900px;top:80px;width:1100px;height:1000px"></div>
   <div class="abs" style="left:96px;top:216px;width:860px">
     <div class="mono" style="font-size:18px">Match 9 · Sanhok · confirmed</div>
     <div class="blk" style="font-size:96px;margin-top:20px;letter-spacing:-.04em;white-space:nowrap">Winner winner</div>
     <div class="blk out" style="font-size:96px;letter-spacing:-.04em;margin-top:6px;white-space:nowrap">chicken dinner</div>
     <div class="flex ac" style="gap:32px;margin-top:40px">${logo('NWL',160)}<div>
       <div class="blk" style="font-size:96px;letter-spacing:-.03em">Night Owls</div>
       <div class="flex ac" style="gap:16px;margin-top:18px"><i style="width:64px;height:6px;background:var(--cue)"></i><span class="mono" style="font-size:14px">NWL · 2nd WWCD today</span></div></div></div>
     <div class="flex" style="margin-top:36px;border-top:1px solid var(--hair)">${[['Place','#1'],['Elims','9'],['Points','24'],['Overall','2nd']].map(([k,v],i)=>`<div style="flex:1;padding:24px 0 0 ${i?'28px':'0'};${i?'border-left:1px solid var(--hair)':''}"><div class="mono mut" style="font-size:12px">${k}</div><div class="blk" style="font-size:80px;margin-top:16px">${v}</div></div>`).join('')}</div>
   </div>
   ${P.map((p,i)=>`<div class="abs" style="left:${1016+i*204}px;top:232px;width:192px;height:680px">
      <div class="abs" style="left:6px;bottom:148px">${sil(180,440,{tall:true})}</div>
      <div class="abs" style="left:0;right:0;bottom:0;height:136px;border-top:1px solid var(--w16);padding-top:20px">
        <div style="font:800 24px/1 P;text-transform:uppercase">${p[0]}</div>
        <div class="flex" style="gap:20px;margin-top:18px"><div><div class="blk" style="font-size:44px">${p[1]}</div><div class="mono mut" style="font-size:10px;margin-top:8px">Elims</div></div>
        <div><div class="blk" style="font-size:44px">${p[2]}</div><div class="mono mut" style="font-size:10px;margin-top:8px">Damage</div></div></div></div></div>`).join('')}
   ${footer(PFOOT)}`);
};

F['pubg-match-mvp']=()=>{
  const S=[['Damage',812,'812',1060,560,true],['Elims',4,'4',6,2.1],['Knocks',5,'5',5,2.4,true],['Assists',2,'2',4,1.3],['Healing',340,'340',610,290],['Survival',29.2,'29:12',29.2,18.5,true]];
  return page(`${bgMark('NWL',900,'left:1080px;top:-200px',.035)}<div class="abs" style="left:96px;top:72px;width:560px;height:840px;background:var(--w03);box-shadow:inset 0 0 0 1px var(--hair);overflow:hidden">
     <div class="abs" style="left:20px;bottom:0">${sil(520,760,{tall:true})}</div>
     <div class="abs mono faint" style="left:24px;top:24px;font-size:11px">Player photo</div>
     <div class="abs blk out-f" style="left:24px;bottom:16px;font-size:180px">MVP</div></div>
   <div class="hdr">${emark()}<div class="slot">game logo<br>slot</div></div>
   <div class="abs" style="left:720px;top:168px;width:1104px">
     <div class="eyb">Match 9 MVP · Sanhok</div>
     <div class="flex jb" style="align-items:flex-end;margin-top:20px">
       <div><div class="blk" style="font-size:156px;letter-spacing:-.04em">Kaito</div>
         <div class="flex ac" style="gap:16px;margin-top:16px">${logo('NWL',48)}<span style="font:700 28px/1 P;text-transform:uppercase">Night Owls</span></div></div>
       <div style="text-align:right"><div class="blk cue" style="font-size:112px">94.6</div><div class="mono mut" style="font-size:12px;margin-top:12px">MVP rating · lobby best</div></div>
     </div>
     <div style="margin-top:20px;border-top:1px solid var(--hair)">
      ${S.map(([k,v,txt,best,avg,isBest])=>`<div style="padding:8px 0 12px;border-bottom:1px solid var(--hair)">
        <div class="flex jb ac"><span class="flex ac" style="gap:14px"><span class="mono" style="font-size:13px">${k}</span>${isBest?'<span class="chip inv" style="height:22px;font-size:9px;padding:0 8px">Best in lobby</span>':''}</span><span class="blk" style="font-size:36px">${txt}</span></div>
        <div style="position:relative;height:8px;background:var(--w06);margin-top:12px">
          <div style="width:${v/best*100}%;height:8px;background:var(--ink)"></div>
          <i class="abs" style="left:${avg/best*100}%;top:-6px;width:2px;height:20px;background:var(--faint)"></i></div></div>`).join('')}
      <div class="mono faint" style="font-size:11px;margin-top:14px;display:flex;gap:10px;align-items:center"><i style="width:2px;height:14px;background:var(--faint)"></i>Lobby average · bar length against the best in the lobby</div>
     </div></div>
   ${footer(PFOOT)}`);
};

F['pubg-champions']=()=>{
  const J=[6,3,2,2,1,2,1,1,1,1,1,1]; const w=700,h=180;
  const pts=J.map((r,i)=>[i*w/11, (r-1)/5*h]);
  return page(`${bgMark('CRF',1000,'left:-260px;top:420px',.035)}<div class="glow" style="left:860px;top:-160px;width:1300px;height:1300px;background:radial-gradient(closest-side,rgba(250,250,250,.09),rgba(250,250,250,0))"></div>
   ${topBar().replace('Grand Final','Grand Final · final standings')}
   <div class="abs" style="left:96px;top:240px;width:960px">
     <div class="mono" style="font-size:20px;display:flex;gap:16px;align-items:center"><i style="width:48px;height:4px;background:var(--cue);display:inline-block"></i>2026 Champions</div>
     <div class="blk" style="font-size:180px;margin-top:36px;letter-spacing:-.045em">Crimson<br>Five</div>
     <div class="flex" style="margin-top:48px;border-top:1px solid var(--hair);width:960px">${[['Points','152'],['WWCD','4'],['Elims','81'],['Led after','7 of 12']].map(([k,v],i)=>`<div style="flex:${i==3?1.4:1};padding:22px 0 0 ${i?'24px':'0'};${i?'border-left:1px solid var(--hair)':''}"><div class="mono mut" style="font-size:12px">${k}</div><div class="blk" style="font-size:64px;margin-top:14px;white-space:nowrap">${v}</div></div>`).join('')}</div>
   </div>
   <div class="abs flex ac" style="left:1136px;top:232px;width:688px;gap:28px">${logo('CRF',140,{outline:true,sw:1.4})}
     <div><div class="mono mut" style="font-size:12px">Won on points</div><div style="font:800 26px/1.25 P;text-transform:uppercase;margin-top:10px">+11 over Night Owls</div></div></div>
   <div class="abs flex" style="left:1136px;top:420px;gap:16px">${['Sable','Riven','Juno','Tarn'].map(p=>`<div style="width:160px">${sil(160,200,{tall:true})}<div style="font:700 18px/1 P;text-transform:uppercase;padding-top:14px;border-top:1px solid var(--w16)">${p}</div></div>`).join('')}</div>
   <div class="abs" style="left:1136px;top:712px;width:688px">
     <div class="flex jb"><span class="mono mut" style="font-size:11px">Rank after each match</span><span class="mono faint" style="font-size:11px">M1 → M12</span></div>
     <svg width="688" height="150" viewBox="0 0 688 150" style="margin-top:16px;display:block">
       ${[1,3,6].map(r=>`<line x1="40" x2="680" y1="${10+(r-1)/5*130}" y2="${10+(r-1)/5*130}" stroke="rgba(250,250,250,.07)"/><text x="0" y="${14+(r-1)/5*130}" font-family="M" font-size="11" fill="rgba(250,250,250,.32)">${r}${r==1?'ST':r==3?'RD':'TH'}</text>`).join('')}
       <path d="${J.map((r,i)=>(i?'L':'M')+(48+i*628/11).toFixed(1)+' '+(10+(r-1)/5*130).toFixed(1)).join('')}" fill="none" stroke="#FAFAFA" stroke-width="3"/>
       ${J.map((r,i)=>`<rect x="${(48+i*628/11-4).toFixed(1)}" y="${(10+(r-1)/5*130-4).toFixed(1)}" width="8" height="8" fill="#09090B" stroke="#FAFAFA" stroke-width="2"/>`).join('')}
     </svg></div>
   ${footer('Esportra Winter Cup 2026 · Grand Final · 12 matches')}`);
};

F['pubg-map-pov']=()=>{
  const S=612, cx=318, cy=300;
  const mk=[['NWL',300,250,1],['CRF',350,330],['IRW',270,360],['STR',390,240],['PLV',240,280],['GLC',330,400],['NSA',410,350],['BLT',200,330],['RGT',360,180],['EMB',280,190]];
  let svg=`<svg width="${S}" height="${S}" viewBox="0 0 ${S} ${S}" style="display:block">
    <rect width="${S}" height="${S}" fill="rgba(250,250,250,.02)"/>`;
  for(let i=1;i<8;i++){svg+=`<line x1="${i*S/8}" y1="0" x2="${i*S/8}" y2="${S}" stroke="rgba(250,250,250,.06)"/><line x1="0" y1="${i*S/8}" x2="${S}" y2="${i*S/8}" stroke="rgba(250,250,250,.06)"/>`;}
  svg+=`<g transform="translate(-20,-10)">${mapArt(4,S+40,S+20).replace(/<\/?svg[^>]*>/g,'')}</g>`;
  svg+=`<defs><mask id="zm"><rect width="${S}" height="${S}" fill="#fff"/><circle cx="${cx}" cy="${cy}" r="150" fill="#000"/></mask>
    <pattern id="hz" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="10" stroke="rgba(250,250,250,.10)" stroke-width="3"/></pattern></defs>
    <rect width="${S}" height="${S}" fill="url(#hz)" mask="url(#zm)"/>
    <circle cx="${cx}" cy="${cy}" r="150" fill="none" stroke="#FAFAFA" stroke-width="2"/>
    <circle cx="${cx+14}" cy="${cy-8}" r="84" fill="none" stroke="#FAFAFA" stroke-width="1.5" stroke-dasharray="6 6"/>`;
  mk.forEach(([t,x,y,w])=>{svg+=`<g transform="translate(${x},${y})"><rect x="-26" y="-13" width="52" height="26" fill="${w?'#F43F5E':'#FAFAFA'}"/><text x="0" y="1" text-anchor="middle" dominant-baseline="central" font-family="P" font-weight="900" font-size="15" fill="${w?'#FAFAFA':'#09090B'}">${t}</text></g>`});
  svg+=`${'ABCDEFGH'.split('').map((c,i)=>`<text x="${i*S/8+8}" y="18" font-family="M" font-size="10" fill="rgba(250,250,250,.32)">${c}</text>`).join('')}</svg>`;
  return page(`<div class="abs" style="left:96px;top:72px">
     <div class="eyb">Esportra Winter Cup · Grand Final · Day 2</div>
     <div class="flex" style="align-items:flex-end;gap:28px;margin-top:22px"><span class="blk" style="font-size:96px;letter-spacing:-.03em">Match 10</span><span class="mono" style="font-size:20px;padding-bottom:10px">Erangel · 17:42</span></div></div>
   <div class="abs flex" style="right:96px;top:84px">${[['Teams alive','10'],['Players alive','37'],['Zone','4']].map(([k,v],i)=>`<div style="padding:0 0 0 36px;margin-left:36px;${i?'border-left:1px solid var(--hair)':''}"><div class="blk" style="font-size:96px">${v}</div><div class="mono mut" style="font-size:12px;margin-top:14px">${k}</div></div>`).join('')}</div>
   <div class="abs" style="left:96px;top:288px;width:1088px;height:612px;box-shadow:0 0 0 1px var(--w16);
     background-color:var(--w02);background-image:linear-gradient(45deg,rgba(250,250,250,.05) 25%,transparent 25%,transparent 75%,rgba(250,250,250,.05) 75%),linear-gradient(45deg,rgba(250,250,250,.05) 25%,transparent 25%,transparent 75%,rgba(250,250,250,.05) 75%);background-size:32px 32px;background-position:0 0,16px 16px">
     <div class="abs chip inv" style="left:0;top:0">Watching · NWL · Kaito</div>
     <div class="abs mono" style="left:0;right:0;top:290px;text-align:center;font-size:14px;color:var(--mut)">Observer picture · see-through window</div></div>
   <div class="abs" style="left:1212px;top:288px;width:612px;height:612px;box-shadow:0 0 0 1px var(--w16)">${svg}
     <div class="abs mono" style="left:16px;bottom:14px;font-size:11px;background:var(--stage);padding:8px 10px">Zone 4 · closing 0:42</div></div>
   ${footer(PFOOT)}`,{grid:false});
};
