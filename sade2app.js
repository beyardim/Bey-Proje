process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
let ok=0,hata=0;const t=(ad,k,ek)=>{if(k)ok++;else{hata++;console.log('HATA',ad,ek==null?'':ek);}};
// v164: sadeleştirme 2 — Aboneler, Tesisat planı, Kolon şeması, Proje topraklama, Çıktılar
await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1500);
const k=s=>p.$eval(s,e=>e.click());const gor=s=>p.$eval(s,e=>e.checkVisibility()).catch(()=>false);
// Aboneler
await k('#tabs [data-tab=aboneler]');await p.waitForTimeout(600);
t('Basit: kA, kolon kablosu, bara fazı gizli',!(await gor('[data-bind$=".kA"]'))&&!(await gor('[data-bind$=".kablo"]'))&&!(await gor('[data-bind$=".baraFaz"]')));
t('Çoğalt / Kalıp menüde, kapalı',!(await gor('[data-act=abCogalt]'))&&!(await gor('[data-act=kalipKaydet]'))&&await gor('[data-act=abSil]'));
await p.click('details.acilir > summary:has-text("Çoğalt")');await p.waitForTimeout(200);
t('menü açılınca Kopyala görünür',await gor('[data-act=abCogalt]'));
const n0=await p.$$eval('.ab-kart, [data-act=abSec]',L=>L.length);
await p.fill('#cogN','2');await p.click('[data-act=abCogalt]');await p.waitForTimeout(600);
const n1=await p.$$eval('.ab-kart, [data-act=abSec]',L=>L.length);
t('menüden çoğaltma çalışıyor (+2 abone)',n1===n0+2,[n0,n1]);
t('düğmeye basınca menü kapandı',!(await p.$('details.acilir[open]')));
await p.mouse.move(5,5);await p.evaluate(()=>document.activeElement&&document.activeElement.blur());await p.waitForTimeout(400);
t('satır düğmeleri fare satırda değilken saydam (önceden vardı)',await p.evaluate(()=>getComputedStyle(document.querySelector('td.islem [data-act=hatYukari]')).opacity==='0'));
await p.hover('td.islem');await p.waitForTimeout(250);
t('fare satırdayken görünür',await p.evaluate(()=>getComputedStyle(document.querySelector('td.islem [data-act=hatYukari]')).opacity==='1'));
// Uzman görünümde alanlar geri gelir
await k('#gorunumDugme');await p.waitForTimeout(400);
t('Uzman: kA ve kolon kablosu görünür',await gor('[data-bind$=".kA"]')&&await gor('[data-bind$=".kablo"]'));
await k('#gorunumDugme');await p.waitForTimeout(400);
// Proje topraklama
await k('#tabs [data-tab=proje]');await p.waitForTimeout(600);
t('Basit: PDB ve kazık alanları gizli, şebeke tipi görünür',!(await gor('[data-bind="ayar.esGaz"]'))&&!(await gor('[data-bind="ayar.kazik1"]'))&&await gor('[data-bind="ayar.sebekeTipi"]'));
t('Basit: gizli alanlar için not görünür',await gor('.yalniz-basit'));
// Kolon şeması ekrana sığar
await k('#tabs [data-tab=sema]');await p.waitForTimeout(1500);
const zh=await p.evaluate(()=>{const z=document.querySelector('[data-zoom]');return z?[z.dataset.zoom,z.querySelector('.zoom-alan').clientHeight,innerHeight]:null;});
t('kolon şeması ekran yüksekliğine sığıyor',zh&&zh[0]==='kap'&&zh[1]<=zh[2]*0.8,zh);
// Çıktılar
await k('#tabs [data-tab=cikti]');await p.waitForTimeout(800);
t('Diğer çıktılar katlı',await p.$eval('details.cikti-diger',d=>!d.open&&d.querySelectorAll('.out-grid > *').length>0));
t('başvuru kartları açık',await p.$$eval('.out-grid',L=>!!L[0]&&!!L[0].offsetParent));
await p.click('details.cikti-diger > summary');await p.waitForTimeout(200);await k('#tabs [data-tab=proje]');await p.waitForTimeout(300);await k('#tabs [data-tab=cikti]');await p.waitForTimeout(600);
t('açık bırakılınca sekme değişince açık kalıyor',await p.$eval('details.cikti-diger',d=>d.open));
t('onay kutusu etiketin yanında (genişlik 16 px)',await p.$eval('#paketBelge',e=>Math.round(e.getBoundingClientRect().width)<=20));
await p.screenshot({path:'shots/sade2_cikti.png'});
t('konsol hatası yok',!er.filter(x=>!/net::/.test(x)).length,er);
console.log(ok+' geçti, '+hata+' hata');await b.close();process.exit(hata?1:0)})()
