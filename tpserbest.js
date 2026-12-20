process.chdir(__dirname);   // v184: tesisat planı serbest çizim (tarayıcı): çizim araçları, seçim, düzenleme, blok, katman, DXF'e yazma ve geri okuma
const {chromium}=require('playwright');const fs=require('fs');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:2600}});const hata=[];p.on('pageerror',e=>hata.push('PE '+e.message));
await p.route('**/cdn.jsdelivr.net/**',r=>r.abort());await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.addInitScript(()=>{window.__dl=[];window.claude={use:async n=>n==='downloads'?{save:async o=>{window.__dl.push({ad:o.filename,v:Array.from(o.data)});}}:null};});
await p.goto('file://'+__dirname+'/tuelsan_proje.html');await p.waitForTimeout(1200);
let ok=0,say=0;const dogru=(ad,k,ek)=>{say++;if(k)ok++;else{hata.push('HATA '+ad+(ek!==undefined?' '+JSON.stringify(ek):''));console.log('  HATA',ad,ek===undefined?'':JSON.stringify(ek));}};
const ob=await p.$('text=/Örnek/i');if(ob){await ob.click();await p.waitForTimeout(1000);}
await p.$eval('#tabs [data-tab=tplan]',e=>e.click());await p.waitForTimeout(600);
await p.click('[data-act=tpPlanBos]');await p.waitForTimeout(600);
const W=async(x,y)=>{const e=await p.evaluate(([x,y])=>window.__tpEkr(x,y),[x,y]);const c=await (await p.$('#tpTuval')).boundingBox();return [c.x+e[0],c.y+e[1]];};
const tikla=async(x,y,o)=>{let [sx,sy]=await W(x,y);await p.mouse.move(sx,sy);await p.waitForTimeout(90);[sx,sy]=await W(x,y);await p.mouse.move(sx,sy);await p.mouse.click(sx,sy,o||{});await p.waitForTimeout(60);};
const arac=async a=>{await p.$eval('[data-a='+a+']',e=>e.click());await p.waitForTimeout(100);};
const PL=()=>p.evaluate(()=>window.__cadPlan());const N=async()=>((await PL()).cad.serbest||{n:[]}).n;
const yak=(a,b,t)=>Math.abs(a-b)<=(t||0.02);
// ---- menü
dogru('Menü: serbest çizim araçları ve DXF\'ten al',!!(await p.$('[data-a=cad_sb_cizgi]'))&&!!(await p.$('[data-a=cad_sb_daire]'))&&!!(await p.$('[data-a=cad_sb_tarama]'))&&!!(await p.$('[data-a=cad_sb_ekle]'))&&!!(await p.$('#sbDxfDosya')));
dogru('Eski planda serbest veri yok',!((await PL()).cad&&(await PL()).cad.serbest&&(await PL()).cad.serbest.n.length));
// ---- ÇİZGİ
await arac('cad_sb_cizgi');await tikla(1,1);await tikla(4,1);await p.keyboard.press('Escape');await p.waitForTimeout(150);let n=await N();
dogru('ÇİZGİ: eklendi (1,1)→(4,1)',n.length===1&&n[0].t==='cizgi'&&yak(n[0].p1[0],1)&&yak(n[0].p2[0],4)&&yak(n[0].p2[1],1)&&n[0].katman==='SERBEST',n);
// ---- DAİRE (merkez + çevre)
await arac('cad_sb_daire');await tikla(6,4);await tikla(7,4);n=await N();const dr=n.find(x=>x.t==='daire');
dogru('DAİRE: merkez (6,4) r=1',dr&&yak(dr.x,6)&&yak(dr.y,4)&&yak(dr.r,1),dr);
// ---- YAY
await arac('cad_sb_yay');await tikla(1,6);await tikla(2,7);await tikla(3,6);n=await N();const ya=n.find(x=>x.t==='yay');
dogru('YAY: üç noktadan yay (r≈1,0–1,5)',ya&&ya.r>0.9&&ya.r<1.6&&ya.a1>=0&&ya.a2>=0,ya);
// ---- DİKDÖRTGEN
await arac('cad_sb_dik');await tikla(8,1);await tikla(9.5,2.5);n=await N();const dk=n.find(x=>x.t==='pl'&&x.kapali);
dogru('DİKDÖRTGEN: kapalı 4 köşe',dk&&dk.p.length===4,dk);
// ---- ÇOKLU ÇİZGİ + Enter
await arac('cad_sb_pl');await tikla(1,3);await tikla(2,3.5);await tikla(3,3);await p.keyboard.press('Enter');await p.waitForTimeout(150);n=await N();const pc=n.find(x=>x.t==='pl'&&!x.kapali);
dogru('ÇOKLU ÇİZGİ: 3 köşe, Enter ile bitti',pc&&pc.p.length===3,pc);
// ---- YAZI (panelden metin)
await arac('cad_sb_yazi');await p.waitForSelector('[data-sb="yazi.s"]',{timeout:3000});await p.fill('[data-sb="yazi.s"]','SALON');await p.dispatchEvent('[data-sb="yazi.s"]','change');await p.waitForTimeout(150);
await tikla(4,5.5);n=await N();const yz=n.find(x=>x.t==='yazi');
dogru('YAZI: SALON (4,5,5)',yz&&yz.s==='SALON'&&yak(yz.x,4)&&yak(yz.y,5.5)&&yz.h===0.2,yz);
// ---- ÖLÇÜ (uç yakalama + üçüncü tık)
await arac('cad_sb_olcu');await tikla(1,1);await tikla(4,1);await tikla(2.5,0.3);n=await N();const ol=n.find(x=>x.t==='olcu');
dogru('ÖLÇÜ: çizgi uçlarına yakalandı (OSNAP), 3,00 m, çizgi aşağıda',ol&&yak(ol.p1[0],1)&&yak(ol.p2[0],4)&&ol.ofs<-0.3,ol);
// ---- TARAMA (kapalı nesnenin içine tık)
await arac('cad_sb_tarama');await tikla(8.75,1.75);n=await N();const ta=n.find(x=>x.t==='tarama');
dogru('TARAMA: dikdörtgenin içine tıklayınca sınırı kendinden alındı',ta&&ta.p.length===4&&ta.sinir===false&&ta.aralik===0.1,ta);
dogru('Hesaba girmedi: hat, bağlantı yok',(await PL()).cad.hatlar.length===0&&(await PL()).cad.baglar.length===0);
const toplam1=(await N()).length;
// ---- SEÇ + TAŞI
await arac('cad_sb_sec');await tikla(7,4);await p.waitForTimeout(150);
dogru('SEÇ: daire seçildi, panel gösterdi',(await p.innerText('#tpSecim')).includes('1 nesne seçili'));
await arac('cad_sb_tasi');await tikla(7,4);await tikla(7,5);n=await N();const dr2=n.find(x=>x.t==='daire');
dogru('TAŞI: daire (6,5) merkezine kaydı',dr2&&yak(dr2.x,6)&&yak(dr2.y,5),dr2);
// ---- KOPYALA
await arac('cad_sb_kopya');await tikla(6,5);await tikla(6,6.2);await p.keyboard.press('Escape');await p.waitForTimeout(150);n=await N();
dogru('KOPYALA: ikinci daire, ilki yerinde',n.filter(x=>x.t==='daire').length===2&&n.some(x=>x.t==='daire'&&yak(x.y,5))&&n.some(x=>x.t==='daire'&&yak(x.y,6.2)),n.filter(x=>x.t==='daire'));
// ---- PENCERE SEÇİMİ (soldan sağa: tamamen içindekiler)
await arac('cad_sb_sec');await p.keyboard.press('Escape');await p.keyboard.press('Escape');await arac('cad_sb_sec');await tikla(0.3,0.2);await tikla(5,3.7);
const s1=await p.innerText('#tpSecim');dogru('PENCERE (soldan sağa): çizgi, çoklu çizgi, ölçü seçildi',/\d+ nesne seçili/.test(s1)&&s1.includes('çizgi'),s1.slice(0,160));
// ---- DÖNDÜR (dikdörtgen)
await p.keyboard.press('Escape');await p.keyboard.press('Escape');await arac('cad_sb_sec');await tikla(8.75,1);await arac('cad_sb_dondur');await tikla(8,1);await tikla(8,3);n=await N();const dk2=n.find(x=>x.t==='pl'&&x.kapali);
const xs=dk2.p.map(q=>q[0]),ys=dk2.p.map(q=>q[1]);
dogru('DÖNDÜR: dikdörtgen (8,1) çevresinde 90° (x 6,5–8, y 1–2,5)',yak(Math.min(...xs),6.5)&&yak(Math.max(...xs),8)&&yak(Math.min(...ys),1)&&yak(Math.max(...ys),2.5),dk2.p);
// ---- YANSIT (çizgi, kopya)
await arac('cad_sb_sec');await p.keyboard.press('Escape');await tikla(2.5,1);await p.waitForTimeout(100);const nOnce=(await N()).length;
await arac('cad_sb_yansit');await tikla(9.8,3);await tikla(9.8,5);n=await N();
dogru('YANSIT: x=9,8 eksenine kopya (15,6–18,6)',n.length===nOnce+1&&n.some(x=>x.t==='cizgi'&&yak(Math.min(x.p1[0],x.p2[0]),15.6)&&yak(Math.max(x.p1[0],x.p2[0]),18.6)),n.filter(x=>x.t==='cizgi').map(x=>[x.p1,x.p2]));
// ---- BLOK YAP (daire) ve BLOK EKLE
await arac('cad_sb_sec');await p.keyboard.press('Escape');await p.keyboard.press('Escape');await arac('cad_sb_sec');await tikla(7,6.2);
await arac('cad_sb_blok');await p.waitForSelector('[data-sb="blok.ad"]',{timeout:3000});await p.fill('[data-sb="blok.ad"]','Kolon 1');await p.dispatchEvent('[data-sb="blok.ad"]','change');await tikla(6,6.2);
let pl=await PL();dogru('BLOK YAP: KOLON_1 tanımlandı, seçim blok yerleşimi oldu',pl.cad.serbest.bloklar.KOLON_1&&pl.cad.serbest.n.some(x=>x.t==='ekle'&&x.blok==='KOLON_1'),Object.keys(pl.cad.serbest.bloklar));
await arac('cad_sb_ekle');await p.waitForSelector('[data-sb="ekle.ad"]',{timeout:3000});await p.selectOption('[data-sb="ekle.ad"]','KOLON_1');await tikla(3,6.8);n=await N();
dogru('BLOK EKLE: ikinci yerleşim (3,6,8)',n.filter(x=>x.t==='ekle').length===2&&n.some(x=>x.t==='ekle'&&yak(x.x,3)&&yak(x.y,6.8)),n.filter(x=>x.t==='ekle'));
// ---- DİZİ
await arac('cad_sb_sec');await p.keyboard.press('Escape');await p.keyboard.press('Escape');await arac('cad_sb_sec');await tikla(3.5,6.8);await arac('cad_sb_dizi');await p.waitForSelector('[data-sb="dizi.sat"]',{timeout:3000});
await p.fill('[data-sb="dizi.sat"]','2');await p.dispatchEvent('[data-sb="dizi.sat"]','change');await p.fill('[data-sb="dizi.sut"]','2');await p.dispatchEvent('[data-sb="dizi.sut"]','change');
await p.fill('[data-sb="dizi.dx"]','1');await p.dispatchEvent('[data-sb="dizi.dx"]','change');await p.fill('[data-sb="dizi.dy"]','-0,8');await p.dispatchEvent('[data-sb="dizi.dy"]','change');await p.click('[data-cadkom="sb:diziUygula"]');await p.waitForTimeout(200);n=await N();
dogru('DİZİ 2x2: 3 yeni blok yerleşimi',n.filter(x=>x.t==='ekle').length===5,n.filter(x=>x.t==='ekle').length);
// ---- SİL + UNDO
await p.waitForTimeout(1700);const once=(await N()).length;await p.keyboard.press('Delete');await p.waitForTimeout(200);n=await N();
dogru('SİL (Delete): seçili nesne silindi',n.length===once-1,[once,n.length]);
await p.click('[data-cadkom=undo]');await p.waitForTimeout(250);dogru('UNDO: silinen geri geldi',(await N()).length===once,(await N()).length);
// ---- KATMAN
await arac('cad_sb_cizgi');await p.waitForSelector('[data-sb="katman"]',{timeout:3000});await p.fill('[data-sb="katman"]','duvar');await p.dispatchEvent('[data-sb="katman"]','change');await p.waitForTimeout(100);
await tikla(1,7.3);await tikla(4,7.3);await p.keyboard.press('Escape');n=await N();const dv=n.find(x=>x.katman==='DUVAR');
dogru('KATMAN: yeni ad büyük harfe çevrildi, çizgi DUVAR katmanında',dv&&dv.t==='cizgi',dv);
await p.keyboard.press('Escape');await arac('sec');await p.waitForTimeout(150);
dogru('Katman listesinde DUVAR var (gizle / kilitle)',!!(await p.$('[data-cadkat=DUVAR]')));
const ele=()=>p.evaluate(()=>{const pl=window.__cadPlan();const E=window.TuelsanKat.planE(pl,null,{sz:0.35,mimari:false});return {duvar:E.filter(e=>e.dk==='DUVAR').length,serbest:E.filter(e=>e.dk==='SERBEST').length,yazi:E.filter(e=>e.t==='T'&&e.s==='SALON').length};});
let e1=await ele();dogru('Çıktı elemanları: DUVAR 1 çizgi, SERBEST nesneleri var, yazı var',e1.duvar===1&&e1.serbest>10&&e1.yazi===1,e1);
await p.$eval('[data-cadkat=DUVAR]',e=>{e.checked=false;e.dispatchEvent(new Event('change',{bubbles:true}));});await p.waitForTimeout(200);e1=await ele();
dogru('Katman kapatılınca DUVAR çıktıya girmez, SERBEST girer',e1.duvar===0&&e1.serbest>10,e1);
await p.$eval('[data-cadkat=DUVAR]',e=>{e.checked=true;e.dispatchEvent(new Event('change',{bubbles:true}));});await p.waitForTimeout(200);
// ---- Elektrik tarafı bozulmadı: linye çiz hâlâ çalışıyor
await arac('cad_cizim');await tikla(1,0.4);await tikla(9,0.4);await p.keyboard.press('Enter');await p.waitForTimeout(250);pl=await PL();
dogru('Elektrik hattı çizimi etkilenmedi',pl.cad.hatlar.length===1&&pl.cad.hatlar[0].pts.length===2);
// ---- DXF DIŞA AKTARMA: ankraj + varlıklar
await p.keyboard.press('Escape');await p.$eval('[data-act=tpDxf]',e=>e.click());await p.waitForTimeout(1200);
const dl=await p.evaluate(()=>window.__dl.slice(-1)[0]);if(!dl)console.log('TOAST:',await p.evaluate(()=>(document.querySelector('.toast,#toast')||{}).innerText),'| hata:',hata.slice(-3));dogru('DXF indirildi (zip)',!!dl&&/\.zip$/.test(dl.ad),dl&&dl.ad);
const zb=Buffer.from(dl.v);const adU=zb.readUInt16LE(26),exU=zb.readUInt16LE(28),boy=zb.readUInt32LE(18);const dxfB=zb.subarray(30+adU+exU,30+adU+exU+boy);const dxfT=dxfB.toString('latin1');
dogru('DXF: ankraj katmanı ve iki ankraj yazısı',/BEY_ANKRAJ/.test(dxfT)&&(dxfT.match(/BEY\|[^\r\n|]*\|0\|0/g)||[]).length===1&&/BEY\|[^\r\n|]*\|\d+(\.\d+)?\|0/.test(dxfT),(dxfT.match(/BEY\|[^\r\n]*/g)||[]));
dogru('DXF: CIRCLE, ARC, TEXT, DUVAR katmanı',/\r\nCIRCLE\r\n/.test(dxfT)&&/\r\nARC\r\n/.test(dxfT)&&/\r\nTEXT\r\n/.test(dxfT)&&/LAYER\r\n2\r\nDUVAR\r\n/.test(dxfT)&&dxfT.includes('SALON'));
fs.writeFileSync('/tmp/tpserbest_cikti.dxf',dxfB);
// ---- AutoCAD'de "değiştirilmiş" gibi: aynı DXF geri okunur, SERBEST ve DUVAR katmanları yerine konur; plan koordinatı ankrajdan geri bulunur
const onceSerbest=await N();const yzOnce=onceSerbest.find(x=>x.t==='yazi');
await p.setInputFiles('#sbDxfDosya','/tmp/tpserbest_cikti.dxf');await p.waitForSelector('[data-sbimp="yerine"]',{timeout:5000});await p.waitForTimeout(200);
const imp=await p.innerText('#tpSecim');dogru('İçe aktarma paneli: ankraj bulundu',/Ankraj bulundu/.test(imp),imp.slice(0,200));
const secimler=await p.$$eval('[data-sbimp^="k:"]',els=>els.map(e=>[e.dataset.sbimp.slice(2),e.value]));
dogru('Varsayılan: SERBEST ve DUVAR serbest, sistem katmanları alınmaz',secimler.some(x=>x[0]==='SERBEST'&&x[1]==='serbest')&&secimler.some(x=>x[0]==='DUVAR'&&x[1]==='serbest')&&secimler.filter(x=>/^(ELEKTRIK_|TP_|SEMA_|BEY_)/.test(x[0])).every(x=>x[1]==='atla'),secimler);
await p.click('[data-cadkom="sb:impUygula"]');await p.waitForTimeout(400);const sonra=await N();
const yz2=sonra.find(x=>x.t==='yazi'&&x.s==='SALON');
dogru('Geri okuma: SALON yazısı aynı plan koordinatında (4;5,5)',yz2&&yak(yz2.x,4,0.02)&&yak(yz2.y,5.5,0.02)&&yak(yz2.h,0.2,0.005),yz2);
dogru('Geri okuma: DUVAR çizgisi (1,7,3)→(4,7,3)',sonra.some(x=>x.katman==='DUVAR'&&x.t==='cizgi'&&yak(x.p1[0],1,0.02)&&yak(x.p2[0],4,0.02)&&yak(x.p1[1],7.3,0.02)));
dogru('Geri okuma: daireler yerinde (6,5) ve (6;6,2) merkezli',sonra.some(x=>x.t==='daire'&&yak(x.x,6,0.02)&&yak(x.y,5,0.02)&&yak(x.r,1,0.02)));
dogru('Geri okuma: yay (a1,a2,r korundu)',sonra.some(x=>x.t==='yay'&&yak(x.r,onceSerbest.find(q=>q.t==='yay').r,0.02)));
dogru('Geri okuma sonrası katman çoğalmadı: aynı katman adları',new Set(sonra.map(x=>x.katman)).size===new Set(onceSerbest.map(x=>x.katman)).size,[...new Set(sonra.map(x=>x.katman))]);
dogru('Elektrik hattı (ELEKTRIK_LINYE) dokunulmadı: 1 hat, linyesiz atlandı',(await PL()).cad.hatlar.length===1);
// ---- ELEKTRİK_LINYE'yi "hat" olarak alma: aynı geometri mevcut hatla çakıştığı için atlanır
await p.setInputFiles('#sbDxfDosya','/tmp/tpserbest_cikti.dxf');await p.waitForSelector('[data-sbimp="yerine"]',{timeout:5000});
await p.selectOption('[data-sbimp="k:ELEKTRIK_LINYE"]','hat');await p.$eval('[data-sbimp="k:SERBEST"]',e=>{e.value='atla';e.dispatchEvent(new Event('change',{bubbles:true}));});
await p.$$eval('[data-sbimp^="k:"]',els=>els.forEach(e=>{if(e.dataset.sbimp!=='k:ELEKTRIK_LINYE'){e.value='atla';e.dispatchEvent(new Event('change',{bubbles:true}));}}));
await p.click('[data-cadkom="sb:impUygula"]');await p.waitForTimeout(400);pl=await PL();
dogru('Hat olarak alma: aynı hat ikinci kez eklenmedi',pl.cad.hatlar.length===1,pl.cad.hatlar.length);
dogru('Sayfa hatası yok',hata.filter(x=>x.startsWith('PE ')).length===0,hata.filter(x=>x.startsWith('PE ')));
console.log(ok+'/'+say+' denetim');console.log('hata',JSON.stringify(hata));
await b.close();process.exit(say-ok||hata.some(x=>x.startsWith('PE'))?1:0);})();
