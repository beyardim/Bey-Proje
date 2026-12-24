// v206: Orta Gerilim (trafo merkezi) hesabı. Beklenen değerler kaynak örneklerinden: MEGEP YG Tesis Proje (310 kW), İTÜ topraklama notu (örnek 22), TEDAŞ pano tablosu.
const O=require('./og.js'),fs=require('fs');let ok=0,h=0;
const d=(ad,k,e)=>{if(k)ok++;else{h++;console.log('HATA',ad,e===undefined?'':JSON.stringify(e));}};
const y=(a,b,t)=>Math.abs(a-b)<=t;
let R=O.hesapla({talepKW:'310',cos:'0,97'});
d('MEGEP: 319,6 kVA',y(R.gereken,319.6,0.05),R.gereken);d('MEGEP: 400 kVA',R.S===400);d('MEGEP: 2(3x150+70)',R.kablo.n===2&&R.kablo.S===150&&R.kablo.N===70,R.kablo);d('OG sigorta 16 A',R.ogSig===16);
d('Akımlar 6,69 / 577,4',y(R.I1,6.69,0.01)&&y(R.I2,577.35,0.1));d('Pano 400: 630 A, 600/5',R.salter===630&&R.pano[3]==='600/5');d('Kısa devre 400 kVA ~15 kA',y(R.ik2,15,1),R.ik2);
R=O.hesapla({trafo:400,reOlcum:2});d('İTÜ örnek 22: 995 A, 1,99 kV',y(R.IE,995,2)&&y(R.UE,1990,5),[R.IE,R.UE]);d('4UTp altında: uyarı',R.kont.some(q=>q.sev==='UYARI'&&/M ek önlem/.test(q.acik)));
R=O.hesapla({trafo:400,reOlcum:3});d('4UTp üstünde: kritik',R.kont.some(q=>q.sev==='KRİTİK'&&q.ad==='Koruma topraklaması'));
R=O.hesapla({trafo:400,reOlcum:0.8});d('2UTp altında: uygun',R.kont.some(q=>q.sev==='UYGUN'&&q.ad==='Koruma topraklaması'));
R=O.hesapla({trafo:630});d('Direk tipi 630: kritik',R.kont.some(q=>q.sev==='KRİTİK'&&q.ad==='Merkez tipi'));d('630 sigorta varsayım',R.ogSigDurum==='varsayım'&&R.varsayim.includes('OG sigortası'));
R=O.hesapla({trafo:160,talepKW:310});d('Yetersiz trafo: kritik',R.kont.some(q=>q.sev==='KRİTİK'&&q.ad==='Trafo gücü'));d('160 kVA direk tipi pano',R.panoTip==='direk tipi');
d('Boş form açıklama verir',!!O.hesapla({}).eksik);d('1600 kVA üstü açıklama',/birden fazla/.test(O.hesapla({talepKW:3000}).eksik));d('Sıfır özdirenç açıklama',!!O.hesapla({trafo:400,rho:'0'}).eksik);
for(const s of O.GUC)for(const un of O.UN)for(const tip of['direk','kosk'])for(const tt of['ayri','birlesik']){const r=O.hesapla({trafo:s,Un:un,tip,topTip:tt,ogKablo:true}),j=JSON.stringify([r.bolum,r.kont,r.malzeme,O.sema(r,'x')]);if(/NaN|Infinity|undefined|null/.test(j)){d('bozuk değer '+s+' '+un+' '+tip,false,j.match(/.{60}(NaN|Infinity|undefined|null).{40}/));}else ok++;
 if(!r.bolum.every(b=>b.s.every(q=>q.kaynak||q.islem)))d('kaynaksız satır',false);if(r.ogSig?r.ogSig<r.I1*1.4:!r.kont.some(q=>q.sev==='KRİTİK'&&q.ad==='OG koruması'))d('sigorta küçük '+s+' '+un,false,[r.ogSig,r.I1]);if(r.salter<r.I2)d('şalter küçük',false);}
const t10=O.toprak(100,2,0.02,4,10),t1=O.toprak(100,2,0.02,4,1);d('Tek çubuk 47,7 Ω',y(t1.R,47.68,0.05),t1.R);d('Çubuk arttıkça azalır, ideal paralelden büyük',t10.R<t1.R&&t10.R>1/(10/t10.R1+1/t10.Rs));
d('Ondalık virgül ve nokta',O.num('0,97')===0.97&&O.num('34.5')===34.5&&O.num('1.250,5')===1250.5);
const H=fs.existsSync('tuelsan_proje.html')?fs.readFileSync('tuelsan_proje.html','utf8'):'';d('Üçüncü kart ve sayfa derlemede',/data-ana-git="og"/.test(H)&&/id="ogSayfa"/.test(H)&&/TuelsanOG = api/.test(H));
console.log(ok+' geçti, '+h+' kaldı');process.exit(h?1:0);
