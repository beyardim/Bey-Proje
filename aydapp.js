process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
await p.setViewportSize({width:1440,height:2400});await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1200);
await p.$eval('#tabs [data-tab=tplan]',e=>e.click());await p.waitForTimeout(600);
await p.setInputFiles('#tpDosya',__dirname+'/altin/dxf/test_mimari.dxf');await p.waitForTimeout(800);await p.selectOption('#tpBirim','cm');
await p.click('[data-act=tpYeniEkle]');await p.waitForTimeout(1000);await p.evaluate(()=>{const d=document.querySelector('#tpAyar');if(d)d.open=true;});
const tab=async()=>p.$eval('#tpAyd',e=>e.innerText.split('\n').filter(l=>/Mahal|SALON|TOPLAM/.test(l)).join(' || '));
console.log('ODALAR',await tab());
await p.click('[data-act=tpAydAktar]');await p.waitForTimeout(800);console.log('AKTAR',await tab());
await p.click('[data-act=tpAydYerlestir]');await p.waitForTimeout(1500);console.log('YERLEŞTİR',await tab());
console.log('LINYE',await p.$eval('#tpLinye',e=>e.innerText.slice(0,500)));
const cv=await p.$('#tpTuval');await cv.screenshot({path:'shots/ayd_plan.png'});
// hesap tablosu
await p.$eval('#tabs [data-tab=hesap]',e=>e.click());await p.waitForTimeout(800);
console.log('HESAP',await p.$eval('#aydPanel table',e=>e.innerText.split('\n').slice(0,6).join(' | ')));
// oda ölçüsü değişimi: mimari analiz kategorisini değiştirerek bir duvar katmanını gizle → oda birleşir, alan güncellenir
await p.$eval('#tabs [data-tab=tplan]',e=>e.click());await p.waitForTimeout(800);
await p.click('input[data-tpgoster="0"]');await p.waitForTimeout(1200);console.log('İÇ DUVAR GİZLİ',await tab());
await p.$eval('#tabs [data-tab=hesap]',e=>e.click());await p.waitForTimeout(800);
console.log('HESAP2',await p.$eval('#aydPanel table',e=>e.innerText.split('\n').slice(0,6).join(' | ')));
await p.click('#geriAl');await p.waitForTimeout(800);
console.log('HESAP geri',await p.$eval('#aydPanel table',e=>e.innerText.split('\n').slice(0,6).join(' | ')));
console.log('hata',er.filter(x=>!/net::/.test(x)));await b.close()})()
