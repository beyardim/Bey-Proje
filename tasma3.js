process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{
 const body=fs.readFileSync(__dirname+'/tuelsan_proje.html','utf8').replace('var ornekGizli = true;','var ornekGizli = false;');
 fs.writeFileSync(__dirname+'/t.html','<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>'+body+'</body></html>');
 const b=await chromium.launch(); const nm=__dirname+'/node/node_modules/';
 for (const w of [1440,1280,1024,800,600,390,360]) {
  const ctx=await b.newContext({viewport:{width:w,height:900}});
  await ctx.route('**/cdn.jsdelivr.net/**',r=>{const u=r.request().url();const m={'jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','xlsx.full':'xlsx/dist/xlsx.full.min.js'};for(const k in m) if(u.includes(k)) return r.fulfill({path:nm+m[k],contentType:'application/javascript'});r.abort();});
  const p=await ctx.newPage(); const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+__dirname+'/t.html'); await p.waitForTimeout(900);
  const XT=__dirname+'/../xt/test_ga.xlsx'; if (fs.existsSync(XT)) { await p.setInputFiles('#excelSec', XT); await p.waitForTimeout(900); } else if (w===1440) console.log('ATLANDI Excel şablonu içe aktarma (yerel örnek dosya yok: xt/test_ga.xlsx; gerçek müşteri verisi içerdiği için pakette yok)');
  const sonuc=[];
  const sekmeler=await p.$$eval('#tabs button[data-tab]',a=>a.filter(x=>x.offsetParent).map(x=>x.dataset.tab)); sekmeler.push('rehber'); console.log(w,'sekmeler',sekmeler.join(','));
  for(const t of sekmeler){
    if(t==='rehber') await p.evaluate(()=>document.querySelector('[data-act=rehberGit]').click()); else await p.click('[data-tab='+t+']'); await p.waitForTimeout(450);
    if(t==='proje') await p.evaluate(()=>document.querySelectorAll('main details').forEach(d=>d.open=true));
    if(t==='hesap'){await p.click('[data-act=aydEkle]');await p.waitForTimeout(150);await p.fill('#ay-0-mahal','Mağaza satış alanı');await p.fill('#ay-0-a','12');} if(t==='aboneler'){await p.click('[data-act=shAc]');await p.waitForTimeout(200);} await p.waitForTimeout(150);
    const r=await p.evaluate(()=>{
      const vw=document.documentElement.clientWidth; const out=[];
      if(document.documentElement.scrollWidth>vw+1) out.push('SAYFA '+document.documentElement.scrollWidth);
      document.querySelectorAll('main *').forEach(e=>{const rc=e.getBoundingClientRect(); if(rc.width>0&&rc.right>vw+1&&!e.closest('.sema-kutu svg *')&&!e.closest('.zoom-ic')) out.push(e.tagName+'.'+(e.className.baseVal!=null?e.className.baseVal:e.className)+' '+Math.round(rc.right));});
      document.querySelectorAll('.scroll, .sema-kutu').forEach(e=>{ if(e.scrollWidth>e.clientWidth+1) out.push('KAYDIRMA '+e.className+' '+e.scrollWidth+'>'+e.clientWidth); });
      const kart=document.querySelectorAll('table.kart').length, tablo=document.querySelectorAll('.scroll>table').length;
      return {out:out.slice(0,4), n:out.length, kart, tablo};
    });
    sonuc.push(t+':'+(r.n?'TAŞMA '+r.n+' '+r.out.join(' | '):'ok')+' (kart '+r.kart+'/'+r.tablo+')');
    if((w===390||w===1280)&&(t==='aboneler'||t==='hesap'||t==='cikti')) await p.screenshot({path:__dirname+'/t3_'+w+'_'+t+'.png',fullPage:true});
  }
  console.log(w, errs.length?errs:'', '\n  '+sonuc.join('\n  '));
  await ctx.close();
 }
 await b.close();})();
