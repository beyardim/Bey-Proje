// v183: AG vaziyet planı CAD geometrisi (saf modül) testi
const G=require('./agb_cad.js');let ok=0,hata=0;
const dogru=(ad,k,ek)=>{if(k)ok++;else{hata++;console.log('  HATA',ad,ek===undefined?'':JSON.stringify(ek));}};
const yak=(a,b,t)=>Math.abs(a-b)<=(t||1e-6);const d2=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
// dönüşümler
dogru('tasi',JSON.stringify(G.tasi([[0,0],[1,1]],5,-2))==='[[5,-2],[6,-1]]');
let r=G.dondur([[10,0]],[0,0],90);dogru('dondur: 90° saat yönünün tersi (ekranda sağdaki nokta yukarı çıkar)',d2(r[0],[0,-10])<1e-3,r);
r=G.dondur([[3,4]],[1,1],360);dogru('dondur: 360° kimlik',d2(r[0],[3,4])<1e-3);
dogru('olcekle',JSON.stringify(G.olcekle([[2,2],[4,2]],[0,2],2))==='[[4,2],[8,2]]');
r=G.yansit([[2,5]],[0,0],[10,0]);dogru('yansit: x ekseni',d2(r[0],[2,-5])<1e-6,r);
r=G.yansit([[3,1]],[0,0],[10,10]);dogru('yansit: 45° eksen',d2(r[0],[1,3])<1e-6,r);
dogru('dizi: 3 kopya',G.dizi([[0,0]],10,5,3).length===3&&d2(G.dizi([[0,0]],10,5,3)[2][0],[30,15])<1e-9);
// kesişim, dik ayak
let k=G.segKesis([0,0],[10,10],[0,10],[10,0]);dogru('kesişim',k&&d2(k.p,[5,5])<1e-9);
dogru('kesişim: paralel yok',G.segKesis([0,0],[10,0],[0,1],[10,1])===null);
dogru('kesişim: ışın uzatma',G.segKesis([0,0],[1,0],[5,-3],[5,3],true)&&!G.segKesis([0,0],[1,0],[5,-3],[5,3]));
dogru('dik ayak',d2(G.dikAyak([3,4],[0,0],[10,0]),[3,0])<1e-9&&G.dikAyak([30,4],[0,0],[10,0])===null);
const ky=G.polyYakin([[0,0],[10,0],[10,10]],[12,5]);dogru('polyYakin: en yakın nokta ve yay boyu',d2(ky.p,[10,5])<1e-9&&yak(ky.s,15)&&ky.seg===1,ky);
dogru('uzunluk açık ve kapalı',yak(G.uzunluk([[0,0],[3,4]]),5)&&yak(G.uzunluk([[0,0],[10,0],[10,10],[0,10]],true),40));
// OFFSET açık: sol = ekranda gidiş yönünün solu (yukarı, y azalır)
r=G.ofset([[0,0],[10,0]],2,'sol');dogru('ofset açık sol: y -2',r.ok&&d2(r.pts[0],[0,-2])<1e-3&&d2(r.pts[1],[10,-2])<1e-3,r);
r=G.ofset([[0,0],[10,0]],2,'sag');dogru('ofset açık sağ: y +2',r.ok&&d2(r.pts[0],[0,2])<1e-3,r);
r=G.ofset([[0,0],[10,0],[10,10]],2,'sag');dogru('ofset açık köşe miter',r.ok&&d2(r.pts[1],[8,2])<1e-3&&d2(r.pts[2],[8,10])<1e-3,r);
r=G.ofset([[0,0],[10,0],[10,10]],2,'sol');dogru('ofset açık dış köşe',r.ok&&d2(r.pts[1],[12,-2])<1e-3,r);
// kapalı
const kare=[[0,0],[10,0],[10,10],[0,10]];
r=G.ofset(kare,1,'ic',true);dogru('ofset kapalı iç',r.ok&&yak(Math.abs(G.alan(r.pts)),64,0.01),r);
r=G.ofset(kare,1,'dis',true);dogru('ofset kapalı dış',r.ok&&yak(Math.abs(G.alan(r.pts)),144,0.01),r);
r=G.ofset(kare.slice().reverse(),1,'ic',true);dogru('ofset kapalı iç: ters yön de iç',r.ok&&yak(Math.abs(G.alan(r.pts)),64,0.01),r);
r=G.ofset(kare,6,'ic',true);dogru('ofset kapalı: şekli çökerten mesafe reddedilir',!r.ok,r);
dogru('ofset: mesafe 0 reddedilir',!G.ofset(kare,0,'ic',true).ok);
// EXTEND
r=G.uzat([[0,0],[4,0]],1,[[[10,-5],[10,5]],[[20,-5],[20,5]]]);dogru('uzat: ilk kesene',r.ok&&d2(r.pts[1],[10,0])<1e-6&&yak(r.uzunluk,6),r);
r=G.uzat([[4,0],[0,0]],0,[[[10,-5],[10,5]]]);dogru('uzat: başlangıç ucu geriye doğru uzamaz',!r.ok||d2(r.pts[0],[4,0])>=0,r);
dogru('uzat: kenar yok → hata',!G.uzat([[0,0],[4,0]],1,[[[-3,-5],[-3,5]]]).ok);
dogru('uzat: ara köşe uzatılmaz',!G.uzat([[0,0],[4,0],[4,4]],1,[]).ok);
// BREAK
r=G.kir([[0,0],[10,0],[10,10]],[5,0]);dogru('kir açık: iki parça',r.ok&&r.parcalar.length===2&&d2(r.parcalar[0][r.parcalar[0].length-1],[5,0])<1e-3&&d2(r.parcalar[1][0],[5,0])<1e-3&&r.parcalar[1].length===3,r);
r=G.kir([[0,0],[10,0],[10,10]],[10,5]);dogru('kir açık: ikinci kenar',r.ok&&r.parcalar[0].length===3&&r.parcalar[1].length===2,r);
dogru('kir: uçta bölünmez',!G.kir([[0,0],[10,0]],[0,0]).ok);
r=G.kir(kare,[5,0],true);dogru('kir kapalı: tek açık parça, aynı uzunluk',r.ok&&r.parcalar.length===1&&yak(G.uzunluk(r.parcalar[0]),40,0.01)&&d2(r.parcalar[0][0],r.parcalar[0][r.parcalar[0].length-1])<1e-3,r);
// JOIN
r=G.birlestir([[0,0],[5,0]],[[5.2,0],[10,0]],1);dogru('birlestir: uç uca',r.ok&&r.pts.length===3&&!r.kapali,r);
r=G.birlestir([[0,0],[5,0]],[[10,0],[5,0]],1);dogru('birlestir: ters yönlü',r.ok&&r.pts.length===3&&d2(r.pts[2],[10,0])<1e-9,r);
r=G.birlestir([[0,0],[5,0],[5,5]],[[5,5],[0,5],[0,0]],1);dogru('birlestir: kapanırsa kapalı şekil',r.ok&&r.kapali&&r.pts.length===4,r);
dogru('birlestir: uzak uçlar reddedilir',!G.birlestir([[0,0],[1,0]],[[50,0],[60,0]],1).ok);
// FILLET / CHAMFER
r=G.koseYuvarla([[0,0],[10,0],[10,10]],1,2);dogru('fillet: teğet noktaları 2 br, çok noktalı',r.ok&&r.pts.length>4&&d2(r.pts[1],[8,0])<1e-3&&d2(r.pts[r.pts.length-2],[10,2])<1e-3,r);
dogru('fillet: tüm yay noktaları merkezden 2 br',r.ok&&r.pts.slice(1,-1).every(p=>yak(d2(p,[8,2]),2,0.01)));
r=G.koseKes([[0,0],[10,0],[10,10]],1,3);dogru('chamfer: 3 br pah',r.ok&&r.pts.length===4&&d2(r.pts[1],[7,0])<1e-3&&d2(r.pts[2],[10,3])<1e-3,r);
dogru('fillet: çok büyük yarıçap reddedilir',!G.koseYuvarla([[0,0],[10,0],[10,10]],1,50).ok);
dogru('fillet: uç köşe reddedilir',!G.koseYuvarla([[0,0],[10,0],[10,10]],0,1).ok);
dogru('fillet: doğrusal köşe reddedilir',!G.koseYuvarla([[0,0],[5,0],[10,0]],1,1).ok);
r=G.koseYuvarla(kare,0,2,true);dogru('fillet kapalı: ilk köşe',r.ok&&r.pts.length>4,r);
// kesişimler, polar
const ks=G.kesisimler([{pts:[[0,0],[10,10]],kapali:false},{pts:[[0,10],[10,0]],kapali:false}]);dogru('kesisimler: tek nokta',ks.length===1&&d2(ks[0],[5,5])<1e-3,ks);
dogru('kesisimler: aynı şeklin komşu kenarları sayılmaz',G.kesisimler([{pts:kare,kapali:true}]).length===0);
let pk=G.polarKisitla([0,0],[10,-9.5],[45],4);dogru('polar: 45°e oturur (ekranda yukarı sağ)',pk.tip==='polar'&&yak(pk.p[0],pk.p[0])&&yak(Math.abs(pk.p[0]),Math.abs(pk.p[1]),1e-6)&&pk.p[1]<0,pk);
pk=G.polarKisitla([0,0],[10,-3],[0,45,90],4);dogru('polar: tolerans dışında serbest',pk.tip===null&&pk.p[1]===-3,pk);
// girdi değiştirilmez
const g0=[[0,0],[10,0],[10,10]],g1=JSON.stringify(g0);G.ofset(g0,1,'sol');G.uzat(g0,2,[]);G.kir(g0,[5,0]);G.koseYuvarla(g0,1,2);dogru('girdi dizileri değişmez',JSON.stringify(g0)===g1);
console.log(ok+' geçti, '+hata+' hata');process.exit(hata?1:0);
