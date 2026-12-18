const {chromium}=require('/opt/node-tools/node_modules/playwright');
const fs=require('fs'),path=require('path'),{execSync}=require('child_process');
(async()=>{const [n,dur]=[process.argv[2],+process.argv[3]];const dir=path.join(__dirname,'rec-'+n);fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir);
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.goto('http://127.0.0.1:5392/'+n+'.html');await p.evaluate(()=>document.fonts.ready);await p.evaluate(()=>window.KIT_READY);await p.waitForTimeout(800);
const N=Math.round(dur*30);for(let i=0;i<N;i++){await p.evaluate(t=>setAnim(t),i/30);await p.screenshot({path:path.join(dir,String(i).padStart(4,'0')+'.jpg'),type:'jpeg',quality:92});}
await b.close();
execSync(`ffmpeg -y -loglevel error -framerate 30 -i ${dir}/%04d.jpg -c:v libx264 -pix_fmt yuv420p -crf 18 -movflags +faststart ${__dirname}/${n}.mp4`);
fs.rmSync(dir,{recursive:true,force:true});console.log('done',n);})();
