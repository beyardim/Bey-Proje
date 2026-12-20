process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
// v157: doküman kütüphanesi. 1) tarayıcı modu (IndexedDB); 2) hesap deposu (bellekte sahte veritabanı: proje altında dok / dokp koleksiyonları)
const fs=require('fs');let ok=0,hata=0;const t=(ad,k,ek)=>{if(k)ok++;else{hata++;console.log('HATA',ad,ek==null?'':ek);}};
const pdf=Buffer.from('%PDF-1.4\n'+'x'.repeat(600000)+'\n%%EOF');fs.writeFileSync('shots/tapu_test.pdf',pdf);
const kur=async(sahteDb)=>{
  const p=await b.newPage({viewport:{width:1440,height:1800}});await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());
  await p.addInitScript((sahte)=>{window.__saves=[];const dl={save:async(o)=>{const d=o.data;const u=typeof d==='string'?new TextEncoder().encode(d):new Uint8Array(d instanceof ArrayBuffer?d:d.buffer||d);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({ad:o.filename,b64:btoa(s)});}};
    let db=null;if(sahte){const M=window.__db=new Map(),dinle=[];const cp=v=>JSON.parse(JSON.stringify(v));
      const kol=(yol)=>({doc:(id)=>dokuman(yol+'/'+id),get:async()=>({docs:[...M.keys()].filter(k=>k.startsWith(yol+'/')&&k.slice(yol.length+1).indexOf('/')<0).map(k=>({id:k.slice(yol.length+1),data:()=>cp(M.get(k)),exists:true}))}),
        orderBy:()=>({limit:()=>({get:async()=>({docs:[]})})}),onSnapshot:(cb)=>{const f=()=>kol(yol).get().then(cb);dinle.push({yol,f});f();return ()=>{};}});
      const bildir=(k)=>dinle.forEach(d=>{if(k.startsWith(d.yol+'/')&&k.slice(d.yol.length+1).indexOf('/')<0)setTimeout(d.f,0);});
      const dokuman=(yol)=>({id:yol.split('/').pop(),set:async(v)=>{M.set(yol,cp(v));bildir(yol);},get:async()=>({exists:M.has(yol),data:()=>cp(M.get(yol))}),delete:async()=>{M.delete(yol);bildir(yol);},collection:(ad)=>kol(yol+'/'+ad)});
      db={collection:kol};}
    window.claude={use:async(n)=>{if(n==='downloads')return dl;if(sahte&&n==='db')return db;if(sahte&&n==='user')return{id:async()=>'u1'};return null;}};},sahteDb);
  const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
  await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1500);return {p,er};};
const dene=async(ad,sahteDb)=>{
  const {p,er}=await kur(sahteDb);
  await p.$eval('#tabs [data-tab=aboneler]',e=>e.click());await p.waitForTimeout(400);await p.click('[data-act=abEkle]');await p.waitForTimeout(1500);
  await p.$eval('#tabs [data-tab=takip]',e=>e.click());await p.waitForTimeout(1000);
  t(ad+': kütüphane bölümü',!!(await p.$('#dokPanel'))&&!!(await p.$('#dokBos')),await p.$eval('#dokPanel',e=>e.innerText).catch(()=>''));
  await p.selectOption('#dokTur','Tapu');await p.setInputFiles('#dokDosya',__dirname+'/shots/tapu_test.pdf');await p.waitForTimeout(2500);
  const sat=await p.$$eval('#dokTablo tbody tr',L=>L.map(r=>[r.cells[0].innerText,r.querySelector('select').value,r.cells[2].innerText]));
  t(ad+': belge listede (tapu_test.pdf, Tapu, ~586 KB)',sat.length===1&&sat[0][0]==='tapu_test.pdf'&&sat[0][1]==='Tapu'&&/58\d KB/.test(sat[0][2]),JSON.stringify(sat));
  if(sahteDb){const k=await p.evaluate(()=>[...window.__db.keys()]);t(ad+': proje altında dok + 4 parça (base64 800 KB / 240 KiB)',k.filter(x=>/\/dok\//.test(x)).length===1&&k.filter(x=>/\/dokp\//.test(x)).length===Math.ceil(Math.ceil(pdf.length/3)*4/(240*1024))&&k.every(x=>x.split('/').length<=6),k);
    const buyuk=await p.evaluate(()=>Math.max(...[...window.__db.values()].map(v=>JSON.stringify(v).length)));t(ad+': her belge 256 KiB altında',buyuk<256*1024,buyuk);}
  await p.selectOption('#dokTablo select','Yapı ruhsatı');await p.waitForTimeout(800);
  const n0=await p.evaluate(()=>window.__saves.length);await p.click('#dokTablo [data-act=dokAc]');await p.waitForTimeout(1500);
  const sv=(await p.evaluate(()=>window.__saves)).slice(n0)[0];t(ad+': indirilen dosya aynı',sv&&sv.ad==='tapu_test.pdf'&&Buffer.from(sv.b64,'base64').equals(pdf),sv&&sv.ad);
  // yeniden aç: kalıcı mı (tarayıcı modunda sayfa yenilenir; sahte veritabanı bellekte olduğu için sekme değiştirilir)
  if(!sahteDb){await p.reload();await p.waitForTimeout(1800);}else{await p.$eval('#tabs [data-tab=proje]',e=>e.click());await p.waitForTimeout(500);}
  await p.$eval('#tabs [data-tab=takip]',e=>e.click());await p.waitForTimeout(1200);
  const s2=await p.$$eval('#dokTablo tbody tr',L=>L.map(r=>[r.cells[0].innerText,r.querySelector('select').value]));
  t(ad+': yeniden açınca belge ve türü duruyor',s2.length===1&&s2[0][1]==='Yapı ruhsatı',JSON.stringify(s2));
  await p.click('#dokTablo [data-act=dokSil]');await p.waitForTimeout(300);t(ad+': silme onay ister',/Silmeyi onayla/.test(await p.$eval('#dokTablo',e=>e.innerText)));
  await p.click('#dokTablo [data-act=dokSil]');await p.waitForTimeout(1200);t(ad+': silindi',!!(await p.$('#dokBos')));
  if(sahteDb){const k=await p.evaluate(()=>[...window.__db.keys()].filter(x=>/\/dokp?\//.test(x)));t(ad+': parçalar da silindi',k.length===0,k);}
  t(ad+': konsol hatası yok',!er.filter(x=>!/net::/.test(x)).length,er);await p.close();};
const {chromium}=require('playwright');let b;(async()=>{b=await chromium.launch();
await dene('tarayıcı',false);await dene('hesap',true);
console.log(ok+' geçti, '+hata+' hata');await b.close();process.exit(hata?1:0)})()
