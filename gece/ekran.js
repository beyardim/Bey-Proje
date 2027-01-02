// Ekran testleri için ortak başlatıcı (gece 2026-12-30): örnek proje + DXF planı açar, gerçek fare ve klavye yardımcıları verir.
// Kullanım: const X = await require('./gece/ekran.js').ac({ plan: 'altin/dxf/villa.dxf' }); … await X.bitir();
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
exports.ac = async o => {
  let pw; try { pw = require('playwright'); } catch (e) { console.log('playwright yok, atlandı'); process.exit(0); }
  o = o || {}; process.env.LC_ALL = process.env.LANG = 'C.UTF-8'; const GECE = process.env.GECE || '/tmp/gece'; fs.mkdirSync(GECE, { recursive: true });
  const X = { ok: 0, ht: 0, er: [], GECE }; X.T = (a, k, x) => { if (k) X.ok++; else { X.ht++; console.log('HATA', a, x === undefined ? '' : JSON.stringify(x).slice(0, 600)); } };
  const y = path.join(GECE, 'ekran_' + process.pid + '.json'); fs.writeFileSync(y, JSON.stringify({ format: 'bey-proje-yedek', surum: 3, projeler: [{ id: 'gece1', ad: 'Gece deneme', il: 'Kocaeli', ...(o.proje || {}), aboneler: o.proje && o.proje.aboneler || ['Daire 1', 'Daire 2'].map((ad, i) => ({ uid: 'a' + i, ad, kat: 'Zemin', cins: 'KONUT', durum: 'Yeni', faz: 'Trifaze', hatlar: [{ uid: 'a' + i + 'h', sorti: 5, tur: 'Işık', guc: 100, adet: 1, sigorta: 10 }] })) }] }));
  const b = await pw.chromium.launch(), cx = await b.newContext(Object.assign({ viewport: { width: 1534, height: 900 }, acceptDownloads: true }, o.baglam || {})), p = X.p = await cx.newPage(); X.b = b; await cx.addInitScript(n => { Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', { get: () => n, configurable: true }); }, o.cekirdek || 2);   // kurulumun kaç yoldan deneneceği çekirdek sayısına bağlı: sonuç bilgisayara göre değişmesin
  p.on('pageerror', e => X.er.push(e.message)); p.on('console', m => m.type() === 'error' && !/ERR_|Failed to load/.test(m.text()) && X.er.push(m.text()));
  X.bek = n => p.waitForTimeout(n || 300); await p.goto('file://' + (process.env.SAYFA || path.join(R, 't.html'))); await X.bek(1200); await p.setInputFiles('#dosyaSec', y); await X.bek(900); fs.unlinkSync(y);
  await p.$eval('#tabs [data-tab=kutuphane]', e => e.click()); await X.bek(400);
  await p.evaluate(() => { const L = [...document.querySelectorAll('button')].filter(e => e.innerText.trim() === 'Aç'); (L.find(e => { let k = e; while (k && !/abone/.test(k.innerText)) k = k.parentElement; return k && /Gece deneme/.test(k.innerText); }) || L[0]).click(); }); await X.bek(700);
  await p.$eval('#tabs [data-tab=' + (o.sekme || 'tplan') + ']', e => e.click()); await X.bek(500);
  X.kt = s => p.$eval(s, e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }); if (o.plan) { await p.setInputFiles('#tpDosya', path.resolve(R, o.plan)); await p.waitForSelector('[data-act=tpYeniEkle]', { timeout: 60000 }); await p.click('[data-act=tpYeniEkle]'); await p.waitForSelector('.tp-serit', { timeout: 90000 }); await X.bek(2000); }
  if (o.tam) { await p.click('[data-act=tamEkran]'); await X.bek(600); }
  X.pl = () => p.evaluate(() => window.__cadPlan());
  X.ekr = (x, y) => p.evaluate(([x, y]) => { const e = window.__tpEkr(x, y), r = document.querySelector('#tpTuval').getBoundingClientRect(); return [r.left + e[0], r.top + e[1]]; }, [x, y]);   // plan metresi → sayfa pikseli
  X.gor = async () => { const a = await X.ekr(0, 0), c = await X.ekr(1, 0); return { s: +(c[0] - a[0]).toFixed(2), x: +a[0].toFixed(1), y: +a[1].toFixed(1) }; };   // yakınlık ve kaydırma
  X.git = async (x, y) => { const e = await X.ekr(x, y); await p.mouse.move(e[0], e[1]); return e; };
  X.tik = async (x, y, t) => { const e = await X.git(x, y); if (t && t.shift) await p.keyboard.down('Shift'); await p.mouse.click(e[0], e[1], { button: (t && t.dugme) || 'left' }); if (t && t.shift) await p.keyboard.up('Shift'); await X.bek((t && t.bek) || 200); };
  X.surukle = async (a, c, t) => { const e = await X.git(a[0], a[1]), f = await X.ekr(c[0], c[1]); await p.mouse.down({ button: (t && t.dugme) || 'left' }); for (let i = 1; i <= 6; i++) await p.mouse.move(e[0] + (f[0] - e[0]) * i / 6, e[1] + (f[1] - e[1]) * i / 6); if (t && t.yarida) await t.yarida(); await p.mouse.up({ button: (t && t.dugme) || 'left' }); await X.bek(300); };
  X.arac = async a => { await p.$eval('[data-act=tpArac][data-a=' + a + ']', e => e.click()); await X.bek(150); };
  X.basili = () => p.evaluate(() => { const e = [...document.querySelectorAll('[data-act=tpArac][aria-pressed=true]')]; return e.length ? e[0].dataset.a : null; });
  X.komut = () => p.$eval('#tpKomut', e => e.textContent); X.tus = async (k, n) => { await p.keyboard.press(k); await X.bek(n || 200); }; X.png = ad => p.screenshot({ path: path.join(GECE, ad + '.png') });
  X.yakin = async (x, y, n) => { await X.git(x, y); for (let i = 0; i < n; i++) { await p.mouse.wheel(0, -100); await X.bek(40); } await X.bek(100); };
  X.bitir = async () => { X.T('JS hatası yok', !X.er.length, X.er); await b.close(); console.log(X.ok + ' geçti, ' + X.ht + ' hata'); process.exit(X.ht ? 1 : 0); };
  return X;
};
exports.kos = (o, f) => exports.ac(o).then(async X => { await f(X); await X.bitir(); }).catch(e => { console.log('HATA', String(e.stack || e.message).slice(0, 1200)); process.exit(1); });
