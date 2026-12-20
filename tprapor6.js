process.chdir(__dirname);   // v185: periyodik rapor — ölçüm tablolarında satır ekleme/silme (form, durum, Word, PDF, kalıcılık)
const {chromium}=require('playwright');const fs=require('fs'),cp=require('child_process'),os=require('os'),path=require('path');
const NM=process.env.BEY_NM||__dirname+'/node/node_modules/';
(async()=>{const b=await chromium.launch();const hata=[];let ok=0,say=0;
const dogru=(ad,k,ek)=>{say++;if(k)ok++;else{hata.push('HATA '+ad+(ek!==undefined?' '+JSON.stringify(ek):''));console.log('  HATA',ad,ek===undefined?'':JSON.stringify(ek));}};
const p=await b.newPage({viewport:{width:1440,height:900}});p.on('pageerror',e=>hata.push('PE '+e.message));p.on('dialog',d=>d.accept());
await p.route('**/cdn.jsdelivr.net/**',r=>{const u=r.request().url();const m={'jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js'};for(const k in m)if(u.includes(k))return r.fulfill({path:NM+m[k],contentType:'application/javascript'});r.abort();});
await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{window.claude={use:async()=>null};});
await p.goto('file://'+__dirname+'/tuelsan_proje.html');await p.waitForTimeout(1000);
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'rp6-'));
const bl=await p.evaluate(()=>{const T=window.TuelsanRapor,o={};Object.keys(T.sablonlar).forEach(id=>{o[id]=T.tablolar?0:T.sablonlar[id].ogeler.filter(x=>x.t==='tbl').reduce((s,t)=>s+T.bloklarBul(t).length,0);});return o;});
dogru('Çoğaltılabilir tablolar: iç tesisat 3, AG 1, katodik 1',bl['ic-tesisat']===3&&bl['ag-topraklama']===1&&bl['katodik']===1,bl);
await p.evaluate(()=>{window.TuelsanRapor.ac();window.TuelsanRapor.yeni('ic-tesisat');});await p.waitForTimeout(300);
const say0=(await p.$$('#raporSayfa [data-k]')).length;
const butonlar=(await p.$$('[data-satir-ekle]')).length;dogru('3 blokta “Satır ekle” düğmesi',butonlar===3,butonlar);
const silDugme0=(await p.$$('.rp-satsil')).length;dogru('Her blok satırında silme düğmesi (7+5+2=14)',silDugme0===14,silDugme0);
// ekle
await p.locator('[data-satir-ekle]').first().evaluate(e=>e.scrollIntoView({block:'center'}));
await p.locator('[data-satir-ekle]').first().click();await p.waitForTimeout(250);
const say1=(await p.$$('#raporSayfa [data-k]')).length;
dogru('Satır eklenince girdi sayısı 14 artar (ilk blok 14 sütun)',say1===say0+14,[say0,say1]);
const yk=await p.evaluate(()=>{const R=Object.values(window.TuelsanRapor.DB().raporlar).pop();return R.bl&&R.bl['9.2'];});
dogru('Blok listesi kaydedildi (…, "2x1")',Array.isArray(yk)&&yk.length===8&&yk[7]==='2x1',yk);
// yeni satıra yaz
await p.evaluate(()=>{const R=Object.values(window.TuelsanRapor.DB().raporlar).pop();});
const kYeni=await p.evaluate(()=>[...document.querySelectorAll('#raporSayfa [data-k]')].map(e=>e.getAttribute('data-k')).filter(k=>k.startsWith('9.2x1.')));
dogru('Yeni satır anahtarları 9.2x1.* (14 hücre)',kYeni.length===14,kYeni.length);
await p.fill(`[data-k="${kYeni[1]}"]`,'YENI LINYE');await p.fill(`[data-k="${kYeni[6]}"]`,'16');
// kısmi dolu satır → kalan 12 hücre eksik
const d1=await p.evaluate(()=>{const T=window.TuelsanRapor,R=Object.values(T.DB().raporlar).pop();return T.durum(T.sablonlar[R.tpl],R).eksik.filter(a=>a.rid==='2x1').length;});
dogru('Kısmi doldurulan yeni satırda kalan 11 hücre eksik sayılır (No. otomatik, sayılmaz)',d1===11,d1);
// ortadaki özgün satırı sil (satır 4)
await p.locator('.rp-satsil').nth(2).click();await p.waitForTimeout(250);
const yk2=await p.evaluate(()=>{const R=Object.values(window.TuelsanRapor.DB().raporlar).pop();return R.bl['9.2'];});
dogru('Özgün satır silindi (7 satır, 3. özgün yok)',yk2.length===7&&yk2.indexOf(4)<0,yk2);
// kalıcılık
await p.waitForTimeout(500);await p.reload();await p.waitForTimeout(800);await p.evaluate(()=>window.TuelsanRapor.ac());await p.locator('#raporSayfa .rp-kayit-ac').first().click();await p.waitForTimeout(300);
dogru('Yenilemeden sonra eklenen satır ve değer duruyor',(await p.inputValue(`[data-k="${kYeni[1]}"]`))==='YENI LINYE');
// Word/PDF
const r=await p.evaluate(async()=>{const T=window.TuelsanRapor,R=Object.values(T.DB().raporlar).pop(),tpl=T.sablonlar[R.tpl];
 R.v['9.3.1']='SATIR3_DEGER';R.v['9.4.1']='SILINEN_SATIR';   // 9.4 silindi: yazılmamalı
 const dx=await T.docxUret(R.tpl,R,[],{imza:null,kase:null}),pd=await T.pdfUret(R.tpl,R,[],null),z=await T.zipOku(dx),x=new TextDecoder().decode(z.find(f=>f.ad==='word/document.xml').veri);
 const tbl=new DOMParser().parseFromString(x,'application/xml').getElementsByTagNameNS('http://schemas.openxmlformats.org/wordprocessingml/2006/main','tbl');
 const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
 const orj=await T.zipOku(Uint8Array.from(atob(tpl.docx),c=>c.charCodeAt(0)));const ox=new DOMParser().parseFromString(new TextDecoder().decode(orj.find(f=>f.ad==='word/document.xml').veri),'application/xml').getElementsByTagNameNS(W,'tbl');
 const tr=t=>[...t.childNodes].filter(n=>n.localName==='tr').length;
 return {yeni:x.includes('YENI LINYE'),s3:x.includes('SATIR3_DEGER'),sil:x.includes('SILINEN_SATIR'),satirYeni:tr(tbl[9]),satirOrj:tr(ox[9]),ucTablo:[tr(tbl[9]),tr(ox[9])],docx:Array.from(dx),pdf:Array.from(pd)};});
dogru('Word: eklenen satırın değeri yazıldı',r.yeni&&r.s3,[r.yeni,r.s3]);
dogru('Word: silinen satırın değeri yazılmadı',!r.sil);
dogru('Word: tablo satır sayısı = özgün (7 satır blok: +1 −1 = aynı)',r.satirYeni===r.satirOrj,r.ucTablo);
fs.writeFileSync(tmp+'/r.docx',Buffer.from(r.docx));fs.writeFileSync(tmp+'/r.pdf',Buffer.from(r.pdf));
cp.spawnSync('soffice',['--headless','--convert-to','pdf','--outdir',tmp+'/lo',tmp+'/r.docx'],{timeout:120000});
dogru('Word LibreOffice ile açıldı',fs.existsSync(tmp+'/lo/r.pdf'));
const txt=cp.spawnSync('pdftotext',['-layout',tmp+'/lo/r.pdf','-']).stdout.toString();dogru('LibreOffice çıktısında yeni satır değeri',/YENI LINYE/.test(txt)&&!/SILINEN_SATIR/.test(txt));
const pt=cp.spawnSync('pdftotext',['-layout',tmp+'/r.pdf','-']).stdout.toString();dogru('PDF çıktısında yeni satır var, silinen yok',/YENI LINYE/.test(pt)&&!/SILINEN_SATIR/.test(pt));
// artış: +2 satır
const r2=await p.evaluate(async()=>{const T=window.TuelsanRapor,R=Object.values(T.DB().raporlar).pop();T.satirEkle(R,T.sablonlar[R.tpl].ogeler.filter(x=>x.t==='tbl')[9],T.bloklarBul(T.sablonlar[R.tpl].ogeler.filter(x=>x.t==='tbl')[9])[0]);T.satirEkle(R,T.sablonlar[R.tpl].ogeler.filter(x=>x.t==='tbl')[9],T.bloklarBul(T.sablonlar[R.tpl].ogeler.filter(x=>x.t==='tbl')[9])[0]);
 const dx=await T.docxUret(R.tpl,R,[],{}),z=await T.zipOku(dx),x=new DOMParser().parseFromString(new TextDecoder().decode(z.find(f=>f.ad==='word/document.xml').veri),'application/xml'),W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
 return {n:[...x.getElementsByTagNameNS(W,'tbl')[9].childNodes].filter(n=>n.localName==='tr').length,ids:R.bl['9.2'],docx:Array.from(dx)};});
dogru('+2 satırda Word tablosu 2 satır büyür',r2.n===r.satirOrj+2,[r2.n,r.satirOrj]);
fs.writeFileSync(tmp+'/r2.docx',Buffer.from(r2.docx));cp.spawnSync('soffice',['--headless','--convert-to','pdf','--outdir',tmp+'/lo',tmp+'/r2.docx'],{timeout:120000});dogru('+2 satırlı Word LibreOffice ile açıldı',fs.existsSync(tmp+'/lo/r2.pdf'));
// son satır silinemez
const son=await p.evaluate(()=>{const T=window.TuelsanRapor,R=Object.values(T.DB().raporlar).pop(),t=T.sablonlar[R.tpl].ogeler.filter(x=>x.t==='tbl')[9],b=T.bloklarBul(t)[0];let n=0;for(let i=0;i<20;i++){const ids=R.bl['9.2'];if(!T.satirSil(R,t,b,ids[0]))break;n++;}return {n,kalan:R.bl['9.2'].length};});
dogru('Tabloda en az 1 satır kalır',son.kalan===1,son);
console.log('çıktılar:',tmp);
dogru('Sayfa hatası yok',!hata.some(x=>x.startsWith('PE ')),hata.filter(x=>x.startsWith('PE ')));
console.log(ok+'/'+say+' denetim');console.log('hata',JSON.stringify(hata.filter(x=>!/Failed to load/.test(x))));
await b.close();process.exit(ok===say?0:1);})();
