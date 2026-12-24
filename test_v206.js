// v206: Orta Gerilim (trafo merkezi) hesabı. Beklenen değerler kaynak örneklerinden: MEGEP YG Tesis Proje (310 kW), İTÜ topraklama notu (örnek 22), TEDAŞ pano tablosu.
const O=require('./og.js'),fs=require('fs');let ok=0,h=0;
const d=(ad,k,e)=>{if(k)ok++;else{h++;console.log('HATA',ad,e===undefined?'':JSON.stringify(e));}};
const y=(a,b,t)=>Math.abs(a-b)<=t;
let R=O.hesapla({talepKW:'310',cos:'0,97'});
d('MEGEP: 319,6 kVA',y(R.gereken,319.6,0.05),R.gereken);d('MEGEP: 400 kVA',R.S===400);d('MEGEP: 2(3x150+70)',R.kablo.n===2&&R.kablo.S===150&&R.kablo.N===70,R.kablo);d('OG sigorta 16 A',R.ogSig===16);
d('Akımlar 6,69 / 577,4',y(R.I1,6.69,0.01)&&y(R.I2,577.35,0.1));d('Pano 400: 630 A, 600/5',R.salter===630&&R.pano[3]==='600/5');d('Kısa devre 400 kVA (uk %4,5) 13,8 kA, pano sınırı 15 altında',y(R.ik2,13.84,0.1)&&R.ik2<15,R.ik2);
R=O.hesapla({trafo:400,reOlcum:2});d('İTÜ örnek 22: 995 A, 1,99 kV',y(R.IE,995,2)&&y(R.UE,1990,5),[R.IE,R.UE]);d('4UTp altında: uyarı',R.kont.some(q=>q.sev==='UYARI'&&/M ek önlem/.test(q.acik)));
R=O.hesapla({trafo:400,reOlcum:3});d('4UTp üstünde: kritik',R.kont.some(q=>q.sev==='KRİTİK'&&q.ad==='Koruma topraklaması'));
R=O.hesapla({trafo:400,reOlcum:0.8});d('2UTp altında: uygun',R.kont.some(q=>q.sev==='UYGUN'&&q.ad==='Koruma topraklaması'));
R=O.hesapla({trafo:630});d('Direk tipi 630: kritik',R.kont.some(q=>q.sev==='KRİTİK'&&q.ad==='Merkez tipi'));d('630 sigorta varsayım',R.ogSigDurum==='varsayım'&&R.varsayim.includes('OG sigortası'));
for(const [q,un,b,uk,p0,pk] of [[100,34.5,'Yzn11',4.5,170,1375],[160,34.5,'Dyn11',4.5,242,1925],[400,15.8,'Dyn11',4,430,3250],[1600,34.5,'Dyn11',6,1380,13200]]){const r=O.hesapla({trafo:q,Un:un,tip:'kosk'});d('99-032.E '+q,r.baglanti===b&&r.uk===uk&&r.pk===pk,[r.baglanti,r.uk,r.pk]);}
for(const [q,ik] of [[50,2],[100,4],[160,6],[250,9],[400,15],[630,23],[800,19],[1000,24],[1250,30],[1600,38]]){const r=O.hesapla({trafo:q,tip:'kosk'});d('pano kısa devre tablosu '+q,r.ik2<ik*1.12+0.3&&r.ik2>ik*0.78,[r.ik2,ik]);}
R=O.hesapla({trafo:1000,tip:'kosk'});d('Kompakt Tablo 6: 1000 kVA 4x185',R.kosk[1]===185&&R.kosk[2]===4);d('1000 kVA 1600 A şalter, 4+4 çıkış',R.salter===1600&&R.g.cikis===8);R=O.hesapla({trafo:1600,tip:'kosk'});d('2500 A şalter 65 kA',R.salter===2500&&R.icu===65);
R=O.hesapla({trafo:400});d('Ayırıcı 630 A',JSON.stringify(R.malzeme).includes('36 kV, 630 A, 16 kA'));d('Parafudr Ur 36 Uc 28,8',R.paraf.includes('Ur 36 kV, Uc 28,8 kV'));d('Doğrudan topraklıda Ur 30',O.hesapla({trafo:400,notr:'direkt'}).paraf.includes('Ur 30'));
R=O.hesapla({trafo:160,talepKW:310});d('Yetersiz trafo: kritik',R.kont.some(q=>q.sev==='KRİTİK'&&q.ad==='Trafo gücü'));d('160 kVA direk tipi pano',/direk tipi/.test(R.panoTip));
d('Boş form açıklama verir',!!O.hesapla({}).eksik);d('1600 kVA üstü açıklama',/birden fazla/.test(O.hesapla({talepKW:3000}).eksik));d('Sıfır özdirenç açıklama',!!O.hesapla({trafo:400,rho:'0'}).eksik);
for(const s of O.GUC)for(const un of O.UN)for(const tip of['direk','kosk'])for(const tt of['ayri','birlesik']){const r=O.hesapla({trafo:s,Un:un,tip,topTip:tt,ogKablo:true}),j=JSON.stringify([r.bolum,r.kont,r.malzeme,O.sema(r,'x')]);if(/NaN|Infinity|undefined|null/.test(j)){d('bozuk değer '+s+' '+un+' '+tip,false,j.match(/.{60}(NaN|Infinity|undefined|null).{40}/));}else ok++;
 if(!r.bolum.every(b=>b.s.every(q=>q.kaynak||q.islem)))d('kaynaksız satır',false);if(r.ogSig?r.ogSig<r.I1*1.4:!r.kont.some(q=>q.sev==='KRİTİK'&&q.ad==='OG koruması'))d('sigorta küçük '+s+' '+un,false,[r.ogSig,r.I1]);if(r.salter<r.I2)d('şalter küçük',false);}
R=O.hesapla({trafo:630,tip:'kosk',tTip:'kuru'});d('Kuru 630: uk 6, 7810 W',R.uk===6&&R.pk===7810);d('Kuru 250: açıklama',!!O.hesapla({trafo:250,tTip:'kuru'}).eksik);d('Kuru direkte kritik',O.hesapla({trafo:400,tTip:'kuru'}).kont.some(q=>q.sev==='KRİTİK'&&q.ad==='Trafo tipi'));d('Kuru sonrası hermetik kaynağı',JSON.stringify(O.hesapla({trafo:400}).bolum).includes('99-032.E'));
R=O.hesapla({trafo:1000,tip:'kosk',koruma:'kesici'});d('Kesicili hücre',R.kesici&&JSON.stringify(R.malzeme).includes('1x95 mm² Cu XLPE')&&!JSON.stringify(R.malzeme).includes('sigorta patronu')&&!/NaN|undefined/.test(JSON.stringify([R.bolum,R.malzeme,O.sema(R,'x')])));
d('Yuvarlak çubuk seçimi',O.hesapla({trafo:400,cubukTip:'yuvarlak',cubukCap:20}).tk.R1>O.hesapla({trafo:400}).tk.R1);
const t10=O.toprak(100,2,0.02,4,10),t1=O.toprak(100,2,0.02,4,1);d('Tek çubuk 47,7 Ω',y(t1.R,47.68,0.05),t1.R);d('Çubuk arttıkça azalır, ideal paralelden büyük',t10.R<t1.R&&t10.R>1/(10/t10.R1+1/t10.Rs));
d('Ondalık virgül ve nokta',O.num('0,97')===0.97&&O.num('34.5')===34.5&&O.num('1.250,5')===1250.5);
const H=fs.existsSync('tuelsan_proje.html')?fs.readFileSync('tuelsan_proje.html','utf8'):'';d('Üçüncü kart ve sayfa derlemede',/data-ana-git="og"/.test(H)&&/id="ogSayfa"/.test(H)&&/TuelsanOG = api/.test(H));
console.log(ok+' geçti, '+h+' kaldı');process.exit(h?1:0);
