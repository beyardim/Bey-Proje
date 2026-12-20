process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
await p.setViewportSize({width:1440,height:2000});await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1200);
await p.$eval('#tabs [data-tab=tplan]',e=>e.click());await p.waitForTimeout(600);
await p.setInputFiles('#tpDosya',__dirname+'/altin/dxf/kat_mimari.dxf');await p.waitForTimeout(800);
await p.click('[data-act=tpYeniEkle]');await p.waitForTimeout(1000);await p.evaluate(()=>{const d=document.querySelector('#tpAyar');if(d)d.open=true;});
const cv=await p.$('#tpTuval');await p.setViewportSize({width:1440,height:3600});await p.waitForTimeout(500);const bb=await cv.boundingBox();
const W=12,H=10,s=Math.min((bb.width-40/1)/W,(bb.height-40)/H);const ox=(bb.width-W*s)/2, oy=bb.height-(bb.height-H*s)/2;
const at=async(x,y)=>{await p.mouse.click(bb.x+ox+x*s,bb.y+oy-y*s);await p.waitForTimeout(150);};
await at(5.6,5.6); // pano
await p.$eval('[data-act=tpArac][data-a=priz]',e=>e.click());for(const q of [[1,0.5],[3,0.5]]) await at(...q);
const arac=async(a,pts)=>{await p.$eval('[data-act=tpArac][data-a='+a+']',e=>e.click());for(const q of pts) await at(...q);};
await arac('zpano',[[5.0,5.6]]);await arac('data',[[1,4.6],[6,0.5],[8.3,2],[11.8,8]]);await arac('tv',[[0.3,3],[8,9.8]]);await arac('fo',[[5.3,4]]);
await arac('dedektor',[[2.5,2.5],[2.5,7.5],[6.8,3],[10,3]]);await arac('yanbtn',[[5.5,9.8]]);await arac('siren',[[4.7,6.5]]);await arac('cikis',[[4.9,8.5]]);
await arac('yanpanel',[[5.2,9.8]]);await arac('diafon',[[5.8,8.8]]);await arac('diafonbtn',[[6.2,9.9]]);await arac('zil',[[6.5,6]]);await arac('zilbtn',[[7.6,9.9]]);
await p.$eval('[data-act=tpArac][data-a=sec]',e=>e.click());await p.waitForTimeout(600);
await cv.screenshot({path:'shots/zp_plan.png'});
console.log('YAN',await p.$eval('#tpLinye',e=>{const t=e.innerText;const i=t.search(/zay[ıiI]f ak[ıiI]m hatlar/i);return t.slice(i,i+900);}));
// seçili zayıf sembol paneli
await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(500);await at(0.3,3);await p.waitForTimeout(500);console.log('SEC',await p.$eval('#tpSecim',e=>e.innerText));
// geri al / yinele
const say=()=>p.$eval('#tpLinye',e=>(e.innerText.match(/\d+ \(yıldız\)|seri/g)||[]).join(','));const s0=await say();
await p.keyboard.press('Delete');await p.waitForTimeout(400);console.log('sil sonrası',await say());await p.click('#geriAl');await p.waitForTimeout(500);const s1=await say();
console.log('geri al satır',s0,'→',s1);
await p.click('#yinele');await p.waitForTimeout(500);console.log('yinele',await say());
await p.$eval('[data-act=tpPdf]',e=>e.click());await p.waitForTimeout(2500);await p.$eval('[data-act=tpDxf]',e=>e.click());await p.waitForTimeout(1500);
await p.$eval('#tabs [data-tab=zayif]',e=>e.click());await p.waitForTimeout(800);
console.log('PLAN',await p.$eval('#zaPlan',e=>e.innerText));
await p.screenshot({path:'shots/zp_tab.png',fullPage:true});
// elle farklı değer gir: hata beklenir
await p.fill('[data-bind^="zayif.d."][data-bind$=".data"] >> nth=0','6');await p.waitForTimeout(800);
await p.click('h2');await p.waitForTimeout(400);
console.log('ELLE',await p.$eval('#zaPlan',e=>e.innerText.split('\n').filter(l=>/HATA|Data/.test(l)).join(' | ')));
await p.fill('[data-bind^="zayif.d."][data-bind$=".data"] >> nth=0','');await p.waitForTimeout(500);await p.click('h2');await p.waitForTimeout(400);
await p.click('[data-act=zayifPdf]');await p.waitForTimeout(2500);await p.click('[data-act=zayifDxf]');await p.waitForTimeout(1500);
const sv=await p.evaluate(()=>window.__saves);for(const x of sv){console.log('kayıt',x.ad,x.b64.length);require('fs').writeFileSync('shots/zp_'+x.ad.replace(/[^\w.]+/g,'_'),Buffer.from(x.b64,'base64'));}
console.log('hata',er.filter(x=>!/net::/.test(x)));await b.close()})()
