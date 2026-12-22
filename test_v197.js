// v197: aydınlatma linyesi kesiti ayarı ve Kontrol uyarısı
const fs=require('fs');let g=0,h=0;const t=(a,ok,x)=>{if(ok)g++;else{h++;console.log('HATA',a,x===undefined?'':JSON.stringify(x))}};
const C=require('./calc.js');
const kesitler=R=>{const s=new Set(),gez=(o,q)=>{if(!o||typeof o!=='object'||q>7)return;if(o.tur===8&&o.guc>0&&o.linyeKesit)s.add(o.linyeKesit);for(const k in o)if(k!=='ust')gez(o[k],q+1)};gez(R,0);return[...s]};
const k=R=>R.kontrol.filter(x=>x.ad==='Aydınlatma linyesi kesiti')[0]||{};
for(const f of ['01_ornek.json','02_buyuk_apartman.json','03_villa.json','04_guc_artisi.json']){
  const P=()=>JSON.parse(fs.readFileSync('altin/projeler/'+f));
  let R=C.hesapla(P());t(f+' varsayılan 2,5 (v203)',kesitler(R).join()==='2.5',kesitler(R));t(f+' 2,5 UYGUN',k(R).seviye==='UYGUN',k(R));
  const Q=P();Q.ayar=Object.assign({},Q.ayar,{aydLinyeKesit:'1.5'});R=C.hesapla(Q);t(f+' ayar 1,5',kesitler(R).join()==='1.5',kesitler(R));t(f+' 1,5 UYARI',k(R).seviye==='UYARI',k(R));
}
console.log(g+' geçti, '+h+' hata');process.exit(h?1:0);
