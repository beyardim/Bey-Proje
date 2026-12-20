process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
er.length=0;
await p.setViewportSize({width:1440,height:1600});await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1200);
await p.$eval('#tabs [data-tab=tplan]',e=>e.click());await p.waitForTimeout(600);
await p.setInputFiles('#tpDosya',__dirname+'/altin/dxf/sentetik_cift_cm.dxf');await p.waitForTimeout(900);
await p.click('[data-act=tpYeniEkle]');await p.waitForTimeout(1000);await p.evaluate(()=>{const d=document.querySelector('#tpAyar');if(d)d.open=true;});await p.click('[data-act=tpElektrik]');await p.waitForTimeout(800);
const tikla=async(x,y)=>{const c=await p.$('#tpTuval');await c.scrollIntoViewIfNeeded();const b2=await c.boundingBox();const r=await p.evaluate(([x,y])=>window.__tpEkr(x,y),[x,y]);await p.mouse.click(b2.x+r[0],b2.y+r[1]);await p.waitForTimeout(250);};
const yazi=async()=>p.evaluate(()=>document.querySelector('#tpLinye').textContent);
// araç çubuğunda yeni türler
const ar=await p.$$eval('[data-act=tpArac]',b=>b.map(x=>x.dataset.a));['isidedektor','kamera','nvr'].forEach(k=>{if(!ar.includes(k))er.push('araç yok '+k);});
// yangın paneli koy → yangın bölümü + öneriler
await p.$eval('[data-act=tpArac][data-a=yanpanel]',e=>e.click());await tikla(10,4.6);
let t=await yazi();console.log('yangın bölümü',/Yangın algılama/i.test(t));if(!/Dedektör öner/.test(t)) er.push('öneri düğmesi yok');
for(const ne of ['dedektor','buton','siren','cikis']){await p.$eval('[data-act=tpYanOner][data-ne='+ne+']',e=>e.click());await p.waitForTimeout(500);
  const b=await p.$('[data-act=tpYanEkle]');if(!b){er.push('öneri yok '+ne);continue;} if(ne==='dedektor'){await p.screenshot({path:'shots/yan_oneri.png'});} await b.click();await p.waitForTimeout(600);}
t=await yazi();const sat=await p.$$eval('#tpLinye table',T=>T.map(x=>x.textContent).filter(x=>/kapsama/i.test(x))[0]||'');console.log(sat.slice(0,400));
if(!/MUTFAK[\d,]+ısı1/.test(sat)) er.push('mutfak ısı dedektörü satırı yok');
const krit=await p.$$eval('#tpLinye .tp-sorun .k.KRİTİK',x=>x.length);console.log('kritik',krit);if(krit) er.push('öneriler sonrası kritik var');
// geri al: son öneri kalkar
const n0=(await yazi()).match(/Çıkış/g);await p.click('[data-act=geriAl]');await p.waitForTimeout(700);
// cihaz listesi ve kutu seçimi: zayıf panosu + iki data prizi
await p.$eval('[data-act=tpArac][data-a=zpano]',e=>e.click());await tikla(1.0,4.0);await p.$eval('[data-act=tpArac][data-a=ktk]',e=>e.click());await tikla(11.5,8.9);
await p.$eval('[data-act=tpArac][data-a=data]',e=>e.click());await tikla(3,0.95);await tikla(10.3,8.2);
t=await yazi();console.log('cihaz listesi',/Zayıf akım cihaz listesi/.test(t));if(!/Zayıf akım cihaz listesi/.test(t)) er.push('cihaz listesi yok');
await p.$eval('[data-act=tpArac][data-a=sec]',e=>e.click());await tikla(10.3,8.2);await p.waitForTimeout(400);
const ks=await p.$('[data-tpkutu]');console.log('kutu seçimi',!!ks);if(!ks) er.push('kutu seçimi yok'); else { const op=await p.$$eval('[data-tpkutu] option',o=>o.map(x=>x.value).filter(Boolean));await p.selectOption('[data-tpkutu]',op[op.length-1]);await p.waitForTimeout(600);
  t=await yazi();console.log('(seçildi)',/\(seçildi\)/.test(t));if(!/\(seçildi\)/.test(t)) er.push('kutu bağı listede yok'); }
await p.screenshot({path:'shots/yan_plan.png'});
await p.evaluate(()=>document.querySelector('#tpLinye').scrollIntoView());await p.waitForTimeout(200);await p.screenshot({path:'shots/yan_tablo.png'});
console.log('hata',er.filter(x=>!/net::/.test(x)));await b.close()})()
