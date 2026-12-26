process.chdir(__dirname);
// v202: anahtar yeri kuralı. Banyo ve tuvalet dışında anahtar odanın içinde, kapının açıldığı tarafın tersinde (kilit tarafı); banyo ve tuvalette dışarıda.
const fs=require('fs'),K=require('./kat.js'),P=require('./plan.js'),CS=require('./cizim_sembol.js'),Dz=require('./tesisat_duzen.js');
let ok=0,h=0;const t=(a,k,x)=>{if(k)ok++;else{h++;console.log('HATA',a,x===undefined?'':JSON.stringify(x).slice(0,400))}};
const kur=(dosya,kanatsiz)=>{const g=P.oku(fs.readFileSync('altin/dxf/'+dosya),{geometri:true}),ta=CS.tara(g,{}),g2=CS.ayikla(g,ta.esle,ta.daireKatman);if(kanatsiz){g2.cizgiler=g2.cizgiler.filter(c=>c[4]!=='KAPI');g2.yayNesne=[];}
  const M=K.mimariHazirla(g2),x=CS.coz(g,{esle:ta.esle,mod:'tek',f:M.f}).gruplar[0],Mi=K.temizle(M,{mod:'elektrik',duvar:true,aciklik:true}),pl={id:dosya,H:2.8,pay:10,stil:'proje',semboller:[],profil:{prizDuzen:'kisa'}};
  const koy=q=>{const s=CS.tasi(q,M);K.yasla(Mi,s);Dz.yonDuzelt(Mi,s);return s;};pl.pano=koy(x.pano);x.sem.forEach(q=>pl.semboller.push(koy(q)));const once=pl.semboller.filter(q=>q.t==='anahtar').map(q=>[q.x,q.y]);
  const rap=Dz.anahtarTamamla(pl,Mi,true);K.otoLinye(pl,Mi,{aydEnAz:2});Dz.anahtarTamamla(pl,Mi,false);return{pl,Mi,rap,once,T:Dz.topoloji(pl,Mi),A:pl.semboller.filter(q=>q.t==='anahtar')};};
const OD=['YATAK ODASI','OTURMA ODASI','ÇAMAŞIR ODASI','SALON','BANYO','WC'];
for(const dosya of ['v202_anahtar.dxf','v202_anahtar_ayna.dxf']){const x=kur(dosya),O=K.odalar(x.Mi),no=a=>O.find(o=>o.isim===a).i,D=Dz.kapilar(x.Mi);
  const ic=q=>{const a=q.r*Math.PI/180;return Dz.odaNo(x.Mi,q.x+Math.cos(a)*0.12,q.y+Math.sin(a)*0.12,1);};
  t(dosya+' 7 kapının kanadı okundu',D.filter(d=>d.kaynak==='kanat').length===7,D.map(d=>d.kaynak));   // v217: hol artık bölünmüyor; holdeki tek anahtar holün lambasına bağlanır (önceden bölünen parçada çamaşır odasına taşınıyordu)
  t(dosya+' oda başına bir anahtar',x.A.length===7,x.A.length);
  t(dosya+' hol anahtarı holde',x.A.some(a=>ic(a)===no('HOL')&&a.l>0));
  OD.forEach(ad=>{const dis=ad==='BANYO'||ad==='WC',d=D.find(k=>k.kaynak==='kanat'&&k.oda.includes(no(ad))),yer=dis?d.oda.find(o=>o!==no(ad)):no(ad);
    const kil=d.menteseUc===1?d.E2:d.E1,men=d.menteseUc===1?d.E1:d.E2,q=x.A.filter(a=>ic(a)===yer).sort((a,b)=>Math.hypot(a.x-kil[0],a.y-kil[1])-Math.hypot(b.x-kil[0],b.y-kil[1]))[0];
    t(dosya+' '+ad+(dis?' anahtarı dışarıda':' anahtarı içeride')+', kilit tarafında',!!q&&Math.hypot(q.x-kil[0],q.y-kil[1])<0.6&&Math.hypot(q.x-kil[0],q.y-kil[1])<Math.hypot(q.x-men[0],q.y-men[1]),[kil,men,x.A.map(a=>[a.x,a.y,a.r,ic(a)]),yer]);
    if(dis)t(dosya+' '+ad+' içinde anahtar yok',!x.A.some(a=>ic(a)===no(ad)));});
  t(dosya+' rapor: taşınan',JSON.stringify(x.rap.tasinan.slice().sort())===JSON.stringify(['BANYO','YATAK ODASI'].sort()),x.rap);
  t(dosya+' rapor: eklenen',JSON.stringify(x.rap.eklenen.slice().sort())===JSON.stringify(['ÇAMAŞIR ODASI','OTURMA ODASI','WC'].sort()),x.rap);
  t(dosya+' menteşe tarafında kalan / tahmin yok',!x.rap.ters.length&&!x.rap.tahmin.length,x.rap);
  t(dosya+' doğru yerdeki salon anahtarı oynatılmadı',x.A.some(a=>x.once.some(o=>o[0]===a.x&&o[1]===a.y)&&ic(a)===no('SALON')));
  t(dosya+' her anahtarın linyesi var',x.A.every(a=>a.l>0));
  const s1=JSON.stringify(x.A.map(a=>[a.x,a.y,a.r])),r2=Dz.anahtarTamamla(x.pl,x.Mi,true);t(dosya+' ikinci kez çalıştırınca değişmez',s1===JSON.stringify(x.pl.semboller.filter(q=>q.t==='anahtar').map(a=>[a.x,a.y,a.r]))&&!r2.eklenen.length&&!r2.tasinan.length,r2);
}
// kanat çizilmemiş: açılma yönü bilinmez, doğru odadaki anahtar yerinde kalır, bildirilir
{const x=kur('v202_anahtar.dxf',true),k=x.once[0];t('kanatsız: yatak odası anahtarı yerinde',x.A.some(a=>a.x===k[0]&&a.y===k[1]),[k,x.A.map(a=>[a.x,a.y])]);t('kanatsız: tahmin bildirilir',x.rap.tahmin.length>0,x.rap);}
console.log(ok+' geçti, '+h+' hata');process.exit(h?1:0);
