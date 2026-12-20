process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
er.length=0;
await p.setViewportSize({width:1440,height:1800});await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1200);
await p.$eval('#tabs [data-tab=hesap]',e=>e.click());await p.waitForTimeout(600);
await p.click('[data-act=aydEkle]');await p.waitForTimeout(400);
const fill=async(sel,v)=>{await p.fill(sel,v);await p.dispatchEvent(sel,'input');await p.waitForTimeout(150);};
await fill('#ay-0-mahal','Toplantı');await fill('#ay-0-a','6');await fill('#ay-0-b','5');await fill('#ay-0-H','2,8');await fill('#ay-0-E','500');
// yerleşik katalog armatürü
await p.selectOption('[data-bind="aydinlatma.0.arm"]','wc-maxima-600');await p.waitForTimeout(500);
let n=await p.$eval('#ayN0',e=>e.textContent);console.log('n (Whitecroft)',n);if(!(+n>0)) er.push('katalogla n yok');
let rap=await p.$eval('#aydRapor',e=>e.innerText);console.log('rapor η kaynağı',/Whitecroft/.test(rap),/MF = 1\/d = 0,80/.test(rap));if(!/Whitecroft/.test(rap)) er.push('rapor kaynağı yok');
// kullanıcı kataloğu
await p.evaluate(()=>{document.querySelector('#aydKatPanel').open=true;});
await p.fill('#armAd','Deneme LED panel 36 W');await p.fill('#armUre','Deneme Aydınlatma katalog 2026 s.12');await p.fill('#armPhi','3600');await p.fill('#armW','36');
await p.fill('#armTablo','k: 0,6 1 2 5\n70/50/20: 50 65 80 90');await p.click('[data-act=aydArmEkle]');await p.waitForTimeout(600);
const kat=await p.$$eval('[data-bind="aydinlatma.0.arm"] option',o=>o.map(x=>x.textContent));console.log('katalog seçenekleri',kat.length,kat.includes('Deneme LED panel 36 W'));if(!kat.includes('Deneme LED panel 36 W')) er.push('kullanıcı armatürü eklenmedi');
const id=await p.$$eval('[data-bind="aydinlatma.0.arm"] option',o=>o.find(x=>x.textContent==='Deneme LED panel 36 W').value);
await p.selectOption('[data-bind="aydinlatma.0.arm"]',id);await p.waitForTimeout(500);
n=await p.$eval('#ayN0',e=>e.textContent);rap=await p.$eval('#aydRapor',e=>e.innerText);console.log('n (Deneme)',n,/Deneme/.test(rap));
// k = 30/(2,3·11) = 1,186 → η = 0,65 + 0,15·0,186 = 0,678; n = ⌈1,25·500·30/(3600·0,678)⌉ = 8
if(n!=='8') er.push('Deneme n beklenen 8, bulunan '+n);
// hatalı tablo: eklenmez, neden yazılır
await p.fill('#armAd','Hatalı');await p.fill('#armUre','x');await p.fill('#armTablo','k: 1 0,8\n70/50/20: 50');await p.click('[data-act=aydArmEkle]');await p.waitForTimeout(500);
const hb=await p.evaluate(()=>document.body.innerText.includes('Eklenmedi'));console.log('hatalı tablo reddedildi',hb);if(!hb) er.push('hatalı tablo kabul edildi');
await p.evaluate(()=>document.querySelector('#aydPanel').scrollIntoView());await p.waitForTimeout(200);await p.screenshot({path:'shots/ayd1.png'});
await p.evaluate(()=>document.querySelector('#aydKatPanel').scrollIntoView());await p.waitForTimeout(200);await p.screenshot({path:'shots/ayd2.png'});
console.log('hata',er.filter(x=>!/net::/.test(x)));await b.close()})()
