const S=require('./sema.js'),C=require('./calc.js');const fs=require('fs');
const d=JSON.parse(fs.readFileSync('../dbk2/data/users/me/pmwjtzb04pk9g.json'));let P=JSON.parse(d.veri);
const R=C.hesapla(P);
const css='<style>svg{width:2000px;height:auto} line,rect,circle{stroke:#000;fill:none;stroke-width:.15} polygon{fill:#000} text{fill:#000;font-family:sans-serif} .kesik{stroke-dasharray:1 .4} text.k-sema_etiket{fill:#1a4fa0} .k-sema_pe{stroke:#c33}</style>';
const w=(f,E)=>fs.writeFileSync('shots/'+f,'<html><body style="background:#fff;margin:0">'+css+S.svg(E)+'</body></html>');
w('zv_z.html',S.zayifCiz(P,R));w('zv_b.html',S.birlesikCiz(P,R));
