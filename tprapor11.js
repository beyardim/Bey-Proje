// v185: kusur paneli, sonuç hükmü (otomatik), notlar — form, Word, PDF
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
  await p.evaluate(() => { window.TuelsanRapor.ac(); window.TuelsanRapor.yeni('ic-tesisat'); }); await p.waitForTimeout(300);
  t('kusur paneli kusur hücresinde var', await p.locator('.rp-ks').count() === 1);
  const R0 = () => p.evaluate(() => Object.values(window.TuelsanRapor.DB().raporlar).pop());
  // iki madde Uygun Değil
  await p.locator('[data-dv="Uygun Değil"]').nth(0).click(); await p.locator('[data-dv="Uygun Değil"]').nth(3).click();
  t('iki satır kusur listede', await p.locator('.rp-ks-sat').count() === 2);
  let r = await R0(); let x0 = (await docx()).replace(/<[^>]+>/g, ''); t('derece seçilmeden sonuç belirsiz: iki seçenekli cümle duruyor', /uygundur\s*\/\s*(kullanımı\s+)?uygun\s+değildir/i.test(x0));
  await p.locator('.rp-ks-sat').nth(0).locator('input[type=text]').fill('topraklama bağlantısı yok');
  await p.locator('.rp-ks-sat').nth(0).locator('[data-derece="**"]').click();
  await p.locator('.rp-ks-sat').nth(1).locator('[data-derece="*"]').click();
  r = await R0(); t('kusur metni oluştu (1. madde + açıklama + **)', /1\..*topraklama bağlantısı yok \(\*\*\)/.test(r.v.kusur || ''));
  t('2. madde hafif (*)', /2\..*\(\*\)$/m.test(r.v.kusur || ''));
  t('kusur hücresi R.v anahtarına da yazıldı', Object.values(r.v).some(v => v === r.v.kusur && v));
  let x = await docx(); t('Word: kusur metni var', x.includes('topraklama bağlantısı yok'));
  t('ağır kusur → sonuç UYGUN DEĞİLDİR (Word)', /uygun değildir/i.test(x) && !/uygundur\s*\/\s*(kullanımı\s+)?uygun/i.test(x.replace(/<[^>]+>/g, '')));
  t('hafif kusur notu korundu', x.replace(/<[^>]+>/g, '').includes('hafif kusurların'));
  // ağırı hafife çevir → uygundur (tüm maddeler değerlendirilmediği için belirsiz kalabilir) ; elle sonuç
  await p.locator('[data-sonuc="U"]').click(); x = await docx().then(z => z.replace(/<[^>]+>/g, ''));
  t('elle UYGUNDUR seçilince Word\'de uygundur', /kullanımı uygundur/.test(x) && !/uygun değildir\./.test(x));
  await p.locator('[data-sonuc="oto"]').click();
  // elle kusur ekle
  await p.locator('.rp-ks button.rp-d:has-text("Kusur ekle")').click();
  t('elle kusur satırı eklendi', await p.locator('.rp-ks-sat').count() === 3);
  await p.locator('.rp-ks-sat').nth(2).locator('input[type=text]').first().fill('Pano önü');
  await p.locator('.rp-ks-sat').nth(2).locator('input[type=text]').nth(1).fill('uyarı levhası yok');
  r = await R0(); t('elle kusur metne girdi', /Pano önü: uyarı levhası yok/.test(r.v.kusur || ''));
  await p.locator('.rp-ks-sat').nth(2).locator('.rp-ks-sil').click(); t('elle kusur silinir', await p.locator('.rp-ks-sat').count() === 2);
  // yalnız hafif kusurlar: ağır kaldırılınca not kalır; tüm kusurlar derecesiz → belirsiz
  await p.locator('.rp-ks-sat').nth(0).locator('[data-derece="**"]').click();
  await p.locator('.rp-ks-sat').nth(0).locator('[data-derece="*"]').click();
  x = (await docx()).replace(/<[^>]+>/g, ''); t('yalnız hafif kusur: not duruyor, UYGUN DEĞİLDİR yazılmadı', x.includes('hafif kusurların') && /uygundur\/kullanımı uygun değildir/.test(x));
  r = await R0(); t('talimat parantezi çıkarıldı', !/sadece hafif kusur tespit edilmesi durumunda yazılacaktır/.test(x));
  // PDF
  const pdf = await p.evaluate(async () => { const R = Object.values(window.TuelsanRapor.DB().raporlar).pop(); const u = await window.TuelsanRapor.pdfUret(R.tpl, R, [], null); return u.length; }); t('PDF üretildi', pdf > 5000);
  // yildirim: p başlıklı şablon
  await p.evaluate(() => { window.TuelsanRapor.kapat(); window.TuelsanRapor.ac(); window.TuelsanRapor.yeni('yildirim'); }); await p.waitForTimeout(300);
  t('yıldırım: kusur paneli başlık altında', await p.locator('.rp-ks').count() === 1);
  t('yıldırım: notlar kutusu', await p.locator('[data-notlar]').count() === 1);
  await p.locator('.rp-ks button.rp-d:has-text("Kusur ekle")').click();
  await p.locator('.rp-ks-sat').nth(0).locator('input[type=text]').first().fill('Paratoner iletkeni');
  await p.locator('.rp-ks-sat').nth(0).locator('input[type=text]').nth(1).fill('korozyon var');
  await p.locator('.rp-ks-sat').nth(0).locator('[data-derece="**"]').click();
  await p.locator('[data-notlar]').fill('Ölçümler yağışsız havada yapıldı');
  x = await docx(); const xt = x.replace(/<[^>]+>/g, '');
  t('yıldırım Word: kusur başlık altına eklendi', xt.includes('Paratoner iletkeni: korozyon var'));
  t('yıldırım Word: not eklendi', xt.includes('Ölçümler yağışsız havada yapıldı'));
  t('yıldırım Word: sonuç UYGUN DEĞİLDİR', /uygun değildir/i.test(xt) && !/uygundur\s*\/\s*(kullanımı\s+)?uygun/i.test(xt));
  t('kusur/notlar form sayımına girmez', await p.locator('[data-kusur-metin][data-k]').count() === 0 && await p.locator('[data-notlar][data-k]').count() === 0);
  const pdf2 = await p.evaluate(async () => { const R = Object.values(window.TuelsanRapor.DB().raporlar).pop(); const u = await window.TuelsanRapor.pdfUret(R.tpl, R, [], null); return u.length; }); t('yıldırım PDF üretildi', pdf2 > 5000);
  console.log(ok + '/' + top + ' denetim'); console.log('hata', JSON.stringify(hata)); await b.close();
})();
