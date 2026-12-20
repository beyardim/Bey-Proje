process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1500,height:1000}});const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1200);
await p.click('#tabs [data-tab=aboneler]');await p.waitForTimeout(400);await p.click('[data-act=altEkle]');await p.waitForTimeout(300);
await p.click('#tabs [data-tab=pafta]').catch(()=>{});await p.waitForTimeout(1500);
const sv=await p.$('#main svg');if(sv){await sv.scrollIntoViewIfNeeded();await sv.screenshot({path:'shots/altpafta.png'});}console.log('hata',er);
await b.close()})()
