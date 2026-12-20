process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const fs=require('fs');const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('bey-gorunum','uzman')}catch(e){}});   /* v161: bu test uzman alanlarını kullanır */
await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1200);
// 1) proje: dağıtım şirketi profili ve teknik kurallar paneli
await p.$eval('#tabs [data-tab=proje]',e=>e.click());await p.waitForTimeout(500);
const sec=await p.$$eval('#f-bolge option',o=>o.map(x=>x.value));console.log('profiller',sec.join(','));
if(!['SEDAŞ','UEDAŞ','OEDAŞ','TREDAŞ'].every(x=>sec.includes(x))) errs.push('profil eksik');
await p.evaluate(()=>{document.querySelector('#kuralPanel').open=true;});await p.waitForTimeout(200);
let n=await p.$$eval('table.kural tbody tr',r=>r.length);console.log('kural satırı',n);if(n<40) errs.push('kural tablosu kısa');
await p.click('[data-act=kuralFiltre][data-v="varsayım"]');await p.waitForTimeout(400);
n=await p.$$eval('table.kural tbody tr',r=>r.map(x=>x.innerText.includes('varsayım')).every(Boolean));console.log('süzgeç varsayım',n);if(!n) errs.push('süzgeç');
await p.selectOption('#f-bolge','UEDAŞ');await p.waitForTimeout(500);
const not=await p.$eval('#f-bolge',e=>e.closest('.field,label,div').innerText);console.log('not',/doğrulanmadı|kriter girilmedi/.test(not));
await p.screenshot({path:'shots/kural1.png',fullPage:false});
await p.evaluate(()=>document.querySelector('#kuralPanel').scrollIntoView());await p.waitForTimeout(200);await p.screenshot({path:'shots/kural2.png'});
// 2) kontrol: hesap kayıtları
await p.$eval('#tabs [data-tab=kontrol]',e=>e.click());await p.waitForTimeout(600);
await p.evaluate(()=>{document.querySelector('#kayitPanel').open=true;});
await p.click('[data-act=kayitFiltre][data-v=hepsi]');await p.waitForTimeout(500);
n=await p.$$eval('table.kayit tbody tr',r=>r.length);console.log('kayıt satırı',n);if(n<5) errs.push('kayıt yok');
const ilk=await p.$eval('table.kayit tbody tr',r=>r.innerText.replace(/\s+/g,' '));console.log('ilk',ilk.slice(0,220));
await p.evaluate(()=>document.querySelector('#kayitPanel').scrollIntoView());await p.waitForTimeout(200);await p.screenshot({path:'shots/kayit1.png'});
// 3) ikili DXF ve DWG uyarısı
await p.$eval('#tabs [data-tab=tplan]',e=>e.click());await p.waitForTimeout(600);
await p.setInputFiles('#tpDosya',__dirname+'/altin/dxf/kat_mimari_bin.dxf');await p.waitForTimeout(900);
const yeni=await p.evaluate(()=>document.body.innerText.includes('Mimari')&&!!document.querySelector('[data-act=tpYeniEkle]'));console.log('ikili DXF okundu',yeni);if(!yeni) errs.push('ikili okunmadı');
fs.writeFileSync(require('path').join(require('os').tmpdir(),'bey_sahte.dwg'),Buffer.concat([Buffer.from('AC1032'),Buffer.alloc(200)]));
await p.setInputFiles('#tpDosya',require('path').join(require('os').tmpdir(),'bey_sahte.dwg'));await p.waitForTimeout(600);
const ts=await p.evaluate(()=>{const t=document.querySelector('.toast,#toast');return t?t.innerText:'';});console.log('dwg uyarısı',ts.slice(0,90));if(!/DWG/.test(ts)) errs.push('dwg uyarısı yok');
console.log('hata',errs);await b.close();})();
