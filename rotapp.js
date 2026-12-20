process.chdir(__dirname);   // v176: eski "elle güzergâh noktası / alternatif güzergâh" arayüzü kaldırıldı (kullanıcı güzergâhı CAD araçlarıyla kendisi çizer).
// Bu test artık: (1) arayüzde o düğmelerin olmadığını, (2) otomatik güzergâh algoritmasının (kat.js) ve eski projelerdeki rotaNokta verisinin durduğunu doğrular.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:1500}});const hata=[];p.on('pageerror',e=>hata.push('PE '+e.message));
await p.route('**/cdn.jsdelivr.net/**',r=>r.abort());await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{window.claude={use:async()=>null};});
await p.goto('file://'+__dirname+'/tuelsan_proje.html');await p.waitForTimeout(1200);
let ok=0,say=0;const dogru=(ad,k,ek)=>{say++;if(k)ok++;else{hata.push('HATA '+ad+(ek!==undefined?' '+JSON.stringify(ek):''));console.log('  HATA',ad,ek===undefined?'':JSON.stringify(ek));}};
await (await p.$('text=/Örnek/i')).click();await p.waitForTimeout(1000);
await p.$eval('#tabs [data-tab=tplan]',e=>e.click());await p.waitForTimeout(500);await p.click('[data-act=tpPlanBos]');await p.waitForTimeout(500);
dogru('Araç çubuğunda "Güzergâh noktası" aracı yok',!(await p.$('[data-a=rota]')));
dogru('Araç çubuğunda CAD araçları var',!!(await p.$('[data-a=cad_cizim]'))&&!!(await p.$('[data-a=cad_offset]'))&&!!(await p.$('[data-a=cad_bagla]'))&&!!(await p.$('[data-a=cad_t]')));
const alg=await p.evaluate(()=>{const K=window.TuelsanKat;const pl={id:'x',semboller:[{id:'a',t:'priz',x:5,y:1,l:1},{id:'b',t:'priz',x:8,y:4,l:1}],pano:{x:1,y:1}};const a=K.linyeler(pl)[0];
  return {a:a.dokum.yatay,manuel:a.manuel};});
dogru('Otomatik güzergâh algoritması çalışıyor (cad yokken yedek)',alg.a>0&&!alg.manuel,alg);
dogru('Eski projelerdeki elle güzergâh noktası verisi okunur (K.rotaNoktalari)',await p.evaluate(()=>typeof window.TuelsanKat.rotaNoktalari==='function'&&window.TuelsanKat.rotaNoktalari({rotaNokta:{1:[[1,6]]}},1).length===1));
const dom=await p.evaluate(()=>document.body.innerText);
dogru('Arayüzde "Birincile dön", "Alternatif", "Alternatifi kullan" yazıları yok',!/Birincile dön|Alternatifi kullan|noktayı sil/.test(dom));
console.log(say+' kontrol, '+ok+' geçti');console.log('hata',JSON.stringify(hata.filter(x=>!/Failed to load/.test(x))));
await b.close();process.exit(ok===say&&!hata.filter(x=>/^PE/.test(x)).length?0:1);})();
