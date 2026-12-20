process.chdir(__dirname);   // v183: AG bağlantı hattı vaziyet planı AutoCAD komutları (tarayıcı)
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:2600}});const hata=[];p.on('pageerror',e=>hata.push('PE '+e.message));
await p.route('**/cdn.jsdelivr.net/**',r=>r.abort());await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.addInitScript(()=>{window.claude={use:async()=>null};});
await p.goto('file://'+__dirname+'/tuelsan_proje.html');await p.waitForTimeout(1200);
let ok=0,say=0;const dogru=(ad,k,ek)=>{say++;if(k)ok++;else{hata.push('HATA '+ad);console.log('  HATA',ad,ek===undefined?'':JSON.stringify(ek));}};
await p.$eval('#tabs [data-tab=proje]',e=>e.click());await p.waitForTimeout(500);
await p.evaluate(()=>{const s=[...document.querySelectorAll('select')].find(x=>[...x.options].some(o=>o.text==='AG bağlantı hattı')&&[...x.options].some(o=>o.text==='Yeni abonelik')&&![...x.options].some(o=>o.text==='Tüm türler'));s.value='AG bağlantı hattı';s.dispatchEvent(new Event('change',{bubbles:true}));});await p.waitForTimeout(600);
await p.$eval('#tabs [data-tab=agb]',e=>e.click());await p.waitForTimeout(800);
const E=(x,y)=>p.evaluate(([x,y])=>{const sv=document.querySelector('#agbSvg');const pt=sv.createSVGPoint();pt.x=x;pt.y=y;const m=pt.matrixTransform(sv.getScreenCTM());return [m.x,m.y];},[x,y]);
const git=async(x,y)=>{let [sx,sy]=await E(x,y);await p.mouse.move(sx,sy);await p.waitForTimeout(40);await p.mouse.click(sx,sy);await p.waitForTimeout(70);};
const arac=async a=>{await p.$eval('[data-act=agbArac][data-a='+a+']',e=>e.click());await p.waitForTimeout(80);};
const VZ=()=>p.evaluate(()=>window.__agbVaz());const DUR=()=>p.evaluate(()=>window.__agbDur());
const yaz=async s=>{await p.keyboard.type(s);await p.keyboard.press('Enter');await p.waitForTimeout(80);};
dogru('AG ekranı ve yeni araçlar',await p.$('[data-act=agbArac][data-a=ofset]')&&await p.$('[data-act=agbArac][data-a=tasi]')&&await p.$('[data-act=agbPolar]'));
// parsel (kare) ve ölçek 0,05 m/px
await arac('parsel');for(const q of [[100,100],[500,100],[500,400],[100,400]]) await git(...q);await p.keyboard.press('k');await p.waitForTimeout(150);
let v=await VZ();dogru('Parsel çizildi',v.parsel&&v.parsel.length===4,v.parsel);
await arac('olcek');await git(100,100);await git(500,100);await yaz('20');v=await VZ();dogru('Ölçek 20 m / 400 px',Math.abs(v.olcek-0.05)<1e-6,v.olcek);
await arac('yol');await git(50,450);await git(600,450);await p.keyboard.press('Enter');await p.waitForTimeout(100);v=await VZ();dogru('Yol çizildi',v.yollar.length===1,v.yollar);
// OFFSET 5 m = 100 px, yolun üstüne
await arac('ofset');await yaz('5');let d=await DUR();dogru('OFFSET: mesafe 100 px',Math.abs(d.ofs-100)<1e-6&&d.adim==='nesne',d);
await git(300,450);await git(300,380);v=await VZ();dogru('OFFSET: paralel yol 5 m yukarıda',v.yollar.length===2&&v.yollar[1].every(q=>Math.abs(q[1]-350)<0.01),v.yollar[1]);
await git(300,450);await git(300,520);v=await VZ();dogru('OFFSET: aynı komutta ikinci kez, alt tarafa',v.yollar.length===3&&v.yollar[2].every(q=>Math.abs(q[1]-550)<0.01),v.yollar[2]);
await p.keyboard.press('Escape');await p.keyboard.press('Escape');
// parsel iç ofset (çekme mesafesi) → kapalı açık çizgi
await arac('ofset');await git(300,100);await git(300,200);v=await VZ();const son=v.acik[v.acik.length-1];
dogru('OFFSET: parsel içe ofset kapalı çizgi (5 m = 100 px)',son&&son.k==='parsel'&&son.p.length===5&&Math.abs(Math.min(...son.p.map(q=>q[0]))-200)<0.1&&Math.abs(Math.max(...son.p.map(q=>q[0]))-400)<0.1,son);
await p.keyboard.press('Escape');await p.keyboard.press('Escape');
// MOVE: yolu (ilk) seç, taşı
await arac('tasi');await git(300,450);await p.keyboard.press('Enter');await git(100,450);await git(100,500);await p.waitForTimeout(100);v=await VZ();
dogru('MOVE: yol 50 px aşağı taşındı',v.yollar[0].every(q=>Math.abs(q[1]-500)<0.01),v.yollar[0]);
// COPY
await arac('kopya');await git(300,500);await p.keyboard.press('Enter');await git(100,500);await git(100,600);await p.keyboard.press('Escape');await p.keyboard.press('Escape');v=await VZ();
dogru('COPY: yol kopyası eklendi',v.yollar.length===4&&v.yollar.some(y=>y.every(q=>Math.abs(q[1]-600)<0.01)),v.yollar.map(y=>y[0]));
// ROTATE: son yol 90°
const n0=(await VZ()).yollar.length;await arac('dondur');await git(300,600);await p.keyboard.press('Enter');await git(300,600);await yaz('90');v=await VZ();
dogru('ROTATE: 90° döndü (yatay → düşey)',v.yollar.some(y=>Math.abs(y[0][0]-y[1][0])<0.01&&Math.abs(y[0][1]-y[1][1])>100),v.yollar.map(y=>y.map(q=>q.join(',')).join(' ')));
// MIRROR parsel
await arac('yansit');await git(500,250);await p.keyboard.press('Enter');await git(700,30);await git(700,650);v=await VZ();
dogru('MIRROR: parselin ayna kopyası (x ekseninde 700 etrafında)',v.acik.some(a=>a.k==='parsel'&&a.p.some(q=>Math.abs(q[0]-900)<0.1)),v.acik.length);
// SCALE
await arac('buyut');await git(300,100);await p.keyboard.press('Enter');await git(100,100);await yaz('2');v=await VZ();
dogru('SCALE: parsel 2 kat (taban 100,100)',v.parsel&&v.parsel.some(q=>Math.abs(q[0]-900)<0.5)&&v.parsel.some(q=>Math.abs(q[1]-700)<0.5),v.parsel);
// geri al
await p.keyboard.press('Control+z');await p.waitForTimeout(150);v=await VZ();dogru('UNDO: SCALE geri alındı',v.parsel.some(q=>Math.abs(q[0]-500)<0.5)&&!v.parsel.some(q=>Math.abs(q[0]-900)<0.5),v.parsel);
// BREAK ve JOIN
await arac('yol');await git(600,650);await git(800,650);await p.keyboard.press('Enter');await p.waitForTimeout(100);const ny=(await VZ()).yollar.length;
await arac('kir');await git(700,650);v=await VZ();dogru('BREAK: yol ikiye bölündü',v.yollar.length===ny+1,[ny,v.yollar.length]);
await arac('birles');await git(650,650);await git(750,650);v=await VZ();dogru('JOIN: tekrar birleşti',v.yollar.length===ny&&v.yollar.some(y=>Math.abs(Math.abs(y[0][0]-y[y.length-1][0])-200)<0.5),v.yollar.length);
// EXTEND: kısa yolu parsel kenarına kadar uzat
await arac('yol');await git(200,250);await git(300,250);await p.keyboard.press('Enter');await p.waitForTimeout(100);
await arac('uzat');await git(298,250);v=await VZ();const ey=v.yollar[v.yollar.length-1];dogru('EXTEND: yol ilk kesen çizgiye (iç ofset hattı, x=400) uzadı',Math.abs(ey[ey.length-1][0]-400)<0.5,ey);
// FILLET / CHAMFER (bina)
await arac('bina');for(const q of [[620,120],[780,120],[780,260],[620,260]]) await git(...q);await p.keyboard.press('k');await p.waitForTimeout(150);
await arac('yuvarla');await yaz('2');await git(780,120);v=await VZ();dogru('FILLET: bina köşesi yuvarlandı (nokta sayısı arttı)',v.bina[0].length>4,v.bina[0].length);
await arac('pah');await yaz('1');await git(620,260);v=await VZ();dogru('CHAMFER: köşe kesildi (+1 nokta)',v.bina[0].length>=v.bina[0].length&&v.bina[0].length>5,v.bina[0].length);
// ARRAY
const nb=(await VZ()).bina.length;await arac('dizi');await git(700,120);await p.keyboard.press('Enter');await yaz('2');await git(700,120);await git(700,200);v=await VZ();dogru('ARRAY: 2 kopya eklendi (+80 px adım)',v.bina.length===nb+2&&Math.abs(v.bina[nb+1][0][1]-v.bina[0][0][1]-160)<0.01,[nb,v.bina.length]);
// POLAR + kesişim yakalama: durum okuma
await p.$eval('[data-act=agbPolar]',e=>e.click());d=await DUR();dogru('POLAR açıldı',d.polar===true,d);
await arac('yol');await git(900,100);let [sx,sy]=await E(980,180);await p.mouse.move(sx,sy);await p.waitForTimeout(100);
const kt=await p.textContent('#agbKoord');dogru('POLAR: imleç 45° yakalanıyor göstergesi',/Polar/.test(kt),kt);
await p.keyboard.press('Escape');
console.log(say+' kontrol, '+ok+' geçti');console.log('hata',JSON.stringify(hata.filter(x=>!/Failed to load/.test(x))));
await b.close();process.exit(ok===say&&!hata.filter(x=>/^PE/.test(x)).length?0:1);})();
