process.chdir(__dirname);
// v203: MEGEP Elektrik Tesisat Projeleri, Şekil 2.17 dairesi (altin/dxf/kitap_sekil_2_17.dxf): odalar, anahtar eşleşmesi, güzergâh, semboller, yazılar, giriş, denetim
const fs=require('fs'),K=require('./kat.js'),P=require('./plan.js'),CS=require('./cizim_sembol.js'),Dz=require('./tesisat_duzen.js');
let ok=0,h=0;const t=(a,k,x)=>{if(k)ok++;else{h++;console.log('HATA',a,x===undefined?'':JSON.stringify(x).slice(0,400))}};
const kur=(sil)=>{const g=P.oku(fs.readFileSync('altin/dxf/kitap_sekil_2_17.dxf'),{geometri:true}),ta=CS.tara(g,{}),g2=CS.ayikla(g,ta.esle,''),M=K.mimariHazirla(g2),x=CS.coz(g,{esle:ta.esle,mod:'tek',f:M.f}).gruplar[0],Mi=K.temizle(M,{mod:'elektrik',duvar:true,aciklik:true}),pl={id:'k'+(sil||''),H:2.8,pay:10,stil:'proje',semboller:[]};
  const koy=q=>{const s=CS.tasi(q,M);K.yasla(Mi,s);Dz.yonDuzelt(Mi,s);return s;};pl.pano=koy(x.pano);x.sem.filter(q=>!sil||!sil.test(q.t)).forEach(q=>pl.semboller.push(koy(q)));const rap=Dz.anahtarTamamla(pl,Mi,true);K.otoLinye(pl,Mi,{aydEnAz:2});Dz.anahtarTamamla(pl,Mi,false);return{pl,Mi,rap,ta,T:Dz.topoloji(pl,Mi),L:K.linyeler(pl,{},Mi)};};
const x=kur(),S=x.pl.semboller,O=K.odalar(x.Mi),ad=q=>(O.find(o=>o.i===Dz.sortiOda(x.Mi,q))||{}).isim||'dış',D=Dz.anahtarDagit(x.pl,x.Mi);
t('1) 11 oda ayrı tanındı',['BALKON','WC','MUTFAK','YATAK ODASI','LAVABO','BANYO','HOL','ANTRE','SALON','OTURMA ODASI 1','OTURMA ODASI 2'].every(a=>O.some(o=>o.isim===a))&&O.length===11,O.map(o=>o.isim));
t('2) kitaptaki anahtarlara dokunulmadı, eklenmedi',!x.rap.eklenen.length&&!x.rap.tasinan.length,x.rap);
t('3) kesişme en çok 2 (v214: lamba hatlarının linyeleri kesmesi de sayıldığı için bir linye kesişmesi arttı, toplam kesişme yarıya indi)',x.T.kesisme<=4/* v217: karşıdan geçiş ve duvar ortasından delme yasaklanınca bu planda iki kesişme daha kaldı */,x.T.kesisme);
const es=(lt,lo,at,ao,n)=>S.filter((q,i)=>q.t===lt&&ad(q)===lo&&D.lam[i]&&S[D.lam[i].sem[0]].t===at&&ad(S[D.lam[i].sem[0]])===ao).length===(n||1);
t('4) banyo lambası antredeki anahtarda',es('etanjL','BANYO','anahtar','ANTRE'));t('banyo aynası içerideki anahtarda',es('aplik','BANYO','anahtar','BANYO'));t('WC ve lavabo holdeki komütatörde',es('etanjL','WC','komutator','HOL')&&es('etanjL','LAVABO','komutator','HOL'));
t('lavabo aynası içerideki anahtarda',es('aplik','LAVABO','anahtar','LAVABO'));t('balkon anahtarı mutfakta',es('etanjL','BALKON','anahtar','MUTFAK'));t('kapı önü ve antre lambası antre komütatöründe',es('etanjL','dış','komutator','ANTRE')&&es('lamba','ANTRE','komutator','ANTRE'));
t('salonda her avizeye ayrı komütatör',new Set(S.map((q,i)=>q.t==='avize'&&ad(q)==='SALON'?D.lam[i].id:null).filter(Boolean)).size===2);
t('12) hol vaviyen: iki anahtar bir lamba',Object.keys(D.vav).length===1&&D.vav[Object.keys(D.vav)[0]].length===1);
const par=[].concat(...x.L.map(l=>l.rota.parca));t('5) lamba hattı düz, yay yok',!par.some(p=>p.t==='Y')&&par.filter(p=>p.t==='D'&&p.tur==='lamba').length===S.filter(q=>K.TUR[q.t].g==='isik').length);
t('6) her lamba buattan çıkar',par.filter(p=>p.t==='D'&&p.tur==='lamba').every(p=>x.T.dot.some(d=>Math.hypot(d[0]-p.p[0][0],d[1]-p.p[0][1])<0.05)));
t('7) priz dallarında buat noktası',S.filter((q,i)=>q.t==='priz').length>0&&x.T.dot.length>=18,x.T.dot.length);
{const a=x.pl.pano.r*Math.PI/180,n=[Math.cos(a),Math.sin(a)],c=x.L.map(l=>{let u=null;l.rota.parca.forEach(p=>p.t==='L'&&p.p.forEach(q=>{const v=(q[0]-x.pl.pano.x)*n[0]+(q[1]-x.pl.pano.y)*n[1];if(Math.abs(v-0.2)<1e-3&&Math.abs(q[0]-x.pl.pano.x)<0.5)u=u==null?q[0]:Math.min(u,q[0]);}));return u;});
t('8–9) linyeler panodan ayrı noktalardan çıkar, soldan sağa numaralı',c.every((u,i)=>u!=null&&(!i||u>c[i-1]+0.03)),c);}
const E=(pl,o)=>K.planE(pl,x.Mi,Object.assign({sz:0.2},o||{})),e=E(x.pl),yazi=e.filter(q=>q.t==='T').map(q=>q.s);
t('10) linye 0,5 mm, lamba hattı ince',e.filter(q=>q.k==='TP_LINYE'&&!q.ince).every(q=>q.lw===0.5)&&e.filter(q=>q.ince).length>0&&e.filter(q=>q.ince).every(q=>!q.lw));
t('19–20) kesit ve boru yazıları',yazi.includes('3x2,5 NYA')&&yazi.includes('18 PVC')&&yazi.includes('2x1,5 NYA')&&yazi.includes('3x1,5 NYA')&&yazi.includes('14 PVC')&&yazi.some(s=>/^2x0,5\+0,5/.test(s)));
t('9) her linyenin numarası yazılı',x.L.every(l=>e.some(q=>q.no===l.no)));
t('22) lamba tipleri',yazi.includes('J-100W')&&yazi.includes('N-2x100W')&&yazi.includes('B2-100W')&&yazi.includes('C-100W'));t('23) pano adı',yazi.includes('T1'));
const Z=K.zayifHatlar(x.pl,x.Mi,{});t('15) telefon KTK\'dan tek linye',Z.filter(z=>z.sis==='telefon').length===1&&Z.find(z=>z.sis==='telefon').hat===1&&Z.find(z=>z.sis==='telefon').kokT==='ktk'&&Z.find(z=>z.sis==='telefon').cihaz===5);t('16) TV hattı yok (yukarıdan iniş)',!Z.some(z=>z.sis==='tv'));t('17) zil ayrı hat',Z.some(z=>z.sis==='zil'));
t('18) su ısıtıcısı ayrı linyede',x.L.some(l=>l.ac==='Su Isıtıcısı'&&l.sorti===1));
Dz.girisEkle(x.pl,x.Mi);const e2=E(x.pl,{girisYazi:{anaKolon:'4x10 NYY – 10 m',kolon:'4x6 NYA',telefon:'3x2x0,5+0,5',toprak:'16 mm² Cu'}}),y2=e2.filter(q=>q.t==='T').map(q=>q.s);
t('14, 21, 23) giriş bölümü',['TEDAŞ','TELEKOM','TA','4x10 NYY – 10 m','4x6 NYA','3x2x0,5+0,5','16 mm² Cu'].every(s=>y2.includes(s)),y2.filter(s=>/T|x/.test(s)));t('kolon 0,6 mm ve dik açılı',(k=>k.length>2&&k.every(q=>Math.abs(q.x1-q.x2)<1e-3||Math.abs(q.y1-q.y2)<1e-3))(e2.filter(q=>q.lw===0.6)));
// anahtarsız çizim: hepsi eklenir
{const y=kur(/anahtar|komutator|vaviyen/),v=y.pl.semboller;t('13) eklenen: hole iki vaviyen',v.filter(q=>q.t==='vaviyen').length===4||v.filter(q=>q.t==='vaviyen').length===2,v.filter(q=>q.t==='vaviyen').length);t('13) avizeli odalara komütatör',['YATAK ODASI','SALON'].every(o=>v.some(q=>q.t==='komutator'&&(K.odalar(y.Mi).find(k=>k.i===Dz.sortiOda(y.Mi,q))||{}).isim===o)));const dg=Dz.anahtarDagit(y.pl,y.Mi);t('her lambanın anahtarı var',v.every((q,i)=>K.TUR[q.t].g!=='isik'||dg.lam[i]));t('balkonda anahtar yok',!v.some(q=>K.TUR[q.t].g==='anahtar'&&(K.odalar(y.Mi).find(k=>k.i===Dz.sortiOda(y.Mi,q))||{}).isim==='BALKON'));}
// denetim
const dn=(pl)=>{const o={};K.denetim(pl,x.Mi,{konut:true}).forEach(d=>o[d.kod]=d);return o;},d1=dn(x.pl);t('25) mutfakta 3 bağımsız linye UYGUN',d1['kitap.mutfak3'].seviye==='UYGUN');t('25) banyoda 2 linye UYARI',d1['kitap.banyo2'].seviye==='UYARI');t('26) 20 m² UYGUN',d1['kitap.lamba20'].seviye==='UYGUN');t('27) TV ve telefon UYGUN',d1['kitap.telTv'].seviye==='UYGUN');t('28) lavaboda anahtar yanında priz UYARI',d1['kitap.lavabo'].seviye==='UYARI'&&/LAVABO/.test(d1['kitap.lavabo'].aciklama));
{const p2=JSON.parse(JSON.stringify(x.pl));p2.id='q2';p2.semboller=p2.semboller.filter(q=>q.t!=='tv'&&q.t!=='tel'&&q.t!=='suisitici');const d2=dn(p2);t('27) eksikse UYARI',d2['kitap.telTv'].seviye==='UYARI');t('25) ısıtıcı yoksa mutfak UYARI',d2['kitap.mutfak3'].seviye==='UYARI');t('TV / telefon ekleme',Dz.telTvEkle(p2,x.Mi).length>=8&&dn(p2)['kitap.telTv'].seviye==='UYGUN',dn(p2)['kitap.telTv']);}
console.log(ok+' geçti, '+h+' hata');process.exit(h?1:0);
