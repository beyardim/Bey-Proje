process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const S=require('./sema.js'),C=require('./calc.js');const fs=require('fs');const H=C.hesapla||C.TuelsanCalc.hesapla;
const hat=(a,adet,guc,sig)=>({aciklama:a,adet:String(adet),guc:String(guc),sigorta:String(sig),egri:'',mesafe:'',faz:''});
const P={ad:'Villa',tur:'Yeni abonelik',ayar:{panoKat:'Zemin',panoYer:'Bahçe duvarı'},aboneler:[{ad:'D-1',kat:'Zemin',cins:'KONUT',durum:'Yeni',hatlar:[hat('Priz',6,1800,16),hat('Aydınlatma',8,800,10),hat('Fırın',1,2000,16),hat('Zil',1,100,6)],altPanolar:[{ad:'D-1.1',mesafe:'4',kat:'',hatlar:[hat('Priz',5,1500,16),hat('Aydınlatma',6,600,10)]}]}],ekYukler:[]};
const R=H(P);console.log(S.zayifHesap(P,R).proje.kaynakYazi, S.zayifHesap(P,R).proje.diafonSig);
const css='<style>svg{width:2000px;height:auto} line,rect,circle{stroke:#000;fill:none;stroke-width:.15} polygon{fill:#000} text{fill:#000;font-family:sans-serif} .kesik{stroke-dasharray:1 .4} text.k-sema_etiket{fill:#1a4fa0} .k-sema_pe{stroke:#c33}</style>';
fs.writeFileSync('shots/villa_b.html','<html><body style="background:#fff;margin:0">'+css+S.svg(S.birlesikCiz(P,R))+'</body></html>');
