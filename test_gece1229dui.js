// gece 2026-12-29 ekran: şantiye ve AG hattında uygun olmayan hesap, indirmeden önce nedeniyle yazılır (gerçek tık)
let pw; try { pw = require('playwright'); } catch (e) { console.log('playwright yok, atlandı'); process.exit(0); }
process.chdir(__dirname); process.env.LC_ALL = process.env.LANG = 'C.UTF-8'; const fs = require('fs'), H = require('./calc.js'), Q = process.env.BEY_SHOT || '/tmp/g1229d_', yol = Q + 'yedek.json';
(async () => {
  let ok = 0, ht = 0; const T = (a, k, x) => { if (k) ok++; else { ht++; console.log('HATA', a, x === undefined ? '' : JSON.stringify(x).slice(0, 700)); } };
  const snt = (id, ad, W, kesit, m) => ({ id, ad, il: 'Kocaeli', tur: H.SNT_TUR, aboneler: [], agb: { kesit, parselDisi: m }, snt: { linyeler: [{ ad: 'Kule vinç', guc: W, faz: 'RST' }] } }), agb = (id, ad, guc, m) => ({ id, ad, il: 'Kocaeli', tur: H.AGB_TUR, aboneler: [], agb: { kesit: '4x10', parselDisi: m, kurulu: guc, talep: guc, sigorta: '3x125' } });
  const L = [snt('s1', 'Santiye bozuk', 90000, '4x16', 200), snt('s2', 'Santiye iyi', 5000, '4x16', 10), agb('h1', 'Hat bozuk', 60000, 200)];
  fs.writeFileSync(yol, JSON.stringify({ format: 'bey-proje-yedek', surum: 3, projeler: L }));
  const b = await pw.chromium.launch(), cx = await b.newContext({ viewport: { width: 1534, height: 900 } }), p = await cx.newPage(), er = []; p.on('pageerror', e => er.push(e.message)); const bek = n => p.waitForTimeout(n || 400);
  await p.goto('file://' + __dirname + '/t.html'); await bek(1500); await p.setInputFiles('#dosyaSec', yol); await bek(1200);
  for (const P of L) {
    await p.$eval('#tabs [data-tab=kutuphane]', e => e.click()); await bek(500);
    await p.evaluate(ad => { const B = [...document.querySelectorAll('button')].filter(e => e.innerText.trim() === 'Aç'); B.find(e => { let k = e; for (let i = 0; i < 6 && k; i++, k = k.parentElement) if (k.innerText.includes(ad)) return ['Santiye bozuk', 'Santiye iyi', 'Hat bozuk'].filter(a => k.innerText.includes(a)).length === 1; }).click(); }, P.ad); await bek(900);
    await p.evaluate(() => [...document.querySelectorAll('[data-act=agbDxf]')].pop().click()); await bek(600);
    const m = await p.$$eval('.sorun-liste li', L => L.map(e => e.innerText.replace(/\s+/g, ' '))); await p.screenshot({ path: Q + P.id + '.png' }); console.log(P.ad, m.join(' | '));
    const kr = m.filter(s => /^Kritik/i.test(s));
    if (P.id === 's2') T('uygun şantiyede kritik uyarı yok', !kr.length, m); else { T(P.ad + ': akım yazıyor', kr.some(s => /Akım kontrolü uygun değil/.test(s)), m); T(P.ad + ': gerilim düşümü yazıyor', kr.some(s => /gerilim düşümü/i.test(s)), m); }
    const v = await p.$('[data-act=pencereKapat]'); if (v) { await v.click(); await bek(300); }
  }
  T('sayfa hatası yok', !er.length, er); await b.close(); fs.unlinkSync(yol);
  console.log(ok + ' geçti, ' + ht + ' hata'); process.exit(ht ? 1 : 0);
})().catch(e => { console.log('HATA', e.message); process.exit(1); });
