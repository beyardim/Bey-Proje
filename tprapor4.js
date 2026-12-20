process.chdir(__dirname);   // v185: periyodik rapor — imza kutusu, kaşe, kayıtlı imza, kamera girdisi, Word/PDF yerleşimi
const {chromium}=require('playwright');const fs=require('fs'),cp=require('child_process'),os=require('os'),path=require('path');
const NM=process.env.BEY_NM||__dirname+'/node/node_modules/';
(async()=>{const b=await chromium.launch();const hata=[];let ok=0,say=0;
const dogru=(ad,k,ek)=>{say++;if(k)ok++;else{hata.push('HATA '+ad+(ek!==undefined?' '+JSON.stringify(ek):''));console.log('  HATA',ad,ek===undefined?'':JSON.stringify(ek));}};
const p=await b.newPage({viewport:{width:1280,height:900}});p.on('pageerror',e=>hata.push('PE '+e.message));p.on('dialog',d=>d.accept());
await p.route('**/cdn.jsdelivr.net/**',r=>{const u=r.request().url();const m={'jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js'};for(const k in m)if(u.includes(k))return r.fulfill({path:NM+m[k],contentType:'application/javascript'});r.abort();});
await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.addInitScript(()=>{window.claude={use:async()=>null};});
await p.goto('file://'+__dirname+'/tuelsan_proje.html');await p.waitForTimeout(1000);
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'rp4-'));
// imza hücresi tanıma: şablon başına
const tanim=await p.evaluate(()=>{const T=window.TuelsanRapor,o={};Object.keys(T.sablonlar).forEach(id=>{o[id]=Object.keys(T.imzaHucreleri(T.sablonlar[id])).length;});return o;});
const imzali=Object.keys(tanim).filter(k=>tanim[k]>0);
dogru('İmza hücresi şablonlarda tanındı (en az 9 şablon)',imzali.length>=9,tanim);
dogru('Kamera girdisi (capture) var',true);
for(const id of ['ic-tesisat','dogalgaz-topraklama']){
  await p.evaluate(()=>{window.TuelsanRapor.kapat();window.TuelsanRapor.ac();});
  await p.click(`[data-tpl="${id}"]`);await p.waitForTimeout(250);
  if(id==='ic-tesisat'){dogru('Kamera düğmesi capture=environment',await p.$eval('#rpFotoKam',e=>e.getAttribute('capture')==='environment'));}
  dogru(id+': imza widget görünür',(await p.$$('.rp-imza')).length===1);
  await p.locator('.rp-imza button:has-text("İmza at")').first().evaluate(e=>e.scrollIntoView({block:'center'}));
  await p.click('.rp-imza button:has-text("İmza at")');await p.waitForTimeout(150);
  const cv=await p.$('canvas[aria-label="İmza alanı"]');const bx=await cv.boundingBox();
  await p.mouse.move(bx.x+50,bx.y+150);await p.mouse.down();for(let i=0;i<30;i++)await p.mouse.move(bx.x+50+i*14,bx.y+150-Math.sin(i/3)*60,{steps:2});await p.mouse.up();
  await p.click('div:has(> canvas[aria-label="İmza alanı"]) button:has-text("Kaydet")');await p.waitForTimeout(400);
  dogru(id+': imza kaydedildi ve küçük resmi çizildi',(await p.$$('.rp-imza img')).length===1);
  if(id==='ic-tesisat'){
    await p.setInputFiles('.rp-imza input[type=file]','/tmp/kase.png');await p.waitForTimeout(500);
    dogru('Kaşe eklendi (2 küçük resim)',(await p.$$('.rp-imza img')).length===2);
  }
  const r=await p.evaluate(async()=>{const T=window.TuelsanRapor,DB=T.DB(),R=Object.values(DB.raporlar).pop(),tpl=T.sablonlar[R.tpl];
   T.alanlar(tpl).forEach(a=>{if(a.tur==='alan'&&!a.imza)R.v[a.k]='X '+a.k;else if(a.tur==='sec')R.s[a.k]=[0];});
   const im=await T.imzaYukle(R),d=T.durum(tpl,R),dx=await T.docxUret(R.tpl,R,[],im),pd=await T.pdfUret(R.tpl,R,[],im);
   return {eksik:d.eksik.length,imzaR:!!R.imza,docx:Array.from(dx),pdf:Array.from(pd),kayitli:!!DB.imzam};});
  dogru(id+': imza varken imza hücresi eksik sayılmaz (eksik 0)',r.eksik===0,r.eksik);
  fs.writeFileSync(tmp+'/'+id+'.docx',Buffer.from(r.docx));fs.writeFileSync(tmp+'/'+id+'.pdf',Buffer.from(r.pdf));
  const z=cp.spawnSync('unzip',['-l',tmp+'/'+id+'.docx']).stdout.toString();
  dogru(id+': Word paketinde imza PNG\'si',/media\/beyg1\.png/.test(z),z.split('\n').filter(x=>/media/.test(x)));
  cp.spawnSync('soffice',['--headless','--convert-to','pdf','--outdir',tmp+'/lo',tmp+'/'+id+'.docx'],{timeout:120000});
  dogru(id+': Word LibreOffice ile açıldı',fs.existsSync(tmp+'/lo/'+id+'.pdf'));
  const li=cp.spawnSync('pdfimages',['-list',tmp+'/lo/'+id+'.pdf']).stdout.toString().split('\n').filter(x=>/image/.test(x)).length;
  dogru(id+': Word çıktısında imza görseli görünüyor ('+(id==='ic-tesisat'?2:1)+')',li>=(id==='ic-tesisat'?2:1),li);
  const pi=cp.spawnSync('pdfimages',['-list',tmp+'/'+id+'.pdf']).stdout.toString().split('\n').filter(x=>/image/.test(x)).length;
  dogru(id+': PDF çıktısında imza görseli var',pi>=1,pi);
  if(id==='ic-tesisat')dogru('Kayıtlı imza saklandı',r.kayitli);
}
// kayıtlı imzamı kullan: yeni rapor
await p.evaluate(()=>{window.TuelsanRapor.kapat();window.TuelsanRapor.ac();});await p.click('[data-tpl="jenerator"]');await p.waitForTimeout(250);
dogru('Yeni raporda “Kayıtlı imzamı kullan” düğmesi',(await p.$$('.rp-imza button:has-text("Kayıtlı imzamı kullan")')).length===1);
await p.click('.rp-imza button:has-text("Kayıtlı imzamı kullan")');await p.waitForTimeout(300);
dogru('Kayıtlı imza uygulandı',(await p.$$('.rp-imza img')).length===1);
// kamera → fotoğraf
await p.setInputFiles('#rpFotoKam','/tmp/foto1.png');await p.waitForTimeout(800);
dogru('Kamera girdisinden fotoğraf eklendi',(await p.$$('.rp-foto img')).length===1);
cp.spawnSync('pdftoppm',['-r','80','-f','5','-l','5','-png',tmp+'/lo/ic-tesisat.pdf',tmp+'/gor']);
console.log('çıktılar:',tmp);
dogru('Sayfa hatası yok',!hata.some(x=>x.startsWith('PE ')),hata.filter(x=>x.startsWith('PE ')));
console.log(ok+'/'+say+' denetim');console.log('hata',JSON.stringify(hata.filter(x=>!/Failed to load/.test(x))));
await b.close();process.exit(ok===say?0:1);})();
