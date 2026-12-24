// v205: şarj istasyonu daire panosundan değil, sayaç çıkışındaki baralı panodan beslenir (SEDAŞ ret yazısı)
const C=require('./calc.js'),S=require('./sema.js');let g=0,h=0;const t=(a,b,x)=>{if(b)g++;else{h++;console.log('HATA',a,JSON.stringify(x));}};
const ev=()=>[{aciklama:'Bulaşık Makinesi',faz:'R'},{aciklama:'Priz',adet:'4'},{aciklama:'Aydınlatma',adet:'5',guc:'100'}],yz=E=>E.filter(e=>e.t==='T').map(e=>e.s);
const kes=E=>{const L=E.filter(e=>e.t==='L'&&e.k==='SEMA_HAT'&&!e.d);let n=0;const Y=L.filter(e=>Math.abs(e.y1-e.y2)<1e-6),D=L.filter(e=>Math.abs(e.x1-e.x2)<1e-6);Y.forEach(a=>D.forEach(b=>{const x1=Math.min(a.x1,a.x2),x2=Math.max(a.x1,a.x2),y1=Math.min(b.y1,b.y2),y2=Math.max(b.y1,b.y2);if(b.x1>x1+.02&&b.x1<x2-.02&&a.y1>y1+.02&&a.y1<y2-.02)n++;}));return n;};
const P1={ad:'A',tur:'Güç artışı',aboneler:[{ad:'D-1',cins:'KONUT',kat:'Zemin',durum:'Güç artışı',sayacTipi:'Trifaze',kolonMesafe:'8',hatlar:ev(),altPanolar:[{ad:'Şarj İst.',kat:'Aynı kat',mesafe:'10',hatlar:[{aciklama:'Şarj Ünitesi (EV)',guc:'22000',faz:'RST',mesafe:'10'}]}]}]};
let R=C.hesapla(P1),a=R.aboneler[0],o=R.icmal[0];
t('şarj alt panosu baralı panoda',!!a.barali&&a.altlar[0].barali&&a.barali.kurulu===22000,a.barali);
t('daire yükü şarjsız',a.daire.kurulu===a.kurulu-22000&&Math.abs(a.daire.talep+22000-a.talep)<1e-6,a.daire);
t('sayaç toplam yükle seçilir',o.talep===a.talep&&o.I>30,o.I);
t('kolon ΔU yalnız daire yükü',Math.abs(o.kolonTalep-a.daire.talep)<1e-6&&o.sarjYol.ad==='Şarj İst.'&&Math.abs(o.sarjDu-(a.hatlar[3].du+a.altlar[0].hatlar[0].du))<1e-9,[o.kolonTalep,o.sarjDu]);
let E=S.semaCiz(P1,R),tx=yz(E);t('şemada baralı pano ve daire gücü',tx.includes('BARALI PANO')&&tx.includes('Baralı panodan')&&tx.includes('Şarj İst.')&&!tx.some(x=>/^ALT PANO/.test(x)),tx);
{const cer=Math.max(...E.filter(e=>e.t==='L'&&e.k==='SEMA_CERCEVE'&&e.d).map(e=>e.y1)),bara=E.filter(e=>e.t==='F'&&e.k==='SEMA_HAT'&&e.p[0][1]>30&&e.p[0][1]<45)[0],sg=E.filter(e=>e.t==='R'&&Math.abs(e.w-2.43)<1e-6&&e.y>30)[0];t('bara mühürlü alanda, şarj sigortası dışında',bara&&sg&&bara.p[2][1]<cer&&sg.y>cer,[cer,bara&&bara.p[2][1],sg&&sg.y]);}
const Eh=S.tekHatlar(P1,R),bas=Eh.map(q=>yz(q.E)[0]);t('tek hat: baralı + daire + şarj panosu',bas.join('|')==='BARALI PANO TEK HAT ŞEMASI|DAİRE PANOSU TEK HAT ŞEMASI|ŞARJ PANOSU TEK HAT ŞEMASI',bas);
t('daire tek hattında şarj yok',!yz(Eh[1].E).some(x=>/şarj/i.test(x)),0);
const pf=JSON.stringify(S.paftaCiz(P1,R,{}));t('paftada baralı pano tablosu',/BARALI PANO \(SAYAÇ ÇIKIŞI\)/.test(pf)&&!/ALT PANO Şarj/.test(pf),0);
const P2={ad:'B',tur:'Yeni abonelik',aboneler:[
 {ad:'D-1',cins:'KONUT',kat:'Zemin',hatlar:ev().concat([{aciklama:'Şarj Ünitesi (EV)',adet:'1',guc:'7400'},{aciklama:'Şarj Ünitesi (EV)',adet:'1',guc:'11000',faz:'RST'}])},
 {ad:'D-2',cins:'KONUT',kat:'Zemin',hatlar:ev().concat([{aciklama:'Şarj Ünitesi (EV)',adet:'1',guc:'7400'},{aciklama:'Şarj Ünitesi (EV)',adet:'1',guc:'7400'}]),altPanolar:[{ad:'Bahçe',kat:'Aynı kat',hatlar:[{aciklama:'Priz',adet:'3',guc:'3000'}]}]},
 {ad:'D-3',cins:'KONUT',kat:'1. Kat',hatlar:ev()},{ad:'D-4',cins:'KONUT',kat:'1. Kat',hatlar:ev().concat([{aciklama:'Şarj Ünitesi (EV)',adet:'1',guc:'7400'}])},
 {ad:'EV ŞARJ',cins:'EV ŞARJ',kat:'Zemin',hatlar:[{aciklama:'Şarj Ünitesi (EV)',adet:'1',guc:'11000',faz:'RST'}]}]};
R=C.hesapla(P2);E=S.semaCiz(P2,R);tx=yz(E);
t('üç baralı pano',tx.filter(x=>x==='BARALI PANO').length===3,0);t('faz hatları kesişmez',kes(E)===0,kes(E));
t('normal alt pano daire panosunda kalır',!R.aboneler[1].altlar[0].barali&&tx.includes('ALT PANO Bahçe'),0);
t('yalnız şarj abonesi: panosu baralı pano',R.aboneler[4].baraliTek&&!R.aboneler[4].barali&&tx.includes('Baralı pano (sayaç çıkışı)'),0);
t('şarjsız abone değişmez',!R.aboneler[2].barali&&R.icmal[2].kolonTalep===R.icmal[2].talep,0);
const P3={ad:'C',aboneler:[{ad:'D-1',cins:'KONUT',hatlar:ev(),altPanolar:[{ad:'Garaj',hatlar:[{aciklama:'Priz',adet:'2',guc:'1000'},{aciklama:'Şarj Ünitesi (EV)',guc:'7400'}]}]}]};
R=C.hesapla(P3);t('karışık alt pano KRİTİK uyarı',R.kontrol.some(k=>k.seviye==='KRİTİK'&&/aynı alt panoda/.test(k.ad)),0);
console.log(g+' geçti, '+h+' hata');process.exit(h?1:0);
