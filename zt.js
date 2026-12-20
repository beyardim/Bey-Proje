process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const S=require('./sema.js'),C=require('./calc.js');const fs=require('fs');
const H=C.hesapla||C.TuelsanCalc.hesapla;
function daire(ad,kat,cins){return {ad,kat,cins:cins||'KONUT',durum:'Yeni',hatlar:[{aciklama:'Priz',adet:'4',guc:'1800',sigorta:'16',egri:'',mesafe:'',faz:''}]};}
const N=+(process.argv[2]||7);const ab=[];for(let k=1;k<=Math.ceil(N/2);k++)for(let d=1;d<=2;d++)if(ab.length<N-1)ab.push(daire('D-'+(ab.length+1),k+'. Kat'));ab.push(daire('Dükkan','Zemin','TİCARETHANE'));ab.push(daire('Ortak alan','Zemin','ORTAK ALAN'));
const P={ad:'Deneme apartmanı',tur:'Yeni abonelik',ayar:{},aboneler:ab,ekYukler:[],zayif:{kamera:process.argv[3]||'',yer:'Zemin kat merdiven altı'}};
const R=H(P);const h=S.zayifHesap(P,R);console.log(h.bina,h.kontrol.map(k=>(k.ok?'✓ ':'✗ ')+k.madde+' '+k.s).join('\n'));
const pf=S.zayifPafta(P,R,{});console.log(pf.kagit,pf.sayfalar.length);
fs.writeFileSync('shots/zayif.html','<html><body style="background:#fff;margin:0"><style>svg{width:2400px;height:auto} line,rect,circle{stroke:#000;fill:none;stroke-width:.15} polygon{fill:#000} polygon.k-sema_dolgu{fill:#ccd} text{fill:#000;font-family:sans-serif} .kesik{stroke-dasharray:1 .4} text.k-sema_etiket{fill:#1a4fa0}</style>'+S.svg(pf.sayfalar[0])+'</body></html>');
