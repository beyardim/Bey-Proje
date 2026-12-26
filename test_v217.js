process.chdir(__dirname);
// v217: sürme kapı / geniş pencere, yan camlı kapı, bölünmeyen hol, elle oda sınırı ve birleştirme, lamba sıraları, pafta kırpma, odaya bakan sembol, tek yüz
const K=require('./kat.js'),Dz=require('./tesisat_duzen.js');let ok=0,h=0;const t=(a,k,x)=>{if(k)ok++;else{h++;console.log('HATA',a,x===undefined?'':JSON.stringify(x).slice(0,300))}};
// 10 x 6 m ev: solda salon (alt duvarda 3 m sürme kapı), sağda oda; arsa 30 x 20 m
const kur=(sec,ayar)=>{sec=sec||{};const c=[],L=(x1,y1,x2,y2,k)=>c.push([x1+8,y1+6,x2+8,y2+6,k||'DUVAR']),cift=(x1,y1,x2,y2,t)=>{if(y1===y2){L(x1,y1,x2,y1);L(x1,y1+t,x2,y1+t);L(x1,y1,x1,y1+t);L(x2,y1,x2,y1+t);}else{L(x1,y1,x1,y2);L(x1+t,y1,x1+t,y2);L(x1,y1,x1+t,y1);L(x1,y2,x1+t,y2);}};
  cift(0,0,1,0,.2);cift(4,0,10.2,0,.2);if(!sec.acik){L(1,.05,2.6,.05,'PENCERE');L(2.4,.15,4,.15,'PENCERE');}
  cift(0,6,10.2,6,.2);cift(0,.2,0,6,.2);cift(10,.2,10,6,.2);cift(6,.2,6,2,.1);cift(6,2.9,6,6,.1);
  L(-8,-6,22,-6,'PARSEL');L(22,-6,22,14,'PARSEL');L(22,14,-8,14,'PARSEL');L(-8,14,-8,-6,'PARSEL');
  const M=K.mimariHazirla({cizgiler:c,yazilar:[{s:'SALON',x:11,y:9,h:.2,katman:'YAZI'},{s:'YATAK ODASI',x:16,y:9,h:.2,katman:'YAZI'},{s:'OTOPARK',x:25,y:18,h:.2,katman:'YAZI'}],yayNesne:[]},'m');return K.temizle(K.ac(JSON.parse(JSON.stringify(K.sikistir(M,true)))),Object.assign({mod:'yok',duvar:true,aciklik:true},ayar||{}));};
let Mi=kur(),O=K.odalar(Mi);const ad=n=>O.find(o=>o.isim===n);
t('sürme kapılı salon oda olarak bulunur',!!ad('SALON')&&!!ad('YATAK ODASI')&&O.length===2,O.map(o=>o.isim));t('kayıp oda yok',K.kayipOdalar(Mi).length===0);
const Ma=kur({acik:true});t('doğramasız 3 m boşluk kapanmaz, salon kayıp bildirilir',K.kayipOdalar(Ma).map(y=>y.s).join()==='SALON',K.odalar(Ma).map(o=>o.isim));
t('denetimde uyarı',K.denetim({semboller:[{t:'priz',x:16,y:8,l:1}]},Ma,{}).some(s=>s.kod==='oda.kayip'&&s.seviye==='UYARI'));
const Mb=kur({acik:true},{odaCiz:[{t:'sinir',a:[9,6.1],b:[12,6.1]}]});t('elle sınır salonu tamamlar',K.kayipOdalar(Mb).length===0&&K.odalar(Mb).length===2,K.odalar(Mb).map(o=>o.isim));
const Mc=kur({},{odaCiz:[{t:'bir',a:[11,9],b:[16,9]}]}),Oc=K.odalar(Mc);t('elle birleştirme tek oda yapar',Oc.length===1&&Oc[0].A>50,Oc.map(o=>[o.isim,o.A]));
const kb=K.binaKutu({semboller:[]},Mi);t('pafta kutusu yalnız bina',!!kb&&kb.x2-kb.x1<14&&kb.y2-kb.y1<10,kb);t('kapatılabilir',K.binaKutu({semboller:[],bina:false},Mi)===null);
const E=K.paftaBloklar({semboller:[],stil:'proje'},Mi,50,'kuvvet')[0].filter(e=>e.t==='L'&&e.k==='TP_MIMARI');t('kutu dışı çizgi paftada yok',E.every(e=>Math.min(e.x1,e.x2)>=kb.x1*20-.01&&Math.max(e.x1,e.x2)<=kb.x2*20+.01));
[[8.02,9],[8.1,9],[8.17,9],[8.25,9]].forEach(p=>{const q={t:'priz',x:p[0],y:p[1]};K.yasla(Mi,q,0,.9);t('duvarda '+p[0]+' tıklanınca sembol odaya bakar',q.r===0&&Math.abs(q.x-8.2)<.02,q);});
// lamba sıraları: 2 x 3
const S=[];[8,10.5].forEach(y=>[9.5,11,12.5].forEach(x=>S.push({t:'lamba',x,y,l:1})));S.push({t:'anahtar',x:14,y:9.6,r:180,l:1});const pl={stil:'proje',H:2.8,pano:{x:18,y:8,r:180},semboller:S};Dz.anahtarTamamla(pl,Mi,true);const T=Dz.topoloji(pl,Mi),D=T.linye[1].parca.filter(q=>q.tur==='lamba'),lam=S.filter(q=>q.t==='lamba');
const lambadan=D.filter(q=>lam.some(s=>Math.hypot(s.x-q.p[0][0],s.y-q.p[0][1])<.01)).length;t('altı lamba: iki sıra, dördü lambadan lambaya',D.length===6&&lambadan===4,[D.length,lambadan]);t('iki sıraya komütatör',S.some(q=>q.t==='komutator'),S.filter(q=>q.t!=='lamba'));
t('lamba hattı bir sıradan uzun değil',D.filter(q=>lam.some(s=>Math.hypot(s.x-q.p[0][0],s.y-q.p[0][1])<.01)).every(q=>Math.hypot(q.p[0][0]-q.p[1][0],q.p[0][1]-q.p[1][1])<1.6));
console.log(ok+' geçti, '+h+' hata');process.exit(h?1:0);
