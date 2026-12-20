process.chdir(__dirname);   // v185: periyodik rapor — “No.” sütunu otomatik numara ve satır kopyalama
const {chromium}=require('playwright');const fs=require('fs'),cp=require('child_process'),os=require('os'),path=require('path');
const NM=process.env.BEY_NM||__dirname+'/node/node_modules/';
(async()=>{const b=await chromium.launch();const hata=[];let ok=0,say=0;
const dogru=(ad,k,ek)=>{say++;if(k)ok++;else{hata.push('HATA '+ad+(ek!==undefined?' '+JSON.stringify(ek):''));console.log('  HATA',ad,ek===undefined?'':JSON.stringify(ek));}};
const p=await b.newPage({viewport:{width:1440,height:900}});p.on('pageerror',e=>hata.push('PE '+e.message));p.on('dialog',d=>d.accept());
await p.route('**/cdn.jsdelivr.net/**',r=>{const u=r.request().url();const m={'jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js'};for(const k in m)if(u.includes(k))return r.fulfill({path:NM+m[k],contentType:'application/javascript'});r.abort();});
await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{window.claude={use:async()=>null};});
await p.goto('file://'+__dirname+'/tuelsan_proje.html');await p.waitForTimeout(1000);
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'rp7-'));
await p.evaluate(()=>{window.TuelsanRapor.ac();window.TuelsanRapor.yeni('ic-tesisat');});await p.waitForTimeout(300);
const nolar=async()=>p.$$eval('#raporSayfa input[data-oto]',a=>a.map(x=>x.value));
let n=await nolar();dogru('“No.” hücreleri otomatik: 1-7, 1-5, 1-2 (3 tablo)',n.join()==='1,2,3,4,5,6,7,1,2,3,4,5,1,2',n.join());
dogru('Otomatik numara salt okunur',await p.$eval('#raporSayfa input[data-oto]',e=>e.readOnly));
const k=await p.$$eval('#raporSayfa input[data-oto]',a=>a.map(x=>x.getAttribute('data-k')));
// ilk blokta 2. satırı doldur (No. dışı sütun)
const hucre=await p.evaluate(()=>[...document.querySelectorAll('#raporSayfa [data-k^="9.3."]')].map(e=>e.getAttribute('data-k')));
await p.fill(`[data-k="${hucre[1]}"]`,'LINYE-A');await p.fill(`[data-k="${hucre[5]}"]`,'20');
// Kopya
await p.locator('.rp-satkop').nth(1).click();await p.waitForTimeout(250);
const ids=await p.evaluate(()=>{const R=Object.values(window.TuelsanRapor.DB().raporlar).pop();return R.bl['9.2'];});
dogru('Kopya satır, kaynak satırın hemen altına eklendi',ids.length===8&&ids[2]==='2x1'&&ids[1]===3-1+0+0||ids.indexOf('2x1')===2,ids);
n=await nolar();dogru('Kopyadan sonra numaralar yeniden 1-8',n.slice(0,8).join()==='1,2,3,4,5,6,7,8',n.join());
const kopyaDeger=await p.evaluate(()=>{const R=Object.values(window.TuelsanRapor.DB().raporlar).pop();return [R.v['9.3.1'],R.v['9.2x1.1']];});
dogru('Kopya satırın hücre değerleri kaynakla aynı',kopyaDeger[0]==='LINYE-A'&&kopyaDeger[1]==='LINYE-A',kopyaDeger);
// Silince yeniden numara
await p.locator('.rp-satsil').nth(5).click();await p.waitForTimeout(250);
n=await nolar();dogru('Satır silinince numaralar yeniden 1-7',n.slice(0,7).join()==='1,2,3,4,5,6,7',n.join());
// Word / PDF: yalnız dolu satırlarda numara
const r=await p.evaluate(async()=>{const T=window.TuelsanRapor,R=Object.values(T.DB().raporlar).pop(),tpl=T.sablonlar[R.tpl];
 const dx=await T.docxUret(R.tpl,R,[],{}),pd=await T.pdfUret(R.tpl,R,[],null),z=await T.zipOku(dx),W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
 const x=new DOMParser().parseFromString(new TextDecoder().decode(z.find(f=>f.ad==='word/document.xml').veri),'application/xml');
 const tbl=x.getElementsByTagNameNS(W,'tbl')[9],trs=[...tbl.childNodes].filter(n=>n.localName==='tr');
 const ilkHucre=trs.map(tr=>{const tc=[...tr.childNodes].filter(n=>n.localName==='tc')[0];return [...tc.getElementsByTagNameNS(W,'t')].map(t=>t.textContent).join('');});
 return {ilk:ilkHucre,docx:Array.from(dx),pdf:Array.from(pd)};});
// satır 2 (ids[1]) ve kopyası (ids[2]) dolu → No. 2 ve 3; diğerleri boş
const dolular=r.ilk.slice(2,10);
dogru('Word: dolu satırlarda (2. ve kopyası) numara 2 ve 3, boş satırda numara yok',dolular[1]==='2'&&dolular[2]==='3'&&dolular[0]===''&&dolular[3]==='',dolular);
fs.writeFileSync(tmp+'/r.docx',Buffer.from(r.docx));fs.writeFileSync(tmp+'/r.pdf',Buffer.from(r.pdf));
cp.spawnSync('soffice',['--headless','--convert-to','pdf','--outdir',tmp+'/lo',tmp+'/r.docx'],{timeout:120000});
dogru('Word LibreOffice ile açıldı',fs.existsSync(tmp+'/lo/r.pdf'));
const t1=cp.spawnSync('pdftotext',['-layout',tmp+'/lo/r.pdf','-']).stdout.toString();dogru('Word çıktısında LINYE-A iki kez',(t1.match(/LINYE-A/g)||[]).length===2,(t1.match(/LINYE-A/g)||[]).length);
const t2=cp.spawnSync('pdftotext',['-layout',tmp+'/r.pdf','-']).stdout.toString();dogru('PDF çıktısında LINYE-A iki kez',(t2.match(/LINYE-A/g)||[]).length===2);
// durum: numara sütunu satırı tek başına “dolu” yapmaz
const dd=await p.evaluate(()=>{const T=window.TuelsanRapor;T.yeni('ic-tesisat');const R=Object.values(T.DB().raporlar).pop();const d=T.durum(T.sablonlar[R.tpl],R);return d.eksik.filter(a=>a.oto).length;});
dogru('Numara hücreleri eksik sayılmaz',dd===0,dd);
// katodik: No sütunu yok → numara üretilmez
await p.evaluate(()=>{window.TuelsanRapor.yeni('katodik');});await p.waitForTimeout(250);
dogru('No. sütunu olmayan tabloda otomatik numara yok',(await p.$$('#raporSayfa input[data-oto]')).length===0);
dogru('Satır kopyalama düğmesi katodik bloğunda da var',(await p.$$('.rp-satkop')).length===3);
console.log('çıktılar:',tmp);
dogru('Sayfa hatası yok',!hata.some(x=>x.startsWith('PE ')),hata.filter(x=>x.startsWith('PE ')));
console.log(ok+'/'+say+' denetim');console.log('hata',JSON.stringify(hata.filter(x=>!/Failed to load/.test(x))));
await b.close();process.exit(ok===say?0:1);})();
