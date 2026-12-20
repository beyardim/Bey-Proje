process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
// veri katmanı: kimlikler, sürüm 1 → 2 göçü, tekrarlı kat kopyaları
const V=require('./veri.js'),C=require('./calc.js'),fs=require('fs');let ok=0,hata=0;const t=(ad,k)=>{if(k){ok++;}else{hata++;console.log('HATA:',ad);}};
const hat=(a,n,g)=>({aciklama:a,adet:String(n||''),guc:String(g||''),sigorta:'',egri:'',mesafe:'',faz:''});
const P={ad:'göç',aboneler:[{ad:'D-1',kat:'Zemin',hatlar:[hat('Priz',5)]},{ad:'D-2',kat:'1. Kat',hatlar:[hat('Priz',5)],altPanolar:[{ad:'D-2.1',hatlar:[hat('Priz',3)]}]},{ad:'D-3',kat:'2. Kat',hatlar:[]}],
 mevcutlar:[{ad:'M-1',kurulu:'9000'}],tplan:{planlar:[{id:'p1',ad:'Plan A',aboneI:'1',semboller:[{t:'priz',x:1,y:1}]},{id:'p2',ad:'Plan B',aboneI:'1:0',semboller:[]}]},
 zayif:{d:{'0':{data:'4'},'2':{tv:'2'}},da:{'1_0':{data:'1'}},dm:{'0':{data:'2'}}},ges:{abone:'2'}};
const g=V.goc(P);
t('sürüm 2',P.surum===2&&g.degisti);t('abone uid',P.aboneler.every(a=>a.uid));t('hat uid',P.aboneler[1].hatlar[0].uid&&P.aboneler[1].altPanolar[0].hatlar[0].uid);t('alt uid',P.aboneler[1].altPanolar[0].uid);
t('sembol id',P.tplan.planlar[0].semboller[0].id);t('plan hedef',P.tplan.planlar[0].hedef===P.aboneler[1].uid&&!('aboneI' in P.tplan.planlar[0]));
t('alt hedef',P.tplan.planlar[1].hedef===P.aboneler[1].uid+'/'+P.aboneler[1].altPanolar[0].uid);
t('zayif.d',P.zayif.d[P.aboneler[0].uid].data==='4'&&P.zayif.d[P.aboneler[2].uid].tv==='2'&&!P.zayif.d['0']);
t('zayif.da',P.zayif.da[P.aboneler[1].uid+'/'+P.aboneler[1].altPanolar[0].uid].data==='1');t('zayif.dm',P.zayif.dm[P.mevcutlar[0].uid].data==='2');
t('ges',P.ges.aboneUid===P.aboneler[2].uid&&!('abone' in P.ges));
// yeniden sıralama: bağlar bozulmaz
const d2=P.aboneler[1];P.aboneler.reverse();t('sıra sonrası hedef',V.hedefCoz(P,P.tplan.planlar[0].hedef).a===d2);t('sıra sonrası alt',V.hedefCoz(P,P.tplan.planlar[1].hedef).al===d2.altPanolar[0]);
// ikinci göç değişiklik yapmaz
const j=JSON.stringify(P);const g2=V.goc(P);t('tekrar göç yok',!g2.degisti&&JSON.stringify(P)===j);
// çift kimlik düzeltilir
P.aboneler.push(JSON.parse(JSON.stringify(P.aboneler[0])));V.kimlikVer(P);t('çift uid düzeldi',new Set(P.aboneler.map(a=>a.uid)).size===P.aboneler.length);
// tekrarlı kat
const Q={aboneler:[{ad:'D-3',kat:'1. Kat',cins:'KONUT',hatlar:[hat('Priz',5)],katTanim:'k1'},{ad:'D-4',kat:'1. Kat',cins:'KONUT',hatlar:[],katTanim:'k1'},{ad:'ORTAK',cins:'ORTAK ALAN',hatlar:[]}],katlar:[{id:'k1',ad:'Normal',tip:'Normal',bas:'1. Kat',sayi:'3'}]};
V.goc(Q);V.katSenkron(Q,C.KATLAR,C.katKatlari);t('kopya sayısı',Q.aboneler.length===7);t('kopya adları',Q.aboneler.map(a=>a.ad).join()==='D-3,D-4,D-5,D-6,D-7,D-8,ORTAK');
const uids=Q.aboneler.map(a=>a.uid);Q.katlar[0].sayi='3';V.katSenkron(Q,C.KATLAR,C.katKatlari);t('kopya kimliği kalıcı',Q.aboneler.map(a=>a.uid).join()===uids.join());
Q.aboneler[0].hatlar[0].guc='2000';V.katSenkron(Q,C.KATLAR,C.katKatlari);t('şablon değişikliği kopyada',Q.aboneler[2].hatlar[0].guc==='2000'&&Q.aboneler[2].hatlar[0].uid!==Q.aboneler[0].hatlar[0].uid);
Q.katlar[0].sayi='2';V.katSenkron(Q,C.KATLAR,C.katKatlari);t('kat azalınca kopya silinir',Q.aboneler.length===5);
t('doğrulama temiz',V.dogrula(Q).length===0);Q.aboneler.splice(0,1);t('sahipsiz kopya bulunur',V.dogrula(Q).some(s=>/şablonu silinmiş/.test(s.not)));
// gerçek projeler (varsa): göç sonrası hesap aynı
if(!fs.existsSync('altin/yerel'))console.log('ATLANDI gerçek projelerde göç denetimi (altin/yerel yok: kullanıcı verisi, yalnız yerelde)');
for(const f of (fs.existsSync('altin/yerel')?fs.readdirSync('altin/yerel'):[])){const X=JSON.parse(fs.readFileSync('altin/yerel/'+f));const R1=JSON.stringify(C.hesapla(X).icmal);V.goc(X);t('göç sonrası icmal aynı '+f,JSON.stringify(C.hesapla(X).icmal)===R1);}
// plan linyesi ↔ yükleme satırı bağı
{ const P = { aboneler: [{ uid: 'a1', ad: 'D1', hatlar: [{ uid: 'h1' }, { uid: 'h2' }] }], tplan: { planlar: [{ id: 'p1', ad: 'Kat', hedef: 'a1', linyeHat: { 1: 'h1', 2: 'h2' } }] } };
  t('linye bağı sağlam', V.dogrula(P).length === 0);
  P.aboneler[0].hatlar.pop(); const d = V.dogrula(P); t('silinen linye satırı yakalanır', d.length === 1 && /L2/.test(d[0].not), JSON.stringify(d)); }
// v134: kopyayı şablondan ayırma ve geri bağlama
{ const R={aboneler:[{ad:'D-1',kat:'1. Kat',cins:'KONUT',hatlar:[hat('Priz',5)],katTanim:'k1'}],katlar:[{id:'k1',ad:'Normal',tip:'Normal',bas:'1. Kat',sayi:'3'}]};
  V.goc(R);V.katSenkron(R,C.KATLAR,C.katKatlari);t('ayırma öncesi 3 daire',R.aboneler.length===3);
  const k2=R.aboneler.find(a=>a.kat==='2. Kat'),uid2=k2.uid,ad2=k2.ad;
  k2.ayrik={k:k2.kopya.k,f:k2.kopya.f};delete k2.kopya;k2.hatlar[0].guc='3500';k2.hatlar.push(hat('Klima',1));
  V.katSenkron(R,C.KATLAR,C.katKatlari);
  t('ayrılan daire yeniden üretilmez (sayı aynı)',R.aboneler.length===3,R.aboneler.map(a=>a.ad+'/'+a.kat).join());
  const a2=R.aboneler.find(a=>a.uid===uid2);t('ayrılan dairedeki değişiklik korunur',a2&&a2.hatlar.length===2&&a2.hatlar[0].guc==='3500');
  t('ayrılan daire adını ve katını korur',a2&&a2.ad===ad2&&a2.kat==='2. Kat');
  R.aboneler[0].hatlar[0].guc='2100';V.katSenkron(R,C.KATLAR,C.katKatlari);
  t('şablon değişikliği ayrılana yansımaz',a2.hatlar[0].guc==='3500'&&R.aboneler.find(a=>a.kat==='3. Kat').hatlar[0].guc==='2100');
  t('ayrılan daire çift sayım uyarısı vermez',V.katCakisma(R,C.katKatlari).length===0);
  t('ayrılan daireyle doğrulama temiz',V.dogrula(R).length===0,JSON.stringify(V.dogrula(R)));
  a2.kopya={k:a2.ayrik.k,f:a2.ayrik.f};delete a2.ayrik;V.katSenkron(R,C.KATLAR,C.katKatlari);
  const g=R.aboneler.find(a=>a.uid===uid2);t('geri bağlanınca kimlik korunur, şablondan yeniden üretilir',R.aboneler.length===3&&g&&g.kopya&&g.hatlar.length===1&&g.hatlar[0].guc==='2100'); }
// v135: tek kat numarası fonksiyonu (veri.js katNumara) ve çatı bölgesi
{ const KN=V.katNumara, beklenen=[['Bodrum 2',-2],['Bodrum 1',-1],['Bodrum',-1],['Zemin',0],['Asma Kat',0.5],['1. Kat',1],['12. Kat',12],['Çatı',99],['3',3],['',null]];
  beklenen.forEach(([k,b])=>t('katNumara '+JSON.stringify(k)+' = '+b,KN(k)===b,KN(k)));
  t('şema bandı: numarasız bodrum −1,5',KN('Bodrum',{ayir:true})===-1.5&&KN('Bodrum 1',{ayir:true})===-1);
  t('plan yazısında alan değeri kat sanılmaz',KN('5.7 m²',{metin:true})===null&&KN('2. NORMAL KAT PLANI',{metin:true})===2&&KN('CATI PLANI',{metin:true})===99);
  t('calc ve tesisat planı aynı fonksiyonu kullanır',C.katKatlari&&KN('2. Kat')===2);
  const K=require('./kat.js'),kutu=(x,y,w,h)=>[[x,y,x+w,y],[x+w,y,x+w,y+h],[x+w,y+h,x,y+h],[x,y+h,x,y]],sg=[];
  [...kutu(0,0,10,8),...kutu(0.2,0.2,9.6,7.6),...kutu(30,0,10,8),...kutu(30.2,0.2,9.6,7.6)].forEach(q=>sg.push(q[0],q[1],q[2],q[3],0));
  const B=K.bolgeler({seg:new Float64Array(sg),katmanlar:[{ad:'DUVAR',n:sg.length/5}],yazilar:[{s:'2. KAT PLANI',x:3,y:-2,h:0.5},{s:'ÇATI PLANI',x:33,y:-2,h:0.5}],W:40,H:10,birim:'m',f:1});
  t('çatı bölgesi en üst katın bir üstü (2. kat → 3; önceden 9)',B.length===2&&B[0].kat===2&&B[1].kat===3,JSON.stringify(B.map(b=>b.kat))); }
console.log(ok+' geçti, '+hata+' hata');process.exitCode=hata?1:0;
