process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
let ok=0,hata=0;const t=(ad,k,ek)=>{if(k)ok++;else{hata++;console.log('HATA',ad,ek==null?'':ek);}};
// v154: katman yöneticisi ve temizleme özeti
await p.setViewportSize({width:1440,height:2400});await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1200);
await p.$eval('#tabs [data-tab=aboneler]',e=>e.click());await p.waitForTimeout(400);await p.click('[data-act=abEkle]');await p.waitForTimeout(500);
await p.$eval('#tabs [data-tab=tplan]',e=>e.click());await p.waitForTimeout(600);
await p.setInputFiles('#tpDosya',__dirname+'/altin/dxf/kat_mimari.dxf');await p.waitForTimeout(800);
await p.click('[data-act=tpYeniEkle]');await p.waitForTimeout(1000);await p.evaluate(()=>{const d=document.querySelector('#tpAyar');if(d)d.open=true;});
const goster=()=>p.$$eval('.tp-an > div',L=>+L[1].querySelector('b').innerText);
const satirlar=()=>p.$$eval('#tpKatmanTablo tbody tr',L=>L.filter(r=>r.style.display!=='none').map(r=>r.cells[1].innerText));
t('katman araçları ve temizleme özeti var',!!(await p.$('#tpKatmanArac'))&&!!(await p.$('#tpTemizOzet')));
await p.fill('#tpKatmanAra','duv');await p.waitForTimeout(200);
t('arama süzüyor',(await satirlar()).join()==='DUVAR',await satirlar());
await p.fill('#tpKatmanAra','');await p.waitForTimeout(200);
await p.click('[data-act=tpKatmanHepsi][data-v="0"]');await p.waitForTimeout(800);
t('tümünü gizle → gösterilen çizgi 0',(await goster())===0,await goster());
t('temizleme özeti gizlenen sayıyı yazıyor',/Gizlenen \d+ çizgi: \d+ gizli katmanlarda/.test(await p.$eval('#tpTemizOzet',e=>e.innerText)));
await p.click('[data-act=tpKatmanHepsi][data-v="1"]');await p.waitForTimeout(800);
const tum=await goster();t('tümünü göster',tum>40,tum);
await p.click('[data-act=tpKatmanIzole][data-k="DUVAR"]');await p.waitForTimeout(800);
t('yalnız DUVAR (16 çizgi)',(await goster())===16,await goster());
await p.click('[data-act=tpKatmanHepsi][data-v="1"]');await p.waitForTimeout(800);
await p.selectOption('#tpKatmanSira','n');await p.waitForTimeout(800);
t('çizgi sayısına göre sıralama',(await p.$$eval('#tpKatmanTablo tbody tr',L=>L.map(r=>+r.cells[3].innerText))).every((v,i,a)=>!i||a[i-1]>=v));
await p.selectOption('[data-tpkat="MOBILYA"]','duvar');await p.waitForTimeout(800);
await p.click('[data-act=tpKatmanHatirla]');await p.waitForTimeout(500);
await p.setInputFiles('#tpDosya',__dirname+'/altin/dxf/kat_mimari.dxf');await p.waitForTimeout(800);await p.click('[data-act=tpYeniEkle]');await p.waitForTimeout(1000);await p.evaluate(()=>{const d=document.querySelector('#tpAyar');if(d)d.open=true;});
t('hatırlanan kategori yeni planda uygulandı',(await p.$eval('[data-tpkat="MOBILYA"]',e=>e.value))==='duvar');
t('konsol hatası yok',!er.filter(x=>!/net::/.test(x)).length,er);
console.log(ok+' geçti, '+hata+' hata');await b.close();process.exit(hata?1:0)})()
