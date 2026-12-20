// v196: ana topraklama iletkeni otomatik kesit, il/ilçe verisi, "Tümünü seç" düğmesi
const fs=require('fs'),vm=require('vm');let g=0,h=0;const t=(a,ok,x)=>{if(ok)g++;else{h++;console.log('HATA',a,x===undefined?'':JSON.stringify(x))}};
const C=require('./calc.js');const P=f=>JSON.parse(fs.readFileSync('altin/projeler/'+f));
let R=C.hesapla(P('01_ornek.json'));t('küçük proje 16 mm² otomatik',R.ayar.peKesit===16&&R.ayar.peTemel.girilen===null,R.ayar.peTemel);
R=C.hesapla(P('02_buyuk_apartman.json'));t('4x95 ana besleme → 50 mm²',R.ayar.peKesit===50,R.ayar.peTemel);
const k=a=>R.kontrol.filter(x=>x.ad==='Ana topraklama iletkeni kesiti')[0]||{};
t('otomatik değer UYGUN',k().seviye==='UYGUN',k());
let Q=P('02_buyuk_apartman.json');Q.ayar=Object.assign({},Q.ayar,{peKesit:'16'});R=C.hesapla(Q);t('16 elle, 95 mm² fazda UYARI',k().seviye==='UYARI'&&R.ayar.peKesit===16,k());
Q=P('01_ornek.json');Q.ayar=Object.assign({},Q.ayar,{peDoseme:'Çıplak bakır'});R=C.hesapla(Q);t('çıplak bakır otomatik 25',R.ayar.peKesit===25,R.ayar.peTemel);
Q.ayar.peKesit='16';R=C.hesapla(Q);t('çıplak bakır 16 elle KRİTİK',k().seviye==='KRİTİK',k());
Q=P('01_ornek.json');Q.ayar=Object.assign({},Q.ayar,{peKesit:'25'});R=C.hesapla(Q);t('elle 25 korunur',R.ayar.peKesit===25&&k().seviye==='UYGUN',k());

const box={window:{}};vm.runInNewContext(fs.readFileSync('il_ilce.js','utf8'),box);const T=box.window.TR_IL_ILCE;
t('81 il',Object.keys(T).length===81,Object.keys(T).length);t('973 ilçe',Object.values(T).reduce((a,b)=>a+b.length,0)===973);
t('Kocaeli 12 ilçe, İzmit var',T.Kocaeli&&T.Kocaeli.length===12&&T.Kocaeli.includes('İzmit'),T.Kocaeli);
t('Sakarya Serdivan var',T.Sakarya&&T.Sakarya.includes('Serdivan'));t('İstanbul 39 ilçe',T['İstanbul'].length===39);
t('il sırası Türkçe',Object.keys(T).slice(0,4).join()==='Adana,Adıyaman,Afyonkarahisar,Ağrı',Object.keys(T).slice(0,4));
const html=fs.readFileSync('tuelsan_proje.html','utf8');t('derlemede il listesi',html.includes('window.TR_IL_ILCE'));
t('derlemede Tümünü seç',html.includes("data-act=\"hesapSecTum\"")||html.includes('hesapSecTum'));
t('index.html = tuelsan_proje.html',fs.existsSync('index.html')&&fs.readFileSync('index.html','utf8')===html);
console.log(g+' geçti, '+h+' hata');process.exit(h?1:0);
