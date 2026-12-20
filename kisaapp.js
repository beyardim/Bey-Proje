process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
let ok=0,hata=0;const t=(ad,k,ek)=>{if(k)ok++;else{hata++;console.log('HATA',ad,ek==null?'':ek);}};
// v159: belgeler proje paketinde, kâğıda sığan ölçek, eski fiyat uyarısı
await p.addInitScript(()=>{try{if(!localStorage.getItem('__v159')){localStorage.setItem('__v159','1');localStorage.setItem('tuelsan-muellif',JSON.stringify({fiyat:{'adet|Topraklı priz':{f:10,t:'2025-01-01'}}}));}}catch(e){}});
await p.setViewportSize({width:1440,height:2400});await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1200);
await p.$eval('#tabs [data-tab=aboneler]',e=>e.click());await p.waitForTimeout(400);await p.click('[data-act=abEkle]');await p.waitForTimeout(800);
await p.$eval('#tabs [data-tab=tplan]',e=>e.click());await p.waitForTimeout(600);
await p.setInputFiles('#tpDosya',__dirname+'/altin/dxf/kat_mimari.dxf');await p.waitForTimeout(800);await p.click('[data-act=tpYeniEkle]');await p.waitForTimeout(1000);await p.evaluate(()=>{const d=document.querySelector('#tpAyar');if(d)d.open=true;});
const at=async(x,y)=>{const c=await p.$('#tpTuval');await c.scrollIntoViewIfNeeded();const b2=await c.boundingBox();const r=await p.evaluate(([x,y])=>window.__tpEkr(x,y),[x,y]);await p.mouse.click(b2.x+r[0],b2.y+r[1]);await p.waitForTimeout(150);};
await at(5.6,5.6);await p.$eval('[data-act=tpArac][data-a=priz]',e=>e.click());for(const q of [[1,0.5],[3,0.5]]) await at(...q);await p.$eval('[data-act=tpArac][data-a=sec]',e=>e.click());await p.click('[data-act=tpOto]');await p.waitForTimeout(600);
// eski fiyat
await p.$eval('#tabs [data-tab=icmal]',e=>e.click());await p.waitForTimeout(900);await p.evaluate(()=>{document.querySelector('#malzemePanel').open=true;});
t('eski fiyat işaretli (2025 tarihli priz fiyatı)',await p.$eval('#malzemePanel input[data-fiyat="adet|Topraklı priz"]',i=>!!i.closest('tr').querySelector('[data-mtarih] .chip.warn')));
t('toplamda eski fiyat sayısı',/1 fiyat 90 günden eski/.test(await p.$eval('#malzemeToplam',e=>e.innerText)));
// kâğıda sığan ölçek
await p.$eval('#tabs [data-tab=pafta]',e=>e.click());await p.waitForTimeout(1000);await p.selectOption('[data-bind="pafta.kagit"]','A4');await p.waitForTimeout(1500);
const ob=await p.$eval('#tpOlcekBilgi',e=>e.innerText).catch(()=>'');t('A4\'te tesisat planı 1/100 (küçültmeden)',/kat_mimari 1\/100/.test(ob)&&!/küçültüldü/.test(ob),ob);
await p.selectOption('[data-bind="pafta.kagit"]','A2');await p.waitForTimeout(1500);
t('A2\'de 1/50',/kat_mimari 1\/50/.test(await p.$eval('#tpOlcekBilgi',e=>e.innerText).catch(()=>'')));
// belgeler pakette
require('fs').writeFileSync('shots/ruhsat.pdf',Buffer.from('%PDF-1.4\nruhsat\n%%EOF'));
await p.$eval('#tabs [data-tab=takip]',e=>e.click());await p.waitForTimeout(900);await p.selectOption('#dokTur','Yapı ruhsatı');await p.setInputFiles('#dokDosya',__dirname+'/shots/ruhsat.pdf');await p.waitForTimeout(1500);
await p.$eval('#tabs [data-tab=cikti]',e=>e.click());await p.waitForTimeout(1200);await p.check('#paketBelge');await p.waitForTimeout(300);
const n0=await p.evaluate(()=>window.__saves.length);await p.click('[data-act=paket]');await p.waitForTimeout(16000);
const zp=(await p.evaluate(()=>window.__saves)).slice(n0).find(x=>/Proje_Paketi\.zip$/.test(x.ad));const zb=zp?Buffer.from(zp.b64,'base64'):Buffer.alloc(0);
t('pakette 7_Belgeler/ruhsat.pdf ve içeriği',zb.indexOf(Buffer.from('7_Belgeler/ruhsat.pdf'))>=0&&zb.indexOf(Buffer.from('%PDF-1.4\nruhsat'))>=0,zp&&zp.ad);
await p.$eval('#tabs [data-tab=proje]',e=>e.click());await p.waitForTimeout(400);await p.$eval('#tabs [data-tab=cikti]',e=>e.click());await p.waitForTimeout(800);
t('"belgeleri ekle" seçimi kalıcı',await p.$eval('#paketBelge',e=>e.checked));
t('konsol hatası yok',!er.filter(x=>!/net::/.test(x)).length,er);
console.log(ok+' geçti, '+hata+' hata');await b.close();process.exit(hata?1:0)})()
