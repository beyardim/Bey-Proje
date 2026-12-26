// v221: şemadaki + düğmesi ve ekleme menüsü (gerçek tık ve tuş)
let pw; try { pw = require('playwright'); } catch (e) { console.log('playwright yok, atlandı'); process.exit(0); }
(async () => {
  let ok = 0, ht = 0; const T = (a, k, x) => { if (k) ok++; else { ht++; console.log('HATA', a, x === undefined ? '' : JSON.stringify(x)); } };
  const TS = require('./tesis.js'), TP = require('./tesispafta.js');
  { // her panonun tam bir + düğmesi olmalı; büyük, bölünen panolarda da
    const p = TS.yeni('x'), a = TS.ekle(p, 'adp', 'pano').id, bos = TS.ekle(p, a, 'pano').id; for (let i = 0; i < 50; i++) TS.ekle(p, a, 'priz'); for (let i = 0; i < 30; i++) TS.ekle(p, 'adp', 'genel');
    const L = TP.takim(p, TS.hesapla(p), {}), id = [].concat(...L.map(q => (q.art || []).map(z => z.id))).sort(); T('pano başına bir +', JSON.stringify(id) === JSON.stringify(['adp', a, bos].sort()), id); T('+ pafta içinde', L.every(q => (q.art || []).every(z => z.x > 0 && z.x < 420 && z.y > 0 && z.y < 297))); }
  const b = await pw.chromium.launch(), p = await b.newPage({ viewport: { width: 1500, height: 1000 } }), er = []; p.on('pageerror', e => er.push(e.message));
  await p.goto('file://' + require('path').resolve('tuelsan_proje.html') + '?ana=1'); await p.waitForTimeout(1200); await p.click('[data-ana-git=tesis]'); await p.waitForTimeout(300); await p.keyboard.press('Escape'); await p.waitForTimeout(100);
  const kod = () => p.$$eval('#tsAgac .ts-s b', e => e.map(x => x.textContent).slice(1).join(' ')), bek = () => p.waitForTimeout(250), arti = async k => { await p.click('[data-ts-arti][aria-label^="' + k + ' "]'); await bek(); }, acik = () => p.$$eval('dialog.ts-menu', e => e.length);
  await arti('ADP'); T('menü açılır', await acik() === 1); T('hedef pano seçili', await p.$eval('.ts-menu select', e => e.selectedOptions[0].text.startsWith('ADP'))); await p.keyboard.press('Escape'); await bek(); T('Esc kapatır', await acik() === 0);
  await arti('ADP'); await p.mouse.click(5, 5); await bek(); T('dışarı tık kapatır', await acik() === 0); T('bir şey eklenmedi', await kod() === 'ADP');
  await arti('ADP'); await p.click('.ts-menu [data-tur=pano]'); await bek(); T('pano eklendi', await kod() === 'ADP TP-1', await kod()); T('ad alanı odakta', await p.evaluate(() => document.activeElement.getAttribute('data-ts')) === 'n.ad');
  await arti('TP-1'); await p.keyboard.press('m'); await bek(); T('boş panoya M ile motor', await kod() === 'ADP TP-1 M-101', await kod()); T('m harfi ada yazılmaz', await p.$eval('[data-ts="n.ad"]', e => e.value) === 'Motor');
  for (const t of ['a', 'p', 'g', 'ş', 'y']) { await arti('TP-1'); if (t === 'ş') await p.evaluate(() => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ş', bubbles: true, cancelable: true }))); else await p.keyboard.press(t); await bek(); } T('harf tuşları', await kod() === 'ADP TP-1 M-101 A-101 P-101 G-101 Ş-101 Y-101', await kod());
  await arti('ADP'); await p.selectOption('.ts-menu select', { label: await p.$eval('.ts-menu select', e => e.options[1].text) }); await p.click('.ts-menu [data-tur=genel]'); await bek(); T('menüde pano değiştirme', /Y-101 G-102$/.test(await kod()), await kod());
  await arti('TP-1'); await p.keyboard.press('e'); await bek(); T('Excel penceresi o panoyla', await p.$eval('dialog.pencere select', e => e.selectedOptions[0].text.startsWith('TP-1'))); await p.keyboard.press('Escape'); await bek();
  await arti('TP-1'); await p.screenshot({ path: '/tmp/ts221.png' }); T('menü ekrana sığar', await p.$eval('.ts-menu', e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; })); await p.keyboard.press('Escape');
  T('paftada + yok', !(await p.$('#tsCizim svg [data-ts-arti]'))); await p.evaluate(() => document.documentElement.dataset.theme = 'dark');
  await p.setViewportSize({ width: 390, height: 844 }); await bek(); await arti('TP-1'); await p.screenshot({ path: '/tmp/ts221t.png' }); await p.click('.ts-menu [data-tur=priz]'); await p.waitForTimeout(400); T('telefonda form görünür', await p.$eval('#tsForm', e => { const y = e.getBoundingClientRect().top; return y > -20 && y < innerHeight / 2; }));
  T('JS hatası yok', !er.length, er); await b.close(); console.log(ok + ' geçti, ' + ht + ' hata'); process.exit(ht ? 1 : 0);
})();
