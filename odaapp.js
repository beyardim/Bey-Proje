process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
let ok=0,hata=0;const t=(ad,k,ek)=>{if(k)ok++;else{hata++;console.log('HATA',ad,ek==null?'':ek);}};
// v150: adsız odaya ad verme, aydınlatma hesabındaki bağlı satırların korunması; zayıf akım kolonu aracı
await p.setViewportSize({width:1440,height:2400});await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1200);
await p.$eval('#tabs [data-tab=aboneler]',e=>e.click());await p.waitForTimeout(400);await p.click('[data-act=abEkle]');await p.waitForTimeout(500);
await p.$eval('#tabs [data-tab=tplan]',e=>e.click());await p.waitForTimeout(600);
await p.setInputFiles('#tpDosya',__dirname+'/altin/dxf/test_mimari.dxf');await p.waitForTimeout(800);
await p.click('[data-act=tpYeniEkle]');await p.waitForTimeout(1000);await p.evaluate(()=>{const d=document.querySelector('#tpAyar');if(d)d.open=true;});
await p.click('[data-act=tpAydAktar]');await p.waitForTimeout(800);
const satir=async()=>p.$$eval('#tpAyd tbody tr',tr=>tr.map(r=>{const i=r.querySelector('input.tp-odaad');return [i?(i.value||i.placeholder):r.cells[0].innerText.trim(),r.cells[r.cells.length-1].innerText.trim()];}));
const s0=await satir();console.log(JSON.stringify(s0));
t('adsız odalarda ad alanı var (2 oda)',(await p.$$('#tpAyd input.tp-odaad')).length===2);
t('aktarılan odalar hesapta bağlı',s0.filter(r=>!/TOPLAM/.test(r[0])).every(r=>!/aktarılmadı/.test(r[1])));
const i1=await p.$('#tpAyd input.tp-odaad[placeholder^="Mahal 1"]');await i1.fill('Kiler');await i1.press('Tab');await p.waitForTimeout(900);
const s1=await satir();console.log(JSON.stringify(s1));
t('ad verildi (Kiler)',s1.some(r=>r[0]==='Kiler'));
t('ad değişince tüm odalar hesaba bağlı kaldı (kayan Mahal numarası dahil)',s1.filter(r=>!/TOPLAM/.test(r[0])).every(r=>!/aktarılmadı/.test(r[1])),s1);
await p.$eval('#tabs [data-tab=hesap]',e=>e.click());await p.waitForTimeout(800);
const hs=await p.$eval('main',e=>e.innerText);t('aydınlatma hesap tablosunda mahal adı Kiler',/Kiler/.test(hs));
await p.$eval('#tabs [data-tab=tplan]',e=>e.click());await p.waitForTimeout(800);
t('zayıf akım kolonu aracı var',!!(await p.$('[data-act=tpArac][data-a=zkolon]')));
t('konsol hatası yok',!er.filter(x=>!/net::/.test(x)).length,er);
console.log(ok+' geçti, '+hata+' hata');await b.close();process.exit(hata?1:0)})()
