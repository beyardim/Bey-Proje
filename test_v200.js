process.chdir(__dirname);
// v200: duvar kenarından en kısa linye güzergâhı. Hatlar panoya ve her sortiye değer, duvarı izler, 90° döner, paralel gider; anahtarlar buattan bağlanır.
const fs=require('fs'),K=require('./kat.js'),P=require('./plan.js'),CS=require('./cizim_sembol.js'),Dz=require('./tesisat_duzen.js');
let ok=0,h=0;const t=(a,k,x)=>{if(k)ok++;else{h++;console.log('HATA',a,x===undefined?'':JSON.stringify(x).slice(0,400))}};
const kur=(dosya,profil,sec)=>{const g=P.oku(fs.readFileSync('altin/dxf/'+dosya),{geometri:true}),ta=CS.tara(g,{}),g2=CS.ayikla(g,ta.esle,ta.daireKatman),M=K.mimariHazirla(g2),r=CS.coz(g,{esle:ta.esle,mod:ta.daireKatman?'sinir':'tek',daireKatman:ta.daireKatman,f:M.f});
  return r.gruplar.map(x=>{const Mh=x.poly?K.mimariHazirla(CS.kirp(g2,x.poly,0.6/M.f),M.birim):M,Mi=K.temizle(Mh,{mod:'elektrik',duvar:true,aciklik:true}),pl={id:(x.ad||dosya)+profil,H:2.8,pay:10,stil:'proje',semboller:[],profil:{prizDuzen:profil}};
    const koy=q=>{const s=CS.tasi(q,Mh);K.yasla(Mi,s);Dz.yonDuzelt(Mi,s);return s;};pl.pano=koy(x.pano);if(sec&&sec.anahtarsiz)x.sem=x.sem.filter(q=>q.t!=='anahtar');x.sem.forEach(q=>pl.semboller.push(koy(q)));
    const ek=Dz.anahtarTamamla(pl,Mi,true);K.otoLinye(pl,Mi,{aydEnAz:2});Dz.anahtarTamamla(pl,Mi,false);return{ad:x.ad||dosya,pl,Mi,ek:ek.eklenen,rap:ek,L:K.linyeler(pl,{},Mi),T:Dz.topoloji(pl,Mi)};});};
const uz=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],u=dx*dx+dy*dy,s=u?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/u)):0;return Math.hypot(a[0]+dx*s-p[0],a[1]+dy*s-p[1]);};
const E=2e-3,degen=(A,B)=>A.some(p=>uz(p,B[0],B[1])<E)||B.some(p=>uz(p,A[0],A[1])<E)||(()=>{const [p,q]=A,[r,s]=B,d=(q[0]-p[0])*(s[1]-r[1])-(q[1]-p[1])*(s[0]-r[0]);if(Math.abs(d)<1e-12)return false;const a=((r[0]-p[0])*(s[1]-r[1])-(r[1]-p[1])*(s[0]-r[0]))/d,b=((r[0]-p[0])*(q[1]-p[1])-(r[1]-p[1])*(q[0]-p[0]))/d;return a>=0&&a<=1&&b>=0&&b<=1;})();
const toplam=x=>x.L.reduce((s,l)=>s+l.yatay,0),duz=x=>{const c={};Object.keys(x.T.linye).forEach(n=>c[n]=x.T.linye[n].parca.filter(p=>p.t==='L').map(p=>p.p));return c;};
let sirali=0;const demet=x=>{const c={};Object.keys(x.T.linye).forEach(n=>c[n]=x.T.linye[n].parca.filter(p=>p.t==='L'&&p.tur!=='sorti').map(p=>p.p));return c;};
for(const dosya of ['v199_iki_daire.dxf','v200_alti_oda.dxf'])for(const sec of [null,{anahtarsiz:true}]){
  const Y=kur(dosya,'kisa',sec),S=kur(dosya,'seri',sec);
  Y.forEach((x,k)=>{const ad=x.ad+(sec?' (anahtarsız çizim)':'');
    if(sec)t(ad+' anahtarlar tamamlandı',x.ek.length>=3&&x.pl.semboller.filter(q=>['anahtar','komutator','vaviyen'].includes(q.t)).length>=x.ek.length&&x.rap.tahmin.length<=1,x.rap);
    t(ad+' yol bulunamayan sorti yok',!x.T.uyari.some(u=>/bulunamadı/.test(u)),x.T.uyari);
    Object.keys(x.T.linye).forEach(n=>{const pr=x.T.linye[n].parca.map(q=>q.p),a=x.pl.pano.r*Math.PI/180,pn=p=>{const v=[p[0]-x.pl.pano.x,p[1]-x.pl.pano.y];return Math.abs(v[0]*Math.cos(a)+v[1]*Math.sin(a)-0.2)<0.011&&Math.abs(-v[0]*Math.sin(a)+v[1]*Math.cos(a))<0.35;};
      const y=pr.map((q,i)=>i).filter(i=>pr[i].some(pn)),gor=new Set(y);t(ad+' L'+n+' panoya değer',y.length>0);
      while(y.length){const a=y.pop();pr.forEach((b,i)=>{if(!gor.has(i)&&degen(pr[a],b)){gor.add(i);y.push(i);}});}
      t(ad+' L'+n+' kopuk hat yok (bütün parçalar panoya bağlı)',gor.size===pr.length,[gor.size,pr.length]);
      x.pl.semboller.forEach((q,qi)=>{if(q.l!==+n)return;const o=x.T.ofs[qi]||0,ra=(q.r||0)*Math.PI/180,p=[q.x+Math.cos(ra)*o,q.y+Math.sin(ra)*o];t(ad+' L'+n+' '+q.t+' sembolüne değer',pr.concat(x.T.sap||[])/* v218: sap uzatılmışsa sembol hatta sapıyla bağlı */.some(b=>uz(p,b[0],b[1])<E),p);});});
    t(ad+' her sembolün linyesi var',x.pl.semboller.every(q=>q.l>0));
    const c=duz(x),segs=[].concat(...Object.values(c));t(ad+' dik açılı',segs.every(s=>Math.abs(s[0][0]-s[1][0])<1e-6||Math.abs(s[0][1]-s[1][1])<1e-6),segs.filter(s=>Math.abs(s[0][0]-s[1][0])>=1e-6&&Math.abs(s[0][1]-s[1][1])>=1e-6).slice(0,3));
    const W=K.duvarlar(x.Mi).slice();(x.Mi._ozel||[]).filter(o=>/^(saft|asansor)$/.test(o.tip)).forEach(o=>{W.push([o.x1,o.y1,o.x2,o.y1],[o.x1,o.y2,o.x2,o.y2],[o.x1,o.y1,o.x1,o.y2],[o.x2,o.y1,o.x2,o.y2]);});/* v214: şaft ve asansör çevresi duvardır */let top=0,yak=0;segs.forEach(s=>{const u=Math.hypot(s[0][0]-s[1][0],s[0][1]-s[1][1]),n=Math.max(1,Math.round(u/0.1));for(let i=0;i<=n;i++){const p=[s[0][0]+(s[1][0]-s[0][0])*i/n,s[0][1]+(s[1][1]-s[0][1])*i/n];top+=u/(n+1);if(W.some(w=>uz(p,[w[0],w[1]],[w[2],w[3]])<=0.55))yak+=u/(n+1);}});
    t(ad+' hat duvar kenarında (≥ %90)',yak/top>=0.9,+(yak/top).toFixed(3));
    t(ad+' bina dışına çıkmaz',segs.every(s=>s.every(p=>p[0]>0&&p[1]>0.6*(dosya[3]==='0')&&p[0]<x.Mi.W&&p[1]<x.Mi.H)));
    // v201: önce biten linye duvardan en uzakta: biten hattın dış yanında (0,4 m) devam eden başka linye olmaz
    {const dm={};Object.keys(x.T.linye).forEach(n=>dm[n]=x.T.linye[n].parca.filter(p=>p.tur==='demet').map(p=>p.p));const kotu=[];let bak=0;
      x.pl.semboller.forEach(q=>{if(q.r==null||!q.l||Math.hypot(q.x-x.pl.pano.x,q.y-x.pl.pano.y)<0.9)return;const n=[Math.cos(q.r*Math.PI/180),Math.sin(q.r*Math.PI/180)],e=Math.abs(n[0])>0.5?0:1,s=n[e]>0?1:-1,b=1-e,qb=[q.x,q.y][b],qe=[q.x,q.y][e];
        // hattın b eksenindeki v noktasını örten duvara paralel parçalarının duvara uzaklığı (düğümlerde bölünmüş parçalar da görülür)
        const ort=(no,v)=>dm[no].filter(g=>Math.abs(g[0][e]-g[1][e])<1e-6&&Math.min(g[0][b],g[1][b])<=v&&Math.max(g[0][b],g[1][b])>=v).map(g=>(g[0][e]-qe)*s).filter(u=>u>0&&u<0.6);
        const gec=(no,iki)=>{const A=ort(no,qb-0.25),B=ort(no,qb+0.25);return iki?A.filter(u=>B.some(w=>Math.abs(u-w)<0.06)):A.concat(B);};
        // hat burada bitmiyor, duvarı delip arkadaki odaya geçiyorsa kural dışı (dışa alınırsa bütün demeti keserdi)
        if(dm[String(q.l)].some(g=>g.some(p=>(p[e]-qe)*s<-0.02&&(p[e]-qe)*s>-0.6&&Math.abs(p[b]-qb)<0.6)))return;
        const ben=gec(String(q.l),false),devam=gec(String(q.l),true);if(!ben.length||devam.length)return;Object.keys(dm).forEach(o=>{if(o===String(q.l))return;const u=gec(o,true);if(u.length){bak++;if(Math.min(...u)>Math.min(...ben)+1e-6)kotu.push([q.t,q.l,o]);}});});
      t(ad+' önce biten linye duvardan en uzakta',kotu.length<=(sec?2:0),[bak,kotu]);sirali+=bak;}
    const ky=Dz.kesismeTam(demet(x)),ks=Dz.kesismeTam(demet(S[k]));t(ad+' kesişme az',ky<=3&&ky<ks,[ky,ks]);
    if(!sec)t(ad+' toplam kablo öncekinden kısa',toplam(x)<toplam(S[k])*0.96/* v217: hat karşıdan atlamaz, duvarın sonuna kadar gider: kablo bir miktar uzar */,[toplam(x),toplam(S[k])]);
    // paralel linyeler üst üste binmez
    let bin=0;const N=Object.keys(c);N.forEach((a,i)=>N.slice(i+1).forEach(b=>c[a].forEach(s=>c[b].forEach(r=>[0,1].forEach(e=>{if(Math.abs(s[0][e]-s[1][e])>1e-6||Math.abs(r[0][e]-r[1][e])>1e-6||Math.abs(s[0][e]-r[0][e])>0.03)return;const o=Math.min(Math.max(s[0][1-e],s[1][1-e]),Math.max(r[0][1-e],r[1][1-e]))-Math.max(Math.min(s[0][1-e],s[1][1-e]),Math.min(r[0][1-e],r[1][1-e]));if(o>0.3)bin++;})))));t(ad+' linyeler üst üste binmez',bin===0,bin);
    const pz=x.L.filter(l=>l.tur==='priz'),is=x.L.filter(l=>l.tur==='isik');t(ad+' priz ≤ 7, ışık ≤ 9, konutta 2 aydınlatma linyesi',pz.every(l=>l.sorti<=7&&l.sorti>=1)&&is.every(l=>l.sorti<=9)&&is.length>=2,x.L.map(l=>[l.tur,l.sorti]));
    if(dosya[3]==='0'&&!sec){const O=K.odalar(x.Mi),b=O.find(o=>o.isim==='BANYO');const giren=N.filter(n=>c[n].some(s=>[0,0.25,0.5,0.75,1].some(q=>Dz.odaNo(x.Mi,s[0][0]+(s[1][0]-s[0][0])*q,s[0][1]+(s[1][1]-s[0][1])*q,0)===b.i)));const olan=new Set(x.pl.semboller.filter(q=>Dz.odaNo(x.Mi,q.x,q.y,2)===b.i).map(q=>String(q.l)));t('banyodan yalnız kendi linyeleri geçer',giren.every(n=>olan.has(n)),[giren,[...olan]]);}
  });}
{const x=kur('v199_iki_daire.dxf','kisa')[0],q=T=>x.pl.semboller.find(s=>s.t===T),F=q('firin'),B=q('bulasik'),dis=(l,y)=>x.T.linye[l].parca.filter(p=>p.tur==='demet'&&Math.abs(p.p[0][0]-p.p[1][0])<1e-6&&Math.min(p.p[0][1],p.p[1][1])<y&&Math.max(p.p[0][1],p.p[1][1])>=y-1e-6&&p.p[0][0]>9).map(p=>F.x-p.p[0][0])[0];
  const uf=dis(F.l,F.y-0.2),ub=dis(B.l,F.y-0.2);t('fırın (önce biter) dışta, bulaşık (devam eder) duvar dibinde',uf>ub+0.03,[uf,ub]);t('bulaşık hattı fırından sonra yer değiştirmez',Math.abs(dis(B.l,F.y+0.5)-ub)<1e-6);}
t('sıra kuralı gerçekten sınandı',sirali>=3,sirali);
console.log(ok+' geçti, '+h+' hata');process.exit(h?1:0);
