process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
let ok=0,hata=0;const t=(ad,k,ek)=>{if(k)ok++;else{hata++;console.log('HATA',ad,ek==null?'':ek);}};
// v155: CAD araçları: ölçü, çoklu seçim, grup taşıma, kopyala, hizala, eşit aralık, sil
await p.setViewportSize({width:1440,height:2400});await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1200);
await p.$eval('#tabs [data-tab=aboneler]',e=>e.click());await p.waitForTimeout(400);await p.click('[data-act=abEkle]');await p.waitForTimeout(500);
await p.$eval('#tabs [data-tab=tplan]',e=>e.click());await p.waitForTimeout(600);
await p.setInputFiles('#tpDosya',__dirname+'/altin/dxf/kat_mimari.dxf');await p.waitForTimeout(800);
await p.click('[data-act=tpYeniEkle]');await p.waitForTimeout(1000);await p.evaluate(()=>{const d=document.querySelector('#tpAyar');if(d)d.open=true;});
const ekr=async(x,y)=>{const c=await p.$('#tpTuval');await c.scrollIntoViewIfNeeded();const b2=await c.boundingBox();const r=await p.evaluate(([x,y])=>window.__tpEkr(x,y),[x,y]);return [b2.x+r[0],b2.y+r[1]];};
const at=async(x,y)=>{const q=await ekr(x,y);await p.mouse.click(q[0],q[1]);await p.waitForTimeout(150);};
await at(5.6,5.6);await p.$eval('[data-act=tpArac][data-a=lamba]',e=>e.click());for(const q of [[2,2.5],[3,2.7],[4.5,2.4]]) await at(...q);
await p.$eval('[data-act=tpArac][data-a=sec]',e=>e.click());
const S0=await p.evaluate(()=>window.__tpSemboller());t('3 armatür konuldu',S0.filter(q=>q.t==='lamba').length===3);
// Shift + sürükle kutu seçimi
const ka=await ekr(1.5,1.8),kb=await ekr(5,3.3);await p.keyboard.down('Shift');await p.mouse.move(ka[0],ka[1]);await p.mouse.down();await p.mouse.move(kb[0],kb[1],{steps:5});await p.mouse.up();await p.keyboard.up('Shift');await p.waitForTimeout(300);
t('kutu ile 3 sembol seçildi',/3 sembol seçili/.test(await p.$eval('#tpSecArac',e=>e.innerText)));
await p.click('[data-act=tpSecHizaY]');await p.waitForTimeout(400);
let L=(await p.evaluate(()=>window.__tpSemboller())).filter(q=>q.t==='lamba');t('yatay hizala: hepsi aynı y',L.every(q=>q.y===L[0].y),L.map(q=>q.y));
await p.click('[data-act=tpSecEsit]');await p.waitForTimeout(400);
L=(await p.evaluate(()=>window.__tpSemboller())).filter(q=>q.t==='lamba').sort((u,v)=>u.x-v.x);t('eşit aralık',Math.abs((L[1].x-L[0].x)-(L[2].x-L[1].x))<0.011,L.map(q=>q.x));
// grup taşıma: seçili birini sürükle
const m0=await ekr(L[1].x,L[1].y),m1=await ekr(L[1].x,L[1].y+1);await p.mouse.move(m0[0],m0[1]);await p.mouse.down();await p.mouse.move(m1[0],m1[1],{steps:5});await p.mouse.up();await p.waitForTimeout(400);
const L2=(await p.evaluate(()=>window.__tpSemboller())).filter(q=>q.t==='lamba').sort((u,v)=>u.x-v.x);t('grup birlikte taşındı (~1 m)',L2.every((q,i)=>Math.abs(q.y-L[i].y-1)<0.05&&Math.abs(q.x-L[i].x)<0.05),L2.map(q=>[q.x,q.y]));
await p.click('[data-act=tpSecKopya]');await p.waitForTimeout(400);
t('kopyala: 6 armatür',(await p.evaluate(()=>window.__tpSemboller())).filter(q=>q.t==='lamba').length===6);
await p.keyboard.press('Delete');await p.waitForTimeout(400);
t('Delete seçili kopyaları sildi',(await p.evaluate(()=>window.__tpSemboller())).filter(q=>q.t==='lamba').length===3);
// ölçü
await p.$eval('[data-act=tpArac][data-a=olcu]',e=>e.click());await at(1,1);await at(4,5);
t('ölçü 5,00 m',/Uzaklık 5,00 m/.test(await p.$eval('#tpKomut',e=>e.innerText)),await p.$eval('#tpKomut',e=>e.innerText));
t('ölçü sembol eklemedi',(await p.evaluate(()=>window.__tpSemboller())).length===S0.length);
await p.screenshot({path:'shots/cad1.png'});
t('konsol hatası yok',!er.filter(x=>!/net::/.test(x)).length,er);
console.log(ok+' geçti, '+hata+' hata');await b.close();process.exit(hata?1:0)})()
