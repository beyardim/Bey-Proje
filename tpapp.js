process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
await p.setViewportSize({width:1440,height:2000});await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1200);
await p.$eval('#tabs [data-tab=tplan]',e=>e.click());await p.waitForTimeout(600);
await p.setInputFiles('#tpDosya',__dirname+'/altin/dxf/kat_mimari.dxf');await p.waitForTimeout(800);
await p.screenshot({path:'shots/tp0.png'});
await p.click('[data-act=tpYeniEkle]');await p.waitForTimeout(1000);await p.evaluate(()=>{const d=document.querySelector('#tpAyar');if(d)d.open=true;});
const cv=await p.$('#tpTuval');await p.setViewportSize({width:1440,height:3600});await p.waitForTimeout(500);const bb=await cv.boundingBox();
// world→screen via TPV is internal; click relative to canvas: plan 12x10 m fitted
const W=12,H=10,s=Math.min((bb.width-40/1)/W,(bb.height-40)/H);const ox=(bb.width-W*s)/2, oy=bb.height-(bb.height-H*s)/2;
const at=async(x,y)=>{await p.mouse.click(bb.x+ox+x*s,bb.y+oy-y*s);await p.waitForTimeout(120);};
await at(5.6,5.6); // pano (tool auto pano)
for(const q of [[1,0.5],[3,0.5],[4.6,2.5],[1,4.6],[0.5,3],[6,0.5],[8.3,2],[5.3,4]]) await at(...q);
await p.$eval('[data-act=tpArac][data-a=lamba]',e=>e.click());for(const q of [[2.5,2.5],[2.5,7.5],[6.8,3],[10,3],[8,8]]) await at(...q);
await p.$eval('[data-act=tpArac][data-a=anahtar]',e=>e.click());for(const q of [[4.7,1.5],[4.7,6.5],[8.8,2.5]]) await at(...q);
await p.$eval('[data-act=tpArac][data-a=firin]',e=>e.click());await at(1,9.5);await p.$eval('[data-act=tpArac][data-a=camasir]',e=>e.click());await at(11,1);
await p.$eval('[data-act=tpArac][data-a=sec]',e=>e.click());await p.click('[data-act=tpOto]');await p.waitForTimeout(800);
await p.screenshot({path:'shots/tp1.png',fullPage:true});
console.log(await p.$eval('#tpLinye',e=>e.innerText.slice(0,600)));
await p.click('[data-act=tpAktar]');await p.waitForTimeout(300);await p.click('[data-act=tpAktar]');await p.waitForTimeout(600);
await p.$eval('[data-act=tpPdf]',e=>e.click());await p.waitForTimeout(2500);await p.$eval('[data-act=tpDxf]',e=>e.click());await p.waitForTimeout(1500);await p.$eval('#tabs [data-tab=cikti]',e=>e.click());await p.waitForTimeout(600);await p.click('[data-act=teslimPdf]');await p.waitForTimeout(12000);
await p.$eval('#tabs [data-tab=aboneler]',e=>e.click());await p.waitForTimeout(800);await p.screenshot({path:'shots/tp2.png'});
const sv=await p.evaluate(()=>window.__saves);for(const x of sv){console.log('kayıt',x.ad,x.b64.length);require('fs').writeFileSync('shots/dl_'+x.ad.replace(/[^\w.]+/g,'_'),Buffer.from(x.b64,'base64'));}
console.log('hata',er.filter(x=>!/net::/.test(x)));await b.close()})()
