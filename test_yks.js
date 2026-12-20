process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
let ok=0,hata=0;const t=(ad,k,ek)=>{if(k)ok++;else{hata++;console.log('HATA',ad,ek==null?'':ek);}};
// YKŞ: ana sigorta tipi seçeneği, kolon şemasında tek sembol
await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1500);
const k=s=>p.$eval(s,e=>e.click());
await k('#tabs [data-tab=proje]');await p.waitForTimeout(600);
const sel='[data-bind="ayar.anaTip"]';
t('YKŞ seçeneği listede',await p.$eval(sel,e=>[...e.options].some(o=>o.value==='YKŞ')));
const sema=async()=>{await k('#tabs [data-tab=sema]');await p.waitForTimeout(1200);return p.$$eval('#main svg text',e=>e.map(x=>x.textContent.trim()));};
await p.selectOption(sel,'');await p.waitForTimeout(500);
const t0=await sema();t('varsayılan: YKŞ yazısı yok',!t0.includes('YKŞ'),t0.length);
await k('#tabs [data-tab=proje]');await p.waitForTimeout(500);await p.selectOption(sel,'YKŞ');await p.waitForTimeout(800);
const t1=await sema();
t('YKŞ: kolon şemasında YKŞ, IΔ> ve 4x…A yazıları',t1.includes('YKŞ')&&t1.includes('IΔ>')&&t1.some(x=>/^4x\d+A$/.test(x)),t1.filter(x=>/YK|IΔ|^4x/.test(x)));
t('YKŞ: ana giriş yazıları (300 mA, kA)',t1.some(x=>/^\d+ mA$/.test(x))&&t1.some(x=>/\d+ kA/.test(x)),t1.filter(x=>/mA|kA/.test(x)));
await p.evaluate(()=>{window.__saves.length=0;});await k('[data-act=semaDxf]');await p.waitForTimeout(1200);
const sv=await p.evaluate(()=>window.__saves.slice());
t('şema DXF zip indi',sv.length===1&&/\.zip$/.test(sv[0].ad),sv.map(x=>x.ad));
require('fs').writeFileSync('/tmp/yks_sema.zip',Buffer.from(sv[0].b64,'base64'));
await k('#tabs [data-tab=icmal]');await p.waitForTimeout(600);
t('İcmal TOPLAM satırında YKŞ',/YKŞ/.test(await p.$eval('#main tr.top',e=>e.innerText)));
await k('#tabs [data-tab=proje]');await p.waitForTimeout(500);await p.selectOption(sel,'');await p.waitForTimeout(600);
t('Kompakt\'a dönünce YKŞ yazısı kalkar',!(await sema()).includes('YKŞ'));
t('konsol hatası yok',!er.filter(x=>!/net::/.test(x)).length,er);
console.log(ok+' geçti, '+hata+' hata');await b.close();process.exit(hata?1:0)})()
