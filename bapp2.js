process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
await p.addInitScript(()=>{try{localStorage.setItem('bey-gorunum','uzman')}catch(e){}});   /* v161: bu test uzman alanlarını kullanır */
await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1200);
await p.$eval('#tabs [data-tab=proje]',e=>e.click());await p.waitForTimeout(600);
await p.evaluate(()=>document.querySelectorAll('details.panel').forEach(d=>d.open=true));
const fill=async(id,v)=>{const i=await p.$('#'+id);await i.fill(v);await i.dispatchEvent('input');await p.waitForTimeout(250);};
await fill('f-bilgi-insaatAlani','450');await fill('f-M-emo-bm','21050');await fill('f-M-emo-mmhk','0,0254');await fill('f-M-emo-hdo','0,10');await fill('f-M-emo-hbo','1');
console.log('bedel:',await p.$eval('#bedelSonuc',e=>e.innerText.replace(/\s+/g,' ')));
await p.click('[data-act=bedelAktar]');await p.waitForTimeout(600);
console.log('bedel alanı:',await p.$eval('#f-bilgi-bedel',e=>e.value));
const bp=await p.$('#bedelSonuc');await bp.scrollIntoViewIfNeeded();await p.screenshot({path:'shots/bedel.png'});
await p.$eval('#tabs [data-tab=hesap]',e=>e.click());await p.waitForTimeout(800);
await fill('f-jen-motor','7,5');await fill('f-ups-yuk','3000');
const jp=await p.$('#jenPanel');await jp.scrollIntoViewIfNeeded();await jp.screenshot({path:'shots/jen.png'});
await p.$eval('#tabs [data-tab=takip]',e=>e.click());await p.waitForTimeout(800);
await p.click('[data-act=gelirXlsx]');await p.waitForTimeout(1500);
const sv=await p.evaluate(()=>window.__saves);for(const x of sv){console.log('kayıt',x.ad);require('fs').writeFileSync('shots/dl_'+x.ad.replace(/[^\w.]+/g,'_'),Buffer.from(x.b64,'base64'));}
console.log('hata',er.filter(x=>!/net::/.test(x)));await b.close()})()
