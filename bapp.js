process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1200);
await p.$eval('#tabs [data-tab=zayif]',e=>e.click());await p.waitForTimeout(800);
await p.screenshot({path:'shots/zapp1.png'});
await p.selectOption('#f-zayif-kamera','Evet');await p.waitForTimeout(500);
const i=await p.$('input[data-bind^="zayif.d."][data-bind$=".tv"]');await i.fill('2');await i.dispatchEvent('input');await p.waitForTimeout(500);
console.log('malz:',await p.$eval('#zaMalz',e=>e.innerText.replace(/\s+/g,' ').slice(0,400)));
const s=await p.$('#zaCizim');await s.scrollIntoViewIfNeeded();await s.screenshot({path:'shots/zapp2.png'});
await p.click('[data-act=birlesikPdf]');await p.waitForTimeout(2500);await p.click('[data-act=birlesikDxf]');await p.waitForTimeout(2500);
const sv=await p.evaluate(()=>window.__saves);for(const x of sv){console.log('kayıt',x.ad);require('fs').writeFileSync('shots/'+(x.ad.endsWith('.pdf')?'birlesik.pdf':'birlesik_dl.'+x.ad.split('.').pop()),Buffer.from(x.b64,'base64'));}
console.log('hata',er.filter(x=>!/net::/.test(x)));await b.close()})()
