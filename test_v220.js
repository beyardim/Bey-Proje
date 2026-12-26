// v220: Tesis Tek Hat listesinde kopyala / sil (gerçek tık ve tuş)
let pw; try { pw = require('playwright'); } catch (e) { console.log('playwright yok, atlandı'); process.exit(0); }
(async () => {
  let ok = 0, ht = 0; const T = (a, k, x) => { if (k) ok++; else { ht++; console.log('HATA', a, x === undefined ? '' : JSON.stringify(x)); } };
  const b = await pw.chromium.launch(), p = await b.newPage({ viewport: { width: 1400, height: 1000 } }), er = []; p.on('pageerror', e => er.push(e.message));
  await p.goto('file://' + require('path').resolve('tuelsan_proje.html') + '?ana=1'); await p.waitForTimeout(1200); await p.click('[data-ana-git=tesis]'); await p.waitForTimeout(300); await p.keyboard.press('Escape'); await p.waitForTimeout(100);
  const kod = () => p.$$eval('#tsAgac .ts-s b', e => e.map(x => x.textContent).slice(1).join(' ')), sec = () => p.$eval('#tsAgac [aria-pressed=true] b', e => e.textContent), bek = () => p.waitForTimeout(200);
  const kw = k => p.evaluate(k => [...document.querySelectorAll('#tsAgac .ts-s')].find(e => e.querySelector('b').textContent === k).querySelector('em').textContent, k);
  const is = async (k, i) => { const h = await p.evaluateHandle(([k, i]) => [...document.querySelectorAll('#tsAgac .ts-r')].find(e => e.querySelector('b').textContent === k).querySelector('[data-ts-is=' + i + ']'), [k, i]); await h.asElement().click(); await bek(); };
  const tik = async k => { const h = await p.evaluateHandle(k => [...document.querySelectorAll('#tsAgac .ts-s')].find(e => e.querySelector('b').textContent === k), k); await h.asElement().click(); await bek(); };
  await p.click('[data-ts-ekle=pano]'); await bek(); await p.click('[data-ts-ekle=genel]'); await bek(); await p.click('[data-ts-ekle=priz]'); await bek();
  const bas = await kod(); T('kurulum', bas === 'ADP TP-1 G-101 P-101', bas);
  T('ana pano ve beslemede düğme yok', (await p.$$('#tsAgac .icon')).length === 6);
  await tik('ADP'); await is('G-101', 'cogalt'); T('yük kopyası altına gelir', await kod() === 'ADP TP-1 G-101 G-102 P-101', await kod()); T('kopya seçili', await sec() === 'G-102'); T('güç aynı', await kw('G-102') === await kw('G-101'));
  await tik('P-101'); await is('G-102', 'cikar'); T('sil', await kod() === bas, await kod()); T('başka satırın seçimi değişmez', await sec() === 'P-101', await sec());
  await p.keyboard.press('Delete'); await bek(); T('Delete', await kod() === 'ADP TP-1 G-101', await kod()); T('komşuya geçer', await sec() === 'G-101'); await p.keyboard.press('Delete'); await bek(); T('son yük silinince üst pano', await sec() === 'TP-1');
  await p.click('#tsUst [data-ts-is=geri]'); await p.click('#tsUst [data-ts-is=geri]'); await bek(); T('geri al', await kod() === bas, await kod());
  await is('TP-1', 'cogalt'); const k2 = await kod(); T('pano içindekilerle', k2.split(' ').length === 7 && new Set(k2.split(' ')).size === 7 && /TP-2/.test(k2), k2); T('pano kopyası gücü', await kw('TP-1') === await kw('TP-2'));
  await is('TP-2', 'cikar'); T('pano içindekilerle silinir', await kod() === bas, await kod()); T('seçim komşu panoda', await sec() === 'TP-1');
  await tik('G-101'); await p.keyboard.press('Control+d'); await bek(); T('Ctrl+D', await sec() === 'G-102', await sec());
  await p.click('#tsForm [data-ts="n.ad"]'); await p.keyboard.press('Home'); const n = (await kod()).length; await p.keyboard.press('Delete'); await p.waitForTimeout(350); T('yazı alanında Delete satır silmez', (await kod()).length === n);
  await tik('ADP'); await p.keyboard.press('Delete'); await p.keyboard.press('Control+d'); await bek(); T('ana pano silinmez, kopyalanmaz', (await kod()).length === n);
  await p.screenshot({ path: '/tmp/ts220.png' }); await p.evaluate(() => document.documentElement.dataset.theme = 'dark'); await (await p.$('.ts-yan')).screenshot({ path: '/tmp/ts220k.png' });
  await p.setViewportSize({ width: 390, height: 844 }); await bek(); T('telefonda taşma yok', await p.evaluate(() => { const a = document.querySelector('[data-ana=tesis]'); return a.scrollWidth <= a.clientWidth; }));
  T('JS hatası yok', !er.length, er); await b.close(); console.log(ok + ' geçti, ' + ht + ' hata'); process.exit(ht ? 1 : 0);
})();
