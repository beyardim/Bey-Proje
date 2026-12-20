// v185: toplu "Uygun yap" + saha modu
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
  const docx = async () => p.evaluate(async () => { const R = Object.values(window.TuelsanRapor.DB().raporlar).pop(); const z = await window.TuelsanRapor.docxUret(R.tpl, R, [], null); const zz = await window.TuelsanRapor.zipOku(z); return new TextDecoder().decode(zz.find(f => f.ad === 'word/document.xml').veri); });

  p.on('dialog', d => d.accept());
  await p.evaluate(() => { window.TuelsanRapor.ac(); window.TuelsanRapor.yeni('ic-tesisat'); }); await p.waitForTimeout(300);
  const R0 = () => p.evaluate(() => Object.values(window.TuelsanRapor.DB().raporlar).pop());
  const nU = () => p.evaluate(() => { const R = Object.values(window.TuelsanRapor.DB().raporlar).pop(); return Object.values(R.v).filter(v => v === 'Uygun').length; });
  t('tabloda toplu düğme var', await p.locator('.rp-tbl-arac button').count() >= 1);
  await p.locator('[data-dv="Uygun Değil"]').nth(1).click();
  await p.locator('.rp-tbl-arac button').first().click(); await p.waitForTimeout(200);
  const u1 = await nU(); t('toplu uygun: boşlar Uygun oldu (' + u1 + ')', u1 >= 1);
  const ud = await p.evaluate(() => { const R = Object.values(window.TuelsanRapor.DB().raporlar).pop(); return Object.values(R.v).filter(v => v === 'Uygun Değil').length; });
  t('dolu olan (Uygun Değil) korundu', ud === 1);
  // geri al: Uygun'ları temizle diğer tabloda saha modu
  await p.locator('button:has-text("Saha modu")').click(); await p.waitForTimeout(200);
  t('saha modu açıldı', await p.locator('.rp-saha').count() === 1);
  t('saha modu .ana sınıfı kullanmıyor', await p.locator('.rp-saha.ana').count() === 0);
  const s0 = await p.locator('.rp-saha-ust b').textContent(); t('sayaç görünür', /\d+ \/ \d+/.test(s0));
  const md = await p.locator('.rp-saha-md').textContent(); t('madde başlığı dolu', md.trim().length > 2);
  const bos0 = await p.evaluate(() => { const R = Object.values(window.TuelsanRapor.DB().raporlar).pop(); return Object.keys(R.v).length; });
  await p.locator('.rp-saha-b.d1').first().click(); await p.waitForTimeout(400);
  const bos1 = await p.evaluate(() => { const R = Object.values(window.TuelsanRapor.DB().raporlar).pop(); return Object.keys(R.v).length; });
  t('saha modunda cevap forma işlendi', bos1 >= bos0);
  const s1 = await p.locator('.rp-saha-ust b').textContent(); t('cevap sonrası sonraki maddeye geçti', s1 !== s0);
  await p.locator('.rp-saha-alt button:has-text("Önceki")').click(); const s2 = await p.locator('.rp-saha-ust b').textContent(); t('önceki çalışır', s2.split('/')[0].trim() !== s1.split('/')[0].trim());
  await p.locator('.rp-saha-b.d0').first().click(); await p.waitForTimeout(300);
  await p.locator('.rp-saha-ust button').click(); t('kapat', await p.locator('.rp-saha').count() === 0);
  // yg: dg satırları
  await p.evaluate(() => { window.TuelsanRapor.kapat(); window.TuelsanRapor.ac(); window.TuelsanRapor.yeni('yg-bina'); }); await p.waitForTimeout(300);
  await p.locator('.rp-tbl-arac button').first().click(); await p.waitForTimeout(200);
  const xn = await p.evaluate(() => { const R = Object.values(window.TuelsanRapor.DB().raporlar).pop(); return Object.keys(R.v).filter(k => R.v[k] === 'X').length; });
  t('yg: toplu uygun ✓ işaretledi (' + xn + ')', xn >= 1);
  await p.locator('button:has-text("Saha modu")').click(); t('yg saha modu açıldı', await p.locator('.rp-saha').count() === 1);
  console.log(ok + '/' + top + ' denetim'); console.log('hata', JSON.stringify(hata)); await b.close();
})();
