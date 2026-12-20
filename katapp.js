process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
await p.setViewportSize({width:1440,height:2400});await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1200);
await p.$eval('#tabs [data-tab=aboneler]',e=>e.click());await p.waitForTimeout(600);
const liste=async()=>p.$$eval('#abListe .ab-item',l=>l.map(e=>e.innerText.replace(/\n/g,' ')).join(' | '));
const icmal=async()=>{await p.$eval('#tabs [data-tab=icmal]',e=>e.click());await p.waitForTimeout(500);const t=await p.$eval('main',e=>e.innerText);await p.$eval('#tabs [data-tab=aboneler]',e=>e.click());await p.waitForTimeout(500);return t;};
console.log('ÖNCE',await liste());
await p.click('[data-act=katAc]');await p.waitForTimeout(600);
console.log('PANEL',await p.$eval('#katPanel',e=>e.innerText.replace(/\n/g,' ')));
// NT-7 seç ve tekrarlı kata bağla
await p.click('#abListe .ab-item >> nth=0');await p.waitForTimeout(400);
const sel=await p.$('[data-bind$=".katTanim"]');const v=await sel.$$eval('option',o=>o.map(x=>x.value));await sel.selectOption(v[1]);await p.waitForTimeout(800);
console.log('BAĞLI',await liste());
console.log('PANEL2',await p.$eval('#katPanel',e=>e.innerText.replace(/\n/g,' ').slice(-260)));await p.click('[data-act=katCakisSil]');await p.waitForTimeout(700);console.log('ÇAKIŞMA SİLİNDİ',await liste());
// kopyayı aç
await p.click('#abListe .ab-item >> nth=1');await p.waitForTimeout(400);console.log('KOPYA',await p.$eval('#abEditor',e=>e.innerText.slice(0,300).replace(/\n/g,' ')));
// kat sayısını 2 yap
await p.fill('[data-bind="katlar.0.sayi"]','2');await p.waitForTimeout(800);console.log('2 KAT',await liste());
await p.fill('[data-bind="katlar.0.sayi"]','4');await p.waitForTimeout(800);
// kat yüksekliği 3,5 → kolon mesafesi
const kolon=async()=>{await p.$eval('#tabs [data-tab=sema]',e=>e.click());await p.waitForTimeout(800);const t=await p.evaluate(()=>{const R=window.__R;return null});await p.$eval('#tabs [data-tab=aboneler]',e=>e.click());await p.waitForTimeout(400);return t;};
// şablonun linyesini değiştir → kopyalar güncellensin
await p.click('#abListe .ab-item >> nth=0');await p.waitForTimeout(400);
const binds=await p.$$eval('#abEditor [data-bind*="hatlar.0."]',l=>l.map(e=>e.getAttribute('data-bind')+'='+e.value));console.log('BINDS',binds.join(' '));const adet=await p.$('[data-bind="aboneler.0.hatlar.0.guc"]');const a0=await adet.inputValue();await adet.fill('9000');await p.waitForTimeout(800);
console.log('LİNYE DEĞİŞTİ (önce '+a0+')',await liste());
await p.fill('[data-bind="katlar.0.yuk"]','3,5');await p.waitForTimeout(700);const ic=await icmal();console.log('İCMAL',ic.split('\n').filter(l=>/NT-|TOPLAM|Toplam/.test(l)).slice(0,14).join(' | '));
await p.$eval('#tabs [data-tab=sema]',e=>e.click());await p.waitForTimeout(1000);await p.screenshot({path:'shots/kat_sema.png',fullPage:false});
const st=await p.$eval('main',e=>e.innerText);console.log('ŞEMA katlar',(st.match(/\d+\. KAT/g)||[]).join(','));
await p.$eval('#tabs [data-tab=aboneler]',e=>e.click());await p.waitForTimeout(500);
for(let k=0;k<6;k++){await p.click('#geriAl').catch(()=>{});await p.waitForTimeout(400);}await p.waitForTimeout(600);console.log('GERİ',await liste());
console.log('hata',er.filter(x=>!/net::/.test(x)));await b.close()})()
