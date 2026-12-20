process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
let ok=0,hata=0;const t=(ad,k,ek)=>{if(k)ok++;else{hata++;console.log('HATA',ad,ek==null?'':ek);}};
// v149: çizim profili ekranı ve tesisat planı alanları değişince yenileme
await p.setViewportSize({width:1440,height:2400});await p.addInitScript(()=>{try{localStorage.setItem('bey-gorunum','uzman')}catch(e){}});   /* v161: bu test uzman alanlarını kullanır */
await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1200);
await p.$eval('#tabs [data-tab=aboneler]',e=>e.click());await p.waitForTimeout(400);await p.click('[data-act=abEkle]');await p.waitForTimeout(500);
await p.$eval('#tabs [data-tab=tplan]',e=>e.click());await p.waitForTimeout(600);
await p.setInputFiles('#tpDosya',__dirname+'/altin/dxf/kat_mimari.dxf');await p.waitForTimeout(800);
await p.click('[data-act=tpYeniEkle]');await p.waitForTimeout(1000);await p.evaluate(()=>{const d=document.querySelector('#tpAyar');if(d)d.open=true;});
const at=async(x,y)=>{const c=await p.$('#tpTuval');await c.scrollIntoViewIfNeeded();const b2=await c.boundingBox();const r=await p.evaluate(([x,y])=>window.__tpEkr(x,y),[x,y]);await p.mouse.click(b2.x+r[0],b2.y+r[1]);await p.waitForTimeout(150);};
await at(5.6,5.6);await p.$eval('[data-act=tpArac][data-a=priz]',e=>e.click());for(const q of [[1,0.5],[3,0.5],[0.5,3]]) await at(...q);
await p.$eval('[data-act=tpArac][data-a=lamba]',e=>e.click());for(const q of [[2.5,2.5],[6.8,3]]) await at(...q);
await p.$eval('[data-act=tpArac][data-a=sec]',e=>e.click());await p.click('[data-act=tpOto]');await p.waitForTimeout(800);
t('proje stilinde profil paneli var',!!(await p.$('#tpProfil')));
t('yeni planda profil "varsayılan"',(await p.$eval('#tpProfil summary .note',e=>e.textContent))==='varsayılan');
// tavan yüksekliği değişince linye tablosu yenileniyor (v138'den beri yorumda kalan satır)
const top0=await p.$eval('#tpLinye',e=>e.innerText);
await p.fill('[data-bind="tplan.planlar.0.H"]','3,5');await p.waitForTimeout(700);
const top1=await p.$eval('#tpLinye',e=>e.innerText);
t('tavan yüksekliği değişince linye boyları yenileniyor',top0!==top1&&/3,50 m/.test(top1));
await p.evaluate(()=>{document.querySelector('#tpProfil').open=true;});
await p.fill('[data-bind="tplan.planlar.0.profil.katman.isik"]','LAMBA-X');await p.waitForTimeout(500);
t('profil değişince "bu planda değiştirilmiş"',(await p.$eval('#tpProfil summary .note',e=>e.textContent))==='bu planda değiştirilmiş');
const n0=await p.evaluate(()=>window.__saves.length);await p.$eval('[data-act=tpDxf]',e=>e.click());await p.waitForTimeout(2500);
const dx=(await p.evaluate(()=>window.__saves)).slice(n0)[0];let dtxt='';if(dx){const b=Buffer.from(dx.b64,'base64');if(/\.zip$/.test(dx.ad)){const JSZ=null;dtxt=b.toString('latin1');}else dtxt=b.toString('latin1');}
t('DXF\'te profildeki katman adı (LAMBA-X)',dtxt.includes('LAMBA-X'),dx&&dx.ad);
await p.click('[data-act=tpProfilKaydet]');await p.waitForTimeout(500);
await p.setInputFiles('#tpDosya',__dirname+'/altin/dxf/kat_mimari.dxf');await p.waitForTimeout(800);await p.click('[data-act=tpYeniEkle]');await p.waitForTimeout(1000);await p.evaluate(()=>{const d=document.querySelector('#tpAyar');if(d)d.open=true;});await p.evaluate(()=>{const d=document.querySelector('#tpProfil');if(d)d.open=true;});
t('yeni plan varsayılan profilimle açılıyor',(await p.$eval('[data-bind="tplan.planlar.1.profil.katman.isik"]',e=>e.value))==='LAMBA-X');
await p.click('[data-act=tpProfilSifirla]');await p.waitForTimeout(500);
t('uygulama varsayılanına dön',(await p.$eval('[data-bind="tplan.planlar.1.profil.katman.isik"]',e=>e.value))===''&&(await p.$eval('#tpProfil summary .note',e=>e.textContent))==='varsayılan');
t('v150: renk alanları (6 renk + ACI)',(await p.$$('#tpProfil input[type=color]')).length===6&&(await p.$$('#tpProfil input[data-bind*="renkAci"]')).length===6);
t('profil paneli açık kaldı',await p.$eval('#tpProfil',e=>e.open));
await p.click('[data-act=tpProfilUygula]');await p.waitForTimeout(500);
t('varsayılanımı uygula',(await p.$eval('[data-bind="tplan.planlar.1.profil.katman.isik"]',e=>e.value))==='LAMBA-X');
await p.$eval('#tpProfil',e=>e.scrollIntoView());await p.screenshot({path:'shots/prf1.png'});
t('konsol hatası yok',!er.filter(x=>!/net::/.test(x)).length,er);
console.log(ok+' geçti, '+hata+' hata');await b.close();process.exit(hata?1:0)})()
