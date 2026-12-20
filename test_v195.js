// v195: mevzuat kontrol raporu yol haritası (16 madde) + kofre + AG bağlantı hattı şartname denetimleri
process.chdir(__dirname);
const C=require('./calc.js'),S=require('./sema.js'),fs=require('fs');let ok=0,say=0;const t=(a,k,e)=>{say++;if(k)ok++;else console.log('HATA',a,e===undefined?'':JSON.stringify(e).slice(0,300));};
const K=(R,re)=>R.kontrol.filter(k=>re.test(k.ad));
const L=(a,adet,guc,sig,faz)=>({aciklama:a,adet:String(adet),guc:String(guc),sigorta:sig?String(sig):'',faz:faz||''});
// 1) toplam ΔU ≤ %1,5 (EİTY md. 57 a.3) örnek projelerde, aşım KRİTİK
for(const f of ['01_ornek','02_buyuk_apartman','03_villa','04_guc_artisi']){const R=C.hesapla(JSON.parse(fs.readFileSync('altin/projeler/'+f+'.json')));
  const mx=Math.max(...R.icmal.map(o=>o.kumulatif||0));t(f+': toplam ΔU ≤ %1,5 (motor %3)',R.icmal.every(o=>o.kumulatif==null||o.kumulatif<=(o.duSinir||1.5)+1e-9),mx);}
{const P={aboneler:[{ad:'D',cins:'KONUT',sayacTipi:'Monofaze',kesit:'6',kolonMesafe:'40',hatlar:[L('Priz',6,1800,16),L('Aydınlatma',8,800,10),L('Aydınlatma',6,600,10)]}]};const k=K(C.hesapla(P),/^Kümülatif/)[0];t('ΔU aşımı KRİTİK',k&&k.seviye==='KRİTİK',k);}
// 2) seçicilik: eşit kademe KRİTİK, oto sayaç sigortası iki kademe büyük
{const P={aboneler:[{ad:'D',cins:'TİCARETHANE',hatlar:[L('Priz',4,1200,16)]}]};const q=C.hesapla(P).secicilik.satirlar[0];t('oto sayaç önü linyeden iki kademe büyük (16 → 25)',q.sayac===25&&q.pano===20&&q.seviye==='UYGUN',q);
 const P2={aboneler:[{ad:'D',cins:'TİCARETHANE',sigorta:'16',hatlar:[L('Priz',4,1200,16)]}]};t('elle eşit kademe KRİTİK',C.hesapla(P2).secicilik.satirlar[0].seviye==='KRİTİK');}
// 3) monofaze ≤ 5 kW talep (EİTY md. 22)
{const R=C.hesapla({aboneler:[{ad:'D',cins:'KONUT',hatlar:[L('Priz',6,1800,16),L('Fırın',1,2000,16),L('Çamaşır',1,2500,16),L('Bulaşık',1,2500,16),L('Aydınlatma',8,800,10),L('Aydınlatma',6,600,10),L('Priz',6,1800,16)]}]});
 t('talep > 5 kW oto trifaze',R.icmal[0].faz==='Trifaze'&&R.icmal[0].talep>5000,[R.icmal[0].faz,R.icmal[0].talep]);
 const R2=C.hesapla({aboneler:[{ad:'D',cins:'KONUT',sayacTipi:'Monofaze',hatlar:[L('Priz',6,1800,16),L('Fırın',1,2000,16),L('Çamaşır',1,2500,16),L('Bulaşık',1,2500,16),L('Aydınlatma',8,800,10),L('Aydınlatma',6,600,10),L('Priz',6,1800,16)]}]});
 t('elle monofaze > 5 kW KRİTİK',K(R2,/^Monofaze bağlantı/)[0].seviye==='KRİTİK');}
// 4-5) kısa devre ve topraklama girdisi yoksa KRİTİK; trafo girilince pafta kısa devre hesabı
{const P=JSON.parse(fs.readFileSync('altin/projeler/01_ornek.json'));const R=C.hesapla(P);
 t('Ik3 yoksa KRİTİK',K(R,/Kesme kapasitesi/)[0].seviye==='KRİTİK');t('Re yoksa KRİTİK',K(R,/topraklama direnci/)[0].seviye==='KRİTİK');
 P.ayar.trafoKVA='400';const R2=C.hesapla(P),tx=S.paftaCiz(P,R2,{}).sayfalar.reduce((a,b)=>a.concat(b),[]).filter(e=>e.t==='T').map(e=>e.s);
 t('pafta: kısa devre hesabı',tx.includes('KISA DEVRE HESABI')&&tx.some(s=>/^Ana pano girişi Ik3 = /.test(s)),tx.filter(s=>/Ik3/.test(s)));
 t('pafta: kaçak akım cetveli (yangın + hayat)',tx.includes('KAÇAK AKIM KORUMA CETVELİ')&&tx.includes('Yangın koruma')&&tx.includes('Hayat koruma'));}
// 6-7) sorti, aydınlatma linyesi, 12 W/m²
{const R=C.hesapla({aboneler:[{ad:'D',cins:'KONUT',alan:'120',hatlar:[L('Priz',8,2400,16),L('Aydınlatma',10,1000,10),L('Fırın',1,2000,16),L('Çamaşır',1,2500,16),L('Bulaşık',1,2500,16)]}]});
 t('sorti > 7 priz / > 9 aydınlatma KRİTİK',K(R,/sorti sayısı/)[0].seviye==='KRİTİK'&&/8 sorti/.test(K(R,/sorti sayısı/)[0].aciklama),K(R,/sorti/)[0]);
 t('tek aydınlatma linyesi KRİTİK',K(R,/aydınlatma linyesi sayısı/)[0].seviye==='KRİTİK');
 t('1000 W < 12 W/m² × 120 m² KRİTİK',K(R,/12 W/)[0].seviye==='KRİTİK');}
// 9) kapak: aşama, kontrol eden
{const P=JSON.parse(fs.readFileSync('altin/projeler/01_ornek.json'));P.bilgi={asama:'Uygulama projesi',kontrolEden:'Ali Veli'};const tx=S.kapak(P,{muellifAd:'X'},C.hesapla(P)).filter(e=>e.t==='T').map(e=>e.s.replace(/ /g,''));
 t('kapak: AŞAMA ve KONTROL EDEN',tx.includes('AŞAMA')&&tx.includes('KONTROLEDEN')&&tx.includes('UYGULAMAPROJESİ')&&tx.includes('ALİVELİ'),tx.slice(-12));}
// 12) Iz düzeltme
{const R=C.hesapla({aboneler:[{ad:'D',cins:'TİCARETHANE',sayacTipi:'Trifaze',kesit:'10',hatlar:[L('Priz',4,9000,16,'RST')]}],ayar:{izSicaklik:'40',izGrup:'3'}});t('Iz = 50 × 0,87 × 0,70',Math.abs(R.icmal[0].Iz-30.45)<0.01,R.icmal[0].Iz);}
// 14) şantiye UL 25 V
{const P={tur:'Şantiye projesi',aboneler:[],agb:{kesit:'4x6'},snt:{linyeler:C.sntVarsayilan(),UL:'25'}};const R=C.hesapla(P);t('şantiye Rk = 25 / 0,03',Math.abs(R.snt.top.Rk-25/0.03)<1e-6,R.snt.top.Rk);}
// 15-16, 13) yangın 2028, mevzuat takibi, kabuller
{const P=JSON.parse(fs.readFileSync('altin/projeler/02_buyuk_apartman.json'));P.yildirim.H='33';const R=C.hesapla(P);
 t('şarj acil kesme butonu uyarısı',K(R,/acil elektrik kesme/).length===1);t('30,50 m üstü konut yangın algılama',K(R,/yangın algılama/).length===1);
 t('mevzuat denetim tarihi ve kabuller listesi',K(R,/karşılaştırıldığı mevzuat/).length===1&&K(R,/bağlanmamış kabuller/).length===1);}
// kofre
{const P=JSON.parse(fs.readFileSync('altin/projeler/01_ornek.json'));P.ayar.kofre='Var';const R=C.hesapla(P);const k=K(R,/^Kofre/)[0];
 t('kofre NH sigortası ana sigortadan seçici',R.ana.kofre&&R.ana.kofre.sigorta>R.ana.sigorta&&k.seviye==='UYGUN',[R.ana.kofre,R.ana.sigorta]);
 const tx=S.semaCiz(P,R).filter(e=>e.t==='T').map(e=>e.s);t('kolon şemasında KOFRE',tx.includes('KOFRE')&&tx.some(s=>/A NH$/.test(s)));
 const P3=JSON.parse(fs.readFileSync('altin/projeler/03_villa.json'));P3.ayar=P3.ayar||{};P3.ayar.kofre='Var';t('tek sayaçta kofre KRİTİK (md. 18)',K(C.hesapla(P3),/^Kofre/)[0].seviye==='KRİTİK');}
// AG bağlantı hattı
{const R=C.hesapla({tur:'AG bağlantı hattı',agb:{parselDisi:'20',kesit:'4x16',yolGecis:'Var'},aboneler:[]});t('AGB: güç yoksa uyarı, şartname maddeleri',R.agb.gucYok&&R.agb.uyari.some(u=>/Talep gücü girilmedi/.test(u))&&R.agb.sartname.some(s=>/en az 1 m/.test(s))&&R.agb.sartname.some(s=>/80 cm/.test(s)));
 const tx=S.agbCiz({tur:'AG bağlantı hattı',agb:{parselDisi:'20',kesit:'4x16'},aboneler:[]},R,{}).filter(e=>e.t==='T').map(e=>e.s);t('AGB: güç yokken UYGUNDUR yazılmaz',!tx.some(s=>/^0,000/.test(s)));
 const R2=C.hesapla({tur:'AG bağlantı hattı',agb:{parselDisi:'20',kesit:'4x16',tip:'HAVAİ',yukseklik:'4',talep:'10000'},aboneler:[]});t('AGB havai: 4 m yükseklik uyarısı',R2.agb.uyari.some(u=>/5,5 m/.test(u)));}
console.log(ok+' geçti, '+(say-ok)+' hata');
