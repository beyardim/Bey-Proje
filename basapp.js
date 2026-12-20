process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
let ok=0,hata=0;const t=(ad,k,ek)=>{if(k)ok++;else{hata++;console.log('HATA',ad,ek==null?'':ek);}};
// v158: SEDAŞ başvuru adımları, belge listesi, portal verisinde isteğe bağlı alanlar
await p.setViewportSize({width:1440,height:2000});await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1200);
await p.$eval('#tabs [data-tab=aboneler]',e=>e.click());await p.waitForTimeout(400);await p.click('[data-act=abEkle]');await p.waitForTimeout(1200);
await p.$eval('#tabs [data-tab=cikti]',e=>e.click());await p.waitForTimeout(1500);
const adim=()=>p.$$eval('#basvuruPanel .bas-adim',L=>L.map(x=>[x.dataset.durum,x.querySelector('b').innerText]));
let A=await adim();t('6 adım',A.length===6,A);
t('belgeler eksik (tapu, ruhsat, mimari)',A[2][0]==='eksik'&&/Tapu, Yapı ruhsatı, Mimari proje/.test(await p.$eval('#basvuruPanel',e=>e.innerText)));
t('başvuru kaydı yok',A[5][0]==='eksik');
// tapu ekle, ruhsat ve mimariyi gereksiz işaretle
require('fs').writeFileSync('shots/tapu2.pdf',Buffer.from('%PDF-1.4\nx\n%%EOF'));
await p.$eval('#tabs [data-tab=takip]',e=>e.click());await p.waitForTimeout(1000);await p.selectOption('#dokTur','Tapu');await p.setInputFiles('#dokDosya',__dirname+'/shots/tapu2.pdf');await p.waitForTimeout(1500);
await p.$eval('#tabs [data-tab=cikti]',e=>e.click());await p.waitForTimeout(1500);
t('Tapu kütüphanede sayılıyor',/Kütüphanede yok: Yapı ruhsatı, Mimari proje/.test(await p.$eval('#basvuruPanel',e=>e.innerText)));
await p.click('[data-basbelge="Yapı ruhsatı"]');await p.waitForTimeout(600);await p.click('[data-basbelge="Mimari proje"]');await p.waitForTimeout(800);
A=await adim();t('gereksiz işaretlenince belge adımı tamam',A[2][0]==='tamam',A);
// portal verisi: isteğe bağlı alanlar '?' önekli, boşlar gönderilmez
await p.evaluate(()=>{window.__pano='';navigator.clipboard.writeText=async(x)=>{window.__pano=x;};});
await p.click('[data-act=portalKopyala]');await p.waitForTimeout(400);
const pv=await p.evaluate(()=>window.__pano);
t('portal verisinde ?Kurulu Güç (kW) ve ?Abone Sayısı',/§\?Kurulu Güç \(kW\)=>/.test(pv)&&/§\?Abone Sayısı=>\d+/.test(pv),pv.slice(0,300));
t('boş isteğe bağlı alan gönderilmiyor',!/§\?İnşaat Alanı=>(§|$)/.test(pv));
// yer imi: portalda olmayan isteğe bağlı alan önizlemede görünmez
const html=require('fs').readFileSync(__dirname+'/tuelsan_proje.html','utf8'),m=html.match(/var BOOKMARKLET = ("(?:[^"\\]|\\.)*")/)||html.match(/("javascript:[^"]+")/);
const p2=await b.newPage();await p2.goto('file://'+__dirname+'/altin/portal_mock.html');await p2.evaluate(decodeURIComponent(JSON.parse(m[1]).replace(/^javascript:/,'')));
await p2.fill('#tuelsan-panel textarea','TUELSAN1§Gerilim=>Alçak Gerilim§Tesisat No=>4000001§?Hiç Olmayan Alan=>x§?Tesisat No=>5');await p2.click('#tuelsan-panel button:has-text("Eşleştir")');await p2.waitForTimeout(300);
const pm=await p2.$eval('#tuelsan-panel',e=>e.textContent);t('portalda olmayan isteğe bağlı alan önizlemede yok',!/Hiç Olmayan Alan/.test(pm)&&/Tesisat No/.test(pm),pm.slice(0,300));
await p.$eval('#basvuruPanel',e=>e.scrollIntoView());await p.screenshot({path:'shots/bas1.png'});
t('konsol hatası yok',!er.filter(x=>!/net::/.test(x)).length,er);
console.log(ok+' geçti, '+hata+' hata');await b.close();process.exit(hata?1:0)})()
