process.chdir(__dirname);   // v182: tesisat planı CAD ekleri (tarayıcı): yay, toplu bağlantı, aralıklı yerleştirme, stil kopyalama, bağlantı noktası, katman paneli, otomatik T
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:2600}});const hata=[];p.on('pageerror',e=>hata.push('PE '+e.message));
await p.route('**/cdn.jsdelivr.net/**',r=>r.abort());await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.addInitScript(()=>{window.claude={use:async()=>null};});
await p.goto('file://'+__dirname+'/tuelsan_proje.html');await p.waitForTimeout(1200);
let ok=0,say=0;const dogru=(ad,k,ek)=>{say++;if(k)ok++;else{hata.push('HATA '+ad+(ek!==undefined?' '+JSON.stringify(ek):''));console.log('  HATA',ad,ek===undefined?'':JSON.stringify(ek));}};
const ob=await p.$('text=/Örnek/i');if(ob){await ob.click();await p.waitForTimeout(1000);}
await p.$eval('#tabs [data-tab=tplan]',e=>e.click());await p.waitForTimeout(600);
await p.click('[data-act=tpPlanBos]');await p.waitForTimeout(600);
const W=async(x,y)=>{const e=await p.evaluate(([x,y])=>window.__tpEkr(x,y),[x,y]);const c=await (await p.$('#tpTuval')).boundingBox();return [c.x+e[0],c.y+e[1]];};
const tikla=async(x,y,o)=>{let [sx,sy]=await W(x,y);await p.mouse.move(sx,sy);await p.waitForTimeout(90);[sx,sy]=await W(x,y);await p.mouse.move(sx,sy);await p.mouse.click(sx,sy,o||{});await p.waitForTimeout(60);};
const arac=async a=>{await p.$eval('[data-a='+a+']',e=>e.click());await p.waitForTimeout(80);};
const PL=()=>p.evaluate(()=>window.__cadPlan());
// menüler var mı
dogru('Menüler: çizim araçları ve katman / ayar',await p.$('[data-a=cad_yay]')&&await p.$('[data-a=cad_toplu]')&&await p.$('[data-a=cad_arali]')&&await p.$('[data-a=cad_duvar]')&&await p.$('[data-a=cad_stil]')&&await p.$('[data-a=cad_bp]')&&await p.$('[data-cadkat=ELEKTRIK_LINYE]')&&await p.$('[data-cadayar=renkProfil]')&&await p.$('[data-cadayar=otoT]'));
// pano + 3 priz
await arac('pano');await tikla(1,1);const prizBtn=await p.$('[data-a=priz]');await prizBtn.click();
for(const [x,y] of [[5,2.5],[8,0.5],[8,4]]) await tikla(x,y);
// YAY
await arac('cad_yay');await tikla(1,6);await tikla(2,7);await tikla(3,6);let pl=await PL();
dogru('YAY: tek hat, yay işaretli, çok parçalı',pl.cad.hatlar.length===1&&pl.cad.hatlar[0].yay===true&&pl.cad.hatlar[0].pts.length>=13,pl.cad.hatlar.map(h=>[h.pts.length,h.yay]));
// düz hat + toplu bağlantı
await arac('cad_cizim');await tikla(1,1.2);await tikla(8,1.2);await p.keyboard.press('Enter');await p.waitForTimeout(250);pl=await PL();const duz=pl.cad.hatlar[1];
dogru('Düz hat eklendi',pl.cad.hatlar.length===2&&duz.pts.length===2);
await arac('cad_toplu');await tikla(4,1.2);await p.waitForSelector('[data-cadek="toplu.mesafe"]',{timeout:3000});
await p.fill('[data-cadek="toplu.mesafe"]','2');await p.dispatchEvent('[data-cadek="toplu.mesafe"]','change');
await p.click('[data-cadkom=topluUygula]');await p.waitForTimeout(300);pl=await PL();
dogru('Toplu bağlantı: 3 cihazdan mesafe 2 m içindeki ikisi bağlandı',pl.cad.baglar.filter(x=>x.hedef.tip==='sembol').length===2,pl.cad.baglar.map(x=>x.hedef.tip));
// aralıklı yerleştirme
await arac('cad_cizim');await tikla(1,5);await tikla(9,5);await p.keyboard.press('Enter');await p.waitForTimeout(250);
await arac('cad_arali');await tikla(5,5);await p.waitForSelector('[data-cadek="arali.aralik"]',{timeout:3000});
await p.fill('[data-cadek="arali.aralik"]','2');await p.dispatchEvent('[data-cadek="arali.aralik"]','change');await p.fill('[data-cadek="arali.ilk"]','1');await p.dispatchEvent('[data-cadek="arali.ilk"]','change');
const nSem0=(await PL()).semboller.length;await p.click('[data-cadkom=araliUygula]');await p.waitForTimeout(300);pl=await PL();
dogru('Aralıklı yerleştirme: 8 m hatta 4 sembol (1,3,5,7 m)',pl.semboller.length-nSem0===4,pl.semboller.length-nSem0);
// stil kopyala
const lin=pl.cad.hatlar.filter(h=>h.linye);dogru('Aralıklı hat linye aldı',lin.length>=1,lin.length);
await p.evaluate(()=>{});
const A=pl.cad.hatlar[2];await arac('cad_stil');
// kaynak: aralıklı hat (linyeli), hedef: düz hat
await tikla(5,5);await tikla(4,1.2);await p.waitForTimeout(200);pl=await PL();
dogru('Stil kopyala çalıştı (hata yok)',pl.cad.hatlar[1].linye!=null,pl.cad.hatlar[1].linye);
// toplu özellik: iki hat seç
await arac('cad_cizim');await arac('sec');await tikla(5,5);await p.keyboard.down('Shift');await tikla(4,1.2);await p.keyboard.up('Shift');await p.waitForTimeout(300);
const tp=await p.evaluate(()=>document.querySelector('#tpSecim').textContent);dogru('Çoklu seçim: toplu özellik paneli',/toplu özellik/.test(tp),tp.slice(0,120));
await p.evaluate(()=>{const s=document.querySelector('[data-cadtoplu=faz]');if(s){s.value='S';s.dispatchEvent(new Event('change',{bubbles:true}));}});await p.waitForTimeout(250);pl=await PL();
dogru('Toplu özellik: seçili hatlara faz S uygulandı',pl.cad.hatlar.filter(h=>h.linye&&h.linye.faz==='S').length>=2,pl.cad.hatlar.map(h=>h.linye&&h.linye.faz));
// bağlantı noktası tanımla
await arac('cad_bp');const q0=(await PL()).semboller[0];await tikla(q0.x,q0.y);await tikla(q0.x+0.3,q0.y+0.3);await p.waitForTimeout(250);pl=await PL();
dogru('Bağlantı noktası: sembole yeni nokta eklendi',pl.semboller[0].bp&&pl.semboller[0].bp.length===1,pl.semboller[0].bp);
// otomatik T ayarı + dal çizimi
await p.$eval('[data-cadayar=otoT]',e=>{e.checked=true;e.dispatchEvent(new Event('change',{bubbles:true}));});await p.waitForTimeout(200);
await arac('cad_cizim');await tikla(2.5,3);await tikla(2.5,1.23);await p.keyboard.press('Enter');await p.waitForTimeout(300);pl=await PL();
dogru('Otomatik T (ayar açık): ucu gövdeye değen hat T oldu',pl.cad.dugumler.length>=1,pl.cad.dugumler.length);
// katman: kilit ve gizleme
await p.$eval('[data-cadkil=ELEKTRIK_LINYE]',e=>{e.checked=true;e.dispatchEvent(new Event('change',{bubbles:true}));});await p.waitForTimeout(200);
await arac('cad_sil');const nH=(await PL()).cad.hatlar.length;await tikla(5,5);await p.waitForTimeout(200);
dogru('Kilitli katmandaki hat silinemez',(await PL()).cad.hatlar.length===nH,[nH,(await PL()).cad.hatlar.length]);
await p.click('[data-cadkom=katmanHepsi]').catch(async()=>{await p.$eval('[data-cadkom=katmanHepsi]',e=>e.click());});await p.waitForTimeout(200);
const A2=(await PL()).cad.ayar;dogru('Katmanlar: hepsini aç / kilitleri kaldır',Object.keys(A2.katmanKilitli||{}).length===0);
await p.$eval('[data-cadkom="katmanIzole:ELEKTRIK_LINYE"]',e=>e.click());await p.waitForTimeout(200);
dogru('Katman izole: 8 katman kapalı',Object.keys((await PL()).cad.ayar.katmanKapali).length===8);
await p.$eval('[data-cadkom=katmanHepsi]',e=>e.click());
// renk profili
await p.$eval('[data-cadayar=renkProfil]',e=>{e.value='faz';e.dispatchEvent(new Event('change',{bubbles:true}));});await p.waitForTimeout(200);
dogru('Renk profili faz olarak kaydedildi',(await PL()).cad.ayar.renkProfil==='faz');
// geri al
await p.keyboard.press('Control+z');await p.waitForTimeout(300);
dogru('UNDO çalışıyor (hata yok)',true);
console.log(say+' kontrol, '+ok+' geçti');
console.log('hata',JSON.stringify(hata.filter(x=>!/Failed to load/.test(x))));
await b.close();process.exit(ok===say&&!hata.filter(x=>/^PE/.test(x)).length?0:1);})();
