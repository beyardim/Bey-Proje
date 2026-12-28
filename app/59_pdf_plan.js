  // ------------------------------------------------------------ PDF ya da taranmış mimari plan (v245). PDF.js (pdf/, Apache 2.0) gömülüdür, ilk PDF'te açılır; dosya tarayıcıdan çıkmaz.
  // Çizgiler ve ölçek pdfplan.js'te bulunur. Çizgi içermeyen (taranmış) sayfa ve fotoğraf, planın altına resim olarak girer.
  var PDFK = null;
  function pdfKitap() {
    if (!PDFK) PDFK = new Response(new Blob([b64Bayt(document.getElementById('pdfKaynak').textContent.trim())]).stream().pipeThrough(new DecompressionStream('gzip'))).text().then(function (k) {
      (0, eval)(k); var L = window['pdfjs-dist/build/pdf'] || window.pdfjsLib; if (!L) throw new Error('pdf kitaplığı'); return L; });
    PDFK.catch(function () { PDFK = null; }); return PDFK;
  }
  function pdfPlanMi(ad) { return /\.(pdf|png|jpe?g|webp)$/i.test(ad || ''); }
  function pdfPlanOku(dosya) {
    var Y = { ad: dosya.name.replace(/\.\w+$/, ''), birim: 'm', sem: { acik: false, ta: { bloklar: [], polyK: {} }, esle: {}, mod: 'tek', daireKatman: '', hedef: '', yaricap: '1' }, pdf: { sayfa: 1, sayfaN: 1, mod: 'cizgi', n: null, kutu: null, arac: 'alan', olcu: [] } };
    if (!/\.pdf$/i.test(dosya.name)) {
      var im = new Image(), u = URL.createObjectURL(dosya); im.onload = function () { var P = Y.pdf; P.im = im; P.W = im.naturalWidth * 0.75; P.H = im.naturalHeight * 0.75; P.mod = 'resim'; P.S = { cizgi: [], yay: [], resim: [], yazi: [] }; P.arac = 'olcu'; TPV.yeni = Y; pdfGor(Y).then(function () { tpYeniHazirla(); render(); }); };
      im.onerror = function () { toast('Resim açılamadı'); }; im.src = u; return;
    }
    toast('PDF okunuyor, birkaç saniye sürebilir');
    dosya.arrayBuffer().then(function (b) { return pdfKitap().then(function (L) { Y.pdf.L = L; return L.getDocument({ data: new Uint8Array(b), isEvalSupported: false, useSystemFonts: true, verbosity: 0 }).promise; }); })
      .then(function (d) { Y.pdf.doc = d; Y.pdf.sayfaN = d.numPages; return pdfSayfa(Y, 1); }).then(function () { TPV.yeni = Y; tpYeniHazirla(); render(); })
      .catch(function (e) { console.error(e); toast(e && e.name === 'PasswordException' ? 'PDF parolalı: parolasını kaldırıp yeniden yükleyin' : e && e.name === 'InvalidPDFException' ? 'Bu dosya geçerli bir PDF değil' : 'PDF okunamadı'); });
  }
  function pdfSayfa(Y, no) {
    var P = Y.pdf, Z = window.TuelsanPdfPlan, L = P.L; P.sayfa = no; P.kutu = null; P.olcu = [];
    return P.doc.getPage(no).then(function (pg) { P.pg = pg; return Promise.all([pg.getOperatorList(), pg.getTextContent(), pg.getAnnotations().catch(function () { return []; }), P.doc.getOptionalContentConfig().catch(function () { return null; })]); }).then(function (r) {
      var pg = P.pg, v = pg.getViewport({ scale: 1 }), uu = pg.userUnit || 1, t = v.transform, M = [t[0] * uu, -t[1] * uu, t[2] * uu, -t[3] * uu, t[4] * uu, (v.height - t[5]) * uu];   // y yukarı, sayfa dönüşü dahil
      P.uu = uu; P.W = v.width * uu; P.H = v.height * uu; P.S = Z.islemler(r[0], L.OPS, { M: M, katAd: function (id) { var g = r[3] && r[3].getGroup(id); return g && g.name || ''; } }); P.S.yazi = Z.yazilar(r[1].items, M, r[2]);
      P.mod = Z.taranmis(P.S, P.W, P.H) ? 'resim' : 'cizgi'; pdfOlcekBul(P); return pdfGor(Y); });
  }
  // ölçek yalnız seçilen alandaki yazı ve çizgilerden aranır (paftada farklı ölçekte detay olabilir)
  function pdfOlcekBul(P) { var Z = window.TuelsanPdfPlan, k = P.kutu, ic = function (x, y) { return !k || x >= k[0] && x <= k[2] && y >= k[1] && y <= k[3]; }; if (P.elle) return; P.o = Z.olcekBul(P.S.cizgi.filter(function (c) { return ic(c[0], c[1]) && ic(c[2], c[3]); }), P.S.yazi.filter(function (y) { return ic(y.x, y.y); }), P.S.yay); if (k && !P.o.kesin && P.o0 && P.o0.kesin) P.o = P.o0; if (!k) P.o0 = P.o; P.n = P.im ? null : P.o.n; }
  // önizleme: seçili alan (yoksa sayfa) tuvale çizilir
  function pdfGor(Y, en) {
    var P = Y.pdf, k = P.kutu || [0, 0, P.W, P.H], w = k[2] - k[0], h = k[3] - k[1], s = en ? en / Math.max(w, h) : Math.min(1600 / w, 1100 / h), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * s)); cv.height = Math.max(1, Math.round(h * s)); var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
    var bit = function () { if (!en) P.on = { cv: cv, s: s, k: k }; return cv; };
    if (P.im) { var q = s / (1 / 0.75); g.setTransform(q, 0, 0, q, -k[0] * s, -(P.H - k[3]) * s); g.drawImage(P.im, 0, 0); return Promise.resolve(bit()); }
    var sc = s * P.uu; return P.pg.render({ canvasContext: g, viewport: P.pg.getViewport({ scale: sc, offsetX: -k[0] * s, offsetY: -(P.H - k[3]) * s }) }).promise.then(bit);
  }
  function pdfHazirla(Y) {   // tpYeniHazirla'dan: PDF çizgileri metreye çevrilip DXF'ten okunmuş gibi verilir
    var P = Y.pdf, k = P.kutu || [0, 0, P.W, P.H], f = window.TuelsanPdfPlan.NOKTA * (P.n || 50);
    if (P.mod === 'resim') { Y.g = Y.g2 = { cizgiler: [], yazilar: [], semboller: [], poligonlar: [], yaylar: [], yayNesne: [], kap: {} }; Y.M = { seg: [], katmanlar: [], f: 1, birim: 'm', W: (k[2] - k[0]) * f, H: (k[3] - k[1]) * f, yazilar: [], yaylar: [], kx: 0, ky: 0 }; }
    else { Y.g = Y.g2 = window.TuelsanPdfPlan.geo(P.S, P.n || 50, P.kutu); Y.M = window.TuelsanKat.mimariHazirla(Y.g, 'm'); Y.M.katmanlar.forEach(function (q) { if (Y.katSec && q.ad in Y.katSec) q.gizli = !Y.katSec[q.ad]; }); }
    Y.M.birimKaynak = 'PDF'; Y.co = null;
  }
  function pdfPanel(Y, uyari) {
    var P = Y.pdf, M = Y.M, Z = window.TuelsanPdfPlan, st = Z.STANDART, r = P.mod === 'resim', nS = P.n ? (Math.round(P.n * 10) / 10).toLocaleString('tr-TR') : '', el = P.n && st.indexOf(P.n) < 0;
    var kay = P.elle || (P.o ? P.o.kaynak : ''), h = '<p style="margin:0 0 6px"><b>' + esc(Y.ad) + '</b> · ' + (P.n ? sayi(M.W, 1) + ' x ' + sayi(M.H, 1) + ' m, ölçek 1/' + nS + ' (' + esc(kay) + ')' : 'ölçek henüz verilmedi') + '</p>';
    if (r) h += '<div class="banner warn" style="margin:0 0 8px">Bu sayfa ' + (P.im ? 'bir resim' : 'taranmış ya da resim') + ': duvar çizgisi yok. Plan altlık olarak girer, sembolleri ve hatları üstüne siz koyarsınız. Duvara yapışma, oda tanıma ve "Daire tesisatını kur" çalışmaz. Mimarın DWG’den aldığı PDF’te bunların hepsi çalışır.</div>';
    if (!P.n || !P.elle && P.o && !P.o.kesin) h += '<div class="banner warn" style="margin:0 0 8px">Ölçek kesin değil. "Ölçü ver"e basıp uzunluğunu bildiğiniz bir duvarın ya da ölçü çizgisinin iki ucuna tıklayın.</div>';
    else if (!P.elle && P.o && P.o.yazi && P.o.yazi !== P.o.n) h += '<div class="banner warn" style="margin:0 0 8px">Paftada 1/' + P.o.yazi + ' yazıyor, ama ölçü yazıları 1/' + nS + ' gösteriyor (sayfaya sığdırılmış olabilir). Ölçü yazıları esas alındı.</div>';
    if (uyari) h += '<div class="banner warn" style="margin:0 0 8px">' + uyari + '</div>';
    if (!r && !Y.M.yazilar.length) h += '<p class="note" style="margin:0 0 6px">PDF’te okunabilir yazı yok (yazılar çizgi olarak aktarılmış). Oda adlarını planı ekledikten sonra siz verirsiniz.</p>';
    h += '<div class="fields">' + (P.sayfaN > 1 ? alanHam('Sayfa', '<select id="pdfSayfaSec">' + Array.apply(null, { length: P.sayfaN }).map(function (_, i) { return '<option' + (i + 1 === P.sayfa ? ' selected' : '') + '>' + (i + 1) + '</option>'; }).join('') + '</select>') : '') +
      alanHam('Ölçek', '<select id="pdfOlcek">' + (P.n ? '' : '<option value="" selected>Seçin</option>') + (el ? '<option value="' + P.n + '" selected>1/' + nS + '</option>' : '') + st.map(function (n) { return '<option value="' + n + '"' + (n === P.n ? ' selected' : '') + '>1/' + n + '</option>'; }).join('') + '</select>') +
      (P.im || !P.S.cizgi.length ? '' : alanHam('Altlık', '<select id="pdfMod"><option value="cizgi"' + (r ? '' : ' selected') + '>Çizgiler (duvarlar tanınır)</option><option value="resim"' + (r ? ' selected' : '') + '>Resim (yalnız görünür)</option></select>')) + '</div>' +
      '<div class="row" style="margin:10px 0 6px;gap:8px;flex-wrap:wrap"><button type="button" class="btn sm" data-act="pdfArac" data-a="alan" aria-pressed="' + (P.arac === 'alan') + '">Alan seç</button><button type="button" class="btn sm" data-act="pdfArac" data-a="olcu" aria-pressed="' + (P.arac === 'olcu') + '">Ölçü ver</button>' + (P.kutu ? '<button type="button" class="btn sm" data-act="pdfAlanSil">Bütün sayfa</button>' : '') + '<span class="note">' + (P.arac === 'olcu' ? P.olcu.length === 1 ? 'İkinci uca tıklayın' : 'Uzunluğu bilinen çizginin bir ucuna tıklayın' : 'Yalnız kat planını almak için çevresine dikdörtgen çizin (antet, kesit ve detaylar dışarıda kalsın)') + '</span></div>' +
      (P.olcu.length === 2 ? '<div class="row" style="margin:0 0 8px;gap:8px"><label class="field" style="max-width:220px"><span>Bu iki nokta arası (m)</span><input id="pdfOlcu" class="num" inputmode="decimal" placeholder="3,50"></label><button type="button" class="btn sm pri" data-act="pdfOlcuTamam" style="align-self:end">Ölçeği ayarla</button></div>' : '') +
      '<canvas id="pdfTuval" class="pdf-tuval"></canvas>';
    if (!r && M.katmanlar.length) h += '<p class="note" style="margin:8px 0 4px">' + (P.S.katmanli ? 'PDF’teki katmanlar' : 'PDF’te katman yok; çizgiler kalınlık ve renge göre ayrıldı') + '. Duvar, kapı ve pencere dışındakileri (ölçü, tarama, mobilya) kapatın:</p><div class="tp-katman">' + M.katmanlar.map(function (k) { return '<label><input type="checkbox" data-tpk="' + esc(k.ad) + '"' + (k.gizli ? '' : ' checked') + '> ' + esc(k.ad) + ' <span class="note">(' + k.n + ')</span></label>'; }).join('') + '</div>';
    return h;
  }
  function pdfCiz(fare) {
    var Y = TPV.yeni, c = $('#pdfTuval'); if (!Y || !Y.pdf || !c || !Y.pdf.on) return; var P = Y.pdf, O = P.on, g; if (c.width !== O.cv.width || c.height !== O.cv.height) { c.width = O.cv.width; c.height = O.cv.height; } g = c.getContext('2d'); g.drawImage(O.cv, 0, 0);
    var e = function (p) { return [(p[0] - O.k[0]) * O.s, (O.k[3] - p[1]) * O.s]; }, kl = c.width / Math.max(1, c.clientWidth);
    if (P.kapali && P.mod === 'cizgi') { g.fillStyle = 'rgba(255,255,255,.6)'; }
    if (P.sur) { var a = e(P.sur), b = e(fare || P.sur); g.fillStyle = 'rgba(47,111,237,.14)'; g.strokeStyle = '#2f6fed'; g.lineWidth = 2 * kl; g.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); g.strokeRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); }
    var L = P.olcu.concat(P.arac === 'olcu' && P.olcu.length === 1 && fare ? [fare] : []); g.strokeStyle = g.fillStyle = '#d6336c'; g.lineWidth = 2 * kl; if (L.length === 2) { var x = e(L[0]), y = e(L[1]); g.beginPath(); g.moveTo(x[0], x[1]); g.lineTo(y[0], y[1]); g.stroke(); } L.forEach(function (p) { var q = e(p); g.beginPath(); g.arc(q[0], q[1], 5 * kl, 0, 7); g.fill(); });
  }
  function pdfBagla() {
    var Y = TPV.yeni; if (!Y || !Y.pdf) return; var P = Y.pdf, c = $('#pdfTuval'), s;
    if ((s = $('#pdfSayfaSec'))) s.addEventListener('change', function () { P.elle = ''; Y.katSec = null; pdfSayfa(Y, +s.value).then(function () { tpYeniHazirla(); render(); }).catch(function (e) { console.error(e); toast('Sayfa okunamadı'); }); });
    var o = $('#pdfOlcek'); if (o) o.addEventListener('change', function () { if (!o.value) return; tpYeniKatOku(); P.n = +o.value; P.elle = 'sizin seçiminiz'; tpYeniHazirla(); render(); });
    var m = $('#pdfMod'); if (m) m.addEventListener('change', function () { tpYeniKatOku(); P.mod = m.value; tpYeniHazirla(); render(); });
    if (!c) return; pdfCiz();
    var yer = function (e, yap) { var b = c.getBoundingClientRect(), O = P.on, k = c.width / b.width, x = O.k[0] + (e.clientX - b.left) * k / O.s, y = O.k[3] - (e.clientY - b.top) * k / O.s; if (yap) { var en = null, T = 9 * k / O.s; P.S.cizgi.forEach(function (q) { [[q[0], q[1]], [q[2], q[3]]].forEach(function (p) { var u = Math.hypot(p[0] - x, p[1] - y); if (u < T && (!en || u < en[2])) en = [p[0], p[1], u]; }); }); if (en) return [en[0], en[1]]; } return [x, y]; };
    c.addEventListener('pointerdown', function (e) { if (e.button) return; e.preventDefault(); if (P.arac === 'olcu') { if (P.olcu.length === 2) P.olcu = []; P.olcu.push(yer(e, true)); if (P.olcu.length === 2) { tpYeniKatOku(); render(); var i = $('#pdfOlcu'); if (i) i.focus({ preventScroll: true }); } else pdfCiz(); return; } P.sur = yer(e); try { c.setPointerCapture(e.pointerId); } catch (x) { } });
    c.addEventListener('pointermove', function (e) { if (P.sur || P.arac === 'olcu' && P.olcu.length === 1) pdfCiz(yer(e, P.arac === 'olcu')); });
    c.addEventListener('pointercancel', function () { P.sur = null; pdfCiz(); });
    c.addEventListener('pointerup', function (e) { if (!P.sur) return; var a = P.sur, b = yer(e); P.sur = null; var k = [Math.max(0, Math.min(a[0], b[0])), Math.max(0, Math.min(a[1], b[1])), Math.min(P.W, Math.max(a[0], b[0])), Math.min(P.H, Math.max(a[1], b[1]))]; if (k[2] - k[0] < P.W * 0.02 || k[3] - k[1] < P.H * 0.02) { pdfCiz(); return; } pdfAlan(k); });
    var i = $('#pdfOlcu'); if (i) i.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); pdfOlcuTamam(); } });
  }
  function pdfAlan(k) { var Y = TPV.yeni, P = Y.pdf; tpYeniKatOku(); P.kutu = k; P.olcu = []; pdfOlcekBul(P); pdfGor(Y).then(function () { tpYeniHazirla(); render(); }); }
  function pdfArac(a) { var P = TPV.yeni && TPV.yeni.pdf; if (!P) return; tpYeniKatOku(); P.arac = a; P.olcu = []; render(); }
  function pdfOlcuTamam() {
    var Y = TPV.yeni, P = Y && Y.pdf, i = $('#pdfOlcu'); if (!P || !i) return; var v = parseFloat(String(i.value).replace(',', '.')), n = v > 0 && window.TuelsanPdfPlan.olcekten(P.olcu[0], P.olcu[1], v); if (!n) { toast('Uzunluğu metre olarak yazın, örneğin 3,50'); i.focus(); return; }
    var st = window.TuelsanPdfPlan.STANDART.filter(function (q) { return Math.abs(q / n - 1) < 0.01; })[0]; tpYeniKatOku(); P.n = st && !P.im ? st : n; P.elle = 'verdiğiniz ölçüden'; P.olcu = []; P.arac = 'alan'; tpYeniHazirla(); render();
  }
  function pdfEkle() {
    var Y = TPV.yeni, P = Y.pdf; if (!P.n) { toast('Önce ölçeği verin: "Ölçü ver"'); return; } tpYeniKatOku(); tpYeniHazirla();
    if (P.mod !== 'resim') { tpYeniEkle(); return; }
    toast('Altlık hazırlanıyor'); pdfGor(Y, 2600).then(function (cv) { var q = 0.75, u = cv.toDataURL('image/jpeg', q); while (u.length > 900000 && q > 0.35) { q -= 0.1; u = cv.toDataURL('image/jpeg', q); } if (u.length > 900000) return pdfGor(Y, 1700).then(function (c2) { return c2.toDataURL('image/jpeg', 0.6); }); return u; })
      .then(function (u) { Y.resim = u; tpYeniEkle(); }).catch(function (e) { console.error(e); toast('Altlık hazırlanamadı'); });
  }
  // altlık resminin tuvale çizimi; resim çözülünce plan yeniden çizilir
  function tpAltlikCiz(h, Mo, koyu) {
    if (!Mo || !Mo.resim) return; var im = Mo._im; if (!im) { im = new Image(); try { Object.defineProperty(Mo, '_im', { value: im, enumerable: false }); } catch (e) { return; } im.onload = function () { TP_KATMAN = null; tpCizKare(); }; im.src = Mo.resim; }
    if (!im.complete || !im.naturalWidth) return; h.save(); h.globalAlpha = koyu ? 0.5 : 0.75; h.drawImage(im, TPV.ox, TPV.oy - Mo.H * TPV.s, Mo.W * TPV.s, Mo.H * TPV.s); h.restore();
  }
