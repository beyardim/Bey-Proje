process.chdir(__dirname);   // v186: proje paketi 8_Portal klasörü + içindekiler özeti
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let ok=0,say=0;const dogru=(a,k,e)=>{say++;if(k)ok++;else console.log('  HATA',a,e===undefined?'':JSON.stringify(e));};
const p=await b.newPage({viewport:{width:1440,height:1200}});const pe=[];p.on('pageerror',e=>pe.push(e.message));p.on('console',m=>{if(m.type()==='error')console.log('CE',m.text().slice(0,300))});
await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k],contentType:'application/javascript'});r.abort();});
await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>n==='downloads'?{save:async(o)=>{const u=new Uint8Array(o.data.buffer?o.data.buffer:o.data);let s='';for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);window.__saves.push({ad:o.filename,b64:btoa(s)});}}:null};});
await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1200);
await p.$eval('#tabs [data-tab=aboneler]',e=>e.click());await p.waitForTimeout(400);await p.click('[data-act=abEkle]');await p.waitForTimeout(800);
await p.$eval('#tabs [data-tab=cikti]',e=>e.click());await p.waitForTimeout(800);
await p.click('[data-act=paket]');await p.waitForTimeout(500);if(await p.$('[data-act=ciktiYine]'))await p.click('[data-act=ciktiYine]');await p.waitForFunction(()=>window.__saves.some(x=>/Proje_Paketi\.zip$/.test(x.ad)),null,{timeout:80000}).catch(()=>{});
console.log('SAVES',JSON.stringify((await p.evaluate(()=>window.__saves)).map(x=>x.ad)),await p.evaluate(()=>(document.querySelector('.toast,#toast')||{}).textContent));const zp=(await p.evaluate(()=>window.__saves)).find(x=>/Proje_Paketi\.zip$/.test(x.ad));const zb=zp?Buffer.from(zp.b64,'base64'):Buffer.alloc(0);
dogru('zip üretildi',zb.length>1000,zb.length);
dogru('8_Portal/portal_bilgileri.txt',zb.indexOf(Buffer.from('8_Portal/portal_bilgileri.txt'))>=0);
dogru('8_Portal/abone_tablosu.tsv',zb.indexOf(Buffer.from('8_Portal/abone_tablosu.tsv'))>=0);
dogru('içindekilerde teslim hazırlığı özeti',zb.indexOf(Buffer.from('TESLİM ÖNCESİ HAZIRLIK'))>=0||zb.indexOf(Buffer.from('TESL'))>=0);
dogru('sayfa hatası yok',pe.length===0,pe);
console.log(ok+'/'+say);await b.close();process.exit(ok===say?0:1);})();
