// güç artışı paftası: artış yapılan abone (GT) akım kontrolünde her durumda; plan paftası adres bloğu; seçicilik tablosunda YKŞ 4 kutup
const C=require('./calc.js'),S=require('./sema.js');let ok=0,say=0;const t=(a,k,e)=>{say++;if(k)ok++;else console.log('HATA',a,e===undefined?'':JSON.stringify(e));};
const mk=(pafta)=>({ad:'T',tur:'Güç artışı',musteri:'Örnek Yapı Sahibi',mahalle:'Örnek',bilgi:{sokak:'Örnek',kapiNo:'2'},il:'Kocaeli',ilce:'Başiskele',ada:'200',parsel:'3',pafta,
 ana:{tip:'YKŞ'},aboneler:[
 {ad:'D-1',durum:'Mevcut',cins:'KONUT',hatlar:[{aciklama:'x',adet:'1',guc:'10240',faz:'R'}]},
 {ad:'D-2',durum:'Mevcut',cins:'KONUT',hatlar:[{aciklama:'x',adet:'1',guc:'10240',faz:'S'}]},
 {ad:'D-3',durum:'Mevcut',cins:'KONUT',hatlar:[{aciklama:'x',adet:'1',guc:'10440',faz:'T'}]},
 {ad:'GT',durum:'Güç artışı',cins:'M.OTO',hatlar:[{aciklama:'Priz',adet:'1',guc:'300',faz:'R'}]}]});
const tx=(P)=>{const R=C.hesapla(P);return S.paftaCiz(P,R,{}).sayfalar.flat().filter(e=>e.t==='T').map(e=>e.s);};
let y=tx(mk(undefined));
t('otomatik: GT akım kontrolü var',y.includes('AKIM KONTROLÜ (GT)'),y.filter(q=>/^AKIM KONTROL/.test(q)));
y=tx(mk({hesapAkim:['AT','D-3'],hesapGD:['D-3']}));
t('seçim yapılsa da GT akım kontrolü var',y.includes('AKIM KONTROLÜ (GT)')&&y.includes('AKIM KONTROLÜ (D-3)'),y.filter(q=>/^AKIM KONTROL/.test(q)));
t('seçim yapılsa da GT gerilim düşümü var',y.some(q=>/^GT \(GÜÇ ARTIŞI\) - KOLON/.test(q)),y.filter(q=>/KOLON \+/.test(q)));
t('seçilmeyen D-1 akım kutusu yok',!y.includes('AKIM KONTROLÜ (D-1)'));
t('seçicilik ana sütunu YKŞ için 4x',y.some(q=>/^4x\d+$/.test(q)),y.filter(q=>/^[34]x\d+$/.test(q)));
const P=mk(undefined),R=C.hesapla(P),pf=S.paftaCiz(P,R,{},{bloklar:[[{t:'T',k:'SEMA_YAZI',x:0,y:0,h:3,s:'plan',rot:0}]],baslik:'ELEKTRİK TESİSAT PLANI',no:'T'});
const b=pf.sayfalar[0].filter(e=>e.t==='T'&&e.k==='SEMA_BASLIK').map(e=>e.s);
t('plan paftası adres bloğu 5 satır',b.length===5&&b[0]==="Örnek Yapı Sahibi'ye ait Merdiven Oto. Güç Artış Projesi"&&b[1]==='Örnek Mahallesi'&&b[2]==='Örnek Sokak'&&b[3]==='NO:2  BAŞİSKELE/ KOCAELİ'&&b[4]==='200 ADA 3 PARSEL',b);
const P2=mk(undefined);P2.musteri='Ayşe Yılmaz';P2.tur='Yeni abonelik';P2.aboneler=[P2.aboneler[0]];P2.aboneler[0].durum='Yeni';
const b2=S.paftaCiz(P2,C.hesapla(P2),{},{bloklar:[[{t:'T',k:'SEMA_YAZI',x:0,y:0,h:3,s:'p',rot:0}]],baslik:'ELEKTRİK TESİSAT PLANI',no:'T'}).sayfalar[0].filter(e=>e.t==='T'&&e.k==='SEMA_BASLIK').map(e=>e.s);
t('ünlüyle biten ad: Yılmaz\'a, yeni abonelik konusu',b2[0]==="Ayşe Yılmaz'a ait Elektrik Tesisatı Projesi",b2[0]);
const G=S.paftaCiz(P,R,{},{bloklar:[[{t:'T',k:'SEMA_YAZI',x:0,y:0,h:3,s:'g',rot:0}]],baslik:'ÇATI GES ELEKTRİK PROJESİ',no:'G'}).sayfalar[0].filter(e=>e.t==='T'&&e.k==='SEMA_BASLIK').map(e=>e.s);
t('GES paftasına adres bloğu eklenmez',!G.some(q=>/ait .* Projesi/.test(q)),G);
console.log(ok+' geçti, '+(say-ok)+' hata');
// ana besleme notu: güç artışında var, yeni abonelikte yok; elle Göster/Gizle
{
  const NOT=/Enerji müsaadesinden sonra/;
  const g=mk(undefined), y1=g.aboneler.slice(), v=(P)=>tx(P).some(q=>NOT.test(q));
  t('güç artışı: not var',v(g));
  const yn=mk(undefined);yn.tur='Yeni abonelik';t('yeni abonelik: not yok (otomatik)',!v(yn));
  yn.ayar={duAnaNot:'Göster'};t('yeni abonelik + Göster: not var',v(yn));
  g.ayar={duAnaNot:'Gizle'};t('güç artışı + Gizle: not yok',!v(g));
  console.log(ok+' geçti, '+(say-ok)+' hata');
}
// elektrik paftasında adres bloğu kolon şemasının sol üstünde
{
  const P=mk(undefined),R=C.hesapla(P),pf=S.paftaCiz(P,R,{});
  const all=pf.sayfalar.flat().filter(e=>e.t==='T'),adr=all.filter(e=>/ait Merdiven|Mahallesi$|Sokak$|^NO:|PARSEL$/.test(e.s)&&e.k==='SEMA_BASLIK'),bas=all.filter(e=>e.s==='KOLON ŞEMASI')[0];
  const sol=Math.min(...all.filter(e=>e.k==='SEMA_YAZI'&&e.x<60).map(e=>e.x));
  t('elektrik paftası: adres 5 satır',adr.length===5,adr.map(e=>e.s));
  t('adres, "KOLON ŞEMASI" başlığının üstünde',bas&&adr.every(e=>e.y>bas.y),[adr.map(e=>e.y),bas&&bas.y]);
  t('adres, sayfanın en üstünde (diğer yazıların üstünde)',adr.every(e=>e.y>=Math.max(...all.filter(q=>!adr.includes(q)).map(q=>q.y))-60),adr.map(e=>e.y));
  console.log(ok+' geçti, '+(say-ok)+' hata');
}
// şerit düzeni: yükseklik sabit (300/600/900), genişlik içeriğe göre; her şey çerçevenin içinde, antet en sağda
{
  const mkS=(k)=>{const P=mk({kagit:k}),R=C.hesapla(P);return S.paftaCiz(P,R,{});};
  [300,600,900].forEach(h=>{
    const pf=mkS('S'+h);
    t('şerit '+h+': yükseklik '+h+', tek pafta',pf.H===h&&pf.sayfalar.length===1&&pf.W>h/2,[pf.W,pf.H,pf.sayfalar.length]);
    const E=pf.sayfalar[0],ic=E.filter(e=>e.t==='R'&&e.k==='SEMA_ANTET').slice(0,2);
    const xs=E.filter(e=>e.t==='L').flatMap(e=>[e.x1,e.x2]),ys=E.filter(e=>e.t==='L').flatMap(e=>[e.y1,e.y2]);
    t('şerit '+h+': çizimler çerçeve içinde',Math.min(...xs)>=0&&Math.max(...xs)<=pf.W&&Math.min(...ys)>=0&&Math.max(...ys)<=h,[Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)]);
  });
  const a=mkS('S300'),b=mkS('S900');t('daha yüksek şerit daha dar',b.W<a.W,[a.W,b.W]);
  console.log(ok+' geçti, '+(say-ok)+' hata');
}
// şerit: örnek projedeki sıra korunur: icmal → hesaplar → kolon şeması → pano → boru/kablo → sembol listesi → antet
{
  [300,600,900].forEach(h=>{
    const P=mk({kagit:'S'+h}),R=C.hesapla(P),E=S.paftaCiz(P,R,{}).sayfalar[0].filter(e=>e.t==='T');
    const x=(re)=>Math.min(...E.filter(e=>re.test(e.s)).map(e=>e.x));
    const xi=x(/^İCMAL TABLOSU/),xh=x(/^HESAPLAR/),xk=x(/^KOLON ŞEMASI$/),xp=x(/^SAYAÇ PANOSUNUN/),xb=x(/^K A B L O/),xs=x(/^SEMBOL LİSTESİ/);
    const ant=E.find(e=>/FİRMA|BEY MÜHENDİSLİK|^SEDAŞ ONAYI$/.test(e.s)),sem=E.find(e=>/^SEMBOL LİSTESİ/.test(e.s));
    // v195: aynı sütunda alt alta duran bloklarda sıra yukarıdan aşağıya (başlık x'i blok genişliğine göre ortalı olduğundan x tek başına yetmez)
    const y=(re)=>Math.max(...E.filter(e=>re.test(e.s)).map(e=>e.y)), yh=y(/^HESAPLAR/), yk=y(/^KOLON ŞEMASI$/);
    const once=(xa,ya,xb2,yb2)=>Math.abs(xa-xb2)<120?ya>=yb2:xa<=xb2;
    t('şerit '+h+': icmal → hesaplar → kolon sırası',xi<=xh&&once(xh,yh,xk,yk),[xi,xh,xk,yh,yk]);
    t('şerit '+h+': kablo kesiti kolon şemasından sonra, sembol listesi en sağda',xb>=xk&&xs>=xb-1,[xk,xb,xs]);
    t('şerit '+h+': sembol listesi antetin yanında/üstünde',sem&&ant&&(h===300?(ant.x>sem.x&&ant.x-sem.x<260):(ant.y<sem.y&&Math.abs(ant.x-sem.x)<200)),[sem&&[sem.x,sem.y],ant&&[ant.x,ant.y]]);
  });
  console.log(ok+' geçti, '+(say-ok)+' hata');
}
// gerilim düşümü şekilleri kutuda ortalı (sol kenara yaslı değil)
{
  const P=mk(undefined),R=C.hesapla(P),E=S.paftaCiz(P,R,{}).sayfalar.flat();
  const bas=E.find(e=>e.t==='T'&&e.s==='GERİLİM DÜŞÜMÜ HESABI'),kutu=bas&&E.filter(e=>e.t==='R'&&e.x<=bas.x&&e.x+e.w>=bas.x)[0];
  const sed=E.filter(e=>e.t==='T'&&(e.s==='SEDAŞ'));
  const l=sed.length?sed[0]:null;
  t('SEDAŞ etiketi kutu sol kenarından içeri kaymış (ortalı şekil)',l&&kutu&&l.x-kutu.x>8,[l&&l.x,kutu&&kutu.x]);
  console.log(ok+' geçti, '+(say-ok)+' hata');
}
// kolon şemasında kablo boyu: kesit yazısının altında "<L> m"; ayardan gizlenir
{
  const mkL=(ay)=>{const P=mk(undefined);if(ay)P.ayar=ay;const R=C.hesapla(P);return S.semaCiz(P,R).filter(e=>e.t==='T').map(e=>e.s);};
  const g=mkL(),h=mkL({kolonBoy:'Gizle'});
  t('kolon şeması: kolon boyu yazısı var',g.some(q=>/^\d+(,\d)? m$/.test(q)),g.filter(q=>/ m$/.test(q)));
  t('kolonBoy=Gizle: boy yazısı yok',h.filter(q=>/^\d+(,\d)? m$/.test(q)).length<g.filter(q=>/^\d+(,\d)? m$/.test(q)).length);
  console.log(ok+' geçti, '+(say-ok)+' hata');
}
// sigorta etiketi: monofazede tek kutuplu sigorta "1x", kaçak akım rölesi 2 kutuplu "2x"
{
  const P=mk(undefined);P.aboneler[2].hatlar[0].faz='R';
  const T=S.semaCiz(P,C.hesapla(P)).filter(e=>e.t==='T').map(e=>e.s);
  t('monofaze sigorta "2x25A" gibi yazılmaz',!T.some(q=>/^2x\d+A$/.test(q)),T.filter(q=>/^[123]x\d+A$/.test(q)));
  t('monofaze sigorta "1x..A" yazılır',T.some(q=>/^1x\d+A$/.test(q)));
  t('kaçak akım rölesi "2x.. A" kalır',T.some(q=>/^2x\d+ A$/.test(q)),T.filter(q=>/ A$/.test(q)));
  console.log(ok+' geçti, '+(say-ok)+' hata');
}
