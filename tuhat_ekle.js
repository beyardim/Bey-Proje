process.chdir(__dirname);   // v185: "Hat ekle" — düğme ekranda yerinde kalır, yeni satır görünür, imleç açıklama alanında
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let ok=0,say=0;const dogru=(a,k,e)=>{say++;if(k)ok++;else console.log('  HATA',a,e===undefined?'':JSON.stringify(e));};
const p=await b.newPage({viewport:{width:1500,height:780}});const pe=[];p.on('pageerror',e=>pe.push(e.message));
await p.route('**/cdn.jsdelivr.net/**',r=>r.abort());await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.addInitScript(()=>{window.claude={use:async()=>null};});
await p.goto('file://'+__dirname+'/tuelsan_proje.html');await p.waitForTimeout(1200);
await p.click('#tabs [data-tab=aboneler]');await p.waitForTimeout(500);if(!(await p.$('[data-act=hatEkle]'))){await p.click('[data-act=abEkle]');await p.waitForTimeout(800);}
for(let i=0;i<8;i++){await p.click('[data-act=hatEkle]');await p.waitForTimeout(100);}
await p.evaluate(()=>document.querySelector('[data-act=hatEkle]').scrollIntoView({block:'center'}));await p.waitForTimeout(300);
const ust=()=>p.evaluate(()=>Math.round(document.querySelector('[data-act=hatEkle]').getBoundingClientRect().top));
const sat=()=>p.evaluate(()=>document.querySelectorAll('#abEditor tbody tr').length);
const t0=await ust(),n0=await sat();
for(let i=0;i<3;i++){await p.click('[data-act=hatEkle]');await p.waitForTimeout(150);}
dogru('3 basış: 3 satır eklendi',(await sat())===n0+3,[n0,await sat()]);
dogru('düğme ekranda aynı yerde kaldı',Math.abs((await ust())-t0)<=1,[t0,await ust()]);
const bind=await p.evaluate(()=>document.activeElement.getAttribute('data-bind'));
dogru('imleç yeni satırın açıklama alanında',/hatlar\.\d+\.aciklama$/.test(bind||''),bind);
await p.keyboard.type('Pompa');await p.waitForTimeout(150);
dogru('yazılan metin yeni satıra düştü',await p.evaluate(b=>document.querySelector('[data-bind="'+b+'"]').value==='Pompa',bind));
const g=await p.evaluate(()=>{const r=document.activeElement.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight});
dogru('yeni satır ekranda görünür',g);
dogru('sayfa hatası yok',pe.length===0,pe);
console.log(ok+'/'+say);console.log('hata '+JSON.stringify(pe));await b.close();process.exit(ok===say?0:1);})();
