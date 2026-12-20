process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
await p.setViewportSize({width:1440,height:2400});await p.addInitScript(()=>{try{localStorage.setItem('bey-gorunum','uzman')}catch(e){}});   /* v161: bu test uzman alanlarını kullanır */
await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1200);
await p.$eval('#tabs [data-tab=tplan]',e=>e.click());await p.waitForTimeout(600);
// yanlış başlıklı çizim: birim notu görünmeli
await p.setInputFiles('#tpDosya',__dirname+'/altin/dxf/sentetik_yanlis_baslik.dxf');await p.waitForTimeout(900);
const onT=await p.evaluate(()=>document.body.innerText);console.log('ölçek notu',/başlığı birimi m diyor/.test(onT),'denetim',/baskın duvar kalınlığı 20 cm/.test(onT));
if(!/başlığı birimi m diyor/.test(onT)) er.push('ölçek notu yok');
await p.screenshot({path:'shots/mim0.png'});
await p.selectOption('#tpBirim','mm');await p.waitForTimeout(500);
const mmT=await p.evaluate(()=>document.body.innerText);console.log('mm seçilince şüpheli uyarısı',/olağan dışı/.test(mmT));if(!/olağan dışı/.test(mmT)) er.push('şüpheli ölçek uyarısı yok');
await p.selectOption('#tpBirim','');await p.waitForTimeout(400);
await p.click('[data-act=tpYeniEkle]');await p.waitForTimeout(1000);await p.evaluate(()=>{const d=document.querySelector('#tpAyar');if(d)d.open=true;});
await p.click('[data-act=tpElektrik]');await p.waitForTimeout(800);
const t2=await p.evaluate(()=>document.body.innerText);
console.log('özel',/1 merdiven/.test(t2)&&/1 asansör/.test(t2),'sorun başlığı',/Geometri sorunları/.test(t2));
if(!/1 merdiven/.test(t2)) er.push('özel eleman özeti yok');
// açık geometri çizimi: kapanmayan oda sorunu ve Göster
await p.setInputFiles('#tpDosya',__dirname+'/altin/dxf/sentetik_acik_cm.dxf');await p.waitForTimeout(900);
await p.click('[data-act=tpYeniEkle]');await p.waitForTimeout(1000);await p.evaluate(()=>{const d=document.querySelector('#tpAyar');if(d)d.open=true;});await p.click('[data-act=tpElektrik]');await p.waitForTimeout(800);
const n=await p.$$eval('.tp-sorun .k',r=>r.map(x=>x.innerText.replace(/\s+/g,' ')));console.log('sorun',n.length,n.slice(0,4));
if(!n.some(x=>/kapalı bir oda oluşturmuyor/.test(x))) er.push('kapanmayan oda raporu yok');
await p.click('.tp-sorun [data-act=tpSorunGit] >> nth=0');await p.waitForTimeout(700);
await p.screenshot({path:'shots/mim1.png'});
await p.evaluate(()=>document.querySelector('.tp-sorun').scrollIntoView());await p.waitForTimeout(200);await p.screenshot({path:'shots/mim2.png'});
// soru tipli sorun: türü belirsiz açıklık için düğme varsa tıkla
const d=await p.$('.tp-sorun [data-act=tpDuzelt]');if(d){await d.click();await p.waitForTimeout(600);console.log('düzeltme',await p.evaluate(()=>document.body.innerText.includes('elle düzeltme uygulandı')));}
// tavandan düz seçeneği var
const sec=await p.$$eval('select[data-bind$=".isikTavan"] option',o=>o.map(x=>x.textContent));console.log('tavan seçeneği',sec);if(sec.length!==2) er.push('tavan seçeneği yok');
console.log('hata',er.filter(x=>!/net::/.test(x)));await b.close()})()
