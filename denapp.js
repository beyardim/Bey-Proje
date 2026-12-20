process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
let ok=0,hata=0;const t=(ad,k,ek)=>{if(k)ok++;else{hata++;console.log('HATA',ad,ek==null?'':ek);}};
// v152: tesisat planı denetimi Kontrol sekmesinde
await p.setViewportSize({width:1440,height:2400});await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1200);
await p.$eval('#tabs [data-tab=aboneler]',e=>e.click());await p.waitForTimeout(400);await p.click('[data-act=abEkle]');await p.waitForTimeout(500);
await p.$eval('#tabs [data-tab=tplan]',e=>e.click());await p.waitForTimeout(600);
await p.setInputFiles('#tpDosya',__dirname+'/altin/dxf/kat_mimari.dxf');await p.waitForTimeout(800);
await p.click('[data-act=tpYeniEkle]');await p.waitForTimeout(1000);await p.evaluate(()=>{const d=document.querySelector('#tpAyar');if(d)d.open=true;});
const at=async(x,y)=>{const c=await p.$('#tpTuval');await c.scrollIntoViewIfNeeded();const b2=await c.boundingBox();const r=await p.evaluate(([x,y])=>window.__tpEkr(x,y),[x,y]);await p.mouse.click(b2.x+r[0],b2.y+r[1]);await p.waitForTimeout(150);};
await p.$eval('[data-act=tpArac][data-a=priz]',e=>e.click());for(const q of [[1,0.5],[3,0.5],[0.5,3]]) await at(...q);
await p.$eval('#tabs [data-tab=kontrol]',e=>e.click());await p.waitForTimeout(900);
const tx=await p.$eval('main',e=>e.innerText);
t('denetim bölümü var',(await p.$$('[data-denetim]')).length===1);
const sat=await p.$$eval('[data-denetim] .k',L=>L.map(k=>[k.className.split(' ')[1],k.querySelector('.t').textContent,k.querySelector('.v').textContent]));
const bul=a=>sat.find(x=>x[1].startsWith(a));
t('pano yok → KRİTİK',bul('Pano yerleştirildi')&&bul('Pano yerleştirildi')[0]==='KRİTİK',JSON.stringify(sat));
t('yeni sembollere linye otomatik atandı (uygun)',bul('Her sembol bir linyede')&&bul('Her sembol bir linyede')[0]==='UYGUN');
t('mevzuat maddesinde kaynak yazıyor',/Mevzuat: Elektrik İç Tesisleri Yönetmeliği \(RG 04\.11\.1984\/18565, değişiklikleriyle\) md\. 52/.test(await p.$eval('[data-denetim]',e=>e.innerText)));
t('kritik varken bölüm açık',await p.$eval('[data-denetim]',e=>e.open));
await p.click('[data-denetim] [data-act=tpPlanSec]');await p.waitForTimeout(900);
t('Plana git → Tesisat planı sekmesi',!!(await p.$('#tpTuval')));
await p.$eval('[data-act=tpArac][data-a=pano]',e=>e.click());await at(5.6,5.6);await p.$eval('[data-act=tpArac][data-a=sec]',e=>e.click());await p.click('[data-act=tpOto]');await p.waitForTimeout(800);
await p.$eval('#tabs [data-tab=kontrol]',e=>e.click());await p.waitForTimeout(900);
const sat2=await p.$$eval('[data-denetim] .k',L=>L.map(k=>[k.className.split(' ')[1],k.querySelector('.t').textContent]));
t('pano ve linye sonrası bu maddeler uygun',sat2.find(x=>x[1].startsWith('Pano'))[0]==='UYGUN'&&sat2.find(x=>x[1].startsWith('Her sembol'))[0]==='UYGUN',JSON.stringify(sat2));
t('aktarılmamış plan → aktarım UYARI',(sat2.find(x=>x[1].startsWith('Plan linyeleri'))||[])[0]==='UYARI');
await p.$eval('[data-denetim]',e=>e.scrollIntoView());await p.screenshot({path:'shots/den1.png'});
t('konsol hatası yok',!er.filter(x=>!/net::/.test(x)).length,er);
console.log(ok+' geçti, '+hata+' hata');await b.close();process.exit(hata?1:0)})()
