process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1200);
await p.$eval('#tabs [data-tab=ges]',e=>e.click());await p.waitForTimeout(600);
await p.selectOption('#f-ges-aktif','Evet');await p.waitForTimeout(800);
const i=await p.$('#f-ges-adet');await i.fill('14');await i.dispatchEvent('input');await p.waitForTimeout(600);
await p.screenshot({path:'shots/gapp1.png',fullPage:true});
await p.click('[data-act=gesPdf]');await p.waitForTimeout(2500);await p.click('[data-act=gesDxf]');await p.waitForTimeout(2000);
await p.$eval('#tabs [data-tab=cikti]',e=>e.click());await p.waitForTimeout(800);
await p.click('[data-act=teslimPdf]');await p.waitForTimeout(15000);
const sv=await p.evaluate(()=>window.__saves);for(const x of sv){console.log('kayıt',x.ad,x.b64.length);require('fs').writeFileSync('shots/dl_'+x.ad.replace(/[^\w.]+/g,'_'),Buffer.from(x.b64,'base64'));}
console.log('hata',er.filter(x=>!/net::/.test(x)));await b.close()})()
