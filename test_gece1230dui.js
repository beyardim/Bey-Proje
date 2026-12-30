// gece 2026-12-30, iş 4 ekran: Benzerini seç, seçilenlerin türünü ve gücünü değiştir (gerçek tık)
const L = require('./linyele.js');
require('./gece/ekran.js').kos({ plan: 'altin/dxf/v202_anahtar.dxf', tam: true }, async X => {
  const { T, p } = X, ad = process.env.AD || 'sonra', ge = pl => pl.semboller.map(q => [q.x, q.y, q.r, q.l].join()).join('|'), sec = () => p.innerText('#tpSecArac');
  if (await p.isVisible('[data-act=tpAktarHemen]')) { await p.click('[data-act=tpAktarHemen]'); await X.bek(1000); } let pl = await X.pl(); const g0 = ge(pl), P = pl.semboller.filter(q => q.t === 'priz'), A = pl.semboller.filter(q => q.t === 'lamba'), tv = pl.semboller.filter(q => q.t === 'tv');
  await X.tik(P[2].x, P[2].y); await p.click('#tpSecim [data-act=tpBenzer]'); await X.bek(300); T('bütün prizler seçildi', (await sec()).includes(P.length + ' sembol seçili'), [P.length, (await sec()).slice(0, 40)]); await X.png('g4_' + ad + '_benzer');
  await X.tik(P[0].x, P[0].y, { shift: 1 }); T('Shift ile biri çıktı', (await sec()).includes(P.length - 1 + ' sembol seçili'));
  await p.selectOption('#tpSecArac [data-tptur]', 'etanj'); await X.bek(600); pl = await X.pl(); T('hepsi etanj', pl.semboller.filter(q => q.t === 'etanj').length === P.length - 1 && pl.semboller.filter(q => q.t === 'priz').length === 1, pl.semboller.filter(q => q.t === 'etanj').length); T('yer, yön, linye aynı', ge(pl) === g0); await X.png('g4_' + ad + '_tur');
  await X.tus('Control+z', 500); pl = await X.pl(); T('tek Ctrl+Z hepsini geri aldı', pl.semboller.filter(q => q.t === 'priz').length === P.length);
  // etanj priz varken "Benzerini seç" onu almaz
  await X.tus('Escape'); await X.tik(P[0].x, P[0].y); await p.selectOption('#tpSecim [data-tptur]', 'etanj'); await X.bek(500); pl = await X.pl(); T('panelden tek priz etanj', pl.semboller.filter(q => q.t === 'etanj').length === 1); await X.tus('Escape'); await X.tik(P[1].x, P[1].y); await p.click('#tpSecim [data-act=tpBenzer]'); await X.bek(200); T('etanj seçilmedi', (await sec()).includes(P.length - 1 + ' sembol seçili'));
  await p.selectOption('#tpSecArac [data-tptur]', 'priz3'); await X.bek(400); pl = await X.pl(); T('kural bozulunca değişmedi', !pl.semboller.some(q => q.t === 'priz3') && !L.karisik(pl).length); T('nedeni yazdı', /Tür değişmedi/.test(await p.innerText('.toast').catch(() => '')), await p.innerText('.toast').catch(() => '')); await X.tus('Escape');
  // armatür: tür ve güç
  await X.tik(A[0].x, A[0].y); await p.click('#tpSecim [data-act=tpBenzer]'); await X.bek(200); await p.selectOption('#tpSecArac [data-tptur]', 'ledpanel'); await X.bek(400); await p.fill('#tpSecArac [data-tpwler]', '40'); await p.keyboard.press('Tab'); await X.bek(900); pl = await X.pl(); const Z = pl.semboller.filter(q => q.t === 'ledpanel'); T('armatürler LED panel, 40 W', Z.length === A.length && Z.every(q => q.W === 40), Z.map(q => q.W)); T('armatürler yerinde', ge(pl) === g0);
  const h = await p.evaluate(() => window.__tpHedefHat()); if (h && h.length) { const s = h.filter(x => /ışık|aydın/i.test(x.aciklama + ' ' + (x.tur || ''))); T('yükleme tablosu yeni güçle', h.some(x => +x.guc === 40 || +x.guc * +x.adet === 40 * Z.length), h.map(x => [x.aciklama, x.adet, x.guc])); }
  // karışık seçim ve zayıf akım
  await X.tus('Escape'); await X.tik(P[1].x, P[1].y, { shift: 1 }); await X.tik(A[0].x, A[0].y, { shift: 1 }); T('karışık seçimde tür ve güç yok', !(await p.$('#tpSecArac [data-tptur]')) && !(await p.$('#tpSecArac [data-tpwler]'))); await X.tus('Escape');
  await p.click('[data-act=tpAkim][data-a=zayif]'); await X.bek(400); await X.tik(tv[0].x, tv[0].y); await p.click('#tpSecim [data-act=tpBenzer]'); await X.bek(200); T('zayıf akımda yalnız TV prizleri', (await sec()).includes(tv.length + ' sembol seçili'), [tv.length, (await sec()).slice(0, 30)]); await p.click('[data-act=tpAkim][data-a=kuvvet]'); await X.bek(300);
  // hatta tıklayınca düğme yok
  await X.tus('Escape'); await X.tik(9, 7.9); T('hatta Benzerini seç yok', !(await p.$('.tp-yuzen [data-act=tpBenzer]')));
});
