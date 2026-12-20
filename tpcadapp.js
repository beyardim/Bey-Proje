process.chdir(__dirname);   // v176: tesisat planı manuel CAD arayüz testi (tarayıcı): çizim, OFFSET, GRIP, bağlantı, T, geri al, kayıt
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:2600}});const hata=[];p.on('pageerror',e=>hata.push('PE '+e.message));
await p.route('**/cdn.jsdelivr.net/**',r=>r.abort());await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.addInitScript(()=>{window.claude={use:async()=>null};});
await p.goto('file://'+__dirname+'/tuelsan_proje.html');await p.waitForTimeout(1200);
let ok=0,say=0;const dogru=(ad,k,ek)=>{say++;if(k)ok++;else{hata.push('HATA '+ad+(ek!==undefined?' '+JSON.stringify(ek):''));console.log('  HATA',ad,ek===undefined?'':JSON.stringify(ek));}};
const ob=await p.$('text=/Örnek/i');if(ob){await ob.click();await p.waitForTimeout(1000);}
await p.$eval('#tabs [data-tab=tplan]',e=>e.click());await p.waitForTimeout(600);
await p.click('[data-act=tpPlanBos]');await p.waitForTimeout(600);
const cv=await p.$('#tpTuval');const bb=await cv.boundingBox();
const W=async(x,y)=>{const e=await p.evaluate(([x,y])=>window.__tpEkr(x,y),[x,y]);const c=await (await p.$('#tpTuval')).boundingBox();return [c.x+e[0],c.y+e[1]];};
const tikla=async(x,y,o)=>{let [sx,sy]=await W(x,y);await p.mouse.move(sx,sy);await p.waitForTimeout(90);[sx,sy]=await W(x,y);await p.mouse.move(sx,sy);await p.mouse.click(sx,sy,o||{});await p.waitForTimeout(60);};
const arac=async a=>{await p.click('[data-a='+a+']');};
const PL=()=>p.evaluate(()=>window.__cadPlan());
// 1) pano yerleştir (serbest: duvara yaslama yok), 2) 3 priz + 2 armatür
await arac('pano');await tikla(1,1);let pl=await PL();
dogru('Pano serbest yerleşti',pl.pano&&Math.abs(pl.pano.x-1)<0.3&&Math.abs(pl.pano.y-1)<0.3,pl.pano);
const prizBtn=await p.$('[data-a=priz]');await prizBtn.click();
for(const [x,y] of [[5,1],[5,3],[5,5]]) await tikla(x,y);
const lamba=await p.$$eval('[data-act=tpArac]',e=>e.filter(x=>/armat/i.test(x.title+x.textContent)).map(x=>x.dataset.a)[0]);
await arac(lamba);for(const [x,y] of [[7,5],[9,5]]) await tikla(x,y);
pl=await PL();dogru('3 priz + 2 armatür yerleşti',pl.semboller.length===5,pl.semboller.length);
// 3) Linye çiz: 6 köşe, Enter ile bitir
await arac('cad_cizim');const P6=[[1.5,1],[5,1],[5,3],[5,5],[9,5]];
for(const q of P6) await tikla(q[0],q[1]);await p.keyboard.press('Enter');await p.waitForTimeout(300);
pl=await PL();dogru('Polyline tek nesne, ≥5 köşe',pl.cad&&pl.cad.hatlar.length===1&&pl.cad.hatlar[0].pts.length>=5,pl.cad&&pl.cad.hatlar.map(h=>h.pts.length));
const hid=pl.cad.hatlar[0].id;
// 4) bağlantılar: pano → hat başı, priz / armatür → köşeler
await arac('cad_bagla');
await tikla(pl.cad.hatlar[0].pts[0][0],pl.cad.hatlar[0].pts[0][1]);await tikla(pl.pano.x,pl.pano.y+0.1);
pl=await PL();dogru('Hat başı panoya bağlandı',pl.cad.baglar.some(x=>x.hedef.tip==='pano'),pl.cad.baglar);
for(const q of pl.semboller){await tikla(q.x,q.y);await tikla(q.x,q.y);}
pl=await PL();dogru('5 cihaz + pano bağlandı (6 bağ)',pl.cad.baglar.length===6,pl.cad.baglar.length);
const lin=await p.evaluate(()=>{const pl=window.__cadPlan();return window.TuelsanKat.linyeler(pl).map(l=>({no:l.no,yatay:l.dokum.yatay,say:l.say,manuel:l.manuel}));});
dogru('linyeler(): manuel hat uzunluğu kullanıldı',lin.some(l=>l.manuel&&l.yatay>11),lin);
// 5) OFFSET: 3 kopya, 5 cm
await arac('cad_offset');await tikla(3,1);await p.waitForTimeout(200);
await p.waitForSelector('[data-cadofs=adet]',{timeout:3000}).catch(async()=>console.log('PANEL YOK',(await p.textContent('#tpKomut')),JSON.stringify((await PL()).cad.hatlar.map(h=>h.pts))));await p.fill('[data-cadofs=adet]','3');await p.waitForTimeout(200);
const pano0=await p.textContent('#tpSecim');dogru('OFFSET paneli ve önizleme',/OFFSET/.test(pano0)&&/3 yeni hat/.test(pano0),pano0.slice(0,160));
await p.waitForTimeout(200);await p.click('[data-cadkom=ofsUygula]');await p.waitForTimeout(300);await p.screenshot({path:'/tmp/ui_c.png',fullPage:false,clip:{x:300,y:380,width:1100,height:900}});
pl=await PL();dogru('OFFSET: 3 kopya eklendi (toplam 4 hat)',pl.cad.hatlar.length===4,pl.cad.hatlar.length);
const dmin=(a,b)=>Math.min(...a.pts.map(q=>{let m=1e9;for(let i=1;i<b.pts.length;i++){const[x1,y1]=b.pts[i-1],[x2,y2]=b.pts[i],dx=x2-x1,dy=y2-y1,t=Math.max(0,Math.min(1,((q[0]-x1)*dx+(q[1]-y1)*dy)/(dx*dx+dy*dy)));m=Math.min(m,Math.hypot(q[0]-x1-t*dx,q[1]-y1-t*dy));}return m;}));
dogru('OFFSET: ilk kopya 5 cm',Math.abs(dmin(pl.cad.hatlar[1],pl.cad.hatlar[0])-0.05)<1e-6,dmin(pl.cad.hatlar[1],pl.cad.hatlar[0]));
// 6) UNDO / REDO
await p.click('[data-cadkom=undo]');await p.waitForTimeout(300);pl=await PL();dogru('UNDO: OFFSET geri alındı',pl.cad.hatlar.length===1,pl.cad.hatlar.length);
await p.click('[data-cadkom=redo]');await p.waitForTimeout(300);pl=await PL();dogru('REDO: OFFSET yinelendi',pl.cad.hatlar.length===4,pl.cad.hatlar.length);
// 7) GRIP: bağlı olmayan bir köşeyi sürükle (ilk kopyanın 2. köşesi)
await arac('cad_grip');const h1=pl.cad.hatlar[1];await tikla(h1.pts[1][0],h1.pts[1][1]+0.0);
const [gx,gy]=await W(h1.pts[1][0],h1.pts[1][1]),[hx,hy]=await W(h1.pts[1][0]-0.7,h1.pts[1][1]-0.4);
await p.mouse.move(gx,gy);await p.mouse.down();await p.mouse.move((gx+hx)/2,(gy+hy)/2,{steps:3});await p.mouse.move(hx,hy,{steps:3});await p.mouse.up();await p.waitForTimeout(300);
pl=await PL();dogru('GRIP: köşe sürüklendi, kimlik korunur',pl.cad.hatlar[1].id===h1.id&&Math.hypot(pl.cad.hatlar[1].pts[1][0]-h1.pts[1][0],pl.cad.hatlar[1].pts[1][1]-h1.pts[1][1])>0.3,pl.cad.hatlar[1].pts[1]);
// 8) T bağlantısı: ana hat üzerinde 3 dal
await arac('cad_t');for(const [x,y,x2,y2] of [[2.5,1,2.5,-1],[5,2,3,2],[7,5,7,7]]){await tikla(x,y);await tikla(x2,y2);await p.keyboard.press('Enter');await p.waitForTimeout(150);}
pl=await PL();dogru('T: 3 dal ve 3 düğüm',pl.cad.dugumler.length===3&&pl.cad.hatlar.length===7,[pl.cad.dugumler.length,pl.cad.hatlar.length]);
dogru('T: ana hat kimliği ve geometrisi korundu',pl.cad.hatlar[0].id===hid&&pl.cad.hatlar[0].pts.length>=5,pl.cad.hatlar[0].pts.length);
// 9) kesişme ≠ bağlantı: iki hat çaprazlanır, düğüm sayısı artmaz
await arac('cad_cizim');await tikla(3.5,-0.5);await tikla(3.5,0.5);await p.keyboard.press('Enter');await p.waitForTimeout(200);
await tikla(3.2,0.0);await tikla(3.9,0.0);await p.keyboard.press('Enter');await p.waitForTimeout(200);
pl=await PL();dogru('Kesişme elektriksel bağlantı kurmaz',pl.cad.dugumler.length===3,pl.cad.dugumler.length);
// 10) kayıt ve yeniden açma
await p.waitForTimeout(1500);await p.reload();await p.waitForTimeout(1500);
const ob2=await p.$('text=/Örnek/i');await p.$eval('#tabs [data-tab=tplan]',e=>e.click()).catch(()=>{});await p.waitForTimeout(800);
const pl2=await PL();dogru('Yeniden açılış: çizim, düğüm ve bağlar yerinde',pl2&&pl2.cad&&pl2.cad.hatlar.length===pl.cad.hatlar.length&&pl2.cad.dugumler.length===3&&pl2.cad.baglar.length===6,pl2&&pl2.cad&&[pl2.cad.hatlar.length,pl2.cad.dugumler.length,pl2.cad.baglar.length]);
// 11) DXF katmanları
const dxf=await p.evaluate(()=>{const pl=window.__cadPlan();const E=window.TuelsanKat.planE(pl,null,{sz:0.35});return [...new Set(E.map(e=>e.dk).filter(Boolean))];});
dogru('DXF katmanları: ELEKTRIK_LINYE ve ELEKTRIK_BAGLANTI',dxf.includes('ELEKTRIK_LINYE')&&dxf.includes('ELEKTRIK_BAGLANTI'),dxf);
console.log(say+' kontrol, '+ok+' geçti');
console.log('hata',JSON.stringify(hata.filter(x=>!/Failed to load/.test(x))));
await b.close();process.exit(ok===say&&!hata.filter(x=>/^PE/.test(x)).length?0:1);})();
