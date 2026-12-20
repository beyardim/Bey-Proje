process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const H=require('./calc.js');
const L=(a,adet,guc,sig,faz)=>({aciklama:a,adet,guc,sigorta:sig,faz:faz||''});
const p={ad:'Test',tur:'Yeni abonelik',aboneler:[
 {ad:'NT-7',durum:'Yeni',cins:'KONUT',hatlar:[L('Bulaşık Makinesi',1,2500,16),L('Fırın',1,2000,16),L('Çamaşır Makinesi',1,2500,16),L('Priz',7,2100,16),L('Priz',6,1800,16),L('Priz',4,1200,10),L('Aydınlatma',8,660,10),L('Aydınlatma',8,720,10)]},
 {ad:'NT-8',durum:'Yeni',cins:'KONUT',hatlar:[L('Bulaşık Makinesi'),L('Fırın'),L('Çamaşır Makinesi'),L('Priz',5),L('Priz',5),L('Priz',4,null,10),L('Aydınlatma',8,760),L('Aydınlatma',7,560)]}]};
const s=H.hesapla(p);
for(const o of s.icmal) console.log(o.baslik,o.kurulu,o.talep,o.I.toFixed(3),o.sigortaYazi,o.kesit,o.kabloYazi,o.du.toFixed(4),o.ik.toFixed(2),o.otomat,o.kumulatif.toFixed(4),o.atananFaz,o.sayacAmper,o.linyeDu.toFixed(4));
const a=s.ana; console.log('ANA',a.kurulu,a.talep,a.I.toFixed(4),a.sigortaYazi,a.kesit,a.kabloYazi,a.du.toFixed(4),a.ik.toFixed(2),a.dengesizlik,a.belirleyici);
console.log(s.aboneler[1].hatlar.map(h=>[h.guc,h.sigorta,h.onerilenFaz,h.cinsi,h.adet].join('/')).join(' | '));
console.log(s.aboneler[1].faz, s.kontrol.filter(k=>k.seviye!=='UYGUN').map(k=>k.seviye+':'+k.ad+':'+k.deger));
p.ayar={trafoKVA:1600,uk:6}; const t=H.hesapla(p); console.log('trafo',t.kaynak.ikKaynak.toFixed(2),t.kaynak.ikPano.toFixed(2),t.icmal[0].ik.toFixed(1),t.ana.ik.toFixed(1));
