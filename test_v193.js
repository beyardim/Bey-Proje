// v193: EV şarj talebi 1,00 · akım kontrolünde In ≤ Iz · "SK" sokak tekrarı
process.chdir(__dirname);
const C=require('./calc.js'),S=require('./sema.js');let ok=0,say=0;const t=(a,k,e)=>{say++;if(k)ok++;else console.log('HATA',a,e===undefined?'':JSON.stringify(e));};
const mk=(sig,kes)=>({tur:'Güç artışı',musteri:'Örnek Müşteri',mahalle:'Örnek Mah.',ilce:'Körfez',il:'Kocaeli',bilgi:{sokak:'100.SK',kapiNo:'1'},
 aboneler:[{ad:'D-1',durum:'Güç artışı',cins:'KONUT',sigorta:sig,kesit:kes,sayacTipi:'Trifaze',hatlar:[{aciklama:'Priz',adet:'4',guc:'9860',faz:'R'}],
 altPanolar:[{ad:'Şarj İst.',trifaze:true,hatlar:[{aciklama:'Şarj Ünitesi (EV)',adet:'1',guc:'22000',faz:'RST'}]}]}]});
const P=mk('3x50','6'),R=C.hesapla(P),a=R.aboneler[0];
t('şarj kurulu ayrıldı',a.sarjKurulu===22000,a.sarjKurulu);
t('talep = 60/40(9860) + 22000 = 27544',Math.round(R.toplamTalep)===27544,R.toplamTalep);
const hb=a.hatlar.find(h=>h.altPano);t('alt pano besleme ΔU talep gücü 22 kW',Math.round(hb.gucTalep)===22000,hb.gucTalep);
const Pn={aboneler:[{ad:'D-1',cins:'KONUT',hatlar:[{aciklama:'Priz',adet:'4',guc:'9860',faz:'R'}]}]};t('şarj yoksa değişmez',Math.round(C.hesapla(Pn).toplamTalep)===5544,C.hesapla(Pn).toplamTalep);
const Pt={aboneler:[{ad:'D-1',cins:'KONUT',hatlar:[{aciklama:'Şarj Ünitesi (EV)',adet:'1',guc:'7400',faz:'R'}]}]};t('yalnız şarj: talep = kurulu',Math.round(C.hesapla(Pt).toplamTalep)===7400,C.hesapla(Pt).toplamTalep);
const E=S.hesapCiz?null:null;
const sf=S.paftaCiz(P,R,{}).sayfalar.reduce((x,y)=>x.concat(y),[]).filter(e=>e.t==='T').map(e=>e.s);
const ak=sf.filter(s=>/^I = .*In = /.test(s));
t('akım kontrolünde In gösteriliyor',ak.length>0,ak);
const d1=ak.find(s=>/In = 50 A > Iz = 36 A/.test(s));t('D-1: 50 A sigorta > 36 A Iz (6 mm² Nya B1) → UYGUN DEĞİL',!!d1&&/UYGUN DEĞİL/.test(d1),ak);
t('şarj notu paftada',sf.some(s=>/şarj ünitesi .*1,00/.test(s)));
t('100.SK Sokak tekrarı yok',sf.some(s=>/^100\.SK$/.test(s.trim()))&&!sf.some(s=>/100\.SK Sokak/.test(s)),sf.filter(s=>/100/.test(s)));
const R2=C.hesapla(mk('3x63','16'));const ak2=S.paftaCiz(mk('3x63','16'),R2,{}).sayfalar.reduce((x,y)=>x.concat(y),[]).filter(e=>e.t==='T').map(e=>e.s).filter(s=>/^I = .*In = 63 A/.test(s));
t('uygun sigorta/kablo → UYGUNDUR',ak2.length&&ak2.every(s=>/UYGUNDUR/.test(s)),ak2);
// v194: Nya kolon Iz = B1 (boruda tek damarlı): trifaze 6→36, 10→50, 16→68; monofaze 10→57; NYY seçilirse Vatan havada (10→59)
{const mk2=(kes,kab,st)=>({aboneler:[{ad:'D-1',cins:'KONUT',kesit:kes,kablo:kab,sayacTipi:st,hatlar:[{aciklama:'Priz',adet:'4',guc:'9860',faz:'R'}]}]});
const iz=(k,kb,st)=>C.hesapla(mk2(k,kb,st)).icmal[0].Iz;
t('Nya trifaze B1 (36/50/68)',iz('6','','Trifaze')===36&&iz('10','','Trifaze')===50&&iz('16','','Trifaze')===68,[iz('6','','Trifaze'),iz('10','','Trifaze'),iz('16','','Trifaze')]);
t('Nya monofaze B1 10 mm² = 57',iz('10','','Monofaze')===57,iz('10','','Monofaze'));
t('NYY kolon havada 10 mm² = 59',iz('10','NYY','Trifaze')===59,iz('10','NYY','Trifaze'));}
console.log(ok+' geçti, '+(say-ok)+' hata');
