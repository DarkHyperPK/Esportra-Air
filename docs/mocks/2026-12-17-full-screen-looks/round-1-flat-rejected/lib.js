// helpers: made-up monograms, silhouettes, abstract map art, chrome
const TEAMS = {
  CRF:'Crimson Five', NWL:'Night Owls', IRW:'Iron Wolves', STR:'Storm Riders', PLV:'Polar Vipers',
  GLC:'Glass Cannons', NSA:'Neon Saints', BLT:'Black Lantern', RGT:'Rogue Tide', EMB:'Ember Unit',
  FRL:'Frost Line', SLO:'Silent Order', ATN:'Atlas Nine', HWK:'Hollow Kings', STB:'Static Bloom', ECM:'Echo Mantis'
};
function hash(s){let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h}
function rnd(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return (s%100000)/100000}}

const SHAPES = [
  '<polygon points="50,3 93,27 93,73 50,97 7,73 7,27"/>',
  '<polygon points="50,2 98,50 50,98 2,50"/>',
  '<circle cx="50" cy="50" r="47"/>',
  '<path d="M8 6H92V50C92 74 72 89 50 98C28 89 8 74 8 50Z"/>',
  '<polygon points="6,6 74,6 94,26 94,94 26,94 6,74"/>',
  '<polygon points="30,3 70,3 97,30 97,70 70,97 30,97 3,70 3,30"/>'
];
const CUTS = [
  '<path d="M30 84 H70" stroke-width="5"/>',
  '<path d="M50 10 V22 M50 78 V90" stroke-width="5"/>',
  '<circle cx="50" cy="50" r="38" fill="none" stroke-width="3"/>',
  '<path d="M8 30 H92" stroke-width="4"/>',
  '<path d="M74 6 L94 26" stroke-width="6"/>',
  '<path d="M3 50 H16 M84 50 H97" stroke-width="5"/>'
];
let lgN=0;
function logo(tag,s=96,o={}){
  const k=hash(tag)%6, op=o.dim?.35:1, id='lc'+(lgN++);
  const fs = tag.length>2? 46:50;
  if(o.outline) return `<svg width="${s}" height="${s}" viewBox="-2 -2 104 104" style="display:block;flex:none">
   <g fill="none" stroke="#FAFAFA" stroke-width="${o.sw||1.2}">${SHAPES[k]}</g>
   <text x="50" y="${k==3?50:52}" text-anchor="middle" dominant-baseline="central" font-family="P" font-weight="900" font-size="${fs}" fill="#FAFAFA" letter-spacing="-2">${tag[0]}</text></svg>`;
  return `<svg width="${s}" height="${s}" viewBox="0 0 100 100" style="opacity:${op};flex:none;display:block">
   <defs><clipPath id="${id}">${SHAPES[k]}</clipPath></defs>
   <g fill="#FAFAFA">${SHAPES[k]}</g>
   <g stroke="#09090B" fill="none" clip-path="url(#${id})">${CUTS[k]}</g>
   <text x="50" y="${k==3?50:52}" text-anchor="middle" dominant-baseline="central" font-family="P" font-weight="900" font-size="${fs}" fill="#09090B" letter-spacing="-2">${tag[0]}</text>
  </svg>`;
}
let silN=0;
function sil(w,h,o={}){
  const id='sg'+(silN++); const tall=o.tall; const H=tall?320:240;
  const body=tall?'M100 34c-24 0-41 19-41 46 0 22 11 40 26 47v13c-38 6-70 26-76 70l-4 110h190l-4-110c-6-44-38-64-76-70v-13c15-7 26-25 26-47 0-27-17-46-41-46z'
                 :'M100 30c-23 0-40 19-40 45 0 21 11 39 26 46v13c-40 6-68 28-72 70l-2 36h176l-2-36c-4-42-32-64-72-70v-13c15-7 26-25 26-46 0-26-17-45-40-45z';
  return `<svg width="${w}" height="${h}" viewBox="0 0 200 ${H}" preserveAspectRatio="xMidYMax meet" style="display:block;flex:none;${o.dim?'opacity:.45':''}">
   <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FAFAFA" stop-opacity=".16"/><stop offset="1" stop-color="#FAFAFA" stop-opacity=".03"/></linearGradient></defs>
   <path d="${body}" fill="url(#${id})"/>
   ${o.strike?`<path d="M24 ${H-16} L176 40" stroke="#FAFAFA" stroke-width="6"/>`:''}
  </svg>`;
}
// abstract island blob
function blob(r,seed,cx,cy,n=72,amp=.22){
  const R=rnd(seed); const ph=[R()*6,R()*6,R()*6,R()*6]; let d='';
  for(let i=0;i<=n;i++){const a=i/n*Math.PI*2;
    const k=1+amp*(Math.sin(a*2+ph[0])*.5+Math.sin(a*3+ph[1])*.3+Math.sin(a*5+ph[2])*.15+Math.sin(a*9+ph[3])*.06);
    d+=(i?'L':'M')+(cx+Math.cos(a)*r*k).toFixed(1)+' '+(cy+Math.sin(a)*r*k*.92).toFixed(1);}
  return d+'Z';
}
function mapArt(seed,w,h,o={}){
  const R=rnd(seed*7+3); const cx=w*(.45+R()*.1), cy=h*(.48+R()*.08), r=Math.min(w,h)*.42;
  let s=`<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block">`;
  s+=`<path d="${blob(r,seed,cx,cy)}" fill="rgba(250,250,250,${o.fill??.05})" stroke="rgba(250,250,250,.22)" stroke-width="1.2"/>`;
  for(let i=1;i<7;i++){const k=1-i*.13; const ox=(R()-.5)*r*.25*i/6, oy=(R()-.5)*r*.25*i/6;
    s+=`<path d="${blob(r*k,seed+i*13,cx+ox,cy+oy,72,.26)}" fill="none" stroke="rgba(250,250,250,${(.07+i*.012).toFixed(3)})" stroke-width="1"/>`;}
  if(o.roads!==false){for(let i=0;i<3;i++){const x1=cx-r+R()*r*.4,y1=cy-r*.5+R()*r,x2=cx+r*.6-R()*r*.3,y2=cy-r*.6+R()*r*1.2;
    s+=`<path d="M${x1} ${y1} Q${cx+(R()-.5)*r} ${cy+(R()-.5)*r} ${x2} ${y2}" fill="none" stroke="rgba(250,250,250,.14)" stroke-width="1.5" stroke-dasharray="${i?'6 6':'0'}"/>`;}}
  return s+`</svg>`;
}
function ticks(){return '<i class="tick tl"></i><i class="tick tr"></i><i class="tick bl"></i><i class="tick br"></i>'}
function emark(){
  return `<div class="emark"><svg width="56" height="56" viewBox="0 0 56 56"><rect x=".5" y=".5" width="55" height="55" fill="none" stroke="rgba(250,250,250,.32)"/>
   <g stroke="#FAFAFA" stroke-width="3"><path d="M28 10V46M12.4 19L43.6 37M12.4 37L43.6 19"/></g><rect x="22" y="22" width="12" height="12" fill="#09090B" stroke="#FAFAFA" stroke-width="2.5"/></svg>
   <div class="t">Esportra<br>Winter Cup<span>2026</span></div></div>`;
}
function header(o){
  return `<div class="hd"><div class="eyb">${o.eyb}</div><div class="ttl">${o.title}</div>${o.sub?`<div class="sub">${o.sub}</div>`:''}</div>
   <div class="hdr">${o.right??''}${emark()}${o.slot===false?'':'<div class="slot">game logo<br>slot</div>'}</div>`;
}
function sponsor(){return `<span class="spons"><svg width="22" height="22" viewBox="0 0 22 22"><path d="M2 20L11 2L20 20Z" fill="#FAFAFA"/><path d="M7 20L11 12L15 20Z" fill="#09090B"/></svg>Northline</span>`}
function footer(l){return `<div class="ft"><div class="l">${l}</div><div class="r">Presented by ${sponsor()}</div></div>`}
function page(body,o={}){
  return `${o.grid===false?'':'<div class="grid"></div>'}${ticks()}${body}`;
}
const pad=n=>String(n).padStart(2,'0');

function bgMark(tag,size,css,op=.045){return `<div class="abs" style="${css};opacity:${op};pointer-events:none">${logo(tag,size)}</div>`}
function bgEvent(size,css,op=.045){return `<div class="abs" style="${css};opacity:${op};pointer-events:none"><svg width="${size}" height="${size}" viewBox="0 0 56 56"><g stroke="#FAFAFA" stroke-width="3"><path d="M28 10V46M12.4 19L43.6 37M12.4 37L43.6 19"/></g><rect x="22" y="22" width="12" height="12" fill="#09090B" stroke="#FAFAFA" stroke-width="2.5"/></svg></div>`}
