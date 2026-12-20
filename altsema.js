process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1500,height:1000},deviceScaleFactor:2});const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1200);
await p.click('#tabs [data-tab=aboneler]');await p.waitForTimeout(400);
await p.click('[data-act=altEkle]');await p.waitForTimeout(300);await p.click('[data-act=altEkle]');await p.waitForTimeout(300);
const ab=await p.$$('.ab-item');if(ab[1]){await ab[1].click();await p.waitForTimeout(300);await p.click('[data-act=altEkle]');await p.waitForTimeout(300);}
await p.click('#tabs [data-tab=sema]');await p.waitForTimeout(1200);
const sv=await p.$('#main svg');await sv.scrollIntoViewIfNeeded();await sv.screenshot({path:'shots/altsema.png'});console.log('hata',er);
await b.close()})()
