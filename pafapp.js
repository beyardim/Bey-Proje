process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
let ok=0,hata=0;const t=(ad,k,ek)=>{if(k)ok++;else{hata++;console.log('HATA',ad,ek==null?'':ek);}};
// v151: pafta kâğıt boyu ve yön
await p.setViewportSize({width:1440,height:1400});await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1200);
await p.$eval('#tabs [data-tab=aboneler]',e=>e.click());await p.waitForTimeout(400);await p.click('[data-act=abEkle]');await p.waitForTimeout(500);
await p.$eval('#tabs [data-tab=pafta]',e=>e.click());await p.waitForTimeout(1200);
const LD=()=>p.$eval('#paftaBilgi',e=>e.innerText);const lead0=await LD();
t('kâğıt ve yön seçimi var',!!(await p.$('[data-bind="pafta.kagit"]'))&&!!(await p.$('[data-bind="pafta.yon"]')));
await p.selectOption('[data-bind="pafta.kagit"]','A4');await p.waitForTimeout(1500);
const lead1=await LD();
t('A4 seçilince pafta A4 ve birden çok sayfa',/^A4 yatay · \d+ pafta/.test(lead1),lead1.slice(0,200));
t('küçültme / antet notu',/antet %/.test(await p.$eval('main',e=>e.innerText)));
await p.selectOption('[data-bind="pafta.yon"]','dikey');await p.waitForTimeout(1500);
const n0=await p.evaluate(()=>window.__saves.length);await p.click('[data-act=paftaPdf]');await p.waitForTimeout(4000);
const sv=(await p.evaluate(()=>window.__saves)).slice(n0)[0];const pdf=sv?Buffer.from(sv.b64,'base64').toString('latin1'):'';
const mb=(pdf.match(/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/)||[]);
t('PDF dikey A4 (genişlik < yükseklik, 210 × 297 mm)',mb.length&&Math.abs(+mb[1]-595.28)<2&&Math.abs(+mb[2]-841.89)<2,mb.slice(1));
await p.selectOption('[data-bind="pafta.kagit"]','');await p.waitForTimeout(1500);
t('Oto seçime dönünce eski düzen',(await LD())===lead0,lead0);
await p.screenshot({path:'shots/paf1.png'});
t('konsol hatası yok',!er.filter(x=>!/net::/.test(x)).length,er);
console.log(ok+' geçti, '+hata+' hata');await b.close();process.exit(hata?1:0)})()
