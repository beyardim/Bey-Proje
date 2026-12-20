process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
let ok=0,hata=0;const t=(ad,k,ek)=>{if(k)ok++;else{hata++;console.log('HATA',ad,ek==null?'':ek);}};
// v166: ana sigorta tipi (Kompakt / C otomat) arayüzde
await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1500);
const k=s=>p.$eval(s,e=>e.click());
await k('#tabs [data-tab=icmal]');await p.waitForTimeout(600);
const top=()=>p.$eval('#main tr.top',e=>e.innerText);
t('varsayılan: İcmal TOPLAM satırında Kompakt',/Kompakt/.test(await top()),await top());
await k('#tabs [data-tab=proje]');await p.waitForTimeout(600);
const sel='[data-bind="ayar.anaTip"]';
t('Proje sayfasında "Ana sigorta tipi" alanı görünür (Basit)',await p.$eval(sel,e=>e.checkVisibility()));
await p.selectOption(sel,'C otomat');await p.waitForTimeout(700);
await k('#tabs [data-tab=icmal]');await p.waitForTimeout(600);
t('C otomat: TOPLAM satırında C OTOMAT',/C OTOMAT/.test(await top()),await top());
await k('#tabs [data-tab=kontrol]');await p.waitForTimeout(700);
const kt=await p.$eval('#main',e=>e.innerText);
t('Kontrol: C otomat maddesi var',/C otomat/.test(kt));
await k('#tabs [data-tab=proje]');await p.waitForTimeout(500);await p.selectOption(sel,'');await p.waitForTimeout(600);
await k('#tabs [data-tab=icmal]');await p.waitForTimeout(600);
t('Kompakt\'a dönünce TOPLAM yine Kompakt',/Kompakt/.test(await top()));
t('konsol hatası yok',!er.filter(x=>!/net::/.test(x)).length,er);
console.log(ok+' geçti, '+hata+' hata');await b.close();process.exit(hata?1:0)})()
