process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
await p.setViewportSize({width:1440,height:2000});await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1200);
await p.$eval('#tabs [data-tab=tplan]',e=>e.click());await p.waitForTimeout(600);
await p.setInputFiles('#tpDosya',__dirname+'/altin/dxf/test_mimari.dxf');await p.waitForTimeout(800);
await p.selectOption('#tpBirim','cm');await p.click('[data-act=tpYeniEkle]');await p.waitForTimeout(1000);await p.evaluate(()=>{const d=document.querySelector('#tpAyar');if(d)d.open=true;});
const txt=async()=>p.$eval('.tp-an',e=>e.innerText.replace(/\n/g,' '));
console.log('ilk',await txt());
await p.click('[data-act=tpAnGoster]');await p.waitForTimeout(400);
const pan=await p.$('.tp-an');await (await p.$('#tpTuval')).scrollIntoViewIfNeeded();
await p.screenshot({path:'shots/m1_an.png',fullPage:true});
await p.click('[data-act=tpElektrik]');await p.waitForTimeout(600);console.log('elektrik',await txt());
console.log('toast',await p.evaluate(()=>{const t=document.querySelector('.toast,#toast');return t&&t.innerText}));
await p.click('[data-act=tpAnGoster]');await p.waitForTimeout(300);
const cv=await p.$('#tpTuval');await cv.screenshot({path:'shots/m1_el.png'});
await p.click('[data-act=tpOnce]');await p.waitForTimeout(300);await cv.screenshot({path:'shots/m1_once.png'}).catch(()=>{});
await p.click('[data-act=tpOnce]');await p.waitForTimeout(300);
// kategori değiştir: MOBILYA -> diger
await p.selectOption('select[data-tpkat="MOBILYA"]','diger');await p.waitForTimeout(500);console.log('mobilya diğer',await txt(), await p.$eval('select[data-tpkat="MOBILYA"]',e=>e.value), await p.$$eval('select[data-tpkat]',l=>l.length));
// geri al
await p.click('#geriAl');await p.waitForTimeout(500);console.log('geri',await txt(), await p.$eval('select[data-tpkat="MOBILYA"]',e=>e.value));
// gizle katman
await p.click('[data-act=tpElektrik]');await p.waitForTimeout(400);
await p.click('input[data-tpgoster="0"]');await p.waitForTimeout(400);console.log('0 gizli',await txt());
await p.click('[data-act=tpOrijinaleDon]');await p.waitForTimeout(400);console.log('orijinal',await txt());

console.log('hata',er.filter(x=>!/net::/.test(x)));await b.close()})()
