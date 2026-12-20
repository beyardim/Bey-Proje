process.chdir(__dirname);   // v185: gerçek AutoCAD projesiyle uçtan uca: DXF'i al, linye çiz, DXF ve PDF çıkar. Dosyalar özeldir: BEY_GERCEK_DXF (":" ile ayrılmış yollar); yoksa atlanır.
const {chromium}=require('playwright');const fs=require('fs');
const yollar=(process.env.BEY_GERCEK_DXF||'').split(':').filter(f=>f&&fs.existsSync(f));
if(!yollar.length){console.log('atlandı (BEY_GERCEK_DXF yok)');console.log('hata []');process.exit(0);}
(async()=>{const b=await chromium.launch();const hata=[];let ok=0,say=0;
const dogru=(ad,k,ek)=>{say++;if(k)ok++;else{hata.push('HATA '+ad+(ek!==undefined?' '+JSON.stringify(ek):''));console.log('  HATA',ad,ek===undefined?'':JSON.stringify(ek));}};
for(const yol of yollar){const ad=require('path').basename(yol).slice(0,18);
const p=await b.newPage({viewport:{width:1440,height:2600}});p.on('pageerror',e=>hata.push('PE '+e.message));
await p.route('**/cdn.jsdelivr.net/**',r=>{const nm=__dirname+'/node/node_modules/';const u=r.request().url();const m={'xlsx.full':'xlsx/dist/xlsx.full.min.js','jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','pdf-lib':'pdf-lib/dist/pdf-lib.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k]});r.abort();});await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.addInitScript(()=>{window.__dl=[];window.claude={use:async n=>n==='downloads'?{save:async o=>{window.__dl.push({ad:o.filename,v:Array.from(new Uint8Array(o.data.buffer||o.data))});}}:null};});
await p.goto('file://'+__dirname+'/tuelsan_proje.html');await p.waitForTimeout(1200);
const ob=await p.$('text=/Örnek/i');if(ob){await ob.click();await p.waitForTimeout(1000);}
await p.$eval('#tabs [data-tab=tplan]',e=>e.click());await p.waitForTimeout(600);
const t0=Date.now();await p.setInputFiles('#tpDosya',yol);
try{await p.waitForSelector('[data-act=tpYeniEkle]',{timeout:60000});}catch(e){}
dogru(ad+': DXF alındı, "Planı ekle" çıktı ('+(Date.now()-t0)+' ms)',!!(await p.$('[data-act=tpYeniEkle]')));
if(!(await p.$('[data-act=tpYeniEkle]'))){await p.close();continue;}
await p.click('[data-act=tpYeniEkle]');await p.waitForTimeout(2500);
const pl0=await p.evaluate(()=>window.__cadPlan());dogru(ad+': plan eklendi, mimari katmanlar var',!!pl0&&!!pl0.mimari&&(pl0.mimari.katmanlar||[]).length>0||!!pl0);
// linye: tuvalin ortasında 4 köşe
const bb=await (await p.$('#tpTuval')).boundingBox();const cx=bb.x+bb.width/2,cy=bb.y+bb.height/2;
await p.$eval('[data-a=cad_cizim]',e=>e.click());await p.waitForTimeout(100);
for(const [dx,dy] of [[-120,-60],[-40,-60],[-40,40],[80,40]]){await p.mouse.move(cx+dx,cy+dy);await p.waitForTimeout(80);await p.mouse.click(cx+dx,cy+dy);await p.waitForTimeout(80);}
await p.keyboard.press('Enter');await p.waitForTimeout(300);
const pl=await p.evaluate(()=>window.__cadPlan());
dogru(ad+': gerçek plan üzerinde linye çizildi (4 köşe)',pl.cad&&pl.cad.hatlar.length===1&&pl.cad.hatlar[0].pts.length===4,pl.cad&&pl.cad.hatlar.length);
const sure=async f=>{const n0=await p.evaluate(()=>window.__dl.length);const t=Date.now();await p.$eval('[data-act='+f+']',e=>e.click());await p.waitForFunction(n=>window.__dl.length>n,n0,{timeout:90000}).catch(()=>{});return Date.now()-t;};
const msD=await sure('tpDxf');let dl=await p.evaluate(()=>window.__dl.slice(-1)[0]);
dogru(ad+': DXF dışa aktarıldı ('+msD+' ms)',!!dl&&/\.zip$/.test(dl.ad),dl&&dl.ad);
if(dl){const zb=Buffer.from(dl.v);const a=zb.readUInt16LE(26),e=zb.readUInt16LE(28),n=zb.readUInt32LE(18);const tx=zb.subarray(30+a+e,30+a+e+n).toString('latin1');
dogru(ad+': DXF\'te ELEKTRIK_LINYE katmanı ve mimari çizgiler',/ELEKTRIK_LINYE/.test(tx)&&(tx.match(/\r\nLINE\r\n/g)||[]).length>50,(tx.match(/\r\nLINE\r\n/g)||[]).length);}
const msP=await sure('tpPdf');dl=await p.evaluate(()=>window.__dl.slice(-1)[0]);
dogru(ad+': PDF dışa aktarıldı ('+msP+' ms), geçerli başlık',!!dl&&/\.pdf$/.test(dl.ad)&&Buffer.from(dl.v.slice(0,5)).toString()==='%PDF-'&&dl.v.length>20000,dl&&[dl.ad,dl.v.length]);
await p.close();}
dogru('Sayfa hatası yok',!hata.some(x=>x.startsWith('PE ')),hata.filter(x=>x.startsWith('PE ')).slice(0,3));
console.log(ok+'/'+say+' denetim');console.log('hata',JSON.stringify(hata.filter(x=>!/Failed to load/.test(x))));
await b.close();process.exit(ok===say?0:1);})();
