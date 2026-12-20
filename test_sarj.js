// EV şarj ünitesi: kolon şemasında panodan ayrı çıkış (sigorta + kaçak akım + ok ucu)
const C=require('./calc.js'),S=require('./sema.js');let ok=0,say=0;const t=(a,k,e)=>{say++;if(k)ok++;else console.log('HATA',a,e===undefined?'':JSON.stringify(e));};
const TUR=C.TUR||null;
const mk=(sarjTur)=>({ad:'Test',tur:'Yeni abonelik',il:'Kocaeli',aboneler:[
 {ad:'D-1',durum:'Yeni',cins:'KONUT',hatlar:[{aciklama:'Priz',adet:'4',guc:'200',faz:'R'},{aciklama:'Aydınlatma',adet:'6',guc:'60'}]},
 {ad:'EV ŞARJ',durum:'Yeni',cins:'EV ŞARJ',hatlar:[{aciklama:'Şarj',tur:sarjTur,adet:'1',guc:'11000',faz:'RST'}]}]});
let P=mk(C.TURLER?C.TURLER.indexOf('Şarj Ünitesi (EV)'):0);
const R=C.hesapla(P);
const ab=R.aboneler[1];
t('hesap: şarj hattı işaretli',ab&&ab.hatlar.some(h=>h.sarj),ab&&ab.hatlar.map(h=>[h.tur,h.sarj]));
const E=S.semaCiz(P,R),tx=E.filter(e=>e.t==='T').map(e=>e.s);
t('şemada ARAÇ ŞARJ başlığı',tx.includes('Araç Şarj')&&tx.includes('İlave Güç'),tx.filter(x=>/Ara|kW|K\.G/.test(x)));
t('şemada 5xN mm² NYY kablo yazısı',tx.some(x=>/^5x[\d,]+mm² NYY/.test(x)),tx.filter(x=>/NYY/.test(x)));
t('şemada 4xNN A + 30 mA',tx.some(x=>/^4x\d+ A$/.test(x))&&tx.filter(x=>x==='30 mA').length>=1);
const D=S.dxf(E);t('DXF üretildi',D&&(D.length||D.byteLength)>1000);
console.log(ok+' geçti, '+(say-ok)+' hata');
