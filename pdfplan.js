/* PDF mimari plan: PDF.js işlem listesini mimari çizgiye çevirir, ölçeği ölçü yazılarından bulur. Koordinat: PDF noktası (1/72 inç), y yukarı; geo() metreye çevirir. DOM'suz; Node'da da çalışır. */
(function (root) {
  'use strict';
  var NOKTA = 0.0254 / 72, STANDART = [10, 20, 25, 50, 75, 100, 125, 150, 200, 250, 500];
  function carp(a, b) { return [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]]; }
  function uyg(m, x, y) { return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
  function renkAd(c) {
    if (!c) return 'siyah'; var r = c[0], g = c[1], b = c[2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx - mn < 40) return mx < 90 ? 'siyah' : mx < 190 ? 'gri' : 'açık gri'; if (r === mx) return g > 0.6 * r ? 'sarı' : b > 0.6 * r ? 'mor' : 'kırmızı'; if (g === mx) return b > 0.7 * g ? 'camgöbeği' : 'yeşil'; return r > 0.6 * b ? 'mor' : g > 0.7 * b ? 'camgöbeği' : 'mavi';
  }
  function beyaz(c) { return !!c && c[0] > 245 && c[1] > 245 && c[2] > 245; }
  // üç noktadan çember
  function cember(a, b, c) { var d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1])); if (Math.abs(d) < 1e-9) return null; var A = a[0] * a[0] + a[1] * a[1], B = b[0] * b[0] + b[1] * b[1], C = c[0] * c[0] + c[1] * c[1], x = (A * (b[1] - c[1]) + B * (c[1] - a[1]) + C * (a[1] - b[1])) / d, y = (A * (c[0] - b[0]) + B * (a[0] - c[0]) + C * (b[0] - a[0])) / d; return { c: [x, y], r: Math.hypot(a[0] - x, a[1] - y) }; }
  // açık bir çizgi dizisi çember yayı mı (kapı kanadı): bütün noktalar aynı çemberde, parçalar kısa
  function yayMi(P) {
    var n = P.length; if (n < 6) return null; var L = 0, enU = 0; for (var i = 1; i < n; i++) { var u = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); L += u; enU = Math.max(enU, u); }
    if (Math.hypot(P[0][0] - P[n - 1][0], P[0][1] - P[n - 1][1]) < L * 0.1 || enU > L * 0.35) return null;
    var pm = P[n >> 1], z = cember(P[0], pm, P[n - 1]); if (!z || z.r > L * 3) return null; if (P.some(function (p) { return Math.abs(Math.hypot(p[0] - z.c[0], p[1] - z.c[1]) - z.r) > z.r * 0.025; })) return null;
    var tar = L / z.r * 180 / Math.PI; if (tar < 25 || tar > 340) return null; return { c: z.c, r: z.r, p1: P[0], p2: P[n - 1], pm: pm, tar: tar };
  }

  /* L: { fnArray, argsArray }, OPS: PDF.js işlem numaraları, o: { M: sayfa dönüşümü (y yukarı), katAd: fn(id) → katman adı }
     Dönüş: { cizgi: [[x1,y1,x2,y2,katman]], yay: [...], resim: [{ x1,y1,x2,y2 }], katmanli } */
  function islemler(L, OPS, o) {
    o = o || {}; var m = (o.M || [1, 0, 0, 1, 0, 0]).slice(), yig = [], cizgi = [], yay = [], resim = [], isaret = [], katmanli = false, d = { lw: 1, s: null, f: null }, yol = [];
    var ad = function (lw, renk, dolu) { for (var i = isaret.length - 1; i >= 0; i--) if (isaret[i]) { katmanli = true; return isaret[i]; } return dolu ? 'dolgu ' + renkAd(renk) : 'çizgi ' + (Math.max(0.05, Math.round(lw * NOKTA * 20000) / 20)).toFixed(2).replace('.', ',') + ' mm ' + renkAd(renk); };
    var ciz = function (dolu) {
      var c = dolu ? d.f : d.s; if (!beyaz(c)) { var lw = d.lw * Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])), k = ad(lw, c, dolu);
        yol.forEach(function (P) {
          var Q = P.p; if (dolu && Q.length > 2 && !P.k) Q = Q.concat([Q[0]]); if (Q.length < 2) return;
          for (var i = 1; i < Q.length; i++) if (Math.abs(Q[i][0] - Q[i - 1][0]) + Math.abs(Q[i][1] - Q[i - 1][1]) > 1e-4) cizgi.push([Q[i - 1][0], Q[i - 1][1], Q[i][0], Q[i][1], k]);
          if (!dolu) for (i = 1; i < Q.length; i++) yayEk(Q[i - 1], Q[i], k);
        }); }
      yol = [];
    };
    // yay: art arda gelen, uç uca, hep aynı yana az dönen kısa çizgiler (tek yol, kanatla birleşik yol ya da parça parça çizilmiş olabilir)
    var kos = null, kosBit = function () { if (kos && kos.p.length >= 6) { var y = yayMi(kos.p); if (y) { y.katman = kos.k; yay.push(y); } } kos = null; };
    var yayEk = function (a, b, k) {
      var u = Math.hypot(b[0] - a[0], b[1] - a[1]), ac = Math.atan2(b[1] - a[1], b[0] - a[0]); if (u < 1e-3) return;
      if (kos && kos.k === k && Math.hypot(kos.p[kos.p.length - 1][0] - a[0], kos.p[kos.p.length - 1][1] - a[1]) < 0.05) { var d = ac - kos.a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; var yn = d > 0 ? 1 : -1; if (Math.abs(d) > 0.003 && Math.abs(d) < 0.62 && u < kos.u * 2.2 && u > kos.u / 2.2 && (!kos.yn || kos.yn === yn)) { kos.p.push(b); kos.a = ac; kos.u = u; kos.yn = yn; return; } }
      kosBit(); kos = { p: [a, b], a: ac, u: u, k: k, yn: 0 };
    };
    var renkAl = function (a) { if (typeof a[0] === 'string') { var h = a[0].replace('#', ''); return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }); } return a[0] != null && typeof a[0] === 'object' ? [a[0][0], a[0][1], a[0][2]] : [a[0], a[1], a[2]]; };
    for (var i = 0; i < L.fnArray.length; i++) {
      var f = L.fnArray[i], a = L.argsArray[i] || [];
      if (f === OPS.save) yig.push([m, d]), d = Object.assign({}, d);
      else if (f === OPS.restore) { if (yig.length) { var y0 = yig.pop(); m = y0[0]; d = y0[1]; } }
      else if (f === OPS.transform) m = carp(m, a);
      else if (f === OPS.paintFormXObjectBegin) { yig.push([m, d]); d = Object.assign({}, d); if (a[0]) m = carp(m, a[0]); }
      else if (f === OPS.paintFormXObjectEnd) { if (yig.length) { var y1 = yig.pop(); m = y1[0]; d = y1[1]; } }
      else if (f === OPS.setLineWidth) d.lw = a[0];
      else if (f === OPS.setGState) (a[0] || []).forEach(function (g) { if (g[0] === 'LW') d.lw = g[1]; });
      else if (f === OPS.setStrokeRGBColor) d.s = renkAl(a);
      else if (f === OPS.setFillRGBColor) d.f = renkAl(a);
      else if (f === OPS.beginMarkedContentProps || f === OPS.beginMarkedContent) { var g = a[1], id = a[0] === 'OC' && g ? g.id || (g.ids || [])[0] : null; isaret.push(id != null && o.katAd ? o.katAd(id) || null : null); }
      else if (f === OPS.endMarkedContent) isaret.pop();
      else if (f === OPS.constructPath) yolKur(a[0], a[1]);
      else if (f === OPS.stroke) ciz(false);
      else if (f === OPS.closeStroke) { kapat(); ciz(false); }
      else if (f === OPS.fill || f === OPS.eoFill) ciz(true);
      else if (f === OPS.fillStroke || f === OPS.eoFillStroke) ciz(false);
      else if (f === OPS.closeFillStroke || f === OPS.closeEOFillStroke) { kapat(); ciz(false); }
      else if (f === OPS.endPath) yol = [];
      else if (f === OPS.paintImageXObject || f === OPS.paintInlineImageXObject || f === OPS.paintImageMaskXObject || f === OPS.paintJpegXObject) { var K = [uyg(m, 0, 0), uyg(m, 1, 0), uyg(m, 0, 1), uyg(m, 1, 1)], X = K.map(function (p) { return p[0]; }), Y = K.map(function (p) { return p[1]; }); resim.push({ x1: Math.min.apply(null, X), y1: Math.min.apply(null, Y), x2: Math.max.apply(null, X), y2: Math.max.apply(null, Y) }); }
    }
    kosBit();
    function kapat() { var P = yol[yol.length - 1]; if (P && P.p.length > 2 && !P.k) { P.p.push(P.p[0]); P.k = true; } }
    function yolKur(op, c) {
      var j = 0, son = null, P = null, bas = null, ek = function (x, y) { son = [x, y]; if (!P) { P = { p: [uyg(m, x, y)] }; yol.push(P); return; } P.p.push(uyg(m, x, y)); };
      var egri = function (x1, y1, x2, y2, x3, y3) { var s = son || [x1, y1]; for (var q = 1; q <= 8; q++) { var t = q / 8, u = 1 - t; P.p.push(uyg(m, u * u * u * s[0] + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * s[1] + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3)); } son = [x3, y3]; };
      for (var i2 = 0; i2 < op.length; i2++) { var z = op[i2];
        if (z === OPS.moveTo) { P = null; bas = [c[j], c[j + 1]]; ek(c[j], c[j + 1]); j += 2; }
        else if (z === OPS.lineTo) { ek(c[j], c[j + 1]); j += 2; }
        else if (z === OPS.curveTo) { egri(c[j], c[j + 1], c[j + 2], c[j + 3], c[j + 4], c[j + 5]); j += 6; }
        else if (z === OPS.curveTo2) { egri(son[0], son[1], c[j], c[j + 1], c[j + 2], c[j + 3]); j += 4; }
        else if (z === OPS.curveTo3) { egri(c[j], c[j + 1], c[j + 2], c[j + 3], c[j + 2], c[j + 3]); j += 4; }
        else if (z === OPS.closePath) { if (P && P.p.length > 1) { P.p.push(P.p[0]); P.k = true; } P = null; son = bas; if (bas && op[i2 + 1] !== OPS.moveTo && op[i2 + 1] !== OPS.rectangle && i2 + 1 < op.length) ek(bas[0], bas[1]); }
        else if (z === OPS.rectangle) { var x = c[j], y = c[j + 1], w = c[j + 2], h = c[j + 3]; j += 4; yol.push({ k: true, p: [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]].map(function (q) { return uyg(m, q[0], q[1]); }) }); P = null; bas = son = [x, y]; } }
    }
    return { cizgi: cizgi, yay: yay, resim: resim, katmanli: katmanli };
  }

  /* metin: getTextContent().items; M: sayfa dönüşümü. Aynı satırdaki bitişik parçalar birleşir. not: getAnnotations() (AutoCAD'in SHX yazıları açıklama olarak bıraktığı PDF'ler) */
  function yazilar(metin, M, notlar) {
    var Y = []; (metin || []).forEach(function (t) { var s = String(t.str || '').replace(/\s+/g, ' '); if (!s.trim() || !t.transform) return; var q = carp(M, t.transform), h = Math.hypot(q[2], q[3]), a = Math.atan2(q[1], q[0]), g = (t.width || 0) * Math.hypot(M[0], M[1]); Y.push({ s: s, x: q[4], y: q[5], h: h, a: a, g: g }); });
    var out = []; Y.forEach(function (y) { var p = out[out.length - 1]; if (p && Math.abs(p.a - y.a) < 0.01 && Math.abs(p.h - y.h) < p.h * 0.1) { var c = Math.cos(p.a), s = Math.sin(p.a), dx = y.x - p.x, dy = y.y - p.y, u = dx * c + dy * s - p.g, v = -dx * s + dy * c; if (Math.abs(v) < p.h * 0.15 && u > -p.h * 0.2 && u < p.h * 0.6) { p.s += (u > p.h * 0.18 && !/ $/.test(p.s) && !/^ /.test(y.s) ? ' ' : '') + y.s; p.g += u + y.g; return; } } out.push(Object.assign({}, y)); });
    (notlar || []).forEach(function (n) { if (!/SHX/i.test((n.titleObj && n.titleObj.str) || n.title || '')) return; var s = String((n.contentsObj && n.contentsObj.str) || n.contents || '').replace(/\s+/g, ' ').trim(), r = n.rect; if (!s || !r) return; var a = uyg(M, r[0], r[1]), b = uyg(M, r[2], r[3]), w = Math.abs(b[0] - a[0]), h = Math.abs(b[1] - a[1]), dik = h > w * 1.3 && s.length > 1; out.push({ s: s, x: dik ? Math.max(a[0], b[0]) : Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), h: Math.min(w, h), a: dik ? Math.PI / 2 : 0, g: Math.max(w, h) }); });
    return out.map(function (y) { y.s = y.s.trim(); return y; }).filter(function (y) { return y.s; });
  }

  /* Ölçek (1/n): 1) ölçü yazısı ile yanındaki ölçü çizgisinin boyu (en az 3 yazı aynı oranı verirse), 2) paftadaki "1/50" yazısı, 3) kapı yayı. Dönüş: { n, kaynak, kesin, sayi, yazi } */
  function olcekBul(cizgi, yaz, yay) {
    var oy = [], K = {}, G = 40; cizgi.forEach(function (c, i) { var L = Math.hypot(c[2] - c[0], c[3] - c[1]); if (L < 4) return; var x = (c[0] + c[2]) / 2, y = (c[1] + c[3]) / 2, k = Math.floor(x / G) + ':' + Math.floor(y / G); (K[k] = K[k] || []).push([x, y, L, Math.atan2(c[3] - c[1], c[2] - c[0])]); });
    yaz.forEach(function (t) {
      var s = t.s.replace(/\s/g, ''), v = null; if (/^\d{2,5}$/.test(s)) v = [+s / 100, +s / 1000]; else if (/^\d{1,2}[.,]\d{2}$/.test(s)) v = [+s.replace(',', '.')]; else if (/^\d{2,4}[.,]\d$/.test(s)) v = [+s.replace(',', '.') / 100]; if (!v) return;
      var ux = Math.cos(t.a), uy = Math.sin(t.a), mx = t.x + ux * t.g / 2 - uy * t.h * 0.35, my = t.y + uy * t.g / 2 + ux * t.h * 0.35, gx = Math.floor(mx / G), gy = Math.floor(my / G), en = null;
      for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) (K[(gx + i) + ':' + (gy + j)] || []).forEach(function (c) { if (Math.abs(Math.sin(c[3] - t.a)) > 0.03) return; var dx = c[0] - mx, dy = c[1] - my, u = Math.abs(dx * ux + dy * uy), d = Math.abs(-dx * uy + dy * ux); if (d > t.h * 2.2 || u > Math.max(t.h * 0.8, c[2] * 0.12) || c[2] < t.g * 0.5) return; var p = d + u; if (!en || p < en.p) en = { p: p, L: c[2] }; });
      if (en) v.forEach(function (m, q) { var n = m / (en.L * NOKTA); if (m >= 0.3 && m <= 60 && n >= 8 && n <= 1200) oy.push({ n: n, t: t, q: q }); });
    });
    oy.sort(function (a, b) { return a.n - b.n; }); var en = null; oy.forEach(function (o, i) { var j = i; while (j < oy.length && oy[j].n <= o.n * 1.03) j++; var s = j - i; if (s >= 3 && (!en || s > en.s)) en = { s: s, n: oy[i + (s >> 1)].n }; });
    var don = function (n) { var y = STANDART.filter(function (q) { return Math.abs(q / n - 1) < 0.02; })[0]; return y || Math.round(n * 10) / 10; };
    var Y = {}; yaz.forEach(function (t) { var r = /(?:^|[^\d])1\s*[\/:]\s*(\d{2,3})(?!\d)/.exec(t.s); if (r && STANDART.indexOf(+r[1]) >= 0) Y[r[1]] = (Y[r[1]] || 0) + 1; }); var YL = Object.keys(Y).sort(function (a, b) { return Y[b] - Y[a]; }), yz = YL.length ? +YL[0] : null;
    if (en) return { n: don(en.n), kaynak: en.s + ' ölçü yazısı', kesin: true, sayi: en.s, yazi: yz };
    if (yz && YL.length === 1) return { n: yz, kaynak: 'paftadaki 1/' + yz + ' yazısı', kesin: true, sayi: 0, yazi: yz };
    var R = (yay || []).filter(function (a) { return a.tar > 60 && a.tar < 120; }).map(function (a) { return a.r; }).sort(function (a, b) { return a - b; });
    if (R.length >= 2) { var r0 = R[R.length >> 1], a0 = STANDART.map(function (n) { return [Math.abs(Math.log(r0 * NOKTA * n / 0.85)), n]; }).sort(function (a, b) { return a[0] - b[0]; })[0]; if (a0[0] < 0.35) return { n: a0[1], kaynak: 'kapı genişliklerinden tahmin', kesin: false, sayi: 0, yazi: yz }; }
    return { n: yz || 50, kaynak: yz ? 'paftada birden çok ölçek yazıyor, en çok geçen' : 'bulunamadı, 1/50 varsayıldı', kesin: false, sayi: 0, yazi: yz };
  }

  // kırpma + metreye çevirme: plan.js okuyucusunun geo biçimi. S: { cizgi, yay, yazi }, kutu: [x1,y1,x2,y2] | null, n: ölçek
  function geo(S, n, kutu) {
    var f = NOKTA * n, ic = function (x, y) { return !kutu || x >= kutu[0] && x <= kutu[2] && y >= kutu[1] && y <= kutu[3]; }, C = [], seen = {};
    S.cizgi.forEach(function (c) { var q = kutu ? kes(c, kutu) : c; if (!q) return; var k = [q[0], q[1], q[2], q[3]].map(function (v) { return Math.round(v * 20); }), a = k.join(), b = [k[2], k[3], k[0], k[1]].join(); if (seen[a] === c[4] || seen[b] === c[4]) return; seen[a] = c[4]; C.push([q[0] * f, q[1] * f, q[2] * f, q[3] * f, c[4], -1]); });
    var T = function (p) { return [p[0] * f, p[1] * f]; }, Ya = S.yay.filter(function (a) { return ic(a.pm[0], a.pm[1]); }).map(function (a) { return { c: T(a.c), r: a.r * f, p1: T(a.p1), p2: T(a.p2), pm: T(a.pm), tar: a.tar, katman: a.katman, sem: -1 }; });
    return { cizgiler: C, yayNesne: Ya, yaylar: Ya.filter(function (a) { return a.tar >= 60 && a.tar <= 120; }).map(function (a) { return a.r; }), yazilar: S.yazi.filter(function (y) { return ic(y.x, y.y); }).map(function (y) { var a = y.a || 0, g = (y.g || 0) / 2, d = y.h * 0.35; return { s: y.s, x: y.x * f, y: y.y * f, h: y.h * f, katman: 'PDF yazısı', derinlik: 0, m: T([y.x + Math.cos(a) * g - Math.sin(a) * d, y.y + Math.sin(a) * g + Math.cos(a) * d]) }; }), semboller: [], poligonlar: [], kap: {}, insunits: 6, surum: 'PDF' };
  }
  function kes(c, k) { var t0 = 0, t1 = 1, dx = c[2] - c[0], dy = c[3] - c[1], p = [-dx, dx, -dy, dy], q = [c[0] - k[0], k[2] - c[0], c[1] - k[1], k[3] - c[1]]; for (var i = 0; i < 4; i++) { if (p[i] === 0) { if (q[i] < 0) return null; } else { var r = q[i] / p[i]; if (p[i] < 0) { if (r > t1) return null; if (r > t0) t0 = r; } else { if (r < t0) return null; if (r < t1) t1 = r; } } } return [c[0] + t0 * dx, c[1] + t0 * dy, c[0] + t1 * dx, c[1] + t1 * dy, c[4]]; }
  // sayfa taranmış mı: çizgi azken büyük bir resim
  function taranmis(S, W, H) { var a = S.resim.reduce(function (m, r) { return Math.max(m, Math.max(0, r.x2 - r.x1) * Math.max(0, r.y2 - r.y1)); }, 0) / (W * H); return S.cizgi.length < 60 || a > 0.35 && S.cizgi.length < 400; }
  // iki noktanın gerçek uzaklığından ölçek
  function olcekten(a, b, metre) { var L = Math.hypot(a[0] - b[0], a[1] - b[1]); return L > 1 && metre > 0 ? metre / (L * NOKTA) : null; }
  var api = { NOKTA: NOKTA, STANDART: STANDART, islemler: islemler, yazilar: yazilar, olcekBul: olcekBul, geo: geo, taranmis: taranmis, olcekten: olcekten, yayMi: yayMi };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TuelsanPdfPlan = api;
})(typeof window !== 'undefined' ? window : this);
