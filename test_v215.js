process.chdir(__dirname);
// v215: kuvvetli ve zayıf akım planı ayrı; hat duvarı kapı kasasından geçmez
const fs=require('fs'),K=require('./kat.js'),P=require('./plan.js'),CS=require('./cizim_sembol.js'),Dz=require('./tesisat_duzen.js');
let ok=0,h=0;const t=(a,k,x)=>{if(k)ok++;else{h++;console.log('HATA',a,x===undefined?'':JSON.stringify(x).slice(0,400))}};
const kur=(f)=>{const g=P.oku(fs.readFileSync('altin/dxf/'+f+'.dxf'),{geometri:true}),ta=CS.tara(g,{}),dk=ta.daireKatman||'',g2=CS.ayikla(g,ta.esle,dk),M0=K.mimariHazirla(g2),c=CS.coz(g,{esle:ta.esle,mod:dk?'sinir':'tek',daireKatman:dk,etiket:true,yaricap:1,f:M0.f});
  return c.gruplar.filter(x=>x.pano).map(x=>{let M=M0;if(x.poly&&c.gruplar.length>1)M=K.mimariHazirla(CS.kirp(g2,x.poly,0.6/M0.f),M0.birim);const Mi=K.temizle(K.ac(JSON.parse(JSON.stringify(K.sikistir(M,true)))),{mod:'yok',gizli:[],duvar:true,aciklik:true,kat:{}}),pl={id:f,ad:f,H:2.8,pay:10,stil:'proje',semboller:[]},koy=q=>{const s=CS.tasi(q,M);K.yasla(Mi,s);Dz.yonDuzelt(Mi,s);return s;};
    pl.pano=koy(x.pano);x.sem.forEach(q=>pl.semboller.push(koy(q)));Dz.banyoLamba(pl,Mi);Dz.anahtarTamamla(pl,Mi,true);Dz.telTvEkle(pl,Mi);Dz.girisEkle(pl,Mi);K.otoLinye(pl,Mi,{aydEnAz:2});Dz.anahtarTamamla(pl,Mi,false);return{ad:f+' '+(x.ad||''),pl,Mi,L:K.linyeler(pl,{},Mi)};});};
['v199_iki_daire','villa_adli'].forEach(f=>kur(f).forEach(x=>{const o={sz:0.2,girisYazi:{anaKolon:'AK',telefon:'TELK',toprak:'TOPR',kolon:'KOLON'}},kv=K.planE(x.pl,x.Mi,Object.assign({akim:'kuvvet'},o)),zy=K.planE(x.pl,x.Mi,Object.assign({akim:'zayif'},o)),hp=K.planE(x.pl,x.Mi,o),Y=E=>E.filter(e=>e.t==='T').map(e=>e.s),say=(E,k)=>E.filter(e=>e.k===k).length;
  t(x.ad+' kuvvetli planda zayıf akım yok',!say(kv,'TP_ZAYIF')&&!say(kv,'TP_ZAYIF_HAT')&&!Y(kv).some(s=>/TELEKOM|TELK|2x0,5/.test(s)),Y(kv));
  t(x.ad+' kuvvetli planda giriş bölümü',['TEDAŞ','AK','TOPR','TA','KOLON'].every(s=>Y(kv).includes(s)),Y(kv));
  t(x.ad+' zayıf planda linye ve kuvvetli sembol yok',!zy.some(e=>e.k==='TP_LINYE'&&e.lw)&&!say(zy,'TP_SEMBOL')&&!Y(zy).some(s=>/NYA|TEDAŞ|TOPR|J-100W/.test(s))&&!zy.some(e=>e.no),Y(zy));
  t(x.ad+' zayıf planda telefon hattı, KTK, TELEKOM',say(zy,'TP_ZAYIF')>0&&say(zy,'TP_ZAYIF_HAT')>0&&['TELEKOM','TELK','K'].every(s=>Y(zy).includes(s)),Y(zy));
  t(x.ad+' semboller iki plana eksiksiz bölünür',say(kv,'TP_SEMBOL')===say(hp,'TP_SEMBOL')&&say(zy,'TP_ZAYIF')===say(hp,'TP_ZAYIF')&&say(zy,'TP_ZAYIF_HAT')===say(hp,'TP_ZAYIF_HAT'));
  const Bk=K.paftaBloklar(x.pl,x.Mi,50,'kuvvet'),Bz=K.paftaBloklar(x.pl,x.Mi,50,'zayif'),yb=B=>[].concat(...B).filter(e=>e.t==='T').map(e=>e.s);
  t(x.ad+' pafta başlıkları',yb(Bk).some(s=>/KUVVETLİ AKIM TESİSAT PLANI$/.test(s))&&yb(Bz).some(s=>/ZAYIF AKIM TESİSAT PLANI$/.test(s)));
  t(x.ad+' lejant ve tablolar ayrı',yb(Bk).includes('LİNYE TABLOSU')&&!yb(Bk).includes('ZAYIF AKIM HATLARI')&&!yb(Bk).includes('Telefon prizi')&&!yb(Bz).includes('LİNYE TABLOSU')&&yb(Bz).includes('ZAYIF AKIM HATLARI')&&!yb(Bz).includes('Topraklı priz')&&yb(Bz).includes('Telefon prizi')&&!yb(Bz).some(q=>/linyesi/.test(q)));
  if(f==='v199_iki_daire'){const D=Dz.kapilar(x.Mi).find(d=>Math.abs(d.uy)<0.01),S=[].concat(...x.L.map(l=>l.rota.parca.filter(q=>q.t==='L').map(q=>({no:l.no,p:q.p,ac:l.ac})))),y0=Math.min(D.o-D.t/2,D.o+D.t/2),y1=Math.max(D.o-D.t/2,D.o+D.t/2),yo=D.ny>0?[D.o-D.t/2,D.o+D.t/2]:[-(D.o+D.t/2),-(D.o-D.t/2)];
    const gec=S.filter(q=>Math.abs(q.p[0][0]-q.p[1][0])<1e-6&&Math.min(q.p[0][1],q.p[1][1])<yo[0]&&Math.max(q.p[0][1],q.p[1][1])>yo[1]).map(q=>q.p[0][0]);
    t(x.ad+' hatlar duvarı köşeden geçer (kapıdan en az 1 m uzakta)',gec.length>=4&&gec.every(X=>Math.abs(X-D.x)>D.w/2+1),[gec,D.x,D.w]);
    {const a=x.pl.pano.r*Math.PI/180,n=[Math.cos(a),Math.sin(a)],tk=Math.abs(n[0])>0.7?1:0,uz=S.map(q=>q.p.map(z=>(z[0]-x.pl.pano.x)*n[0]+(z[1]-x.pl.pano.y)*n[1])),ust=x.pl.pano.y+1.3;const g=S.filter((q,i)=>Math.abs(q.p[0][tk]-q.p[1][tk])>1e-6&&Math.abs(uz[i][0]-uz[i][1])<1e-6&&Math.min(q.p[0][tk],q.p[1][tk])<ust&&Math.max(q.p[0][tk],q.p[1][tk])>ust&&Math.abs(uz[i][0])<1.2).map(q=>(q.p[0][0]-x.pl.pano.x)*n[0]+(q.p[0][1]-x.pl.pano.y)*n[1]);
     t(x.ad+' v216: demet pano çıkışından sonra duvar dibinde (ilk hat 0,1 m)',g.length>=4&&Math.abs(Math.min(...g)-0.1)<0.02&&Math.max(...g)<0.1+0.05*g.length,g);}
    const F=x.L.find(l=>/Bula/.test(l.ac||'')),fy=F.rota.parca.filter(q=>q.t==='L'&&Math.abs(q.p[0][1]-q.p[1][1])<1e-6); const byY={};fy.forEach(q=>{const k=q.p[0][1].toFixed(2);byY[k]=(byY[k]||0)+Math.abs(q.p[0][0]-q.p[1][0]);});
    t(x.ad+' bulaşık hattı duvar boyunca tek düz parça',Math.max(...Object.values(byY))>4,byY);}
}));
console.log(ok+' geçti, '+h+' hata');process.exit(h?1:0);
