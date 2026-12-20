process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
let ok=0,hata=0;const t=(ad,k,ek)=>{if(k)ok++;else{hata++;console.log('HATA',ad,ek==null?'':ek);}};
// v156: revizyon karşılaştırmasında tesisat planı değişiklikleri ve etkilenen paftalar
await p.setViewportSize({width:1440,height:2400});await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1200);
await p.$eval('#tabs [data-tab=aboneler]',e=>e.click());await p.waitForTimeout(400);await p.click('[data-act=abEkle]');await p.waitForTimeout(500);
await p.$eval('#tabs [data-tab=tplan]',e=>e.click());await p.waitForTimeout(600);
await p.setInputFiles('#tpDosya',__dirname+'/altin/dxf/kat_mimari.dxf');await p.waitForTimeout(800);
await p.click('[data-act=tpYeniEkle]');await p.waitForTimeout(1000);await p.evaluate(()=>{const d=document.querySelector('#tpAyar');if(d)d.open=true;});
const at=async(x,y)=>{const c=await p.$('#tpTuval');await c.scrollIntoViewIfNeeded();const b2=await c.boundingBox();const r=await p.evaluate(([x,y])=>window.__tpEkr(x,y),[x,y]);await p.mouse.click(b2.x+r[0],b2.y+r[1]);await p.waitForTimeout(150);};
await at(5.6,5.6);await p.$eval('[data-act=tpArac][data-a=priz]',e=>e.click());for(const q of [[1,0.5],[3,0.5],[0.5,3]]) await at(...q);
await p.$eval('[data-act=tpArac][data-a=sec]',e=>e.click());
await p.$eval('#tabs [data-tab=takip]',e=>e.click());await p.waitForTimeout(800);
await p.click('#revPanel [data-act=anlikAl]');await p.waitForTimeout(800);
t('kayıttan hemen sonra fark yok',/değişiklik yok/.test(await p.$eval('#revPanel',e=>e.innerText)));
await p.$eval('#tabs [data-tab=tplan]',e=>e.click());await p.waitForTimeout(800);
await p.$eval('[data-act=tpArac][data-a=priz]',e=>e.click());for(const q of [[6,0.5],[8.3,2]]) await at(...q);await p.$eval('[data-act=tpArac][data-a=sec]',e=>e.click());
await p.$eval('#tabs [data-tab=takip]',e=>e.click());await p.waitForTimeout(900);
const rt=await p.$eval('#revPanel',e=>e.innerText);
t('plan değişikliği listede (Topraklı priz sayısı 3 → 5)',/Plan: kat_mimari[\s\S]*Topraklı priz sayısı\s+3\s+5/.test(rt),rt.slice(0,600));
t('etkilenen paftalar: tesisat planı ve malzeme listesi',/Elektrik tesisat planı paftası \(T\)/.test(rt)&&/Malzeme listesi/.test(rt));
const n0=await p.evaluate(()=>window.__saves.length);await p.click('[data-act=revPdf]');await p.waitForTimeout(2000);
t('değişiklik listesi PDF',(await p.evaluate(()=>window.__saves)).slice(n0).some(x=>/_Revizyon_Degisiklikleri\.pdf$/.test(x.ad)));
await p.$eval('#revPanel',e=>e.scrollIntoView());await p.screenshot({path:'shots/rev1.png'});
t('konsol hatası yok',!er.filter(x=>!/net::/.test(x)).length,er);
console.log(ok+' geçti, '+hata+' hata');await b.close();process.exit(hata?1:0)})()
