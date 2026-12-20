// v185: "....." içeren seçeneklere yazı girişi — form, Word, PDF
process.chdir(__dirname);
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const NM=process.env.BEY_NM||__dirname+'/node/node_modules/';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const hata = []; let ok = 0, top = 0;
  const t = (n, c) => { top++; if (c) ok++; else hata.push(n); };
  p.on('pageerror', e => hata.push('pageerror ' + e.message));
  await p.route('**/cdn.jsdelivr.net/**',r=>{const u=r.request().url();const m={'jspdf.umd':'jspdf/dist/jspdf.umd.min.js','autotable':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js'};for(const k in m)if(u.includes(k))return r.fulfill({path:NM+m[k],contentType:'application/javascript'});r.abort();});
  await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.addInitScript(()=>{window.claude={use:async()=>null};});
  await p.addInitScript(() => { window.claude = { use: async () => null }; });
  await p.goto('file://' + path.join(__dirname, 'tuelsan_proje.html')); await p.waitForTimeout(600);
  await p.evaluate(() => { window.TuelsanRapor.ac(); window.TuelsanRapor.yeni('ic-tesisat'); }); await p.waitForTimeout(300);
  const n = await p.locator('input.rp-nokta').count(); t('nokta kutusu var', n >= 2);
  const ilk = p.locator('input.rp-nokta').first(); await ilk.fill('12,5');
  t('yazınca kutucuk işaretlendi', await ilk.evaluate(x=>{const l=x.closest('label');return !!(l&&l.querySelector('input[type=checkbox]').checked);}));
  const r = await p.evaluate(async () => {
    const R = Object.values(window.TuelsanRapor.DB().raporlar)[0];
    const z = await window.TuelsanRapor.docxUret(R.tpl, R, [], null);
    const zz = await window.TuelsanRapor.zipOku(z); const d = new TextDecoder().decode(zz.find(f => f.ad === 'word/document.xml').veri);
    return { v: Object.keys(R.v).filter(k => k.includes('#')), has: d.includes('12,5') };
  });
  t('değer kayıtlı', r.v.length === 1); t('Word çıktısında değer var', r.has);
  const pdf = await p.evaluate(async () => { const R = Object.values(window.TuelsanRapor.DB().raporlar)[0]; try { const u = await window.TuelsanRapor.pdfUret(R.tpl, R, [], null); return u.length || u.byteLength || 1; } catch (e) { return 'hata ' + e.message; } });
  t('pdf: ' + JSON.stringify(pdf), typeof pdf === 'number');
  console.log(ok + '/' + top + ' denetim'); console.log('hata', JSON.stringify(hata)); await b.close();
})();
