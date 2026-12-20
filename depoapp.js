process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{setInterval(()=>{const b=document.querySelector('#pencere[open] [data-act=ciktiYine]'); if(b) b.click();},100)});await p.addInitScript(()=>{window.__saves=[];window.claude={use:async(n)=>{if(n==='downloads')return{save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};return null;}};});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
const er2=[];p.on('pageerror',e=>er2.push(e.message));
// ---- claude.ai veritabanı taklidi (bellekte; alt koleksiyon, orderBy/limit/get, onSnapshot)
const MOCK = () => {
  const st = window.__DB = window.__DB || { docs: {}, dinle: [] };
  const kopya = o => JSON.parse(JSON.stringify(o));
  const bildir = () => setTimeout(() => st.dinle.forEach(f => f()), 5);
  const kol = (yol) => { const q = { _yol: yol, _sira: null, _lim: 0,
      doc: (id) => belge(yol + '/' + (id || Math.random().toString(36).slice(2))),
      orderBy: (f, d) => Object.assign({}, kol(yol), { _sira: [f, d || 'asc'], _lim: q._lim }),
      limit: (n) => Object.assign({}, q, { _lim: n }),
      _liste: function () { let l = Object.keys(st.docs).filter(k => k.startsWith(yol + '/') && k.slice(yol.length + 1).indexOf('/') < 0).map(k => ({ id: k.slice(yol.length + 1), exists: true, data: () => kopya(st.docs[k]), metadata: {} }));
        if (this._sira) { const [f, d] = this._sira; l.sort((a, b) => (a.data()[f] - b.data()[f]) * (d === 'desc' ? -1 : 1)); } if (this._lim) l = l.slice(0, this._lim); return l; },
      get: function () { const l = this._liste(); return Promise.resolve({ docs: l, size: l.length, empty: !l.length }); },
      onSnapshot: function (cb) { const f = () => { const l = this._liste(); cb({ docs: l, size: l.length, empty: !l.length, docChanges: () => [], metadata: {} }); }; st.dinle.push(f); setTimeout(f, 10); return () => {}; } };
    q.orderBy = function (f, d) { const n = Object.assign({}, this, { _sira: [f, d || 'asc'] }); n.limit = function (k) { return Object.assign({}, this, { _lim: k }); }; return n; };
    return q; };
  const belge = (yol) => ({ id: yol.split('/').pop(), path: yol,
      set: (v) => { const s = JSON.stringify(v); if (new TextEncoder().encode(s).length > 256 * 1024) return Promise.reject(Object.assign(new Error('256 KiB'), { code: 'invalid_argument' })); st.docs[yol] = JSON.parse(s); bildir(); return Promise.resolve(); },
      get: () => Promise.resolve({ id: yol.split('/').pop(), exists: yol in st.docs, data: () => st.docs[yol] ? kopya(st.docs[yol]) : undefined }),
      delete: () => { delete st.docs[yol]; bildir(); return Promise.resolve(); },
      collection: (alt) => kol(yol + '/' + alt) });
  const db = { collection: kol, doc: belge };
  window.claude = { use: (n) => Promise.resolve(n === 'db' ? db : n === 'user' ? { id: () => Promise.resolve('u1') } : n === 'downloads' ? { save: (o) => { (window.__saves = window.__saves || []).push(o); return Promise.resolve(); } } : null) };
};
// ---- başlangıç verisi: v130 biçiminde eski proje (özetsiz), bozuk proje (özet tutmuyor), eski mimari belgesi
const fs=require('fs'), eski=JSON.parse(fs.readFileSync(__dirname+'/altin/projeler/01_ornek.json','utf8')); eski.id='eski1'; eski.ad='Eski proje v130';
const tohum = { 'data/users/u1/eski1': { ad: eski.ad, guncelleme: Date.now() - 86400000, veri: JSON.stringify(eski) }, 'data/users/u1/bozuk1': { ad: 'Bozuk proje', guncelleme: 1, veri: '{"aboneler":[]}', ozet: 'deadbeef' } };
await p.addInitScript(([t, mock]) => { window.__DB = { docs: t, dinle: [] }; eval('(' + mock + ')')(); }, [tohum, MOCK.toString()]);
await p.goto('file://'+__dirname+'/t_gercek.html');await p.waitForTimeout(1500);
const dur=await p.$eval('#durum',e=>e.textContent);console.log('durum',dur);
let ad=await p.$eval('#projSec',s=>s.options[s.selectedIndex].text).catch(()=>'');console.log('açılan',ad);if(ad!=='Eski proje v130') er2.push('eski proje açılmadı: '+ad);
// düzenle → kayıt özetli
await p.$eval('#tabs [data-tab=proje]',e=>e.click());await p.waitForTimeout(400);await p.fill('#f-ad','Eski proje v131');await p.waitForTimeout(1600);
let d=await p.evaluate(()=>window.__DB.docs['data/users/u1/eski1']);console.log('özet',!!d.ozet,'ad',d.ad);if(!d.ozet||d.ad!=='Eski proje v131') er2.push('kayıt özetsiz');
// sürüm: kaydetten sonra otomatik sürüm (ilk kayıt)
let sur=await p.evaluate(()=>Object.keys(window.__DB.docs).filter(k=>k.startsWith('data/users/u1/eski1/surum/')).length);console.log('otomatik sürüm',sur);if(sur<1) er2.push('otomatik sürüm yok');
// kütüphane: bozuk kayıt uyarısı, depolama paneli
await p.$eval('#tabs [data-tab=kutuphane]',e=>e.click());await p.waitForTimeout(600);
let txt=await p.$eval('#kuDepo',e=>e.textContent);console.log('bozuk uyarısı',/Okunamayan kayıt/.test(txt),/özet tutmuyor/.test(txt));if(!/Okunamayan kayıt/.test(txt)) er2.push('bozuk kayıt gösterilmedi');
// büyük proje içe aktar → sıkıştırılmış belge
const buyuk=JSON.parse(JSON.stringify(eski)); buyuk.id='buyuk1'; buyuk.ad='Büyük proje'; const a0=buyuk.aboneler[0]; buyuk.aboneler=Array.from({length:900},(_,i)=>Object.assign(JSON.parse(JSON.stringify(a0)),{uid:'b'+i,ad:'D'+i}));
fs.writeFileSync(require('path').join(require('os').tmpdir(),'bey_buyuk_proje.json'),JSON.stringify(buyuk));
await p.setInputFiles('#dosyaSec',require('path').join(require('os').tmpdir(),'bey_buyuk_proje.json'));await p.waitForTimeout(2500);
d=await p.evaluate(()=>{const k=Object.keys(window.__DB.docs).filter(x=>/^data\/users\/u1\/[^_\/][^\/]*$/.test(x)).map(x=>[x,window.__DB.docs[x]]).filter(x=>x[1].ad==='Büyük proje')[0];return k?{gz:!!k[1].veriGz,parca:k[1].parca||0,boyut:k[1].boyut}:null;});console.log('büyük proje belgesi',JSON.stringify(d));if(!d||!(d.gz||d.parca)) er2.push('büyük proje sıkıştırılmadı');
// sürüm al + geri yükle
await p.$eval('#tabs [data-tab=kutuphane]',e=>e.click());await p.waitForTimeout(500);
await p.click('[data-act=kuSurumAl]');await p.waitForTimeout(800);await p.click('button:has-text("Açık projenin sürüm geçmişi")');await p.waitForTimeout(800);
txt=await p.$eval('#kuDepo',e=>e.textContent);const nS=(txt.match(/Geri yükle/g)||[]).length;console.log('sürüm satırı',nS);if(nS<1) er2.push('sürüm listesi boş');
// geri yükle: önce şimdiki hâlin sürümü alınır, sonra seçilen sürüm açılır
const nOnce=await p.evaluate(()=>Object.keys(window.__DB.docs).filter(k=>/\/surum\//.test(k)).length);
await p.click('[data-act=kuSurumGeri] >> nth=0');await p.waitForTimeout(1500);
const tst=await p.evaluate(()=>{const t=document.querySelector('.toast');return t?t.textContent:'';});const nSon=await p.evaluate(()=>Object.keys(window.__DB.docs).filter(k=>/\/surum\//.test(k)).length);
console.log('geri yükleme',tst,'sürüm',nOnce,'→',nSon);if(!/Sürüm geri yüklendi/.test(tst)) er2.push('sürüm geri yüklenemedi');if(nSon<=nOnce) er2.push('geri yükleme öncesi sürüm alınmadı');
// silme → çöp kutusu → geri al
const silId=await p.evaluate(()=>{const k=Object.keys(window.__DB.docs).filter(x=>/^data\/users\/u1\/[^_\/][^\/]*$/.test(x)&&window.__DB.docs[x].ad==='Eski proje v131')[0];return k&&k.split('/').pop();});
await p.click('[data-act=kuSil][data-id="'+silId+'"]');await p.waitForTimeout(300);await p.click('[data-act=kuSilEvet][data-id="'+silId+'"]');await p.waitForTimeout(1500);
const cop=await p.evaluate((id)=>!!window.__DB.docs['data/users/u1/_cop_'+id]&&!window.__DB.docs['data/users/u1/'+id],silId);console.log('çöp kutusunda',cop);if(!cop) er2.push('çöp kutusuna gitmedi');
await p.$eval('#tabs [data-tab=kutuphane]',e=>e.click());await p.waitForTimeout(600);
txt=await p.$eval('#kuDepo',e=>e.textContent);console.log('çöp listesi',/Eski proje v131/.test(txt));
await p.click('[data-act=kuCopGeri]');await p.waitForTimeout(1500);
const geri=await p.evaluate((id)=>!!window.__DB.docs['data/users/u1/'+id]&&!window.__DB.docs['data/users/u1/_cop_'+id],silId);console.log('geri alındı',geri);if(!geri) er2.push('çöpten geri alınamadı');
await p.screenshot({path:'shots/depo1.png',fullPage:false});await p.evaluate(()=>document.querySelector('#kuDepo')&&document.querySelector('#kuDepo').scrollIntoView());await p.waitForTimeout(200);await p.screenshot({path:'shots/depo2.png'});
// ---- tarayıcı modu: localStorage'daki eski kayıtlar IndexedDB'ye taşınır
const p2=await b.newPage({viewport:{width:1440,height:950}});p2.on('pageerror',e=>er2.push('yerel: '+e.message));
await p2.route('**/fonts.googleapis.com/**',r=>r.abort());
await p2.goto('file://'+__dirname+'/t_gercek.html');await p2.waitForTimeout(800);
await p2.evaluate((e)=>{localStorage.clear();indexedDB.deleteDatabase('bey-proje');const o={};o[e.id]={id:e.id,ad:e.ad,guncelleme:Date.now(),veri:JSON.stringify(e)};localStorage.setItem('tuelsan-projeler-v1',JSON.stringify(o));localStorage.setItem('bey-mim-planX','{"z":1}');},Object.assign({},eski,{id:'yerel1',ad:'Yerel eski proje'}));
await p2.reload();await p2.waitForTimeout(1500);
const dur2=await p2.$eval('#durum',e=>e.title||e.textContent);console.log('yerel durum',dur2);if(!/taşındı/.test(dur2)) er2.push('taşıma bildirilmedi: '+dur2);
const ad2=await p2.$eval('#projSec',s=>s.options[s.selectedIndex].text);console.log('yerel açılan',ad2);if(ad2!=='Yerel eski proje') er2.push('yerel proje açılmadı');
const idb=await p2.evaluate(()=>new Promise(r=>{const q=indexedDB.open('bey-proje',1);q.onsuccess=()=>{const tx=q.result.transaction('kv','readonly');const g=tx.objectStore('kv').get('proje:yerel1');const m=tx.objectStore('kv').get('mim:planX');tx.oncomplete=()=>r({p:!!g.result,m:m.result});};}));console.log('IndexedDB',JSON.stringify(idb));if(!idb.p||idb.m!=='{"z":1}') er2.push('IndexedDB taşıma eksik');
const ls=await p2.evaluate(()=>!!localStorage.getItem('tuelsan-projeler-v1'));console.log('localStorage korunuyor',ls);if(!ls) er2.push('eski localStorage silindi');
// ikinci açılışta tekrar taşımaz, IndexedDB'den okur
await p2.reload();await p2.waitForTimeout(1200);const dur3=await p2.$eval('#durum',e=>e.title||e.textContent);console.log('ikinci açılış',dur3);if(/taşındı/.test(dur3)) er2.push('ikinci kez taşındı');
console.log('hata',er2.filter(x=>!/net::/.test(x)));await b.close()})()
