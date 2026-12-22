// v191: BEY proje kapağı — proje / müellif / hesap değerleri kapağa gelir
process.chdir(__dirname);
const C=require('./calc.js'),S=require('./sema.js');let ok=0,say=0;const t=(a,k,e)=>{say++;if(k)ok++;else console.log('HATA',a,e===undefined?'':JSON.stringify(e));};
const P={ad:'T',tur:'Güç artışı',bolge:'SEDAŞ',musteri:'Örnek Ticaret A.Ş.',il:'Kocaeli',ilce:'İzmit',mahalle:'Cumhuriyet',ada:'100',parsel:'1',
 bilgi:{sokak:'Örnek Sk.',kapiNo:'16',kullanim:'Ticarethane',yapiSinifi:'Betonarme',bbSayisi:'9',tarih:'09.12.2026'},sedas:{tesisatNo:'10000001'},
 aboneler:[{ad:'D-1',durum:'Mevcut',cins:'KONUT',hatlar:[{aciklama:'x',adet:'1',guc:'10240',faz:'R'}]},{ad:'GT',durum:'Güç artışı',cins:'TİCARETHANE',eskiGuc:'8000',hatlar:[{aciklama:'Priz',adet:'1',guc:'16500',faz:'R'}]}]};
const M={firmaKisa:'Mülksan',muellifAd:'Mülkiye KELEMCİOĞLU',unvan:'Elektrik Mühendisi',odaSicil:'23241',buroTescil:'261123241',dagitimKayit:'1000087226',diploma:'1726'};
const R=C.hesapla(P),E=S.kapak(P,M,R),T=E.filter(e=>e.t==='T'),tx=T.map(e=>e.s.replace(/ /g,'')),var_=s=>tx.includes(s.replace(/ /g,''));
t('firma (harf aralıklı)',var_('MÜLKSAN'));
t('güç artışı başlığı',var_('ELEKTRİK TESİSATI GÜÇ ARTIŞ PROJESİ'));
t('müellif numaraları',['23241','261123241','1000087226','1726'].every(var_));
t('vergi sütunu boşsa yok',!tx.some(s=>/VERGİ/.test(s)));
t('yapı sahibi + tesisat no',var_('SAHİBİ : ÖRNEK TİCARET A.Ş.')&&var_('(TESİSAT NO: 10000001)'));
t('arsa',['KOCAELİ','İZMİT','CUMHURİYET','100','1','16'].every(var_));
t('mevcut / ilave / toplam güç',var_(R.mevcut.guc.toLocaleString('de-DE')+' W')&&var_(Math.round(R.toplamKurulu).toLocaleString('de-DE')+' W')&&var_(Math.round(R.toplamTalep).toLocaleString('de-DE')+' W'));
t('eş zamanlılık = talep / kurulu',var_((R.toplamTalep/R.toplamKurulu).toFixed(2).replace('.',',')));
t('SEDAŞ onayı ve harf',var_('SEDAŞ ONAYI')&&var_('E'));
t('ölçek varsayılanları',var_('1/200')&&var_('1/50'));
const b=S.sinir(E);t('A4 içinde',b.x1>=19.9&&b.x2<=203.1&&b.y1>=6.9&&b.y2<=290.1,b);
t('yazılar kutuda (sayfa dışı yok)',T.every(e=>e.x>=20&&e.y>=7&&e.y<=290));
const E2=S.kapak(Object.assign({},P,{tur:'Yeni bağlantı'}),Object.assign({},M,{logo:'0'}),R);t('logo kapatılabilir',!E2.some(e=>e.t==='C'&&e.f));
// v192: pafta antedi = kapak (eski düzen seçilebilir)
{const Pp=Object.assign({},P),tx2=(M2)=>S.paftaCiz(Pp,R,M2).sayfalar[0].filter(e=>e.t==='T').map(e=>e.s.replace(/ /g,''));
const y1=tx2(M);t('pafta antedinde BEY kapağı',y1.includes('MÜLKSAN')&&y1.includes('SEDAŞONAYI')&&y1.includes('PROJEMÜELLİFİKAŞE–İMZA'));
const y2=tx2(Object.assign({},M,{kapakTip:'eski'}));t('eski düzen seçilince kapak yok',!y2.includes('PROJEMÜELLİFİKAŞE–İMZA'));}
// v198: e-imza notu kaşe–imza kutusunun yanında, yalnız SEDAŞ
{const not=['Evrakın e-imzalı suretine','https://online.sedas.com','adresinden ulaşılabilir.'],nv=q=>{const x=q.filter(e=>e.t==='T').map(e=>e.s);return not.every(n=>x.includes(n));};
t('e-imza notu ve kaşe kutusu birlikte',nv(E)&&var_('PROJE MÜELLİFİ KAŞE – İMZA'));
t('pafta antedinde e-imza notu',nv(S.paftaCiz(P,R,M).sayfalar[0]));
t('başka dağıtım şirketinde not yok',!nv(S.kapak(Object.assign({},P,{bolge:'UEDAŞ'}),M,R)));
t('Diğer bölgede not yok',!nv(S.kapak(Object.assign({},P,{bolge:'Diğer'}),M,R)));}
console.log(ok+' geçti, '+(say-ok)+' hata');
