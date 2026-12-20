const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await (await b.newContext({viewport:{width:1440,height:900}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/cdn.jsdelivr.net/**',r=>r.abort());await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1500);
const oku=async()=>p.evaluate(()=>({sig:document.getElementById('f-ayar-anaSigortaA').placeholder,kes:document.getElementById('f-ayar-anaKesit').placeholder,sigDeger:document.getElementById('f-ayar-anaSigortaA').value}));
await p.click('[data-tab=proje]');await p.waitForTimeout(400);console.log('örnek proje',await oku());
await p.click('[data-tab=aboneler]');await p.waitForTimeout(300);
await p.click('#abListe > *:nth-child(1)');await p.waitForTimeout(200);
for(const v of ['63','80','100']){await p.fill('[id$=-sigorta][id^=f-aboneler]',v);await p.waitForTimeout(500);await p.click('[data-tab=proje]');await p.waitForTimeout(400);console.log('abone sigorta',v,await oku());
 await p.click('[data-tab=kontrol]');await p.waitForTimeout(300);console.log(await p.$$eval('.k',a=>a.filter(x=>/Ana kompakt|Seçicilik/.test(x.textContent)).map(x=>x.textContent.replace(/\s+/g,' ').slice(0,300))));await p.click('[data-tab=aboneler]');await p.waitForTimeout(300);}
console.log(errs);await b.close();})();
