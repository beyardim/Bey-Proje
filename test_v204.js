// v204: kullanıcının ev planı (yaklaşık kurulum): balkona bitişik duvar, duvar katmanında kapı kanadı, adsız oda, anahtarsız çizim
const fs=require('fs'),K=require('./kat.js'),P=require('./plan.js'),CS=require('./cizim_sembol.js'),Dz=require('./tesisat_duzen.js');let g=0,h=0;const t=(a,b,x)=>{if(b)g++;else{h++;console.log('HATA',a,JSON.stringify(x));}};
['villa_adli','villa_kanat'].forEach(f=>{const G=P.oku(fs.readFileSync('altin/dxf/'+f+'.dxf'),{geometri:true}),ta=CS.tara(G,{}),ay=CS.ayikla(G,ta.esle,''),M0=K.mimariHazirla(ay),M=K.temizle(M0,{mod:'elektrik',duvar:true,aciklik:true}),r=CS.coz(G,{esle:ta.esle,mod:'tek',f:M0.f}).gruplar[0];
 t(f+' armatür tip yazısı altta kalmaz',!ay.yazilar.some(y=>/20W/.test(y.s)),0);
 const yer=q=>{const s=CS.tasi(q,M0);K.yasla(M,s);Dz.yonDuzelt(M,s);return s},pl={id:f,stil:'proje',profil:{},semboller:r.sem.filter(q=>q.t!=='zilbtn').map(yer),pano:yer(r.pano)};
 const lam=pl.semboller.filter(q=>q.t==='lamba'||q.t==='avize');t(f+' bütün lambalar bir odada',lam.every(q=>Dz.sortiOda(M,q)>=0),lam.map(q=>Dz.sortiOda(M,q)));
 t(f+' pano antreye bakar, duvarda',pl.pano.r===-90,pl.pano);
 t(f+' kapı kanadı duvar sayılmaz',!K.duvarlar(M).some(d=>Math.abs(d[1]-d[3])<.01&&Math.abs(d[1]-4.07)<.05&&Math.abs(d[0]-d[2])>.8),0);
 Dz.anahtarTamamla(pl,M,true);K.otoLinye(pl,M,{aydEnAz:2});Dz.anahtarTamamla(pl,M,false);const d=Dz.anahtarDagit(pl,M),T=Dz.topoloji(pl,M);
 t(f+' her lambanın anahtarı var',!d.eksik.length&&!d.eksikDis.length,[d.eksik,d.eksikDis]);t(f+' kesişme en çok 1',T.kesisme<=1,T.kesisme);
 const O=Dz.odaHarita(M),isl=+Object.keys(O).find(k=>Dz.islakMi(O[k].isim));t(f+' ıslak hacim tanındı',isl>=0,Object.keys(O).map(k=>O[k].isim));
 const et=pl.semboller.filter(q=>Dz.sortiOda(M,q)===isl).map(q=>q.l),gec=Object.keys(T.linye).filter(n=>et.indexOf(+n)<0&&T.linye[n].parca.some(p=>p.t==='L'&&p.tur==='demet'&&Dz.odaNo(M,(p.p[0][0]+p.p[1][0])/2,(p.p[0][1]+p.p[1][1])/2,0)===isl));t(f+' başka linye ıslak hacimden geçmez',!gec.length,gec);});
console.log(g+' geçti, '+h+' hata');process.exit(h?1:0);
