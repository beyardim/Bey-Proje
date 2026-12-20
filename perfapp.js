// Başarım ölçümü (v132, görev §13): gerçek derleme (t.html) tarayıcıda. Her adımın süresi ve en çok zaman alan fonksiyonlar (CDP profil).
// Kullanım: node perfapp.js [dxf yolu]   (varsayılan ../buyuk_plan.dxf, yoksa kat/mimari.dxf)
// Çıktı: insan okur tablo + son satırda JSON (perf_sonuc.json'a da yazılır). Hata varsa son satır 'hata [...]'.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const DXF = process.argv[2] || [path.join(__dirname, '../buyuk_plan.dxf'), path.join(__dirname, '../kat/mimari.dxf')].find(f => fs.existsSync(f));
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1440, height: 1600 } });
  await p.route('**/cdn.jsdelivr.net/**', r => { const nm = __dirname + '/node/node_modules/', u = r.request().url(), m = { 'xlsx.full': 'xlsx/dist/xlsx.full.min.js', 'jspdf.umd': 'jspdf/dist/jspdf.umd.min.js', 'autotable': 'jspdf-autotable/dist/jspdf.plugin.autotable.min.js', 'pdf-lib': 'pdf-lib/dist/pdf-lib.min.js' }; for (const k in m) if (u.includes(k)) return r.fulfill({ path: nm + m[k] }); r.abort(); });
  await p.route('**/fonts.googleapis.com/**', r => r.abort());
  const er = []; p.on('pageerror', e => er.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) er.push(m.text()); });   // engellenen yazı tipi / CDN istekleri sayılmaz
  const cdp = await p.context().newCDPSession(p); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
  const sonuc = {}, tablo = [];
  // ölç: adımı profil altında çalıştırır; süre = adım + sayfa boşta kalana kadar (iki animasyon karesi)
  const bosta = () => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 0)))));
  async function olc(ad, fn, bekle) {
    await cdp.send('Profiler.start'); const t0 = Date.now();
    await fn(); if (bekle) await bekle(); await bosta();
    const ms = Date.now() - t0, { profile } = await cdp.send('Profiler.stop');
    const say = {}; profile.samples.forEach(s => say[s] = (say[s] || 0) + 1); const dt = (profile.endTime - profile.startTime) / 1000 / Math.max(1, profile.samples.length), oz = {};
    profile.nodes.forEach(n => { const f = n.callFrame, k = (f.functionName || '(anonim@' + (f.lineNumber + 1) + ')') + (f.url ? '' : ' [' + (f.functionName ? 'yerel' : 'sistem') + ']'); if (/^\((idle|program|root)\)$/.test(f.functionName)) return; oz[k] = (oz[k] || 0) + (say[n.id] || 0) * dt; });
    const ust = Object.entries(oz).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => k + ' ' + v.toFixed(0));
    sonuc[ad] = ms; tablo.push([ad, ms, ust.join(' · ')]); return ms;
  }
  // 1) açılış
  await olc('açılış (boş tarayıcı)', () => p.goto('file://' + (process.env.PERF_HTML ? path.resolve(process.env.PERF_HTML) : __dirname + '/t.html')), () => p.waitForSelector('#tabs [data-tab=tplan]'));
  const nav = await p.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return { dcl: Math.round(n.domContentLoadedEventEnd), yuk: Math.round(n.loadEventEnd), boyut: document.documentElement.outerHTML.length }; });
  sonuc.navigasyon = nav; await p.waitForTimeout(800);
  // 2) mimari DXF yükle
  await p.$eval('#tabs [data-tab=tplan]',e=>e.click()); await p.waitForTimeout(500);
  const dxfKB = Math.round(fs.statSync(DXF).size / 1024); sonuc.dxfKB = dxfKB;
  await olc('DXF oku + çözümle (' + dxfKB + ' KB)', () => p.setInputFiles('#tpDosya', DXF), () => p.waitForSelector('[data-act=tpYeniEkle]', { timeout: 120000 }));
  await olc('planı ekle (analiz, odalar, çizim)', () => p.click('[data-act=tpYeniEkle]'), () => p.waitForSelector('#tpTuval', { timeout: 120000 }));
  await p.waitForTimeout(500);
  // 3) pano: ilk odanın ortasına
  const oda = await p.evaluate(() => { const t = document.querySelector('#tpAyd'); return t ? t.querySelectorAll('tr').length : 0; }); sonuc.odaSatir = oda;
  // pano aracı varsayılan: tuvalde boş bir yere tıkla (plan ortası)
  const cv = await p.$('#tpTuval'), bb = await cv.boundingBox();
  await olc('pano koy (tıklama → çizim)', () => p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2));
  // 4) aydınlatma: odaları hesaba aktar + armatürleri yerleştir
  await olc('aydınlatma hesabına aktar', () => p.click('[data-act=tpAydAktar]'));
  await olc('armatürleri plana yerleştir', () => p.click('[data-act=tpAydYerlestir]'));
  const say = await p.evaluate(() => document.querySelector('#toast') ? document.querySelector('#toast').textContent : ''); sonuc.yerlestirme = say;
  // 5) otomatik linye + güzergâh
  await olc('otomatik linye ve güzergâh', () => p.click('[data-act=tpOto]'));
  // 6) tuval: yakınlaştır / kaydır (10 kez), ortalama
  const cv6 = await p.$('#tpTuval'); await cv6.evaluate(e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(300); const b6 = await cv6.boundingBox(), z6 = await p.evaluate(() => window.innerHeight);
  const t6 = Date.now(); for (let i = 0; i < 10; i++) { await p.mouse.move(b6.x + b6.width / 2, Math.max(b6.y, 0) + (Math.min(b6.y + b6.height, z6) - Math.max(b6.y, 0)) / 2); await p.mouse.wheel(0, i % 2 ? 120 : -120); await bosta(); }
  sonuc['tuval yakınlaştırma (1 adım)'] = Math.round((Date.now() - t6) / 10); tablo.push(['tuval yakınlaştırma (1 adım, ort.)', sonuc['tuval yakınlaştırma (1 adım)'], '']);
  // 7) tuş vuruşu: tesisat planı sekmesinde bir metin alanı (plan ayarı) — degisti() → hesapla + tpCiz + tpYan
  const tus = async (ad, sec, deg) => {
    const el = await p.$(sec); if (!el) { tablo.push([ad, '-', 'alan yok: ' + sec]); return; }
    ad += ' [' + await el.evaluate(e => e.getAttribute('data-bind') || e.id) + ']';
    // eşzamanlı: olay işleyicisinin süresi; toplam: bir sonraki kare çizilip sayfa boşa çıkana kadar (ertelenen tuval çizimi dahil)
    const l = [], lt = []; for (let i = 0; i < 8; i++) { const r = await p.evaluate(([s, v]) => new Promise(ok => { const e = document.querySelector(s); const t0 = performance.now(); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); const t1 = performance.now(); requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => ok([t1 - t0, performance.now() - t0]), 0))); }), [sec, deg + (i % 2)]); l.push(r[0]); lt.push(r[1]); await bosta(); }
    l.sort((a, b) => a - b); lt.sort((a, b) => a - b); sonuc[ad] = +l[4].toFixed(1); sonuc[ad + ' (kare dahil)'] = +lt[4].toFixed(1);
    tablo.push([ad + ' (ortanca; eşzamanlı / kare dahil)', l[4].toFixed(1) + ' / ' + lt[4].toFixed(0), 'en kötü ' + l[7].toFixed(1) + ' / ' + lt[7].toFixed(0) + ' ms']);
    await cdp.send('Profiler.start'); for (let i = 0; i < 4; i++) await p.evaluate(([s, v]) => { const e = document.querySelector(s); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, [sec, deg + (i % 2)]);
    const { profile } = await cdp.send('Profiler.stop'); const c = {}; profile.samples.forEach(s => c[s] = (c[s] || 0) + 1); const dt = (profile.endTime - profile.startTime) / 1000 / Math.max(1, profile.samples.length), oz = {};
    profile.nodes.forEach(n => { const f = n.callFrame.functionName; if (!f || /^\(/.test(f)) return; oz[f] = (oz[f] || 0) + (c[n.id] || 0) * dt; });
    tablo[tablo.length - 1][2] += ' · ' + Object.entries(oz).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => k + ' ' + (v / 4).toFixed(1)).join(' · ');
  };
  await tus('tuş: tesisat planı', 'main input[data-bind]:not([type=checkbox]):not([type=color]):not([type=file])', '1');
  // 8) kayıt boyutu ve kaydetme
  await p.waitForTimeout(2500);
  // 9) kolon şeması (SVG) ve diğer sekmeler
  for (const s of ['aboneler', 'sema', 'zayif', 'hesap', 'kontrol', 'tplan']) {
    await olc('sekme: ' + s, () => p.$eval('#tabs [data-tab=' + s + ']', e => e.click()));
    const dom = await p.evaluate(() => { const c = {}; document.querySelector('#main').querySelectorAll('*').forEach(e => c[e.tagName] = (c[e.tagName] || 0) + 1); const t = Object.values(c).reduce((a, b) => a + b, 0); return t + ' düğüm (' + Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0].toLowerCase() + ' ' + x[1]).join(', ') + ')'; });
    tablo[tablo.length - 1][2] = dom + ' · ' + tablo[tablo.length - 1][2]; sonuc['dom ' + s] = dom;
  }
  sonuc.semaSvgDugum = await p.evaluate(() => { document.querySelector('#tabs [data-tab=sema]').click(); return document.querySelectorAll('main svg *').length; });
  await p.$eval('#tabs [data-tab=aboneler]',e=>e.click()); await p.waitForTimeout(400);
  await tus('tuş: aboneler (hat adedi)', 'input[data-bind$=".adet"]', '7');
  await p.$eval('#tabs [data-tab=proje]',e=>e.click()); await p.waitForTimeout(400);
  await tus('tuş: proje adı', '#f-ad', 'Başarım ölçümü ');
  // 10) yeniden açılış: kayıtlı büyük mimari ile
  await p.waitForTimeout(2500);
  const depo = await p.evaluate(() => new Promise(r => { const q = indexedDB.open('bey-proje'); q.onsuccess = () => { const d = q.result, tx = d.transaction('kv', 'readonly'), c = tx.objectStore('kv').openCursor(), o = {}; c.onsuccess = () => { const x = c.result; if (!x) return; o[x.key] = typeof x.value === 'string' ? x.value.length : JSON.stringify(x.value).length; x.continue(); }; tx.oncomplete = () => r(o); }; q.onerror = () => r(null); }));
  sonuc.depo = depo;
  await olc('yeniden açılış (kayıtlı proje + mimari)', () => p.reload(), () => p.waitForSelector('#tabs [data-tab=tplan]'));
  await p.waitForTimeout(800);
  await olc('tesisat planı sekmesi (ilk açılış, mimari çözme)', () => p.$eval('#tabs [data-tab=tplan]',e=>e.click()), () => p.waitForSelector('#tpTuval', { timeout: 120000 }));
  await b.close();
  console.log('DXF: ' + path.basename(DXF) + ' (' + dxfKB + ' KB)');
  console.log('navigasyon: DOMContentLoaded ' + nav.dcl + ' ms, load ' + nav.yuk + ' ms, sayfa ' + Math.round(nav.boyut / 1024) + ' KB');
  tablo.forEach(r => console.log(String(r[0]).padEnd(52) + String(r[1]).padStart(7) + ' ms   ' + r[2]));
  console.log('depo (IndexedDB, karakter):', JSON.stringify(depo));
  fs.writeFileSync(process.env.PERF_CIKTI || path.join(__dirname, 'perf_sonuc.json'), JSON.stringify({ tarih: new Date().toISOString(), dxf: path.basename(DXF), sonuc, tablo }, null, 1));
  console.log('hata', er);
})();
