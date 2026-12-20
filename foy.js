process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');const fs=require('fs');(async()=>{const b=await chromium.launch();
const p=await (await b.newContext({viewport:{width:1440,height:1000}})).newPage();const errs=[];p.on('pageerror',e=>errs.push('PAGE '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_FAILED|net::/.test(m.text()))errs.push('CON '+m.text().slice(0,300))});
await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});
await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});
await p.addInitScript(()=>{try{localStorage.setItem('bey-gorunum','uzman')}catch(e){}});   /* v161: bu test uzman alanlarını kullanır */
await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(3000);
await p.click('[data-tab=proje]');await p.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true));await p.fill('#f-ayar-trafoKVA','400');await p.waitForTimeout(500);
await p.click('[data-tab=hesap]');await p.waitForTimeout(600);await p.click('[data-act=foyPdf]');await p.waitForTimeout(1500);
const o=await p.$('[data-act=ciktiOnayEvet], .pencere .btn.pri');if(o){await o.click();await p.waitForTimeout(1500);}
await p.click('[data-tab=icmal]');await p.waitForTimeout(300);await p.evaluate(()=>{document.querySelector('#malzemePanel').open=true});await p.click('[data-act=malzemeCsv]');await p.waitForTimeout(800);
const o2=await p.$('.pencere .btn.pri');if(o2){await o2.click();await p.waitForTimeout(800);}
const sv=await p.evaluate(()=>window.__saves);for(const s of sv){fs.writeFileSync(__dirname+'/shots/'+(s.ad.endsWith('.pdf')?'foy.pdf':'malzeme.csv'),Buffer.from(s.b64,'base64'));console.log(s.ad,Buffer.from(s.b64,'base64').length);}
console.log(errs);await b.close();})();
