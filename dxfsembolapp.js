process.chdir(__dirname);
// v199: AutoCAD DXF'i Tesisat planına yüklenince semboller alınır, linyeler çekilir, yükleme tablosu ve icmal dolar (tarayıcı)
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:1000}});
const er=[];p.on('pageerror',e=>er.push(e.message));let ok=0,hata=0;const t=(ad,k,ek)=>{if(k)ok++;else{hata++;console.log('HATA',ad,ek==null?'':JSON.stringify(ek).slice(0,600));}};
const sek=async a=>{await p.$eval('#tabs [data-tab='+a+']',e=>e.click());await p.waitForTimeout(500);};const metin=()=>p.$eval('main',e=>e.innerText);
await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1200);
await sek('tplan');await p.setInputFiles('#tpDosya',__dirname+'/altin/dxf/v199_iki_daire.dxf');await p.waitForTimeout(1200);
let o=await p.$eval('#tpYeniSem',e=>e.innerText);
t('blok listesi ve bilinmeyen uyarısı',/PRIZ/.test(o)&&/1 bloğun türü tanınamadı/.test(o),o);
t('daireler ve cihaz yazıları önizlemede',/D-1/.test(o)&&/D-2/.test(o)&&/BM\s*→\s*Bulaşık/.test(o)&&/KM\s*→\s*Kurutma/.test(o),o);
t('dışarıda kalan sembol bildirilir',/1 sembol daire sınırlarının dışında/.test(o),o);
if(process.env.BEY_SHOT)await (await p.$('#tpYeniSem')).screenshot({path:process.env.BEY_SHOT+'_onizleme.png'});
await p.uncheck('[data-ts=etiket]');await p.waitForTimeout(500);t('yazıdan tanıma kapatılabilir',!/BM\s*→/.test(await p.$eval('#tpYeniSem',e=>e.innerText)));
await p.check('[data-ts=etiket]');await p.waitForTimeout(500);await p.selectOption('[data-ts="esle:X17"]','spot');await p.waitForTimeout(500);
t('tür seçilince uyarı kalkar',!/tanınamadı/.test(await p.$eval('#tpYeniSem',e=>e.innerText)));
const n0=await p.evaluate(()=>document.querySelectorAll('#projSec option').length);
await p.click('[data-act=tpYeniEkle]');await p.waitForTimeout(2500);
const pl=await p.$$eval('[data-act=tpPlanSec]',l=>l.map(e=>e.innerText));t('daire başına plan',pl.length===2&&/D-1/.test(pl[0])&&/D-2/.test(pl[1]),pl);
let H=await p.evaluate(()=>window.__tpHedefHat());const ac=H.map(h=>h.aciklama);
t('D-1 tablosu doldu',['Fırın','Bulaşık Makinesi','Çamaşır Makinesi'].every(a=>ac.filter(x=>x===a).length===1)&&ac.filter(a=>a==='Aydınlatma').length===2&&H.filter(h=>h.aciklama==='Priz').reduce((s,h)=>s+ +h.adet,0)===9,H);
t('mesafeler doldu',H.every(h=>+h.mesafe>0),H.map(h=>h.mesafe));
if(process.env.BEY_SHOT){const c=await p.$('#tpTuval');await c.scrollIntoViewIfNeeded();await p.waitForTimeout(600);await c.screenshot({path:process.env.BEY_SHOT+'_plan.png'});}
await p.click('[data-act=tpPlanSec][data-i="1"]');await p.waitForTimeout(1000);H=await p.evaluate(()=>window.__tpHedefHat());t('D-2 kurutma ve klima',H.some(h=>h.aciklama==='Kurutma Makinesi')&&H.some(h=>h.aciklama==='Klima'),H.map(h=>h.aciklama));
await sek('icmal');const ic=await metin();t('icmalde iki daire',/D-1/.test(ic)&&/D-2/.test(ic),ic);if(process.env.BEY_SHOT)await p.screenshot({path:process.env.BEY_SHOT+'_icmal.png'});
await sek('aboneler');t('aboneler sekmesinde D-1, D-2',/D-1/.test(await metin())&&/D-2/.test(await metin()));
await sek('kontrol');const ko=await metin();t('aydınlatma linyesi sayısı / müstakil linye KRİTİK değil',!/D-[12][^\n]*(müstakil|en az 2 aydınlatma)/i.test(ko),ko);
// ikinci yükleme: tür seçimi hatırlanır, vazgeç bir şey değiştirmez
await sek('tplan');await p.setInputFiles('#tpDosya',__dirname+'/altin/dxf/v199_iki_daire.dxf');await p.waitForTimeout(1200);
t('tür seçimi hatırlandı',await p.$eval('[data-ts="esle:X17"]',e=>e.value)==='spot');t('mevcut abone yenilenir yazısı',/yükleme tablosu yenilenir/.test(await p.$eval('#tpYeniOzet',e=>e.innerText)));
await p.setViewportSize({width:390,height:850});await p.waitForTimeout(500);t('telefonda yatay taşma yok',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await p.setViewportSize({width:1440,height:1000});
await p.click('[data-act=tpYeniIptal]');await p.waitForTimeout(500);t('vazgeçince plan eklenmez',(await p.$$('[data-act=tpPlanSec]')).length===2);
// sembolsüz mimari eskisi gibi
await p.setInputFiles('#tpDosya',__dirname+'/altin/dxf/sentetik_cift_cm.dxf');await p.waitForTimeout(1200);await p.click('[data-act=tpYeniEkle]');await p.waitForTimeout(1200);
t('sembolsüz DXF: yalnız plan',(await p.$$('[data-act=tpPlanSec]')).length===3&&(await p.evaluate(()=>window.__tpSemboller())).length===0);
// v202: anahtar kuralı raporu
await p.setInputFiles('#tpDosya',__dirname+'/altin/dxf/v202_anahtar.dxf');await p.waitForTimeout(1500);t('anahtar kuralı seçeneği açık',await p.isChecked('[data-ts=anahtar]'));
await p.click('[data-act=tpYeniEkle]');await p.waitForTimeout(2500);{const n=await p.$eval('#tpAnahtarNot',e=>e.innerText).catch(()=>'');t('anahtar raporu',/tersine taşındı:[^\n]*YATAK ODASI/.test(n)&&/BANYO/.test(n)&&/eklendi:[^\n]*OTURMA ODASI/.test(n),n);const A=(await p.evaluate(()=>window.__tpSemboller())).filter(q=>q.t==='anahtar');t('7 anahtar',A.length===7,A.length);
if(process.env.BEY_SHOT)await p.screenshot({path:process.env.BEY_SHOT+'_anahtar.png'});await p.click('[data-act=tpAnahtarKapat]');await p.waitForTimeout(500);t('rapor kapanır',!(await p.$('#tpAnahtarNot')));}
await p.setInputFiles('#tpDosya',__dirname+'/altin/dxf/v202_anahtar.dxf');await p.waitForTimeout(1500);await p.uncheck('[data-ts=anahtar]');await p.waitForTimeout(400);await p.click('[data-act=tpYeniEkle]');await p.waitForTimeout(2500);t('seçenek kapalıyken çizimdeki 4 anahtar kalır',(await p.evaluate(()=>window.__tpSemboller())).filter(q=>q.t==='anahtar').length===4&&!(await p.$('#tpAnahtarNot')));
console.log(ok+' geçti, '+hata+' hata');await b.close();console.log('hata '+JSON.stringify(er.concat(hata?[hata+' denetim']:[])));process.exit(hata||er.length?1:0);})();
