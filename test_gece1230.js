// gece 2026-12-30, iş 1: her koyma, taşıma ve silme ayrı geri alınır; görünüm yerinde kalır; Yinele de aynı çalışır (gerçek tık)
const fs = require('fs'), K = require('./kat.js'), P = require('./plan.js');
require('./gece/ekran.js').kos({ plan: 'altin/dxf/v229_iki_ayna.dxf' }, async X => {
  const { T, p } = X, say = async () => (await X.pl()).semboller.length, G = (a, b) => Math.abs(a.s - b.s) < 0.1 && Math.abs(a.x - b.x) < 1.5 && Math.abs(a.y - b.y) < 1.5;
  let pl = await X.pl(); const n0 = pl.semboller.length, pr = pl.semboller.filter(q => q.t === 'priz')[0]; await X.yakin(pr.x, pr.y, 5); const g0 = await X.gor(), oran = g0.s; await X.arac('priz');
  // duvar boyunca dört ayrı yer (birer saniye arayla)
  const v = Math.abs(Math.cos((pr.r || 0) * Math.PI / 180)) > 0.7 ? [0, 1] : [1, 0]; for (const k of [-0.9, -0.5, 0.5, 0.9]) { await X.tik(pr.x + v[0] * k, pr.y + v[1] * k); await X.bek(500); }
  T('dört priz kondu', await say() === n0 + 4, [n0, await say()]); await X.png('g1_' + (process.env.AD || 'sonra') + '_once');
  for (let i = 3; i >= 0; i--) { await X.tus('Control+z', 500); T('Ctrl+Z ' + (4 - i) + ': tek priz geri', await say() === n0 + i, [n0 + i, await say()]); if (i === 3) { T('görünüm yerinde', G(g0, await X.gor()), [g0, await X.gor()]); await X.png('g1_' + (process.env.AD || 'sonra') + '_geri'); } }
  T('araç açık kaldı', await X.basili() === 'priz', await X.basili());
  for (let i = 1; i <= 4; i++) { await X.tus('Control+y', 500); T('Ctrl+Y ' + i + ': tek priz geldi', await say() === n0 + i, [n0 + i, await say()]); } T('yinelemede görünüm yerinde', G(g0, await X.gor()), [g0, await X.gor()]);
  // hemen arka arkaya iki silme ve iki taşıma
  await X.arac('sec'); pl = await X.pl(); const A = pl.semboller.slice(-2), yer = q => pl.semboller.filter(z => z.id === q.id)[0]; await X.tik(A[0].x, A[0].y, { bek: 80 }); await X.tus('Delete', 80); await X.tik(A[1].x, A[1].y, { bek: 80 }); await X.tus('Delete', 200); T('ikisi silindi', await say() === n0 + 2, await say());
  await X.tus('Control+z', 400); T('silme: tek tek geri 1', await say() === n0 + 3, await say()); await X.tus('Control+z', 400); T('silme: tek tek geri 2', await say() === n0 + 4, await say());
  const iki = pl.semboller.slice(-4, -2); for (const q of iki) await X.surukle([q.x, q.y], [q.x + v[0] * 0.15, q.y + v[1] * 0.15]); pl = await X.pl(); const oy = q => Math.hypot(yer(q).x - q.x, yer(q).y - q.y) > 0.05; T('ikisi taşındı', oy(iki[0]) && oy(iki[1]), iki.map(q => [q, yer(q)]));
  await X.tus('Control+z', 400); pl = await X.pl(); T('taşıma: yalnız sonuncu geri', oy(iki[0]) && !oy(iki[1])); await X.tus('Control+z', 400); pl = await X.pl(); T('taşıma: ilki de geri', !oy(iki[0]) && !oy(iki[1])); await X.tus('Control+y', 400); pl = await X.pl(); T('taşıma yinelendi', oy(iki[0]) && !oy(iki[1]));
  T('sonda görünüm yerinde', G(g0, await X.gor()), [g0, await X.gor()]);
  // uzun süren sürükleme tek adım
  await X.tus('Control+z', 400); const u = await X.pl(), q = u.semboller.filter(z => z.id === iki[0].id)[0]; await X.surukle([q.x, q.y], [q.x + v[0] * 0.2, q.y + v[1] * 0.2], { yarida: () => X.bek(2200) }); await X.tus('Control+z', 400); pl = await X.pl(); T('uzun sürükleme tek adımda geri', !oy(iki[0]), [iki[0], yer(iki[0])]);
  // yükleme tablosu çizimle birlikte değişirken de bir koyma bir adımdır; Yinele kaybolmaz
  if (await p.$('[data-act=tpAktarHemen]')) { await p.click('[data-act=tpAktarHemen]'); await X.bek(1200); } const n2 = await say(); await X.arac('priz'); for (const k of [-0.7, 0.7]) { await X.tik(pr.x + v[0] * k, pr.y + v[1] * k); await X.bek(3500); } T('iki priz daha', await say() === n2 + 2, [n2, await say()]);
  await X.tus('Control+z', 2500); T('beklemeli: tek geri 1', await say() === n2 + 1, [n2, await say()]); await X.tus('Control+z', 2500); T('beklemeli: tek geri 2', await say() === n2, [n2, await say()]); await X.tus('Control+y', 2500); await X.tus('Control+y', 2500); T('beklemeli: ikisi yinelendi', await say() === n2 + 2, [n2, await say()]); await X.arac('sec');
  // yazı kutusu: harfler tek adımda toplanır
  await p.$eval('#tabs [data-tab=proje]', e => e.click()); await X.bek(600); await p.click('#f-ad'); await p.keyboard.press('End'); await p.keyboard.type(' abc', { delay: 60 }); await X.bek(300); await p.evaluate(() => document.activeElement.blur()); await X.tus('Control+z', 500); T('yazılan harfler tek adımda', await p.$eval('#f-ad', e => e.value) === 'Gece deneme', await p.$eval('#f-ad', e => e.value));
});
