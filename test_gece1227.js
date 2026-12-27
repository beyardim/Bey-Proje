// Gece 2026-12-27: villa planında hatlar duvarın tek yüzünden gider, duvarın sonuna kadar düz gidip köşeden geçer (3,5 m → en çok 1 m iki yüz)
const C=require('./gece/plan_ciz.js'),K=require('./kat.js'),Dz=require('./tesisat_duzen.js'),iki=require('./gece/iki_yuz.js');let h=0;const ok=(a,b,c)=>{if(!a)h++;console.log((a?'  ✓ ':'  ✗ ')+b+(c!=null?' → '+c:''));};
C.kur('villa').forEach(x=>{const o=C.olc(x);
  ok(iki(K,x.Mi,x.T)<=1,'duvarın iki yüzünden birlikte giden boy en çok 1 m',iki(K,x.Mi,x.T));
  ok(o.boy<=85,'toplam boy uzamadı (önce 88,5 m)',o.boy);
  ok(o.kes<=3&&o.lamba===0&&o.ust===0&&x.T.ters<=1,'kesişme, lamba hattı ve ters sıra artmadı',[o.kes,o.lamba,o.ust,x.T.ters].join());
  // salon ile oda arasındaki yatay duvar (y ≈ 5,55–5,70; x 2,2–5,9): köşeden (0,45 m) uzakta yalnız prizin kendi kısa parçası geçebilir
  let orta=[];x.L.forEach(l=>l.rota&&l.rota.parca.forEach(q=>{if(q.t!=='L'||q.tur==='sorti')return;const[a,b]=q.p;if(Math.abs(a[0]-b[0])<1e-6&&Math.min(a[1],b[1])<5.55&&Math.max(a[1],b[1])>5.7&&a[0]>2.7&&a[0]<5.6)orta.push('L'+l.no+' x='+a[0].toFixed(2));}));
  ok(!orta.length,'hiçbir linye duvarı ortasından geçmiyor',orta.join()||'yok');
  const say={};x.pl.semboller.forEach(q=>{if(K.TUR[q.t].g==='priz')say[q.l]=(say[q.l]||0)+1;});ok(Object.values(say).every(n=>n<=7),'bir linyede en çok 7 priz',JSON.stringify(say));});
console.log(h+' hata');process.exit(h?1:0);
