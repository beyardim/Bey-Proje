process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1500,height:1000}});const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1200);
const tabs=await p.$$eval('#tabs [data-tab]',l=>l.map(x=>x.dataset.tab));console.log(tabs.join(','));
await p.$eval('#tabs [data-tab=proje]',e=>e.click());await p.waitForTimeout(500);
const el=await p.$('label:has-text("Ana eşpotansiyel iletkeni")');if(el){const sec=await el.evaluateHandle(e=>e.closest('section,details'));await sec.screenshot({path:'shots/hid_ui.png'});}
await p.$eval('#tabs [data-tab=sema]',e=>e.click());await p.waitForTimeout(1200);
console.log('hata',er);await b.close()})()
