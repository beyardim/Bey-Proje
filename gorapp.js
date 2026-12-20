process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
let ok=0,hata=0;const t=(ad,k,ek)=>{if(k)ok++;else{hata++;console.log('HATA',ad,ek==null?'':ek);}};
// v162: yeni görünüm — kart göstergeleri, tek satır gezinme, ΔU grafiği, kontrol halkası, basit üst çubuk
await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1500);
const k=s=>p.$eval(s,e=>e.click());
await k('#tabs [data-tab=proje]');await p.waitForTimeout(600);
t('özet kartlarında gösterge çubuğu (4)',(await p.$$('#antet .ok-bar')).length===4,(await p.$$('#antet .ok-bar')).length);
const du=await p.evaluate(()=>{const c=[...document.querySelectorAll('#antet .ozet-kart')].find(x=>/Gerilim/i.test(x.textContent));const i=c.querySelector('.ok-bar>i'),b=c.querySelector('.ok-bar>b');return{d:i.className,o:parseFloat(i.style.width),s:parseFloat(b.style.left),deg:c.querySelector('.ok-deg').textContent};});
t('ΔU göstergesi: değer sınırı aşınca dolu kısım sınır çizgisini geçer ve uyarı rengi',du.d==='warn'?du.o>du.s:du.o<=du.s,du);
t('bölüm gezinmesi düğme değil sekme satırı',(await p.$$('.proje-nav .pn-btn')).length>=5&&!(await p.$('.proje-nav .btn')),null);
t('parantezli bölüm adı kısaltıldı, tam ad başlıkta',await p.evaluate(()=>[...document.querySelectorAll('.pn-btn')].some(b=>/\(/.test(b.title)&&!/\(/.test(b.textContent))));
t('modül düğmeleri başlığın yanında',await p.evaluate(()=>{const m=document.querySelector('.pn-mod'),h=document.querySelector('#main h2');return !!m&&m.nextElementSibling===h&&m.querySelectorAll('[data-act=modul]').length===3;}));
t('açıklama yine kısaltılıyor (h2 + lead)',!!(await p.$('#main .lead .lead-ac')));
t('bilgi notları tek grupta',(await p.$$('.not-grup > .not-satir')).length>=1);
const ybt=await p.evaluate(()=>[getComputedStyle(document.querySelector('#yeniProje')).display,getComputedStyle(document.querySelector('.menu-ic [data-act=kuYeni]')).display]);
t('Basit: Yeni üst çubukta yok, ⋯ menüsünde var',ybt[0]==='none'&&ybt[1]!=='none',ybt);
const cc=async()=>p.$$eval('#ciktiCubuk .cc-btn',L=>L.filter(e=>getComputedStyle(e).display!=='none').length);
t('Basit: İndir çubuğu kapalı',await cc()===0);await k('#ciktiCubuk [data-act=ccAc]');await p.waitForTimeout(200);
t('İndir tıklanınca düğmeler açılıyor',await cc()>=2);await k('#ciktiCubuk [data-act=ccAc]');
await k('#tabs [data-tab=icmal]');await p.waitForTimeout(600);
const dg=await p.evaluate(()=>({n:document.querySelectorAll('.du-grafik .dg-satir').length,ic:window.__R?0:0,deg:[...document.querySelectorAll('.du-grafik .dg-deg')].map(e=>e.textContent),tab:[...document.querySelectorAll('#main table tbody tr:not(.not-satir):not(.top)')].slice(0,50).map(r=>r.lastElementChild&&r.lastElementChild.textContent.trim())}));
t('ΔU grafiğinde her abone bir satır',dg.n>=1&&dg.deg.every((d,i)=>dg.tab[i]&&d.replace('%','')===dg.tab[i]),dg);
await k('#tabs [data-tab=kontrol]');await p.waitForTimeout(600);
const kh=await p.evaluate(()=>{const h=document.querySelector('.k-halka b');const say=s=>[...document.querySelectorAll('.k-ozet .kpi')].find(x=>x.querySelector('b').textContent===s).querySelector('.chip').textContent.replace(/\D/g,'');return{h:h&&h.textContent,u:+say('Uygun'),b:+say('Bilgi'),k:+say('Kritik'),w:+say('Uyarı'),ilk:document.querySelector('.k-ozet').compareDocumentPosition(document.querySelector('#teslimPanel'))&4};});
t('kontrol halkası = (uygun + bilgi) / toplam',kh.h===(kh.u+kh.b)+'/'+(kh.u+kh.b+kh.k+kh.w),kh);
t('halka hazırlık listesinin üstünde',!!kh.ilk,kh);
t('eksik varken öneriler katlı',await p.evaluate(()=>{const e=document.querySelectorAll('#teslimPanel > .kl .chip.bad').length,d=document.querySelector('#teslimPanel details.tm-oneri');return e?!!d&&!d.open:true;}));
await p.evaluate(()=>document.documentElement.setAttribute('data-theme','dark'));await p.waitForTimeout(200);await k('#tabs [data-tab=proje]');await p.waitForTimeout(500);
await p.screenshot({path:'shots/gor_koyu.png'});
t('konsol hatası yok',!er.filter(x=>!/net::/.test(x)).length,er);
console.log(ok+' geçti, '+hata+' hata');await b.close();process.exit(hata?1:0)})()
