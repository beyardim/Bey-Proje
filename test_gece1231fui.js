// gece fikir 2026-12-31 ekran: Yerleştir menüsündeki düğme lejantta yüksekliği açar, Ctrl+Z kapatır
const fs = require('fs'); require('./gece/ekran.js').kos({ plan: 'altin/dxf/villa_adli.dxf' }, async X => {
  const p = X.p, d = () => p.$eval('[data-act=tpLejantH]', e => e.innerText + '|' + e.textContent + '|' + e.getAttribute('aria-pressed')); X.T('kapalı gelir', /kapalı.*false/s.test(await d()), await d());
  await p.click('.sr-yer summary'); await X.bek(200); await p.click('[data-act=tpLejantH]'); await X.bek(900); X.T('açılır', /açık.*true/s.test(await d()), await d()); await X.png('fikir_menu'); X.T('plana yazılır', (await X.pl()).lejantH === true);
  await p.$eval('#tabs [data-tab=pafta]', e => e.click()); await X.bek(3500); const t = await p.$eval('#paftaSayfalar', e => e.textContent); X.T('paftada yükseklik yazar', /Topraklı priz, h = 0,40 m/.test(t) && /Adi anahtar, h = 1,10 m/.test(t)); 
  await p.$eval('#tabs [data-tab=tplan]', e => e.click()); await X.bek(900); await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.keyboard.press('Control+z'); await X.bek(900); X.T('Ctrl+Z kapatır', !(await X.pl()).lejantH); });
