process.chdir(__dirname);
// v199: DXF sembol blokları → tesisat planı sembolleri; yazıdan cihaz (F, BM, ÇM, KM); daire ayırma; linye bölme
const fs=require('fs'),CS=require('./cizim_sembol.js'),P=require('./plan.js'),K=require('./kat.js');
let g0=0,h=0;const t=(a,ok,x)=>{if(ok)g0++;else{h++;console.log('HATA',a,x===undefined?'':JSON.stringify(x))}};
for(const [ad,b] of [['PRIZ','priz'],['Topraklı Priz','priz'],['ETANJ PRIZ','etanj'],['3FAZLI PRIZ','priz3'],['3Fazlı','priz3'],['Banyo Armatür','lamba'],['LAMBA','lamba'],['APLİK','aplik'],['Etanj Armatür','etanjL'],['ANAHTAR','anahtar'],['Vaviyen','komutator'],
  ['FIRIN','firin'],['Fırın Prizi','firin'],['BULASIK','bulasik'],['BULAŞIK MAK','bulasik'],['ÇAMAŞIR','camasir'],['CAMASIR','camasir'],['ÇAMAŞIR KURUTMA','kurutma'],['KURUTMA','kurutma'],['PANO','pano'],['ZAYIF AKIM PANO',''],['DUMAN DEDEKTÖRÜ',''],['X17',null],['KAPI90',null]])
  t('blok '+ad,CS.turBul(ad,'0')===b,CS.turBul(ad,'0'));
t('ad tanınmazsa katman',CS.turBul('A','2-Priz')==='priz'&&CS.turBul('K1','1-Lamba')==='lamba');
for(const [s,b] of [['F','firin'],['BM','bulasik'],['B.M.','bulasik'],['ÇM','camasir'],['CM','camasir'],['Ç.M','camasir'],['KM','kurutma'],['Fırın','firin'],['BULAŞIK MAK.','bulasik'],['Çamaşır Makinesi','camasir'],['kurutma mak','kurutma'],['ÇAMAŞIR KURUTMA','kurutma'],
  ['cm',null],['km',null],['T',null],['K',null],['O',null],['12',null],['MUTFAK',null],['FAZ',null],['BULAŞIK MAKİNESİ YERİ DEĞİŞECEK',null]])
  t('yazı '+s,CS.etiketTur(s)===b,CS.etiketTur(s));
t('P.tahmin çamaşır kurutma',P.tahmin('CAMASIR_KURUTMA','')==='kurutma');
const g=P.oku(fs.readFileSync('altin/dxf/v199_iki_daire.dxf'),{geometri:true}),ta=CS.tara(g,{});
t('blok listesi',ta.bloklar.length===6&&ta.esle.PRIZ==='priz'&&ta.esle.PANO==='pano'&&ta.bloklar.find(b=>b.ad==='X17').bilinmiyor,ta.bloklar);
t('daire katmanı bulundu',ta.daireKatman==='DAIRE_SINIR',ta.daireKatman);
t('seçim hatırlanır',CS.tara(g,{X17:'spot'}).esle.X17==='spot');
const g2=CS.ayikla(g,ta.esle,ta.daireKatman);
t('sembol ve sınır çizgileri mimariden çıktı',g2.cizgiler.every(c=>['DUVAR','KAPI','ELK'].includes(c[4]))&&g2.cizgiler.filter(c=>c[4]==='ELK').length>0&&g2.cizgiler.filter(c=>c[4]==='ELK').length<30,g2.cizgiler.filter(c=>c[4]==='ELK').length);
const M=K.mimariHazirla(g2),r=CS.coz(g,{esle:ta.esle,mod:'sinir',daireKatman:ta.daireKatman,f:M.f,yaricap:1,adlar:[]});
t('iki daire, adlarıyla',r.gruplar.map(x=>x.ad).join()==='D-1,D-2',r.gruplar.map(x=>x.ad));t('dışarıdaki priz alınmadı',r.disarida===1,r.disarida);
const [a,b]=r.gruplar;
t('D-1: 9 priz + fırın, bulaşık, çamaşır',a.sayim.priz===9&&a.sayim.firin===1&&a.sayim.bulasik===1&&a.sayim.camasir===1&&!a.sayim.kurutma,a.sayim);
t('D-2: kurutma ve klima',b.sayim.kurutma===1&&b.sayim.klima===1&&b.sayim.priz===9,b.sayim);t('panolar',a.pano&&b.pano&&a.panoFazla===0);
t('doğru prizler çevrildi',JSON.stringify(a.etiket.liste.map(e=>[e.s,e.x,e.y]).sort())===JSON.stringify([['BM',980,600],['F',980,480],['ÇM',900,780]]),a.etiket.liste);
t('kapalıyken yazı kullanılmaz',CS.coz(g,{esle:ta.esle,mod:'tek',etiket:false,f:M.f}).gruplar[0].sayim.priz===26,CS.coz(g,{esle:ta.esle,mod:'tek',etiket:false,f:M.f}).gruplar[0].sayim);
// belirsiz ve eşsiz yazı
{const s=[{t:'priz',x:0,y:0},{t:'priz',x:100,y:0}],e=CS.etiketle(s,[{s:'F',x:48,y:0,h:0}],100);t('iki prize yakın yazı şüpheli',e.liste.length===1&&e.liste[0].supheli&&s.filter(q=>q.t==='firin').length===1,e);}
{const s=[{t:'priz',x:0,y:0},{t:'priz',x:300,y:0}],e=CS.etiketle(s,[{s:'F',x:10,y:0,h:0},{s:'BM',x:900,y:0,h:0}],100);t('uzak yazı eşleşmez, bildirilir',!e.liste[0].supheli&&e.bos.join()==='BM'&&s[1].t==='priz',e);}
{const s=[{t:'priz',x:0,y:0},{t:'priz',x:60,y:0}],e=CS.etiketle(s,[{s:'BM',x:62,y:5,h:0},{s:'F',x:20,y:5,h:0}],100);t('iki yazı iki ayrı prize',s[0].t==='firin'&&s[1].t==='bulasik',e);}
{const s=[{t:'firin',x:0,y:0},{t:'priz',x:50,y:0}];CS.etiketle(s,[{s:'F',x:5,y:5,h:0}],100);t('fırın bloğunun yanındaki F başka prizi çevirmez',s[1].t==='priz');}
{const x=CS.coz({semboller:[{ad:'PRIZ',x:0,y:0,attr:{TUR:'BM'}},{ad:'PRIZ',x:9,y:0,attr:{},ic:['F']}],yazilar:[],poligonlar:[],kap:{}},{esle:{PRIZ:'priz'},mod:'tek',f:1}).gruplar[0];t('blok niteliği ve blok içi yazı',x.sayim.bulasik===1&&x.sayim.firin===1,x.sayim);}
// plana taşıma, linyeleme, yükleme tablosu
for(const x of r.gruplar){const Mx=K.mimariHazirla(CS.kirp(g2,x.poly,0.6/M.f),M.birim),pl={id:x.ad,H:2.8,pay:10,stil:'proje',semboller:[]};const p=CS.tasi(x.pano,Mx);K.yasla(Mx,p);pl.pano=p;
  x.sem.forEach(q=>{const s=CS.tasi(q,Mx);K.yasla(Mx,s);pl.semboller.push(s);});
  t(x.ad+' semboller plan içinde',pl.semboller.every(s=>s.x>=0&&s.y>=0&&s.x<=Mx.W+0.01&&s.y<=Mx.H+0.01)&&Mx.W<11,[Mx.W,Mx.H]);
  K.otoLinye(pl,Mx,{aydEnAz:2});const H=K.hatlar(pl,{},Mx),n=k=>H.filter(q=>q.aciklama===k);
  t(x.ad+' her cihaz ayrı linye',n('Fırın').length===1&&n('Bulaşık Makinesi').length===1&&n('Çamaşır Makinesi').length===1&&n('Kurutma Makinesi').length===(x.ad==='D-2'?1:0),H.map(q=>q.aciklama));
  t(x.ad+' priz linyeleri 9 sorti, en çok 7, tek prizlik yok',n('Priz').reduce((s,q)=>s+ +q.adet,0)===9&&n('Priz').every(q=>+q.adet>=2&&+q.adet<=7),n('Priz').map(q=>q.adet));
  t(x.ad+' konutta iki aydınlatma linyesi',n('Aydınlatma').length===2&&n('Aydınlatma').reduce((s,q)=>s+ +q.adet,0)===4,n('Aydınlatma').map(q=>q.adet));
  t(x.ad+' linye numaraları kesintisiz',[...new Set(pl.semboller.map(s=>s.l))].sort((c,d)=>c-d).every((q,i)=>q===i+1));
  t(x.ad+' mesafeler dolu',H.every(q=>+q.mesafe>0&&+q.mesafe<60),H.map(q=>q.mesafe));}
console.log(g0+' geçti, '+h+' hata');process.exit(h?1:0);
