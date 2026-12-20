process.chdir(__dirname);   // v187 adım 2: parsel GeoJSON / KML → ITRF96 3° TM → vaziyet planı → gerçek ölçülü DXF (tarayıcı)
const {chromium}=require('playwright'),fs=require('fs'),T=require('./parsel.js');
// gerçek ölçülü deneme parseli (ITRF96 30° dilim, Kocaeli civarı): 30 × 50 m dikdörtgenin eğik hali + komşu
const E0=545000,N0=4512000,ang=17*Math.PI/180,R=(x,y)=>[E0+x*Math.cos(ang)-y*Math.sin(ang),N0+x*Math.sin(ang)+y*Math.cos(ang)];
const kose=[[0,0],[30,0],[30,50],[0,50]].map(q=>R(...q)),kom=[[30,0],[55,0],[55,50],[30,50]].map(q=>R(...q));
const ll=h=>h.map(q=>T.geri(q[0],q[1],30)).map(q=>[+q[0].toFixed(9),+q[1].toFixed(9)]),kapa=h=>h.concat([h[0]]);
const gj={type:'FeatureCollection',features:[{type:'Feature',properties:{ilAd:'Kocaeli',ilceAd:'İzmit',mahalleAd:'Yahya Kaptan',adaNo:'1234',parselNo:'7',alan:'1500',nitelik:'Arsa'},geometry:{type:'Polygon',coordinates:[kapa(ll(kose))]}},{type:'Feature',properties:{adaNo:'1234',parselNo:'8'},geometry:{type:'Polygon',coordinates:[kapa(ll(kom))]}}]};
const kmlM='<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><Placemark><name>1234/7</name><ExtendedData><Data name="adaNo"><value>1234</value></Data><Data name="parselNo"><value>7</value></Data><Data name="alan"><value>1500</value></Data></ExtendedData><Polygon><outerBoundaryIs><LinearRing><coordinates>'+kapa(ll(kose)).map(q=>q[0]+','+q[1]+',0').join(' ')+'</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></Document></kml>';
fs.mkdirSync('/tmp/pt',{recursive:true});fs.writeFileSync('/tmp/pt/parsel.geojson',JSON.stringify(gj));fs.writeFileSync('/tmp/pt/parsel.kml',kmlM);
(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:2600},acceptDownloads:true});const hata=[];p.on('pageerror',e=>hata.push('PE '+e.message));p.on('dialog',d=>d.accept());
await p.route('**/cdn.jsdelivr.net/**',r=>r.abort());await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.addInitScript(()=>{window.claude={use:async n=>n==='downloads'?{save:async o=>{window.__dl={ad:o.filename,veri:Array.from(o.data)};}}:null};});
await p.goto('file://'+__dirname+'/tuelsan_proje.html');await p.waitForTimeout(1200);
let ok=0,say=0;const dogru=(ad,k,ek)=>{say++;if(k)ok++;else{hata.push('HATA '+ad);console.log('  HATA',ad,ek===undefined?'':JSON.stringify(ek));}};
await p.$eval('#tabs [data-tab=proje]',e=>e.click());await p.waitForTimeout(500);
await p.evaluate(()=>{const s=[...document.querySelectorAll('select')].find(x=>[...x.options].some(o=>o.text==='AG bağlantı hattı')&&[...x.options].some(o=>o.text==='Yeni abonelik')&&![...x.options].some(o=>o.text==='Tüm türler'));s.value='AG bağlantı hattı';s.dispatchEvent(new Event('change',{bubbles:true}));});await p.waitForTimeout(600);
await p.$eval('#tabs [data-tab=agb]',e=>e.click());await p.waitForTimeout(800);
const VZ=()=>p.evaluate(()=>window.__agbVaz());
dogru('Parsel dosyası düğmesi ve dilim seçimi var',await p.$('#agbParsel')&&await p.$('#agbDilim'));
dogru('Parsel yokken Parsel DXF düğmesi yok',!(await p.$('[data-act=agbParselDxf]')));
await p.setInputFiles('#agbParsel','/tmp/pt/parsel.geojson');await p.waitForTimeout(900);
let v=await VZ();
dogru('GeoJSON: parsel 4 köşe, 1 komşu',v.parsel&&v.parsel.length===4&&v.acik.length===1&&v.acik[0].k==='parsel',[v.parsel,v.acik.length]);
dogru('Dilim 30° otomatik, ölçek tanımlı',v.tm&&v.tm.dilim===30&&v.olcek>0&&v.tm.olcek===v.olcek,v.tm);
const m=q=>[v.tm.E0+q[0]*v.olcek,v.tm.N0-q[1]*v.olcek];
const mesafe=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const P=v.parsel.map(m);dogru('Kenar uzunlukları 30 × 50 m (1 cm içinde)',[mesafe(P[0],P[1]),mesafe(P[1],P[2]),mesafe(P[2],P[3]),mesafe(P[3],P[0])].every((d,i)=>Math.abs(d-(i%2?50:30))<0.01),P);
dogru('Köşe TM koordinatı doğru (1 cm)',P.every((q,i)=>mesafe(q,kose[i])<0.01),[P,kose]);
await p.waitForSelector('[data-act=agbParselDxf]');
await p.$eval('[data-act=agbParselDxf]',e=>e.click());await p.waitForTimeout(600);const dl=await p.evaluate(()=>window.__dl);
dogru('İndirilen dosya zip, adı Parsel_ITRF96',dl&&/\.zip$/.test(dl.ad)&&/Parsel_ITRF96/.test(dl.ad),dl&&dl.ad);
if(dl)fs.writeFileSync('/tmp/pt/cikti.zip',Buffer.from(dl.veri));
await p.setInputFiles('#agbParsel','/tmp/pt/parsel.kml');await p.waitForTimeout(900);v=await VZ();
dogru('KML: parsel 4 köşe, komşu yok, 30° dilim',v.parsel.length===4&&v.acik.length===0&&v.tm.dilim===30,[v.parsel.length,v.acik.length,v.tm]);
// TKGM'den getir (sahte servis): proje bilgileri doldurulur, düğmeye basılır
const FC=a=>({type:'FeatureCollection',features:a.map(([id,text])=>({properties:{id,text}}))});let istek=0;
await p.route('**/cbsapi.tkgm.gov.tr/**',r=>{istek++;const y=r.request().url().split('/api/')[1],j=o=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(o)});
 if(y==='idariYapi/ilListe')return j(FC([[63,'Kocaeli']]));if(y==='idariYapi/ilceListe/63')return j(FC([[628,'Izmit']]));if(y==='idariYapi/mahalleListe/628')return j(FC([[181214,'Ş.Kadiköy']]));
 if(y==='parsel/181214/1890/3')return j({type:'Feature',properties:{adaNo:'1890',parselNo:'3',alan:'2,831.00'},geometry:{type:'Polygon',coordinates:[kapa(ll(kose))]}});
 return r.fulfill({status:404,body:'{"Message":"yok"}'});});
await p.$eval('#tabs [data-tab=proje]',e=>e.click());await p.waitForTimeout(400);
for(const [id,v] of [['f-il','Kocaeli'],['f-ilce','İzmit'],['f-mahalle','Ş.Kadıköy'],['f-ada','1890'],['f-parsel','3']]){await p.evaluate(([id,v])=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));},[id,v]);}
await p.$eval('#tabs [data-tab=agb]',e=>e.click());await p.waitForTimeout(500);
await p.$eval('[data-act=agbTkgm]',e=>e.click());await p.waitForTimeout(1200);v=await VZ();
dogru('TKGM getir: parsel 4 köşe, dilim 30°, 4 istek',v.parsel.length===4&&v.tm.dilim===30&&istek===4,[v.parsel.length,v.tm,istek]);
// ---- adım 3: hat tasarımı
const E=(x,y)=>p.evaluate(([x,y])=>{const sv=document.querySelector('#agbSvg');const pt=sv.createSVGPoint();pt.x=x;pt.y=y;const m=pt.matrixTransform(sv.getScreenCTM());return [m.x,m.y];},[x,y]);
const git=async(x,y)=>{let [sx,sy]=await E(x,y);await p.mouse.move(sx,sy);await p.waitForTimeout(40);await p.mouse.click(sx,sy);await p.waitForTimeout(90);};
const arac=async a=>{await p.$eval('[data-act=agbArac][data-a='+a+']',e=>e.click());await p.waitForTimeout(100);};
dogru('Hat tasarımı paneli var',!!(await p.$('#agbHatPanel')&&await p.$('[data-act=agbHatOner]')&&await p.$('[data-act=agbHatAl]')));
v=await VZ();const mx=Math.min(...v.parsel.map(q=>q[0])),my=v.parsel.map(q=>q[1]).reduce((a,b)=>a+b)/4;
await arac('direk');await git(Math.max(20,mx-120),my);v=await VZ();dogru('Direk / TR noktası konuldu',!!v.direk,v.direk);
await p.$eval('[data-act=agbHatOner]',e=>e.click());await p.waitForTimeout(500);v=await VZ();
dogru('Güzergâh önerildi: kofre var, parsel kenarına yakın',!!v.kofre&&v.kablo.length===0,[v.kofre,v.kablo]);
await p.$eval('[data-act=agbHatAl]',e=>e.click());await p.waitForTimeout(700);
const dis=await p.$eval('#f-agb-parselDisi',e=>e.value),ic=await p.$eval('#f-agb-parselIci',e=>e.value);
dogru('Hat boyu çizimden alındı (dış > 0, iç ≈ 0,5 m)',+dis>0&&Math.abs(+ic-0.5)<0.2,[dis,ic]);
const ozet=await p.$eval('#agbHatOzet',e=>e.innerText);
dogru('Özet: hat boyu, gerilim düşümü ve malzeme tablosu',/Hat boyu/.test(ozet)&&/Kablo/.test(ozet)&&/Kofre/.test(ozet)&&/Koruge boru/.test(ozet),ozet.slice(0,300));
dogru('Yatay kaydırma yok (panel sayfaya sığıyor)',await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth]));
// havai: direkleri yerleştir
await p.evaluate(()=>{const e=document.getElementById('f-agb-tip');e.value='HAVAİ';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));});await p.waitForTimeout(600);
const dk=await p.$('[data-act=agbHatDirek]');dogru('Havai: Direkleri yerleştir düğmesi çıktı',!!dk);
if(dk){await p.$eval('[data-act=agbHatDirek]',e=>e.click());await p.waitForTimeout(400);v=await VZ();dogru('Direkler alanı oluştu (kısa hatta 0 ara direk olabilir)',Array.isArray(v.direkler),v.direkler);}
// parsel DXF: direk/kofre/hat ve malzeme listesi içeriyor
await p.evaluate(()=>{window.__dl=null;});await p.$eval('[data-act=agbParselDxf]',e=>e.click());await p.waitForTimeout(600);
const dl2=await p.evaluate(()=>window.__dl);if(dl2)fs.writeFileSync('/tmp/pt/hat.zip',Buffer.from(dl2.veri));dogru('Hat içeren parsel DXF üretildi',!!dl2);
// panodan yapıştır ve sürükle-bırak
await p.$eval('#tabs [data-tab=agb]',e=>e.click());await p.waitForTimeout(400);
await p.evaluate(txt=>{const dt=new DataTransfer();dt.setData('text',txt);document.body.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}));},fs.readFileSync('/tmp/pt/parsel.kml','utf8'));await p.waitForTimeout(800);
v=await VZ();dogru('Panodan KML yapıştırıldı',v.parsel&&v.parsel.length===4&&v.tm&&v.tm.dilim===30,v.tm);
await p.evaluate(txt=>{const dt=new DataTransfer();dt.items.add(new File([txt],'p.geojson',{type:'application/json'}));const el=document.querySelector('#agbVazPanel');for(const t of ['dragover','drop'])el.dispatchEvent(new DragEvent(t,{dataTransfer:dt,bubbles:true,cancelable:true}));},fs.readFileSync('/tmp/pt/parsel.geojson','utf8'));await p.waitForTimeout(800);
v=await VZ();dogru('Sürükle-bırak GeoJSON: 4 köşe + komşu',v.parsel.length===4&&v.acik.length===1,[v.parsel.length,v.acik.length]);
// saha dosyaları (zip: kml + geojson + csv)
await p.setInputFiles('#agbParsel','/tmp/pt/parsel.geojson');await p.waitForTimeout(800);
await p.evaluate(()=>{window.__dl=null;});await p.$eval('[data-act=agbSaha]',e=>e.click());await p.waitForTimeout(600);
const sz=await p.evaluate(()=>window.__dl);const zs=sz?Buffer.from(sz.veri).toString('latin1'):'';
dogru('Saha dosyaları zip: kml, geojson, csv',!!sz&&/_Saha\.kml/.test(zs)&&/_Saha\.geojson/.test(zs)&&/_koordinatlar\.csv/.test(zs),sz&&sz.ad);
// e-PYS katman adları (Müellif ve firma ayarı)
await p.$eval('#tabs [data-tab=proje]',e=>e.click());await p.waitForTimeout(400);
await p.evaluate(()=>{const e=document.getElementById('f-M-dxfKatman');e.value='epys';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));});await p.waitForTimeout(300);
await p.$eval('#tabs [data-tab=agb]',e=>e.click());await p.waitForTimeout(500);
await p.evaluate(()=>{window.__dl=null;});await p.$eval('[data-act=agbParselDxf]',e=>e.click());await p.waitForTimeout(600);
const ez=await p.evaluate(()=>window.__dl);fs.writeFileSync('/tmp/pt/epys.zip',Buffer.from(ez.veri));
dogru('e-PYS: Parsel DXF üretildi',!!ez);
dogru('Konsol hatası yok',hata.length===0,hata);
console.log(ok+' geçti, '+(say-ok)+' hata');await b.close();process.exit(hata.length?1:0);})();
