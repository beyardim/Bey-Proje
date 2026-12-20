const H=require('./agbhat.js');let ok=0,say=0;const t=(a,k,e)=>{say++;if(k)ok++;else console.log('HATA',a,e===undefined?'':JSON.stringify(e));};
const yak=(a,b,e)=>Math.abs(a-b)<(e||1e-6);
const parsel=[[100,100],[500,100],[500,400],[100,400]],o=0.05;   // 400×300 px = 20 × 15 m
// hat: dışarıdan (0,250) → parsel içine (300,250): 100 px dışarıda, 200 px içeride
let ay=H.ayir([[0,250],[300,250]],parsel);t('ayir: dışı 100 / içi 200 px',yak(ay.dis,100)&&yak(ay.ic,200),ay);
ay=H.ayir([[0,250],[600,250]],parsel);t('ayir: parseli baştan başa kesen hat (dış 100+100, iç 400)',yak(ay.dis,200)&&yak(ay.ic,400),ay);
ay=H.ayir([[0,50],[0,250],[50,250]],parsel);t('ayir: tamamı dışarıda',yak(ay.dis,250)&&yak(ay.ic,0),ay);
t('uzunluk',yak(H.uzunluk([[0,0],[30,40],[30,100]]),110));
const Z={parsel:parsel,olcek:o,direk:[0,250],kablo:[],kofre:null};
const on=H.oner(Z,o);t('öneri: kofre sol kenara yakın, içeride',on&&on.kofre[0]>100&&on.kofre[0]<100+0.5/o+1e-6&&yak(on.kofre[1],250,1e-3)&&on.kablo.length===0,on);
Z.kofre=on.kofre;const rt=H.hat(Z);ay=H.ayir(rt,parsel);t('öneri sonrası: parsel dışı ≈ 100 px, içi ≈ 10 px (0,5 m)',yak(ay.dis,100,1e-6)&&yak(ay.ic,10,1e-6),ay);
t('öneri: direk yoksa null',H.oner({parsel:parsel,olcek:o},o)===null);
// direk yerleşimi: 100 m hat (2000 px) açıklık 40 m → 2 ara direk; dönüş varsa dönüşte de direk
const d1=H.direkler([[0,0],[2000,0]],o,40);t('direkler: 100 m / 40 m → 2 ara direk (33,3 m aralık)',d1.length===2&&yak(d1[0][0],2000/3,1e-2),d1);
const d2=H.direkler([[0,0],[400,0],[400,400]],o,40);t('direkler: 20 m + 20 m, dönüşte 1 direk',d2.length===1&&yak(d2[0][0],400)&&yak(d2[0][1],0),d2);
t('direkler: açıklık sınırı tam 40 m ise bölünmez',H.direkler([[0,0],[800,0]],o,40).length===0);
// malzeme
const G={tip:'YERALTI',kablo:'NYY',kesitYazi:'4x35',sigorta:100,kA:'10 kA'},Zm={parsel:parsel,olcek:o,direk:[0,250],kablo:[[300,250]],kofre:[300,300]};
let m=H.malzeme(G,Zm,{pay:5});t('malzeme: ölçüldü, kablo 1.05 × (15+2.5) m',m.olculdu&&yak(m.L,15+2.5,1e-9)&&m.satir[0][1]==='18,4'&&/NYY 4x35/.test(m.satir[0][0]),m.satir[0]);
t('malzeme: yeraltı → boru + ikaz bandı, direk yok',m.satir.some(s=>/Koruge boru/.test(s[0]))&&m.satir.some(s=>/ikaz/.test(s[0]))&&!m.satir.some(s=>/Ara direk/.test(s[0])));
m=H.malzeme(Object.assign({},G,{tip:'HAVAİ'}),Object.assign({direkler:[[1,1],[2,2]]},Zm),{});t('malzeme: havai → ara direk 2 ad, boru yok',m.satir.some(s=>/Ara direk/.test(s[0])&&s[1]==='2')&&!m.satir.some(s=>/Koruge boru/.test(s[0])));
t('malzeme: ölçek yoksa boş',H.malzeme(G,{parsel:parsel,direk:[0,0],kofre:[1,1]},{}).olculdu===false);
// kontroller
const kom=[[500,100],[900,100],[900,400],[500,400],[500,100]];
let kz={parsel:parsel,olcek:o,direk:[0,250],kablo:[[700,250]],kofre:[700,300],acik:[{k:'parsel',p:kom}]};
let w=H.kontrol(kz);t('kontrol: komşu parselden geçiş (250 px = 12,5 m)',w.some(s=>/komşu parselden 12,5 m/.test(s)),w);
kz={parsel:parsel,olcek:o,direk:[0,250],kablo:[],kofre:[40,250]};w=H.kontrol(kz);t('kontrol: kofre 60 px = 3 m dışarıda uyarı',w.some(s=>/Kofre parsel sınırının 3,0 m dışında/.test(s)),w);
kz={parsel:parsel,olcek:o,direk:[300,250],kablo:[],kofre:[110,250]};w=H.kontrol(kz);t('kontrol: direk parsel içinde uyarı',w.some(s=>/parselin içinde/.test(s)),w);
t('kontrol: temiz hat uyarısız',H.kontrol({parsel:parsel,olcek:o,direk:[0,250],kablo:[],kofre:[110,250]}).length===0);
// v189: kablo payı varsayılan 0, koruge boru
{const m0=H.malzeme(G,Zm,{});
const k=m0.satir[0],b=m0.satir.find(s=>/Koruge/.test(s[0]));
t('malzeme: varsayılan pay yok (kablo boyu = çizim boyu)',Math.abs(m0.Lp-m0.L)<1e-9&&!/%/.test(k[3]),k);
t('malzeme: koruge boru yeraltı hattın tamamı',!!b&&b[1]===k[1],b);
const m5=H.malzeme(G,Zm,{pay:5});t('malzeme: pay girilirse eklenir',m5.Lp>m5.L&&/%5 pay/.test(m5.satir[0][3]));}
console.log(ok+' geçti, '+(say-ok)+' hata');