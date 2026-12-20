process.chdir(__dirname);   // v185: sayfa içi pencereler (kutu içinde prompt/confirm/alert engellendiğinden): yeni tesis, cihaz kaydı, silme onayı
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const hata=[];let ok=0,say=0;
const dogru=(ad,k,ek)=>{say++;if(k)ok++;else{hata.push('HATA '+ad+(ek!==undefined?' '+JSON.stringify(ek):''));console.log('  HATA',ad,ek===undefined?'':JSON.stringify(ek));}};
const p=await b.newPage({viewport:{width:1440,height:900}});p.on('pageerror',e=>hata.push('PE '+e.message));
let yerel=0;p.on('dialog',d=>{yerel++;d.dismiss();});   // yerel pencere açılırsa sayılır (açılmamalı)
await p.route('**/cdn.jsdelivr.net/**',r=>r.abort());await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.addInitScript(()=>{window.claude={use:async()=>null};window.__rpIcDiyalog=1;});
await p.goto('file://'+__dirname+'/tuelsan_proje.html');await p.waitForTimeout(1000);
await p.evaluate(()=>window.TuelsanRapor.ac());
await p.click('[data-tpl="ag-topraklama"]');await p.waitForTimeout(200);
await p.click('#rpTesis >> text=Yeni tesis');await p.waitForTimeout(200);
dogru('Yeni tesis: sayfa içi pencere açıldı',await p.$('#rpPencere input')!==null);
await p.click('#rpPencere >> text=Kaydet');await p.waitForTimeout(150);
dogru('boş ad kabul edilmez, pencere açık kalır',await p.$('#rpPencere input')!==null);
await p.fill('#rpPencere input','Deneme Apartmanı');await p.press('#rpPencere input','Enter');await p.waitForTimeout(300);
dogru('Yeni tesis oluşturuldu ve seçili',(await p.$eval('#rpTesis select',e=>e.selectedOptions[0].textContent))==='Deneme Apartmanı');
dogru('pencere kapandı',await p.$('#rpPencere')===null);
// cihaz: önce boşken uyarı, sonra kaydet, listede seçili, rapora uygula
await p.click('text=Rapora uygula');await p.waitForTimeout(150);
dogru('cihaz yokken açıklayıcı uyarı',/Kayıtlı cihaz yok/.test(await p.textContent('#rpPencere')));
await p.click('#rpPencere >> text=Tamam');await p.waitForTimeout(100);
await p.click('text=Yeni cihaz kaydet');await p.waitForTimeout(200);
const g=await p.$$('#rpPencere input');dogru('cihaz formu 4 alan',g.length===4,g.length);
const d=['Metrel MI 3102','SN-123','01.01.2030','01.01.2031'];for(let i=0;i<4;i++)await g[i].fill(d[i]);
await p.click('#rpPencere >> text=Kaydet');await p.waitForTimeout(250);
dogru('cihaz listede ve seçili',(await p.$$eval('select[aria-label="Kayıtlı ölçüm cihazı"] option',o=>o.map(x=>x.textContent))).some(t=>/Metrel MI 3102/.test(t))&&(await p.$eval('select[aria-label="Kayıtlı ölçüm cihazı"]',e=>e.selectedIndex))===1);
await p.click('text=Rapora uygula');await p.waitForTimeout(250);
dogru('rapora uygulandı (cihaz adı alanı dolu)',await p.evaluate(()=>Object.values(window.TuelsanRapor.DB().raporlar).pop() && Object.values(Object.values(window.TuelsanRapor.DB().raporlar).pop().v).includes('Metrel MI 3102')));
// silme onayı
await p.click('text=Vazgeç').catch(()=>{});
await p.click('#raporSayfa button:text-is("Sil")');await p.waitForTimeout(150);
dogru('Sil: onay penceresi sayfa içi',/silinsin mi/.test(await p.textContent('#rpPencere')));
await p.click('#rpPencere >> text=Vazgeç');await p.waitForTimeout(100);
dogru('Vazgeç: rapor silinmedi',await p.evaluate(()=>Object.keys(window.TuelsanRapor.DB().raporlar).length)===1);
dogru('yerel tarayıcı penceresi hiç açılmadı',yerel===0,yerel);
dogru('Sayfa hatası yok',!hata.some(x=>x.startsWith('PE ')),hata.filter(x=>x.startsWith('PE ')));
console.log(ok+'/'+say+' denetim');console.log('hata',JSON.stringify(hata.filter(x=>!/Failed to load/.test(x))));
await b.close();process.exit(ok===say?0:1);})();
