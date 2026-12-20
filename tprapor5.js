process.chdir(__dirname);   // v185: periyodik rapor — tesis sayfası, QR üretimi/okuma, kod ile açma, iki cihaz arası eşitleme (sahte hesap deposuyla)
const {chromium}=require('playwright');const fs=require('fs'),cp=require('child_process'),os=require('os'),path=require('path');
const NM=process.env.BEY_NM||__dirname+'/node/node_modules/';
const SAHTE=`(function(){
 var S=window.__st;function yol(p){return p.join('/');}
 function doc(p){return {id:p[p.length-1],set:function(v){return S.set(yol(p),JSON.stringify(v));},delete:function(){return S.del(yol(p));},get:function(){return S.get(yol(p)).then(function(r){return {exists:r!=null,data:function(){return r==null?null:JSON.parse(r);}};});},collection:function(n){return col(p.concat([n]));}};}
 function col(p){return {doc:function(id){return doc(p.concat([id]));},onSnapshot:function(f){var son='';function tik(){S.list(yol(p)+'/').then(function(l){var j=JSON.stringify(l);if(j===son)return;son=j;f({docs:l.map(function(x){return {id:x[0],data:function(){return JSON.parse(x[1]);}};})});});}tik();setInterval(tik,150);}};}
 window.claude={use:function(n){if(n==='db')return Promise.resolve({collection:function(s){return col(s.split('/'));}});if(n==='user')return Promise.resolve({id:function(){return Promise.resolve('u1');}});return Promise.resolve(null);}};
})();`;
(async()=>{const b=await chromium.launch();const hata=[];let ok=0,say=0;
const dogru=(ad,k,ek)=>{say++;if(k)ok++;else{hata.push('HATA '+ad+(ek!==undefined?' '+JSON.stringify(ek):''));console.log('  HATA',ad,ek===undefined?'':JSON.stringify(ek));}};
const store=new Map();
async function sayfa(sahte){const ctx=await b.newContext({viewport:{width:1280,height:900}});const p=await ctx.newPage();p.on('pageerror',e=>hata.push('PE '+e.message));p.on('dialog',d=>d.accept(d.type()==='prompt'?(d.message().includes('bağlantı')?'https://example.test/app':'Eşitleme Apt.'):undefined));
 await p.route('**/cdn.jsdelivr.net/**',r=>{const u=r.request().url();const m={'jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js'};for(const k in m)if(u.includes(k))return r.fulfill({path:NM+m[k],contentType:'application/javascript'});r.abort();});
 await p.route('**/fonts.googleapis.com/**',r=>r.abort());
 if(sahte){await p.exposeFunction('__st_set',(k,v)=>{store.set(k,v);});await p.exposeFunction('__st_del',k=>{store.delete(k);});await p.exposeFunction('__st_get',k=>store.has(k)?store.get(k):null);await p.exposeFunction('__st_list',pre=>[...store.entries()].filter(([k])=>k.startsWith(pre)&&!k.slice(pre.length).includes('/')).map(([k,v])=>[k.slice(pre.length),v]));
  await p.addInitScript(SAHTE.replace('var S=window.__st;','var S={set:function(k,v){return window.__st_set(k,v);},del:function(k){return window.__st_del(k);},get:function(k){return window.__st_get(k);},list:function(k){return window.__st_list(k);}};'));}
 else await p.addInitScript(()=>{window.claude={use:async()=>null};});
 return p;}
// ---- A) QR üretimi ve okunması (tek cihaz)
const a=await sayfa(false);await a.goto('file://'+__dirname+'/tuelsan_proje.html');await a.waitForTimeout(900);
await a.evaluate(()=>window.TuelsanRapor.ac());
await a.click('button:has-text("Yeni tesis")');await a.waitForTimeout(300);
dogru('Yeni tesis → tesis sayfası açıldı',(await a.$eval('#raporSayfa',e=>e.textContent)).includes('Bu tesisin raporları'));
const kod=await a.evaluate(()=>{const T=window.TuelsanRapor;const d=T.DB();return Object.values(d.tesisler)[0].kod;});
dogru('Tesis kodu 6 karakter',/^[A-HJ-NP-Z2-9]{6}$/.test(kod),kod);
await a.click('button:has-text("QR etiketi")');await a.waitForTimeout(200);
await a.addScriptTag({path:NM+'jsqr/dist/jsQR.js'});
const qr=await a.evaluate(()=>{const c=document.getElementById('rpQr'),g=c.getContext('2d'),d=g.getImageData(0,0,c.width,c.height);const r=window.jsQR(d.data,c.width,c.height);return r&&r.data;});
dogru('QR görüntüsü okununca bağlantı+kod çıkar',qr&&qr.endsWith('#t='+kod)&&qr.startsWith('https://claude.ai/artifact/'),qr);
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'rp5-'));
const pdf=await a.evaluate(async()=>{const T=window.TuelsanRapor;return null;});
// PDF etiketi: düğmeye bas, indirmeyi yakala (claude yok → yerel indirme)
const [ind]=await Promise.all([a.waitForEvent('download'),a.click('button:has-text("PDF etiket")')]);
await ind.saveAs(tmp+'/etiket.pdf');
dogru('PDF etiketi üretildi',fs.readFileSync(tmp+'/etiket.pdf').slice(0,5).toString()==='%PDF-'&&/Eşitleme|QR|TESİS/.test(cp.spawnSync('pdftotext',[tmp+'/etiket.pdf','-']).stdout.toString()));
dogru('Etiket PDF\'inde QR görseli',cp.spawnSync('pdfimages',['-list',tmp+'/etiket.pdf']).stdout.toString().includes('image'));
await a.click('button:has-text("Kapat")');
// uygulama bağlantısı değişimi
await a.click('button:has-text("QR etiketi")');await a.click('button:has-text("Uygulama bağlantısı")');await a.waitForTimeout(300);
const qr2=await a.evaluate(()=>{const c=document.getElementById('rpQr'),d=c.getContext('2d').getImageData(0,0,c.width,c.height);const r=window.jsQR(d.data,c.width,c.height);return r&&r.data;});
dogru('Bağlantı değişince QR güncellenir',qr2==='https://example.test/app#t='+kod,qr2);
await a.click('button:has-text("Kapat")');
// kod ile açma: tara modalı → kod gir
await a.click('button:has-text("← Raporlar")');await a.click('button:has-text("QR tara / kod gir")');
await a.fill('#rpKodGir',qr2);await a.click('#rpKodGir ~ div button:has-text("Aç")');await a.waitForTimeout(300);
dogru('QR bağlantısından tesis açıldı',(await a.$eval('#raporSayfa',e=>e.textContent)).includes('Kod: '+kod));
// yeni rapor bu tesis için
await a.click('[data-tpl-tesis="ag-topraklama"]');await a.waitForTimeout(300);
dogru('Tesis sayfasından rapor başlatılınca tesise bağlı',await a.evaluate(()=>{const d=window.TuelsanRapor.DB();return Object.values(d.raporlar).some(r=>r.tesis&&r.tpl==='ag-topraklama');}));
// URL hash ile açılış: yeni sayfa aynı localStorage? → ayrı context, localStorage'ı aktar
const yer=await a.evaluate(()=>localStorage.getItem('bey_rapor_v1'));
const h=await sayfa(false);await h.addInitScript(v=>{if(!localStorage.getItem('bey_rapor_v1'))localStorage.setItem('bey_rapor_v1',v);},yer);
await h.goto('file://'+__dirname+'/tuelsan_proje.html#t='+kod);await h.waitForTimeout(1500);
dogru('Adres #t=KOD ile açılınca doğrudan tesis sayfası',(await h.$eval('#raporSayfa',(e,k)=>!e.hidden&&e.textContent.includes('Kod: '+k),kod)));
await h.goto('file://'+__dirname+'/tuelsan_proje.html#t=ZZZZZZ');await h.waitForTimeout(500);
dogru('Bilinmeyen kod: “aranıyor/bulunamadı” gösterilir, hata yok',(await h.$eval('#raporSayfa',e=>e.textContent)).includes('ZZZZZZ'));
// ---- B) İki cihaz eşitleme
const A=await sayfa(true),B=await sayfa(true);
await A.goto('file://'+__dirname+'/tuelsan_proje.html');await A.waitForTimeout(900);
await A.evaluate(()=>window.TuelsanRapor.ac());await A.click('button:has-text("Yeni tesis")');await A.waitForTimeout(300);
const kodA=await A.evaluate(()=>Object.values(window.TuelsanRapor.DB().tesisler)[0].kod);
await A.click('[data-tpl-tesis="ag-topraklama"]');await A.waitForTimeout(300);
await A.locator('#raporSayfa input[type=text][data-k]').first().fill('Bulut Firma');
await A.setInputFiles('#rpFotoSec','/tmp/foto1.png');await A.waitForTimeout(1500);
await A.waitForTimeout(1800);
dogru('Cihaz A: rapor ve tesis hesap deposuna yazıldı',[...store.keys()].some(k=>k.includes('/r_'))&&[...store.keys()].some(k=>k.endsWith('/ayar')),[...store.keys()].slice(0,8));
dogru('Cihaz A: fotoğraf parçaları depoda',[...store.keys()].some(k=>/\/f_.+_0$/.test(k)));
await B.goto('file://'+__dirname+'/tuelsan_proje.html#t='+kodA);await B.waitForTimeout(2500);
dogru('Cihaz B (boş): QR kodu ile açınca eşitlenen tesis sayfası geldi',(await B.$eval('#raporSayfa',(e,k)=>e.textContent.includes('Kod: '+k),kodA)));
dogru('Cihaz B: tesisin raporu listede',(await B.$$('#raporSayfa .rp-kart')).length>=1&&(await B.$eval('#raporSayfa',e=>e.textContent)).includes('Alçak Gerilim'));
await B.locator('#raporSayfa .rp-izgara .rp-kart').first().click();await B.waitForTimeout(500);
dogru('Cihaz B: A’da yazılan değer göründü',(await B.locator('#raporSayfa input[type=text][data-k]').first().inputValue())==='Bulut Firma');
await B.waitForTimeout(800);
dogru('Cihaz B: A’nın fotoğrafı bulut deposundan indi',await B.$eval('.rp-foto img',e=>new Promise(r=>{const t=setInterval(()=>{if(e.src.startsWith('blob:')){clearInterval(t);r(true);}},100);setTimeout(()=>r(false),5000);})));
// B düzenler → A görür
await B.locator('#raporSayfa input[type=text][data-k]').first().fill('B Cihazından');await B.waitForTimeout(2500);
const degerA=await A.evaluate(()=>{const d=window.TuelsanRapor.DB();return Object.values(d.raporlar)[0].v['1.1.1']||Object.values(Object.values(d.raporlar)[0].v)[0];});
dogru('Cihaz A: B’deki düzenleme geldi',degerA==='B Cihazından',degerA);
// silme yayılır
await B.click('#raporSayfa .rp-ust button:text-is("Sil")');await B.waitForTimeout(2500);
dogru('Silinen rapor A’dan da kalktı',await A.evaluate(()=>Object.keys(window.TuelsanRapor.DB().raporlar).length===0));
dogru('Silinen rapor depodan kalktı',![...store.keys()].some(k=>k.includes('/r_')));
dogru('Sayfa hatası yok',!hata.some(x=>x.startsWith('PE ')),hata.filter(x=>x.startsWith('PE ')));
console.log(ok+'/'+say+' denetim');console.log('hata',JSON.stringify(hata.filter(x=>!/Failed to load/.test(x))));
await b.close();process.exit(ok===say?0:1);})();
