// v185: Benzerinden başla, Excel yapıştırma, fotoğraf-madde bağı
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
  const yb = p.locator('[data-yapistir-ac]'); t('yapıştır düğmesi var', await yb.count() >= 1);
  const key = await yb.first().getAttribute('data-yapistir-ac');
  const satirOnce = await p.locator('[data-satir-ekle="' + key + '"]').count(); 
  await yb.first().click(); t('yapıştır penceresi', await p.locator('textarea[data-yapistir]').count() === 1);
  await p.locator('textarea[data-yapistir]').fill('Zemin 1\t12,5\t3\t4\t5\nZemin 2\t13,0\t6\t7\t8\nZemin 3\t14\t9\t10\t11\n');
  await p.locator('.rp-saha button:has-text("Tabloya aktar")').click(); await p.waitForTimeout(400);
  let r = await R0(); const vals = Object.values(r.v);
  t('yapıştırılan değerler kaydedildi', vals.includes('Zemin 1') && vals.includes('12,5') && vals.includes('Zemin 3'));
  t('3 satır yazıldı (yeni satırlar eklendi gerekirse)', ['Zemin 1', 'Zemin 2', 'Zemin 3'].every(x => vals.includes(x)));
  t('yapıştırma sonrası form girdileri değerleri gösteriyor', await p.evaluate(() => [...document.querySelectorAll('#raporSayfa input')].some(i => i.value === 'Zemin 2')));
  const x = await p.evaluate(async () => { const R = Object.values(window.TuelsanRapor.DB().raporlar).pop(); const z = await window.TuelsanRapor.docxUret(R.tpl, R, [], null); const zz = await window.TuelsanRapor.zipOku(z); return new TextDecoder().decode(zz.find(f => f.ad === 'word/document.xml').veri); });
  t('Word çıktısında yapıştırılan değer', x.includes('Zemin 2') && x.includes('13,0'));
  // fotoğraf-madde
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  await p.locator('#rpFotoSec').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: png }); await p.waitForTimeout(700);
  t('foto eklendi', await p.locator('[data-foto-madde]').count() === 1);
  await p.locator('[data-foto-madde]').focus(); const nOpt = await p.locator('[data-foto-madde] option').count(); t('madde listesi dolu (' + nOpt + ')', nOpt > 5);
  await p.locator('[data-foto-madde]').selectOption({ index: 3 }); r = await R0(); t('foto maddeye bağlandı', !!(r.fo && r.fo[0] && r.fo[0].madde));
  const md = r.fo[0].madde;
  const w = await p.evaluate(async () => { const R = Object.values(window.TuelsanRapor.DB().raporlar).pop(); const z = await window.TuelsanRapor.docxUret(R.tpl, R, await (async () => { return [{ u8: new Uint8Array([1]), w: 1, h: 1, acik: '' }]; })(), null).catch(e => 'HATA ' + e.message); return typeof z === 'string' ? z : 'ok'; });
  // Benzerinden başla
  const id0 = r.id; await p.evaluate(() => window.TuelsanRapor.kapat()); await p.evaluate(() => window.TuelsanRapor.ac()); await p.waitForTimeout(300);
  t('listede Benzerinden başla düğmesi', await p.locator('[data-benzer]').count() >= 1);
  await p.locator('[data-benzer="' + id0 + '"]').click(); await p.waitForTimeout(400);
  r = await R0(); t('yeni kayıt oluştu, farklı id', r.id !== id0);
  t('değerler kopyalandı', Object.values(r.v).includes('Zemin 2'));
  t('fotoğraf kopyalanmadı', !(r.fo && r.fo.length));
  t('başlıkta (kopya)', /\(kopya\)$/.test(r.baslik));
  const n = await p.evaluate(() => Object.keys(window.TuelsanRapor.DB().raporlar).length); t('iki rapor var', n === 2);
  console.log(ok + '/' + top + ' denetim'); console.log('hata', JSON.stringify(hata)); await b.close();
})();
