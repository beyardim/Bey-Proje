process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
let ok=0,hata=0;const t=(ad,k,ek)=>{if(k)ok++;else{hata++;console.log('HATA',ad,ek==null?'':ek);}};
// v160–v161: sade ekran
await p.setViewportSize({width:1440,height:1600});await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1500);
const gor=async s=>p.$eval('#tabs [data-tab='+s+']',e=>getComputedStyle(e).display!=='none');
t('varsayılan Basit görünüm',await p.evaluate(()=>document.body.classList.contains('gorunum-basit'))&&(await p.$eval('#gorunumDugme',e=>e.textContent))==='Basit');
await p.$eval('#tabs [data-tab=proje]',e=>e.click());await p.waitForTimeout(700);
t('Proje: bölüm gezintisi',(await p.$$('.proje-nav button')).length>=5);
t('Basit görünümde teknik kurallar gizli',!(await p.$eval('#kuralPanel',e=>e.offsetParent!==null)));
t('uzun açıklamalar kısaltıldı',(await p.$$('main .kisa-not')).length>0);
const g0=await gor('ges');await p.click('[data-act=modul][data-m=ges]');await p.waitForTimeout(600);const g1=await gor('ges');
t('"Bu projede" Çatı GES düğmesi kenar menüsünü değiştiriyor',g0!==g1,[g0,g1]);
await p.click('[data-act=modul][data-m=ges]');await p.waitForTimeout(500);t('geri alınıyor',(await gor('ges'))===g0);
await p.click('#gorunumDugme');await p.waitForTimeout(500);
t('Uzman görünüm: teknik kurallar görünür',(await p.$eval('#gorunumDugme',e=>e.textContent))==='Uzman'&&await p.$eval('#kuralPanel',e=>e.offsetParent!==null));
await p.click('#gorunumDugme');await p.waitForTimeout(400);
await p.$eval('#tabs [data-tab=kontrol]',e=>e.click());await p.waitForTimeout(900);
t('Kontrol: uygun maddeler kapalı tek satırda',/madde uygun/.test(await p.$eval('details.k-uygun summary',e=>e.textContent).catch(()=>''))&&!(await p.$eval('details.k-uygun',e=>e.open)));
await p.$eval('#tabs [data-tab=cikti]',e=>e.click());await p.waitForTimeout(1200);
const bas=await p.$$eval('main .cikti-baslik',L=>L.map(x=>x.textContent));t('Çıktılar: Başvuru için / Diğer çıktılar',bas.length===2&&bas[0]==='Başvuru için'&&bas[1].startsWith('Diğer çıktılar'),bas);
t('tek ana düğme: teslim dolu, paket sade',await p.$eval('[data-act=teslimPdf]',e=>e.classList.contains('pri'))&&!(await p.$eval('[data-act=paket]',e=>e.classList.contains('pri'))));
await p.$eval('#tabs [data-tab=tplan]',e=>e.click());await p.waitForTimeout(800);
await p.setInputFiles('#tpDosya',__dirname+'/altin/dxf/kat_mimari.dxf');await p.waitForTimeout(800);await p.click('[data-act=tpYeniEkle]');await p.waitForTimeout(1000);
const ust=await p.evaluate(()=>{const c=document.querySelector('#tpTuval'),a=document.querySelector('#tpAyar');return [c.getBoundingClientRect().top,a.getBoundingClientRect().top];});
t('Tesisat planı: çizim alanı ayarların üstünde',ust[0]<ust[1],ust);
t('yeni planda ayarlar açık',await p.$eval('#tpAyar',e=>e.open));
await p.click('[data-act=tpGrupAc][data-g=isik]');await p.waitForTimeout(200);
t('Aydınlatma ▾ menüsü açılıyor',await p.$eval('.tp-grup[data-grup=isik] .tp-menu',e=>!e.hidden));
await p.click('.tp-grup[data-grup=isik] .tp-menu [data-a=aplik]');await p.waitForTimeout(300);
t('menüden Aplik: grup düğmesi Aplik ve seçili, menü kapandı',await p.$eval('.tp-grup[data-grup=isik] > .btn:first-child',e=>e.textContent==='Aplik'&&e.dataset.a==='aplik'&&e.getAttribute('aria-pressed')==='true')&&await p.$eval('.tp-grup[data-grup=isik] .tp-menu',e=>e.hidden));
await p.click('[data-act=tpAltSekme][data-s=denetim]');await p.waitForTimeout(500);
t('alt sekme Denetim',await p.$eval('[data-altsekme=denetim]',e=>!e.hidden&&/Planda sembol|Pano yerleştirildi/.test(e.textContent))&&await p.$eval('[data-altsekme=linye]',e=>e.hidden));
t('Basit görünümde güzergâh ince ayarı ve profil gizli',!(await p.$eval('#f-tplan-planlar-'+(await p.$$eval('[data-act=tpPlanSec]',L=>L.length-1))+'-donus',e=>e.offsetParent!==null).catch(()=>false)));
await p.screenshot({path:'shots/sade1.png'});
t('konsol hatası yok',!er.filter(x=>!/net::/.test(x)).length,er);
console.log(ok+' geçti, '+hata+' hata');await b.close();process.exit(hata?1:0)})()
