process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
let ok=0,hata=0;const t=(ad,k,ek)=>{if(k)ok++;else{hata++;console.log('HATA',ad,ek==null?'':ek);}};
await p.setViewportSize({width:1440,height:2000});await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1200);await p.$eval('#tabs [data-tab=aboneler]',e=>e.click());await p.waitForTimeout(500);await p.click('[data-act=abEkle]');await p.waitForTimeout(600);
await p.$eval('#tabs [data-tab=tplan]',e=>e.click());await p.waitForTimeout(600);
await p.setInputFiles('#tpDosya',__dirname+'/altin/dxf/kat_mimari.dxf');await p.waitForTimeout(800);
await p.click('[data-act=tpYeniEkle]');await p.waitForTimeout(1000);await p.evaluate(()=>{const d=document.querySelector('#tpAyar');if(d)d.open=true;});
const cv=await p.$('#tpTuval');await p.setViewportSize({width:1440,height:3600});await p.waitForTimeout(500);const bb=await cv.boundingBox();
const W=12,H=10,s=Math.min((bb.width-40/1)/W,(bb.height-40)/H);const ox=(bb.width-W*s)/2, oy=bb.height-(bb.height-H*s)/2;
const at=async(x,y)=>{const c=await p.$('#tpTuval');await c.scrollIntoViewIfNeeded();const b2=await c.boundingBox();const r=await p.evaluate(([x,y])=>window.__tpEkr(x,y),[x,y]);await p.mouse.click(b2.x+r[0],b2.y+r[1]);await p.waitForTimeout(150);};
await at(5.6,5.6);await p.$eval('[data-act=tpArac][data-a=priz]',e=>e.click());
for(const q of [[1,0.5],[3,0.5],[4.6,2.5],[1,4.6],[0.5,3],[6,0.5],[8.3,2],[5.3,4]]) await at(...q);
await p.$eval('[data-act=tpArac][data-a=data]',e=>e.click());await at(3,9.5);await p.$eval('[data-act=tpArac][data-a=zpano]',e=>e.click());await at(5.3,6.5);
await p.$eval('[data-act=tpArac][data-a=sec]',e=>e.click());await p.click('[data-act=tpOto]');await p.waitForTimeout(800);
// beklenen: uygulamadaki planın kendi metrajı (aynı motor) — panel bunu göstermeli
// v163: plan değişince yükleme tablosuna otomatik aktarım; elle girilen değerlerin korunması
const hs='[data-bind="tplan.planlar.0.hedef"]';const ops=await p.$$eval(hs+' option',o=>o.map(x=>x.value).filter(Boolean));await p.selectOption(hs,ops[ops.length-1]);await p.waitForTimeout(600);   // yeni eklenen abone: Aboneler sekmesinde açık olan
const chk='#tpOtoEt input';
t('ilk aktarımdan önce seçenek kapalı ve pasif',await p.$eval(chk,e=>e.disabled&&!e.checked));
await p.click('[data-act=tpAktar]');await p.waitForTimeout(300);await p.click('[data-act=tpAktar]');await p.waitForTimeout(600);
const H0=await p.evaluate(()=>window.__tpHedefHat());const plan=H0.filter(h=>h.planLinye!=null);
t('elle aktarım yapıldı',plan.length>=1&&H0.length===plan.length,H0.length);
const toplamSorti=H=>H.filter(h=>h.planLinye!=null).reduce((a,h)=>a+(+h.adet||0),0);
const s0=toplamSorti(H0);
// kapalıyken: priz ekle → tablo değişmez, uyarı çıkar
await p.$eval('[data-act=tpArac][data-a=priz]',e=>e.click());await at(9,0.5);await p.waitForTimeout(400);
t('seçenek kapalıyken tablo değişmiyor',toplamSorti(await p.evaluate(()=>window.__tpHedefHat()))===s0);
t('kapalıyken "yükleme tablosundan farklı" uyarısı',/yükleme tablosundan farklı/i.test(await p.$eval('#tpLinye',e=>e.innerText)));
// aç → hemen aktarır
await p.$eval(chk,e=>e.click());await p.waitForTimeout(700);
const H1=await p.evaluate(()=>window.__tpHedefHat());
t('açınca hemen aktarıldı (sorti +1)',toplamSorti(H1)===s0+1,[s0,toplamSorti(H1)]);
t('uyarı kalktı',!/yükleme tablosundan farklı/i.test(await p.$eval('#tpLinye',e=>e.innerText)));
// tabloda elle değişiklik: ilk plan satırına sigorta 20 ve açıklama, sona elle satır
await p.$eval('#tabs [data-tab=aboneler]',e=>e.click());await p.waitForTimeout(600);
const j0=H1.findIndex(h=>h.planLinye!=null);
const sel=f=>'[data-bind$=".hatlar.'+j0+'.'+f+'"]';
t('Aboneler sekmesinde hedef abonenin tablosu açık',await p.$eval(sel('adet'),e=>e.value)===String(H1[j0].adet),await p.$eval(sel('adet'),e=>e.dataset.bind+'='+e.value));
await p.fill(sel('sigorta'),'20');await p.press(sel('sigorta'),'Tab');await p.waitForTimeout(300);
await p.fill(sel('aciklama'),'Salon prizleri');await p.press(sel('aciklama'),'Tab');await p.waitForTimeout(300);
await p.$eval('[data-act=hatEkle]',e=>e.click());await p.waitForTimeout(300);
// plana dön, bir priz daha
await p.$eval('#tabs [data-tab=tplan]',e=>e.click());await p.waitForTimeout(700);
const H2a=await p.evaluate(()=>window.__tpHedefHat());const uid0=H1[j0].uid;
t('elle eklenen satır tabloda',H2a.length===H1.length+1,[H1.length,H2a.length]);
await p.$eval('[data-act=tpArac][data-a=priz]',e=>e.click());await at(10.5,0.5);await p.waitForTimeout(700);
const H2=await p.evaluate(()=>window.__tpHedefHat());const r0=H2.find(h=>h.uid===uid0);
t('priz ekleyince otomatik aktarıldı (sorti +2)',toplamSorti(H2)===s0+2,[s0,toplamSorti(H2)]);
t('elle girilen sigorta korundu',r0&&r0.sigorta==='20',r0);
t('elle değiştirilen açıklama korundu',r0&&r0.aciklama==='Salon prizleri',r0);
t('elle eklenen satır silinmedi',H2.some(h=>h.planLinye==null&&!h.plan),H2.map(h=>h.aciklama));
t('satır kimliği aynı kaldı',!!r0);
// icmal güncel: abonenin icmaldeki kurulu gücü plan + elle satırları içeriyor (aktarım sonrası hesap yenilendi)
await p.$eval('#tabs [data-tab=kontrol]',e=>e.click());await p.waitForTimeout(600);
t('Kontrol\'de "plan aktarımdan sonra değişti" uyarısı yok',!/aktarımdan sonra değişti/i.test(await p.$eval('#main',e=>e.innerText)));
// sembol sil → otomatik azalır
await p.$eval('#tabs [data-tab=tplan]',e=>e.click());await p.waitForTimeout(700);
await p.$eval('[data-act=tpArac][data-a=sec]',e=>e.click());{const Q=(await p.evaluate(()=>window.__tpSemboller())).filter(q=>/priz/.test(q.t)).pop();await at(Q.x,Q.y);}await p.waitForTimeout(300);
const nP=async()=>(await p.evaluate(()=>window.__tpSemboller())).filter(q=>/priz/.test(q.t)).length;await p.keyboard.press('Delete');await p.waitForTimeout(700);
t('sembol silince otomatik aktarıldı (sorti +1)',toplamSorti(await p.evaluate(()=>window.__tpHedefHat()))===s0+1);
// kapat → bir daha değişmez
await p.$eval(chk,e=>e.click());await p.waitForTimeout(400);
await p.$eval('[data-act=tpArac][data-a=priz]',e=>e.click());await at(10.5,0.5);await p.waitForTimeout(600);
t('kapatınca otomatik aktarım durdu',toplamSorti(await p.evaluate(()=>window.__tpHedefHat()))===s0+1);
// geri al: otomatik aktarım ayrı bir geri alma adımı oluşturmaz — plan ve tablo birlikte geri döner
await p.$eval(chk,e=>e.click());await p.waitForTimeout(600);const sOn=toplamSorti(await p.evaluate(()=>window.__tpHedefHat()));
await p.$eval('[data-act=tpArac][data-a=priz]',e=>e.click());await at(11,0.5);await p.waitForTimeout(600);
t('açıkken priz: sorti +1',toplamSorti(await p.evaluate(()=>window.__tpHedefHat()))===sOn+1);
await p.click('#geriAl');await p.waitForTimeout(800);
const sGeri=toplamSorti(await p.evaluate(()=>window.__tpHedefHat())),nSem=(await p.evaluate(()=>window.__tpSemboller())).filter(q=>/priz/.test(q.t)).length;
t('geri alınca plan ve tablo birlikte döner',sGeri===sOn&&nSem===sOn,[sOn,sGeri,nSem]);
await p.setViewportSize({width:1440,height:950});await p.$eval('#tpOtoEt',e=>e.scrollIntoView({block:'center'}));await p.waitForTimeout(300);{const bx=await p.$eval('#tpOtoEt',e=>{const r=e.closest('div').parentElement.getBoundingClientRect();return [r.x,r.y,r.width,r.height]});await p.screenshot({path:'shots/oto1.png',clip:{x:Math.max(0,bx[0]-10),y:Math.max(0,bx[1]+bx[3]-260),width:Math.min(1100,bx[2]+20),height:280}});}
t('konsol hatası yok',!er.filter(x=>!/net::/.test(x)).length,er);
console.log(ok+' geçti, '+hata+' hata');await b.close();process.exit(hata?1:0)})()
