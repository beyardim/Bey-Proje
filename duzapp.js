process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
await p.setViewportSize({width:1440,height:2000});await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1200);
await p.$eval('#tabs [data-tab=tplan]',e=>e.click());await p.waitForTimeout(600);
await p.setInputFiles('#tpDosya',__dirname+'/altin/dxf/v137_daire.dxf');await p.waitForTimeout(800);
await p.click('[data-act=tpYeniEkle]');await p.waitForTimeout(1000);await p.evaluate(()=>{const d=document.querySelector('#tpAyar');if(d)d.open=true;});
const stil=await p.$eval('[data-bind="tplan.planlar.0.stil"]',e=>e.value).catch(()=>null);
console.log('stil',stil);
await p.$eval('[data-act=tpBuat]',e=>e.click());await p.waitForTimeout(800);
const not1=await p.$eval('#tpDuzenNot',e=>e.innerText);console.log('not',not1);
await p.$eval('[data-act=tpPanoOner]',e=>e.click());await p.waitForTimeout(800);
const not2=await p.$eval('#tpDuzenNot',e=>e.innerText);console.log('not',not2);
await p.click('[data-act=tpSigdir]');await p.waitForTimeout(300);
const cv=await p.$('#tpTuval');await cv.scrollIntoViewIfNeeded();await cv.screenshot({path:'shots/duz1.png'});
// geri al: pano önerisi geri alınır, buatlar kalır
await p.click('#geriAl');await p.waitForTimeout(500);
const not3=await p.$('#tpDuzenNot');console.log('geri alındı',!!not3);
const ok=stil==='proje'&&/6 buat, 6 anahtar/.test(not1)&&/hol: HOL/.test(not1)&&/Pano: HOL, giriş kapısı yanı/.test(not2)&&await p.evaluate(()=>typeof window.TuelsanDuzen==='object');
if(!ok) er.push('beklenen değil: '+stil+' | '+not1+' | '+not2);
console.log('hata',er.filter(x=>!/net::/.test(x)));await b.close()})()
