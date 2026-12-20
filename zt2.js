process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const S=require('./sema.js'),C=require('./calc.js');const fs=require('fs');const H=C.hesapla||C.TuelsanCalc.hesapla;
const hat=(a,adet,guc,sig)=>({aciklama:a,adet:String(adet),guc:String(guc),sigorta:String(sig),egri:'',mesafe:'',faz:''});
const ab=[{ad:'D-5',kat:'3. Kat',cins:'KONUT',durum:'Güç artışı',hatlar:[hat('Priz',4,1800,16)]},{ad:'OA',kat:'Zemin',cins:'ORTAK ALAN',durum:'Yeni',hatlar:[hat('Aydınlatma',6,300,10),hat('Diafon',1,100,6),hat('Hidrofor',1,1000,16)]}];
const mv=[{ad:'D-1',cins:'KONUT',kat:'1. Kat',kurulu:'8000'},{ad:'D-2',cins:'KONUT',kat:'1. Kat',kurulu:'8000'},{ad:'D-3',cins:'KONUT',kat:'2. Kat',kurulu:'8000'},{ad:'D-4',cins:'KONUT',kat:'2. Kat',kurulu:'8000'},{ad:'D-6',cins:'KONUT',kat:'3. Kat',kurulu:'8000'}];
const P={ad:'Güç artışı denemesi',tur:'Güç artışı',ayar:{panoKat:'Zemin',panoYer:'Bina girişi dış cephe'},bilgi:{katSayisi:'4'},aboneler:ab,mevcutlar:mv,ekYukler:[],zayif:{}};
const R=H(P);const h=S.zayifHesap(P,R);console.log(h.proje,h.dahil.map(q=>q.ad+(q.mevcut?'(m)':'')).join(','));
const pf=S.zayifPafta(P,R,{});
fs.writeFileSync('shots/zayif.html','<html><body style="background:#fff;margin:0"><style>svg{width:2400px;height:auto} line,rect,circle{stroke:#000;fill:none;stroke-width:.15} polygon{fill:#000} polygon.k-sema_dolgu{fill:#ccd} text{fill:#000;font-family:sans-serif} .kesik{stroke-dasharray:1 .4} text.k-sema_etiket{fill:#1a4fa0} .k-sema_pe{stroke:#c33}</style>'+S.svg(pf.sayfalar[0])+'</body></html>');
