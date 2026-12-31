/* v256: topraklama planı. Bina dış duvarının ekseninden kapalı galvaniz şerit halkası, köşelerde topraklama çubukları, potansiyel dengeleme barasına (PDB) bağlantı filizi.
   Şerit boyu çizimden ölçülür; çubuk adedi ve boyu topraklama hesabından gelir (çizim ile hesap aynı değeri yazar). Balkon ve teras temel halkasına girmez. DOM'suz; Node'da da çalışır. */
(function (root) {
  'use strict';
  var nd = typeof module !== 'undefined' && module.exports;
  function Kt() { return nd ? require('./kat.js') : root.TuelsanKat; }
  var ACIK = /balkon|teras|veranda|bah[cç]e|avlu|otopark|sundurma/i;
  function sy(v, d) { return (Math.round(v * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d).replace('.', ','); }
  function kucuk(s) { return String(s || '').toLocaleLowerCase('tr'); }

  // bina dış hattı: kapalı hacimler birleştirilir (iç duvarlar dolar), dış kenar izlenir. Dönüş: [[ [x,y], … ], …] saat yönünün tersine
  function maske(Mi) {
    var K = Kt(), O = K.odalar(Mi).filter(function (o) { return o.A >= 0.5 && !ACIK.test(kucuk(o.isim || o.ad)); }), Z = Mi._odaIz; if (!O.length || !Z) return null;
    var pay = Math.ceil(0.6 / Z.res) + 2, nx = Z.nx + 2 * pay, ny = Z.ny + 2 * pay, m = new Uint8Array(nx * ny), id = {}; O.forEach(function (o) { id[o.i] = 1; });
    for (var j = 0; j < Z.ny; j++) for (var i = 0; i < Z.nx; i++) if (id[Z.et[j * Z.nx + i]]) m[(j + pay) * nx + i + pay] = 1;
    kapaliBosluk(Mi, m, nx, ny, Z.res, Z.ox - pay * Z.res, Z.oy - pay * Z.res);
    // kapama: en çok 50 cm kalınlığındaki iç duvarlar dolar, dış kenar yerinde kalır
    var r = Math.ceil(0.26 / Z.res), gec = function (a, yatay, hepsi) { var b = new Uint8Array(a.length); for (var y = 0; y < ny; y++) for (var x = 0; x < nx; x++) { var v = hepsi ? 1 : 0; for (var k = -r; k <= r; k++) { var X = yatay ? x + k : x, Y = yatay ? y : y + k, q = X < 0 || Y < 0 || X >= nx || Y >= ny ? 0 : a[Y * nx + X]; if (hepsi ? !q : q) { v = hepsi ? 0 : 1; break; } } b[y * nx + x] = v; } return b; };
    m = gec(gec(gec(gec(m, 1, 0), 0, 0), 1, 1), 0, 1);
    // içerideki boşluklar (merdiven, asansör, şaft) da binadır: dışarıdan ulaşılamayan her hücre doldurulur
    var dis = new Uint8Array(nx * ny), kuy = [0]; dis[0] = 1; while (kuy.length) { var c = kuy.pop(), cx = c % nx, cy = (c / nx) | 0; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var X = cx + d[0], Y = cy + d[1]; if (X < 0 || Y < 0 || X >= nx || Y >= ny) return; var e = Y * nx + X; if (!dis[e] && !m[e]) { dis[e] = 1; kuy.push(e); } }); }
    for (var t = 0; t < m.length; t++) m[t] = dis[t] ? 0 : 1;
    return { m: m, nx: nx, ny: ny, res: Z.res, ox: Z.ox - pay * Z.res, oy: Z.oy - pay * Z.res };
  }
  // gece 2026-12-31: dış duvar dibinde kalan, odaya sayılmayan kapalı boşluk (şaft, baca, dolu köşe) binadır; şerit oraya girip çıkmaz, dış duvar boyunca düz gider.
  // Duvar çizgileri ve kapı / pencere açıklıkları engeldir: dışarıdan ulaşılamayan, 4 m²'den küçük boşluk doldurulur. Bahçe duvarının içi ve balkon dolmaz.
  function kapaliBosluk(Mi, m, nx, ny, res, ox, oy) {
    var K = Kt(), b = new Uint8Array(nx * ny), Z = Mi._odaIz, acik = {}, h = function (x, y) { var i = Math.floor((x - ox) / res), j = Math.floor((y - oy) / res); return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : j * nx + i; };
    var ciz = function (x1, y1, x2, y2) { var n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / (res * 0.4))); for (var i = 0; i <= n; i++) { var c = h(x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n); if (c >= 0) b[c] = 1; } };
    K.odalar(Mi).forEach(function (o) { acik[o.i] = 1; });   // odalar zaten sayıldı; burada kalan yalnız balkon ve terastır
    K.duvarlar(Mi).forEach(function (d) { ciz(d[0], d[1], d[2], d[3]); });
    (Mi._aciklik || (Mi.an || {}).bosluk || []).forEach(function (q) { var ux = Math.cos(q.a), uy = Math.sin(q.a), w = q.w / 2 + 0.05; [-1, 0, 1].forEach(function (k) { var x = q.x - uy * q.t / 2 * k, y = q.y + ux * q.t / 2 * k; ciz(x - ux * w, y - uy * w, x + ux * w, y + uy * w); }); });
    var dis = new Uint8Array(nx * ny), kuy = [0]; dis[0] = 1; var kom = function (c, f) { var x = c % nx, y = (c / nx) | 0; if (x) f(c - 1); if (x < nx - 1) f(c + 1); if (y) f(c - nx); if (y < ny - 1) f(c + nx); };
    while (kuy.length) kom(kuy.pop(), function (e) { if (!dis[e] && !m[e] && !b[e]) { dis[e] = 1; kuy.push(e); } });
    // dış yüzden 20 cm içeride kalan bölüm (duvar kalınlığı bina içi sayılmaz)
    var r = Math.round(0.2 / res), yak = new Uint8Array(nx * ny), x, y, k; for (y = 0; y < ny; y++) for (x = 0; x < nx; x++) for (k = -r; k <= r; k++) if (x + k >= 0 && x + k < nx && dis[y * nx + x + k]) { yak[y * nx + x] = 1; break; }
    var uz = new Uint8Array(nx * ny); for (y = 0; y < ny; y++) for (x = 0; x < nx; x++) for (k = -r; k <= r; k++) if (y + k >= 0 && y + k < ny && yak[(y + k) * nx + x]) { uz[y * nx + x] = 1; break; }
    var gor = new Uint8Array(nx * ny), oda = function (c) { var i = Math.floor((ox + (c % nx + 0.5) * res - Z.ox) / res), j = Math.floor((oy + (((c / nx) | 0) + 0.5) * res - Z.oy) / res); return i >= 0 && j >= 0 && i < Z.nx && j < Z.ny && !!acik[Z.et[j * Z.nx + i]]; };
    // duvarların içi birbirine bağlıdır: yalnız 45 cm'lik karenin sığdığı yerler alınır, sonra her boşluk ayrı ölçülür
    var kp = new Uint8Array(m.length), T = new Int32Array((nx + 1) * (ny + 1)), w = Math.round(0.45 / res), ic = new Uint8Array(m.length), c; for (c = 0; c < m.length; c++) kp[c] = !m[c] && !uz[c] && !oda(c) ? 1 : 0;
    for (y = 0; y < ny; y++) for (x = 0; x < nx; x++) T[(y + 1) * (nx + 1) + x + 1] = kp[y * nx + x] + T[y * (nx + 1) + x + 1] + T[(y + 1) * (nx + 1) + x] - T[y * (nx + 1) + x];
    for (y = 0; y + w <= ny; y++) for (x = 0; x + w <= nx; x++) if (T[(y + w) * (nx + 1) + x + w] - T[y * (nx + 1) + x + w] - T[(y + w) * (nx + 1) + x] + T[y * (nx + 1) + x] === w * w) for (var v = 0; v < w; v++) for (k = 0; k < w; k++) ic[(y + v) * nx + x + k] = 1;
    for (c = 0; c < m.length; c++) if (ic[c] && !gor[c]) { var L = [c]; gor[c] = 1; for (k = 0; k < L.length; k++) kom(L[k], function (e) { if (ic[e] && !gor[e]) { gor[e] = 1; L.push(e); } }); if (L.length * res * res < 4) L.forEach(function (e) { m[e] = 1; }); }
  }
  function konturlar(M) {
    var nx = M.nx, ny = M.ny, dolu = function (x, y) { return x >= 0 && y >= 0 && x < nx && y < ny && M.m[y * nx + x]; }, K = {}, ekle = function (a, b, c, d) { var k = a + ',' + b; (K[k] = K[k] || []).push([c, d]); };
    for (var y = 0; y < ny; y++) for (var x = 0; x < nx; x++) if (dolu(x, y)) { if (!dolu(x, y - 1)) ekle(x, y, x + 1, y); if (!dolu(x + 1, y)) ekle(x + 1, y, x + 1, y + 1); if (!dolu(x, y + 1)) ekle(x + 1, y + 1, x, y + 1); if (!dolu(x - 1, y)) ekle(x, y + 1, x, y); }
    var out = []; Object.keys(K).forEach(function (k0) { while (K[k0] && K[k0].length) { var P = [], p = k0.split(',').map(Number), yon = null; for (var g = 0; g < 200000; g++) { var L = K[p[0] + ',' + p[1]]; if (!L || !L.length) break; var i = 0; if (L.length > 1 && yon) { var en = -9; L.forEach(function (q, j) { var s = yon[0] * (q[1] - p[1]) - yon[1] * (q[0] - p[0]); if (s > en) { en = s; i = j; } }); } var q = L.splice(i, 1)[0]; P.push(p); yon = [q[0] - p[0], q[1] - p[1]]; p = q; } if (P.length > 3) out.push(P.map(function (a) { return [M.ox + a[0] * M.res, M.oy + a[1] * M.res]; })); } });
    return out;
  }
  function alan(P) { var s = 0; P.forEach(function (a, i) { var b = P[(i + 1) % P.length]; s += a[0] * b[1] - a[1] * b[0]; }); return s / 2; }
  function cevre(P) { return P.reduce(function (s, a, i) { var b = P[(i + 1) % P.length]; return s + Math.hypot(a[0] - b[0], a[1] - b[1]); }, 0); }
  function sade(P, tol) {   // kapalı çokgen Douglas–Peucker: en uzak iki noktadan bölünür
    var i0 = 0, i1 = 0, d = -1; P.forEach(function (p, i) { if (p[0] + p[1] < P[i0][0] + P[i0][1]) i0 = i; }); P.forEach(function (p, i) { var u = Math.hypot(p[0] - P[i0][0], p[1] - P[i0][1]); if (u > d) { d = u; i1 = i; } });
    var dilim = function (a, b) { var o = []; for (var i = a; ; i = (i + 1) % P.length) { o.push(P[i]); if (i === b) return o; } };
    var dp = function (Q) { var a = Q[0], b = Q[Q.length - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9, m = 0, k = 0; for (var i = 1; i < Q.length - 1; i++) { var u = Math.abs((b[0] - a[0]) * (Q[i][1] - a[1]) - (b[1] - a[1]) * (Q[i][0] - a[0])) / L; if (u > m) { m = u; k = i; } } return m > tol ? dp(Q.slice(0, k + 1)).slice(0, -1).concat(dp(Q.slice(k))) : [a, b]; };
    return dp(dilim(i0, i1)).slice(0, -1).concat(dp(dilim(i1, i0)).slice(0, -1));
  }
  // kenarlar dış duvarın eksenine oturur (iki duvar yüzünün ortası), köşeler komşu kenarların kesişimidir
  function eksen(P, Mi) {
    var D = Kt().duvarlar(Mi), kn = P.map(function (a, i) { var b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a: a, b: b, L: L, u: [(b[0] - a[0]) / L, (b[1] - a[1]) / L] }; }).filter(function (e) { return e.L >= 0.35; });
    // neredeyse yatay / dikey kenar tam yatay / dikey sayılır
    kn.forEach(function (e) { if (Math.abs(e.u[1]) < 0.12) e.u = [e.u[0] > 0 ? 1 : -1, 0]; else if (Math.abs(e.u[0]) < 0.12) e.u = [0, e.u[1] > 0 ? 1 : -1]; e.n = [e.u[1], -e.u[0]]; e.m = [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2]; });
    kn.forEach(function (e) {
      var Y = []; D.forEach(function (s) { var ux = (s[2] - s[0]) / s[4], uy = (s[3] - s[1]) / s[4]; if (Math.abs(ux * e.n[0] + uy * e.n[1]) > 0.05) return; var v = (s[0] - e.m[0]) * e.n[0] + (s[1] - e.m[1]) * e.n[1]; if (v < -0.16 || v > 0.48) return; var p = (s[0] - e.m[0]) * e.u[0] + (s[1] - e.m[1]) * e.u[1], q = (s[2] - e.m[0]) * e.u[0] + (s[3] - e.m[1]) * e.u[1], or = Math.min(Math.max(p, q), e.L / 2) - Math.max(Math.min(p, q), -e.L / 2); if (or > 0.05) Y.push([v, or]); });
      var T = []; Y.sort(function (p, q) { return p[0] - q[0]; }).forEach(function (y) { var t = T[T.length - 1]; if (t && y[0] - t.v < 0.03) t.L += y[1]; else T.push({ v: y[0], L: y[1] }); }); T = T.filter(function (t) { return t.L > e.L * 0.25; });
      e.of = T.length > 1 ? (T[0].v + T[T.length - 1].v) / 2 : T.length ? T[0].v + (T[0].v < 0.12 ? 0.1 : -0.1) : 0.1;
    });
    // aynı doğrultudaki ardışık kenarlar birleşir
    for (var i = 0; i < kn.length && kn.length > 3;) { var e = kn[i], f = kn[(i + 1) % kn.length], par = Math.abs(e.u[0] * f.u[1] - e.u[1] * f.u[0]) < 0.08 && e.u[0] * f.u[0] + e.u[1] * f.u[1] > 0; if (!par) { i++; continue; } var uz = e.L >= f.L ? e : f; uz.L = e.L + f.L; kn.splice(kn.indexOf(uz === e ? f : e), 1); if (i >= kn.length) break; }
    if (kn.length < 3) return null;
    var out = kn.map(function (e, i) { var f = kn[(i + 1) % kn.length], p = [e.m[0] + e.n[0] * e.of, e.m[1] + e.n[1] * e.of], q = [f.m[0] + f.n[0] * f.of, f.m[1] + f.n[1] * f.of], d = e.u[0] * f.u[1] - e.u[1] * f.u[0]; if (Math.abs(d) < 1e-6) return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; var t = ((q[0] - p[0]) * f.u[1] - (q[1] - p[1]) * f.u[0]) / d; return [p[0] + e.u[0] * t, p[1] + e.u[1] * t]; });
    return out;
  }
  function halkalar(Mi) {   // en büyüğün beşte birinden küçük yapı (kömürlük, bahçe duvarı) alınmaz
    var M = Mi && Mi.seg && Mi.seg.length ? maske(Mi) : null; if (!M) return []; var L = konturlar(M).filter(function (P) { return alan(P) > 4; }), en = L.reduce(function (m, P) { return Math.max(m, alan(P)); }, 0);
    return L.filter(function (P) { return alan(P) > en / 5; }).map(function (P) { var q = eksen(sade(P, Math.max(0.16, M.res * 1.6)), Mi), a0 = alan(P); return q && alan(q) > a0 * 0.8 && alan(q) < a0 * 1.6 ? q : sade(P, 0.16); });
  }
  // n çubuk: önce bina kutusunun dört köşesine en yakın dış köşeler, sonra şerit boyunca en büyük boşluğun ortasındaki köşe (köşe yoksa ortası)
  function cubuklar(P, n) {
    var K = { x1: 1e9, y1: 1e9, x2: -1e9, y2: -1e9 }; P.forEach(function (p) { K.x1 = Math.min(K.x1, p[0]); K.x2 = Math.max(K.x2, p[0]); K.y1 = Math.min(K.y1, p[1]); K.y2 = Math.max(K.y2, p[1]); });
    var s = [0], T = cevre(P); P.forEach(function (a, i) { var b = P[(i + 1) % P.length]; s.push(s[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); });
    var nok = function (t) { t = ((t % T) + T) % T; for (var i = 0; i < P.length; i++) if (t <= s[i + 1] + 1e-9) { var a = P[i], b = P[(i + 1) % P.length], f = (t - s[i]) / ((s[i + 1] - s[i]) || 1); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; } return P[0]; };
    var sec = []; [[K.x1, K.y2], [K.x2, K.y1], [K.x2, K.y2], [K.x1, K.y1]].forEach(function (k) { if (sec.length >= n) return; var e = null; P.forEach(function (p, i) { if (sec.indexOf(s[i]) >= 0) return; var d = Math.hypot(p[0] - k[0], p[1] - k[1]); if (!e || d < e.d) e = { d: d, t: s[i] }; }); if (e) sec.push(e.t); });
    while (sec.length < n) { sec.sort(function (a, b) { return a - b; }); var g = null; sec.forEach(function (a, i) { var b = i + 1 < sec.length ? sec[i + 1] : sec[0] + T; if (!g || b - a > g.b - g.a + 1e-9) g = { a: a, b: b }; }); var or = (g.a + g.b) / 2, ad = null; P.forEach(function (p, i) { [s[i], s[i] + T].forEach(function (t) { if (t > g.a + 1 && t < g.b - 1 && Math.abs(t - or) < (g.b - g.a) * 0.2 && (ad == null || Math.abs(t - or) < Math.abs(ad - or))) ad = t; }); }); sec.push((ad == null ? or : ad) % T); }
    return { p: sec.map(nok), kutu: K };
  }
  function enYakin(P, q) { var e = null; P.forEach(function (a, i) { var b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1e-9, t = Math.max(0.08, Math.min(0.92, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / l)), x = a[0] + dx * t, y = a[1] + dy * t, d = Math.hypot(x - q[0], y - q[1]); if (!e || d < e.d) e = { d: d, x: x, y: y, n: [dy / Math.sqrt(l), -dx / Math.sqrt(l)] }; }); return e; }

  // plandan ölçüler: { halka, L (şerit boyu, ara bağlantılar dahil), ara, a, b, cubuk, pdb }
  function hesapla(pl, Mi, tp) {
    var H = halkalar(Mi); if (!H.length) return null; var n = tp && tp.n != null ? tp.n : 4, L = 0, ara = [], cb = [], kutu = { x1: 1e9, y1: 1e9, x2: -1e9, y2: -1e9 }, Tc = H.reduce(function (s, P) { return s + cevre(P); }, 0), kal = n;
    H.forEach(function (P, i) { var c = cevre(P), k = i === H.length - 1 ? kal : Math.round(n * c / Tc), q = cubuklar(P, k); kal -= k; L += c; cb = cb.concat(q.p); var K = q.kutu; kutu.x1 = Math.min(kutu.x1, K.x1); kutu.y1 = Math.min(kutu.y1, K.y1); kutu.x2 = Math.max(kutu.x2, K.x2); kutu.y2 = Math.max(kutu.y2, K.y2);
      // DIN 18014: göz boyutu en çok 20 m; büyük binada ara şeritler
      [0, 1].forEach(function (e) { var a = e ? K.y1 : K.x1, b = e ? K.y2 : K.x2, m = Math.ceil((b - a) / 20 - 1e-6); for (var j = 1; j < m; j++) { var v = a + (b - a) * j / m, Y = []; P.forEach(function (p, i2) { var q2 = P[(i2 + 1) % P.length]; if ((p[e] - v) * (q2[e] - v) < 0) Y.push(p[1 - e] + (q2[1 - e] - p[1 - e]) * (v - p[e]) / (q2[e] - p[e])); }); Y.sort(function (p, q3) { return p - q3; }); for (var y = 0; y + 1 < Y.length; y += 2) { ara.push(e ? [Y[y], v, Y[y + 1], v] : [v, Y[y], v, Y[y + 1]]); L += Y[y + 1] - Y[y]; } } }); });
    var g = pl && pl.pano ? [pl.pano.x, pl.pano.y] : [(kutu.x1 + kutu.x2) / 2, kutu.y2], pd = null; H.forEach(function (P) { var e = enYakin(P, g); if (!pd || e.d < pd.d) pd = e; });
    return { halka: H, L: L, ara: ara, cubuk: cb, kutu: kutu, a: kutu.x2 - kutu.x1, b: kutu.y2 - kutu.y1, pdb: pd };
  }

  // pafta bloğu (mm). o: { olcek, serit, filiz, ad, R: R.toprak }
  function blok(pl, Mi, o) {
    o = o || {}; var tp = o.R || {}, G = hesapla(pl, Mi, tp); if (!G) return null; var ol = +o.olcek || (Math.max(G.a, G.b) > 45 ? 200 : 100), s = 1000 / ol, E = [], C = ['#0b7a3b', 3], K = G.kutu, sira = 0;
    var M = function (e) { E.push(e); return e; }, X = function (x) { return x * s; }, L = function (x1, y1, x2, y2, lw) { var e = { t: 'L', k: 'TP_TOPRAK', x1: x1, y1: y1, x2: x2, y2: y2, c: C[0], ci: C[1] }; if (lw) e.lw = lw; return M(e); };
    var T = function (x, y, h, m, a) { a = a || {}; return M({ t: 'T', k: 'SEMA_YAZI', x: x, y: y, h: h, s: m, rot: a.rot || 0, b: !!a.b, al: a.c ? 'c' : undefined, cx: a.c ? x : undefined }); };
    // mimari: yalnız binanın çevresi
    for (var i = 0; i < Mi.seg.length; i += 5) { var a = [Mi.seg[i], Mi.seg[i + 1], Mi.seg[i + 2], Mi.seg[i + 3]], q = Kt().kutuKirp({ x1: K.x1 - 0.6, y1: K.y1 - 0.6, x2: K.x2 + 0.6, y2: K.y2 + 0.6 }, a); if (q) M({ t: 'L', k: 'TP_MIMARI', x1: X(q[0]), y1: X(q[1]), x2: X(q[2]), y2: X(q[3]), c: '#9aa0a6', ci: 8 }); }
    var LW = 0.7; G.halka.forEach(function (P) { P.forEach(function (a, i) { var b = P[(i + 1) % P.length]; L(X(a[0]), X(a[1]), X(b[0]), X(b[1]), LW); }); }); G.ara.forEach(function (a) { L(X(a[0]), X(a[1]), X(a[2]), X(a[3]), LW); });
    // topraklama çubuğu: halkadan dışarı kısa inişle toprak işareti (blok)
    var etk = function (ad, n0, x, y, rot) { Kt().blokEtiket(E, n0, ad, x, y, rot, 1); }, cb = 'Ø' + sy(tp.dc || 20, 0) + ' mm  h: ' + sy(tp.lc || 1.5, (tp.lc || 1.5) % 1 ? 1 : 0) + ' m', oy = (K.y1 + K.y2) / 2, cz = [];
    // gece 2026-12-31: yazılar birbirine, kılavuza, şeride ve çubuğa binmez. dolu: yerleşen kutular; çizgi de ince kutudur
    var dolu = [], gen = function (m, h) { var f = nd ? require('./sema.js') : root.TuelsanSema; return Math.max(f && f.yaziGen ? f.yaziGen(m, h) : 0, m.length * h * 0.52); };
    G.halka.forEach(function (P) { P.forEach(function (a, i) { var b = P[(i + 1) % P.length]; dolu.push({ c: [X(a[0]), X(a[1]), X(b[0]), X(b[1])] }); }); });
    var kutu = function (x1, y1, x2, y2) { return { x1: Math.min(x1, x2), y1: Math.min(y1, y2), x2: Math.max(x1, x2), y2: Math.max(y1, y2) }; }, carp = function (r, D) { return D.filter(function (q) { return q.c ? !!Kt().kutuKirp({ x1: r.x1 - 0.3, y1: r.y1 - 0.3, x2: r.x2 + 0.3, y2: r.y2 + 0.3 }, q.c) : r.x1 < q.x2 + 0.4 && r.x2 > q.x1 - 0.4 && r.y1 < q.y2 + 0.4 && r.y2 > q.y1 - 0.4; }).length; };
    var enAz = function (L, D) { var e = null; L.some(function (q) { q.n = q.k.reduce(function (s, r) { return s + carp(r, D); }, 0); if (!e || q.n < e.n) e = q; return !q.n; }); return e; };
    G.cubuk.forEach(function (p) { var x = X(p[0]), y = X(p[1]), g = p[1] >= oy ? 1 : -1, n0 = E.length; E.push({ t: 'F', k: 'TP_TOPRAK', p: daire(x, y, 0.75, g < 0 ? Math.PI : 0), c: C[0], ci: C[1] }); L(x, y, x, y + g * 5.2); [2.4, 1.6, 0.9, 0.35].forEach(function (w, j) { L(x - w, y + g * (5.2 + j * 0.85), x + w, y + g * (5.2 + j * 0.85), j ? 0 : 0); });
      etk('TOPRAKLAMA_CUBUGU', n0, x, y, g > 0 ? 0 : 180); dolu.push(kutu(x - 0.1, y + g, x + 0.1, y + g * 5), kutu(x - 2.4, y + g * 5.2, x + 2.4, y + g * 7.8)); cz.push({ x: x, y: y, g: g }); });
    // PDB ve bağlantı filizi: panoya en yakın dış duvarın içinde; yazısı dışarıda kılavuz ucunda
    var pd = G.pdb, px = X(pd.x), py = X(pd.y), n = pd.n; if (Math.abs(n[0]) > 0.5) n = [n[0] > 0 ? 1 : -1, 0]; else n = [0, n[1] > 0 ? 1 : -1];
    (function () { var n0 = E.length, t = [n[1], -n[0]], ix = px - n[0] * 5, iy = py - n[1] * 5, B = function (u, v) { return [ix + t[0] * u - n[0] * v, iy + t[1] * u - n[1] * v]; }; L(px, py, ix, iy, 0.5); E.push({ t: 'F', k: 'TP_TOPRAK', p: [B(-3.2, 0), B(3.2, 0), B(3.2, 1.3), B(-3.2, 1.3)], c: C[0], ci: C[1] }); E.push({ t: 'F', k: 'TP_TOPRAK', p: daire(px, py, 0.75), c: C[0], ci: C[1] }); etk('PDB', n0, px, py, Math.round(Math.atan2(n[1], n[0]) * 180 / Math.PI) - 90);
      var sg0 = px > X((K.x1 + K.x2) / 2) && !n[0] || n[0] < 0 ? -1 : 1, y1 = 'Potansiyel dengeleme barası (PDB)', y2 = 'Bağlantı filizi ' + (o.filiz || '2(30x3,5 mm)') + ', sayaç panosuna', w = Math.max(gen(y1, 1.5), gen(y2, 1.5)) + 1, L0 = [];
      (n[1] ? [13.5, 17, 21] : [7.5, 11, 16, 22]).forEach(function (u) { (n[0] ? [sg0] : [sg0, -sg0]).forEach(function (sg) { var kx = px + n[0] * u, ky = py + n[1] * u; L0.push({ kx: kx, ky: ky, sg: sg, k: [kutu(kx, ky - 2.6, kx + sg * w, ky + 2.4)] }); }); });
      var q = enAz(L0, dolu); L(px, py, q.kx, q.ky); L(q.kx, q.ky, q.kx + q.sg * w, q.ky); var x0 = q.sg > 0 ? q.kx + 0.5 : q.kx - w + 0.3; T(x0, q.ky + 0.8, 1.5, y1); T(x0, q.ky - 2.4, 1.5, y2); dolu.push(q.k[0], kutu(px + n[0] - 0.05, py + n[1] - 0.05, q.kx + 0.05, q.ky + 0.05)); })();
    // şerit yazısı: her yönün en uzun kenarı
    var yon = {}, sr = o.serit || '30x3,5 mm Galvaniz Şerit', sw = gen(sr, 1.7), cw = Math.max(gen('Galvaniz Topraklama Çubuğu', 1.7), gen(cb, 1.7)); G.halka.forEach(function (P) { P.forEach(function (a, i) { var b = P[(i + 1) % P.length], u = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / u, -(b[0] - a[0]) / u], k = Math.abs(n[0]) > Math.abs(n[1]) ? (n[0] > 0 ? 'D' : 'B') : n[1] > 0 ? 'K' : 'G'; if (u > 2.5 && (!yon[k] || u > yon[k].u)) yon[k] = { u: u, x: X((a[0] + b[0]) / 2), y: X((a[1] + b[1]) / 2), n: n }; }); });
    // çubuk yazısı sağa (disa: soldaki çubukta sola) yazılır, doluysa öbür yana; şerit yazısı kenarın ortasından başlayıp boş yere kayar
    var dizilis = function (disa) { var D = dolu.slice(), Y = [], kotu = 0, al = function (L0, f) { var q = enAz(L0, D); kotu += q.n; D.push.apply(D, q.k); f(q); }, ox = X((K.x1 + K.x2) / 2);
      cz.forEach(function (c) { var by = c.y + (c.g > 0 ? 4.3 : -10.4), kon = function (x0, y0) { return { x: x0, y: y0, k: [kutu(x0, y0, x0 + cw, y0 + 4.8)] }; }, L0 = [kon(c.x + 3.6, by), kon(c.x - 2.9 - cw, by)]; if (disa && c.x < ox) L0.reverse();
        [9, 14.5, 20, 25.5].forEach(function (u) { [-cw / 2, -0.8, 0.8 - cw].forEach(function (d) { L0.push(kon(c.x + d, c.g > 0 ? c.y + u : c.y - u - 4.8)); }); });   // çok çubukta yer kalmazsa çubuğun ucunda, kat kat
        al(L0, function (q) { Y.push([q.x, q.y + (c.g > 0 ? 2.9 : 3), 1.7, 'Galvaniz Topraklama Çubuğu'], [q.x, q.y + (c.g > 0 ? 0.3 : 0.4), 1.7, cb]); }); });
      Object.keys(yon).forEach(function (k) { var e = yon[k], dik = k === 'D' || k === 'B', pay = Math.max(0, X(e.u) / 2 - sw / 2), L0 = []; for (var v = 0; v <= pay + 0.01; v += 1.5) (v ? [-v, v] : [0]).forEach(function (ox) { if (dik) { var x0 = e.x + (k === 'D' ? 4.8 : -3.2), y0 = e.y + ox - sw / 2; L0.push({ x: x0, y: y0, k: [kutu(x0 - 1.7, y0, x0 + 0.3, y0 + sw)] }); } else { var y3 = e.y + (k === 'K' ? 2.8 : -4.6); L0.push({ x: e.x + ox, y: y3, k: [kutu(e.x + ox - sw / 2, y3 - 0.3, e.x + ox + sw / 2, y3 + 1.8)] }); } });
        al(L0, function (q) { Y.push([q.x, q.y, 1.7, sr, dik ? { rot: 90 } : { c: 1 }]); }); }); return { Y: Y, kotu: kotu }; };
    var dz = dizilis(false); if (dz.kotu) { var dz2 = dizilis(true); if (dz2.kotu < dz.kotu) dz = dz2; } dz.Y.forEach(function (q) { T(q[0], q[1], q[2], q[3], q[4]); });
    var S = sinir(E), bs = S.y2 + 5; M({ t: 'T', k: 'SEMA_BASLIK', x: S.x1, y: bs + 4, h: 3.2, s: 'TOPRAKLAMA PLANI', rot: 0, b: true }); T(S.x1, bs, 1.8, 'Ölçek 1/' + ol + (o.ad ? ' · ' + o.ad : ''));
    var not = ['Temel şeridi: 30x3,5 mm galvaniz, dış temel boyunca kapalı halka, boyu ' + sy(G.L, 1) + ' m (' + sy(G.a, 1) + ' x ' + sy(G.b, 1) + ' m)' + (G.ara.length ? ', gözler en çok 20 x 20 m' : '')]; if (o.serit) not[0] = not[0].replace('30x3,5 mm galvaniz', o.serit);
    if (G.cubuk.length) not.push('Topraklama çubuğu: ' + G.cubuk.length + ' adet, ' + cb.replace('  ', ', '));
    if (tp.girildi) not.push('Eşdeğer direnç Re = ' + sy(tp.Re, 2) + ' Ω' + (tp.sinirElle ? (tp.uygun ? ' ≤ ' : ' > ') + sy(tp.sinir, 1) + ' Ω' : ' · RA x IΔn = ' + sy(tp.Ut, 2) + ' V ' + (tp.uygun ? '≤' : '>') + ' 50 V') + (tp.uygun ? ' → UYGUNDUR' : ' → UYGUN DEĞİL'));
    not.push('Şerit temel betonu içinde, her 2 m\'de bir donatıya klemensle bağlanır; filiz beton dışına en az 1,5 m çıkarılır.');
    not.forEach(function (m, i) { T(S.x1, S.y1 - 5 - i * 2.8, 1.6, m); });
    E.olcu = G; return E;
  }
  function daire(x, y, r, a0) { a0 = a0 || 0; var p = []; for (var k = 0; k < 12; k++) p.push([x + r * Math.cos(a0 + k * Math.PI / 6), y + r * Math.sin(a0 + k * Math.PI / 6)]); return p; }
  function sinir(E) { var S = { x1: 1e9, y1: 1e9, x2: -1e9, y2: -1e9 }, e1 = function (x, y) { S.x1 = Math.min(S.x1, x); S.x2 = Math.max(S.x2, x); S.y1 = Math.min(S.y1, y); S.y2 = Math.max(S.y2, y); }; E.forEach(function (e) { if (e.t === 'L') { e1(e.x1, e.y1); e1(e.x2, e.y2); } else if (e.t === 'F') e.p.forEach(function (p) { e1(p[0], p[1]); }); else if (e.t === 'T') { e1(e.x, e.y); if (e.rot) e1(e.x, e.y + e.s.length * e.h * 0.6); else e1(e.x, e.y + e.h); } }); return S; }
  // temel planı hangi kattan çizilir: seçilen plan; yoksa adında temel / bodrum / zemin geçen ilk mimarili plan; o da yoksa ilk mimarili plan
  function planSec(planlar, mimari, sec) { var L = (planlar || []).filter(function (p) { return mimari(p); }), s = L.filter(function (p) { return p.id === sec; })[0]; if (s) return s; return [/temel/, /bodrum/, /zemin/].reduce(function (r, x) { return r || L.filter(function (p) { return x.test(kucuk(p.ad)); })[0]; }, null) || L[0] || null; }
  var api = { halkalar: halkalar, hesapla: hesapla, blok: blok, planSec: planSec, cevre: cevre };
  if (nd) module.exports = api; else root.TuelsanToprak = api;
})(typeof window !== 'undefined' ? window : this);
