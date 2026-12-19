const {chromium}=require('/opt/node-tools/node_modules/playwright');
const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
p.on('requestfailed',r=>errs.push('fail '+r.url()));
for(const n of process.argv.slice(2)){await p.goto('http://127.0.0.1:5393/'+n+'.html'+(process.env.QS||''));await p.evaluate(()=>document.fonts.ready);
 await p.evaluate(()=>window.KIT_READY);await p.waitForTimeout(400);await p.evaluate(()=>setAnim(window.HOLD||20));await p.waitForTimeout(150);
 await p.screenshot({path:path.join(__dirname,process.env.OUT||'png',n+'.png')});console.log('shot',n);}
console.log('errors',JSON.stringify(errs));await b.close();})();
