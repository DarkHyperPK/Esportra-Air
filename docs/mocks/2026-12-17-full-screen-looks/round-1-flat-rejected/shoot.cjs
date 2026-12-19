const {chromium}=require('/opt/node-tools/node_modules/playwright');
const path=require('path'),fs=require('fs');
(async()=>{
  const dir=__dirname, out=path.join(dir,'png'); fs.mkdirSync(out,{recursive:true});
  const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
  const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await p.goto('file://'+dir+'/index.html'); const frames=await p.evaluate(()=>window.FRAMES);
  const only=process.argv[2]; const list=only?frames.filter(f=>f.match(only)):frames;
  // comparisons last (they use our PNGs)
  list.sort((a,b)=>(a.startsWith('vs-'))-(b.startsWith('vs-')));
  for(const f of list){ await p.goto('file://'+dir+'/index.html?frame='+f); await p.evaluate(()=>document.fonts.ready);
    await p.waitForTimeout(80); await p.screenshot({path:path.join(out,f+'.png')}); console.log('shot',f); }
  // board
  const all=frames.filter(f=>fs.existsSync(path.join(out,f+'.png')));
  const html=`<html><body style="margin:0;background:#09090B;font-family:monospace;color:#FAFAFA">
   <div style="padding:40px 40px 10px;font:900 44px sans-serif">Esportra Air · broadcast mocks · Gate 0</div>
   <div style="display:grid;grid-template-columns:repeat(6,480px);gap:28px 24px;padding:24px 40px 40px">
   ${all.map(f=>`<div><img src="png/${f}.png" style="width:480px;height:270px;display:block;outline:1px solid rgba(250,250,250,.12)"><div style="font-size:15px;margin-top:8px;letter-spacing:2px">${f}</div></div>`).join('')}</div></body></html>`;
  fs.writeFileSync(path.join(dir,'board.html'),html);
  const bp=await b.newPage({viewport:{width:40*2+6*480+5*24,height:800},deviceScaleFactor:1});
  await bp.goto('file://'+dir+'/board.html'); await bp.waitForTimeout(300);
  await bp.screenshot({path:path.join(dir,'board.jpg'),fullPage:true,type:'jpeg',quality:85});
  console.log('errors',JSON.stringify(errs)); await b.close();
})();
