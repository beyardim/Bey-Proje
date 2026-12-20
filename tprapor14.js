// v185: sesle yazma ve sıradaki boş alan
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
  await p.addInitScript(() => { window.SpeechRecognition = window.webkitSpeechRecognition = function () { this.start = () => { window.__sr = this; }; this.stop = () => { if (this.onend) this.onend(); }; }; });
  await p.goto('file://' + path.join(__dirname, 'tuelsan_proje.html')); await p.waitForTimeout(600);
  const docx = async () => p.evaluate(async () => { const R = Object.values(window.TuelsanRapor.DB().raporlar).pop(); const z = await window.TuelsanRapor.docxUret(R.tpl, R, [], null); const zz = await window.TuelsanRapor.zipOku(z); return new TextDecoder().decode(zz.find(f => f.ad === 'word/document.xml').veri); });



  p.on('dialog', d => d.accept());
  await p.evaluate(() => { window.TuelsanRapor.ac(); window.TuelsanRapor.yeni('ic-tesisat'); }); await p.waitForTimeout(300);
  const R0 = () => p.evaluate(() => Object.values(window.TuelsanRapor.DB().raporlar).pop());
  t('kusur panelinde mikrofon düğmesi', await p.locator('.rp-ks .rp-ses').count() >= 1);
  await p.locator('[data-dv="Uygun Değil"]').nth(0).click();
  const ses = p.locator('.rp-ks-sat .rp-ses').first(); await ses.click();
  t('dinleme başladı (tr-TR)', await p.evaluate(() => !!window.__sr && window.__sr.lang === 'tr-TR'));
  await p.evaluate(() => { window.__sr.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: ' topraklama yok ' }], { isFinal: true })] }); });
  let r = await R0(); t('söylenen metin açıklamaya yazıldı', /Topraklama yok/.test(r.v.kusur || ''));
  await ses.click(); t('ikinci tıkla durdu', await p.evaluate(() => !document.querySelector('.rp-ses.ac')));
  // sıradaki boş alan
  await p.locator('button:has-text("Sıradaki boş alan")').click(); await p.waitForTimeout(200);
  t('boş alan vurgulandı', await p.locator('.rp-vurgu').count() === 1);
  const y = await p.evaluate(() => document.querySelector('.rp-vurgu').classList.contains('bos')); t('vurgulanan hücre boş', y);
  console.log(ok + '/' + top + ' denetim'); console.log('hata', JSON.stringify(hata)); await b.close();
})();
