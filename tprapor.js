process.chdir(__dirname);   // v185: Periyodik Kontrol Raporları — şema bütünlüğü, form kapsamı, Word çıktısı, LibreOffice ile açılabilirlik
const {chromium}=require('playwright');const fs=require('fs'),cp=require('child_process'),os=require('os'),path=require('path');
(async()=>{const b=await chromium.launch();const hata=[];let ok=0,say=0;
const dogru=(ad,k,ek)=>{say++;if(k)ok++;else{hata.push('HATA '+ad+(ek!==undefined?' '+JSON.stringify(ek):''));console.log('  HATA',ad,ek===undefined?'':JSON.stringify(ek));}};
const p=await b.newPage({viewport:{width:1440,height:900}});p.on('pageerror',e=>hata.push('PE '+e.message));
await p.route('**/cdn.jsdelivr.net/**',r=>r.abort());await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.addInitScript(()=>{window.claude={use:async()=>null};});
await p.goto('file://'+__dirname+'/tuelsan_proje.html?ana=1');await p.waitForTimeout(1000);
await p.click('[data-ana-git=araclar]');
dogru('Araçlar sayfasında Periyodik Kontrol Raporları kartı var',!!(await p.$('#raporAc')));
await p.click('#raporAc');await p.waitForTimeout(200);
dogru('Rapor sayfası açıldı, 11 şablon kartı',await p.$eval('#raporSayfa',e=>!e.hidden)&&(await p.$$('#raporSayfa [data-tpl]')).length===11);
const idler=await p.evaluate(()=>Object.keys(window.TuelsanRapor.sablonlar));
dogru('11 şablon yüklü',idler.length===11,idler);
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'rp-'));
for(const id of idler){
  // 1) şema bütünlüğü: satır genişlikleri ızgaraya eşit
  const sema=await p.evaluate(id=>{const t=window.TuelsanRapor.sablonlar[id],sorun=[];t.ogeler.filter(o=>o.t==='tbl').forEach(o=>{const G=o.grid.length;o.rows.forEach((r,ri)=>{let n=0;r.forEach(h=>{n+=h.span;});if(n!==G)sorun.push(o.i+'.'+ri+':'+n+'/'+G);});});return {sorun,alan:window.TuelsanRapor.alanlar(t).filter(a=>a.tur==='alan').length,sec:window.TuelsanRapor.alanlar(t).filter(a=>a.tur==='sec').length};},id);
  dogru(id+': satır/ızgara uyumu (rowspan dahil)',sema.sorun.length===0,sema.sorun.slice(0,5));
  // 2) formda her alan var
  const form=await p.evaluate(id=>{window.TuelsanRapor.yeni(id);const k=document.querySelectorAll('#raporSayfa input[type=text][data-k]:not(.rp-nokta),#raporSayfa textarea[data-k]').length;const sec=new Set([...document.querySelectorAll('#raporSayfa input[type=checkbox][data-k]')].map(e=>e.getAttribute('data-k'))).size;return {k:k-1<0?0:k,sec};},id);
  // başlık kutusu da input[type=text] ama data-k yok → sayıma girmez
  dogru(id+': formda her boş hücre için girdi ('+sema.alan+')',form.k===sema.alan,[form.k,sema.alan]);
  dogru(id+': formda her seçenek grubu var ('+sema.sec+')',form.sec===sema.sec,[form.sec,sema.sec]);
  // 3) boş rapor eksik, tam doldurunca eksiksiz; ● sayımı; Word çıktısı
  const sonuc=await p.evaluate(async id=>{
    const T=window.TuelsanRapor,tpl=T.sablonlar[id],DB=T.DB(),rid=Object.keys(DB.raporlar).filter(k=>DB.raporlar[k].tpl===id).pop(),R=DB.raporlar[rid];
    const bos=T.durum(tpl,R);R.v={};R.s={};
    const L=T.alanlar(tpl);let secOk=0,hollowRo=0;
    L.forEach(a=>{if(a.tur==='alan'&&a.oto){}else if(a.tur==='alan')R.v[a.k]='ZZ'+a.k.replace(/\./g,'_')+'ZZ';else{R.s[a.k]=[0];secOk++;if(a.h.o[0].ro>=0)hollowRo++;}});
    const d=T.durum(tpl,R);
    const u=await T.docxUret(id,R);
    const dosya=await T.zipOku(u);const dx=new TextDecoder().decode(dosya.find(f=>f.ad==='word/document.xml').veri);
    const alanSay=L.filter(a=>a.tur==='alan'&&!a.oto).length;let bulunan=0;L.forEach(a=>{if(a.tur==='alan'&&!a.oto&&dx.indexOf('ZZ'+a.k.replace(/\./g,'_')+'ZZ')>=0)bulunan++;});
    const dolu=(dx.match(/●/g)||[]).length;const xmlOk=new DOMParser().parseFromString(dx,'application/xml').getElementsByTagName('parsererror').length===0;
    // şablonda orijinal ○ sayısı
    const orj=await T.zipOku(Uint8Array.from(atob(tpl.docx),c=>c.charCodeAt(0)));const ox=new TextDecoder().decode(orj.find(f=>f.ad==='word/document.xml').veri);
    const hepsi=Array.from(u);
    return {bosEksik:bos.eksik.length,gerekli:d.gerekli,tamam:d.tamam,eksik:d.eksik.length,alanSay,bulunan,dolu,hollowRo,orjHollow:(ox.match(/○/g)||[]).length,xmlOk,secOk,dosyaSay:dosya.length,orjDosyaSay:orj.length,bayt:hepsi};
  },id);
  dogru(id+': boş rapor eksik gösterir',sonuc.bosEksik>0,sonuc.bosEksik);
  dogru(id+': tüm alanlar+seçenekler dolunca eksik 0',sonuc.eksik===0&&sonuc.tamam===sonuc.gerekli,[sonuc.eksik,sonuc.tamam,sonuc.gerekli]);
  dogru(id+': her girilen değer .docx içinde ('+sonuc.alanSay+')',sonuc.bulunan===sonuc.alanSay,[sonuc.bulunan,sonuc.alanSay]);
  dogru(id+': ○ işaretleri şemada eksiksiz ele alındı (orijinal '+sonuc.orjHollow+')',sonuc.hollowRo<=sonuc.orjHollow,[sonuc.hollowRo,sonuc.orjHollow]);
  dogru(id+': seçilen ○ → ● dönüştü ('+sonuc.hollowRo+')',sonuc.dolu>=sonuc.hollowRo,[sonuc.dolu,sonuc.hollowRo]);
  dogru(id+': çıktı XML geçerli, dosya sayısı korundu',sonuc.xmlOk&&sonuc.dosyaSay===sonuc.orjDosyaSay,[sonuc.xmlOk,sonuc.dosyaSay,sonuc.orjDosyaSay]);
  const f=path.join(tmp,id+'.docx');fs.writeFileSync(f,Buffer.from(sonuc.bayt));
  // ayrıştırılamayan ○ (şemaya girmemiş) kalan sayısı: kullanıcı seçmediği ○ kalır; tümü işaretlenince kalan = orijinal - dönüşen
  const r=cp.spawnSync('soffice',['--headless','--convert-to','pdf','--outdir',tmp,f],{timeout:120000});
  dogru(id+': LibreOffice dosyayı açıp PDF üretti',fs.existsSync(path.join(tmp,id+'.pdf'))&&fs.statSync(path.join(tmp,id+'.pdf')).size>5000,r.status);
}
// 4) arayüz davranışı: yazma, tek seçim, kalıcılık, eksik göster
await p.evaluate(()=>{window.TuelsanRapor.kapat();window.TuelsanRapor.ac();});
await p.click('[data-tpl="ag-topraklama"]');await p.waitForTimeout(150);
const ilkAlan=p.locator('#raporSayfa input[type=text][data-k]').first();
await ilkAlan.fill('Deneme Firma');await p.waitForTimeout(100);
const yaziA=await p.textContent('.rp-sayi');
dogru('Yazınca sayaç güncellenir',/\d+\/\d+ dolu/.test(yaziA),yaziA);
const sayfaOnce=await p.$$eval('#raporSayfa input[type=checkbox][data-k]',a=>a.length);
const ustH=await p.$eval('.rp-ust',e=>e.getBoundingClientRect().height);console.log('  üst çubuk yüksekliği',Math.round(ustH));
await p.locator('#raporSayfa input[type=checkbox][data-o="0"]').first().evaluate(e=>e.scrollIntoView({block:'center'}));
await p.locator('#raporSayfa input[type=checkbox][data-o="0"]').first().check();
dogru('Seçenek işaretlenir',await p.locator('#raporSayfa input[type=checkbox][data-o="0"]').first().isChecked());
await p.click('text=Eksikleri göster');
dogru('Eksikler vurgulanır',await p.$eval('#raporSayfa .rp-gov',e=>e.classList.contains('rp-eksik'))&&(await p.$$('#raporSayfa td.bos')).length>0);
await p.waitForTimeout(500);
const depo=await p.evaluate(()=>localStorage.getItem('bey_rapor_v1'));
dogru('Otomatik kayıt localStorage\'a yazıldı',!!depo&&depo.includes('Deneme Firma'));
await p.reload();await p.waitForTimeout(800);await p.evaluate(()=>window.TuelsanRapor.ac());
dogru('Yenilemeden sonra kayıtlı rapor listede',(await p.$$('#raporSayfa .rp-kart, #raporSayfa .ku-kart')).length>=12);
console.log('LibreOffice çıktıları:',tmp);
dogru('Sayfa hatası yok',!hata.some(x=>x.startsWith('PE ')),hata.filter(x=>x.startsWith('PE ')));
console.log(ok+'/'+say+' denetim');console.log('hata',JSON.stringify(hata.filter(x=>!/Failed to load/.test(x))));
await b.close();process.exit(ok===say?0:1);})();
