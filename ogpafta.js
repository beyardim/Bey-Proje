/* OG pafta takımı (v207): og.js sonucundan TEDAŞ antetli A3 paftalar. DOM'suz, Node'da test edilir (test_v207.js).
   Öğeler sema.js biçimindedir (t: L/R/C/F/T), birim kâğıt üzerinde mm, sol alt köşe (0,0).
   Pafta düzeni onaylı köşk projesinden, direk tipi görünüş T-15 trafo direği çiziminden alınmıştır; çizimler burada yeniden kurulur. */
(function (root) {
  'use strict';
  var OG = typeof require === 'function' && typeof module !== 'undefined' ? require('./og.js') : root.TuelsanOG;
  var KR = typeof require === 'function' && typeof module !== 'undefined' ? require('./kurallar.js') : root.TuelsanKural;
  var OC = typeof require === 'function' && typeof module !== 'undefined' ? require('./ogcizim.js') : root.TuelsanOGCizim;
  var num = OG.num, fy = OG.fy, W = 420, H = 297, HT = 'SEMA_HAT', SY = 'SEMA_SEMBOL', KO = 'SEMA_KORUMA', TP = 'SEMA_TOPRAK', Y = 'SEMA_YAZI', CR = 'SEMA_CERCEVE', ET = 'SEMA_ETIKET', AN = 'SEMA_ANTET';
  var ICX = 22, ICY = 12, ICW = 272, ICH = 273, AX = 300, AW = 110;   // çizim alanı ve antet sütunu
  function f(n, d) { return Number(n).toLocaleString('tr-TR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function gen(s, h) { return String(s).length * h * 0.69; }
  function sar(s, h, w) { var o = [], c = ''; String(s).split(/\s+/).forEach(function (k) { var y = c ? c + ' ' + k : k; if (c && gen(y, h) > w) { o.push(c); c = k; } else c = y; }); if (c) o.push(c);
    // son satırda tek başına kalan bir iki harf ("5 t" biriminin t'si gibi) yalnız bırakılmaz: önceki satırın son kelimesi yanına iner, satır sayısı değişmez
    var n = o.length, b = n > 1 && o[n - 1].length <= 2 ? o[n - 2].lastIndexOf(' ') : -1; if (b > 0 && gen(o[n - 2].slice(b + 1) + ' ' + o[n - 1], h) <= w) { o[n - 1] = o[n - 2].slice(b + 1) + ' ' + o[n - 1]; o[n - 2] = o[n - 2].slice(0, b); } return o; }

  // çizim yardımcısı: x' = ox + x·s (gerçek mm → kâğıt mm); yazı yükseklikleri her zaman kâğıt mm
  function Cz(E, ox, oy, s) {
    s = s || 1; var X = function (x) { return ox + x * s; }, V = function (y) { return oy + y * s; }, z = {};
    z.X = X; z.Y = V; z.s = s; z.E = E;
    z.L = function (k, a, b, c, d, o) { E.push(Object.assign({ t: 'L', k: k, x1: X(a), y1: V(b), x2: X(c), y2: V(d) }, o || {})); return z; };
    z.P = function (k, p, o) { for (var i = 1; i < p.length; i++) z.L(k, p[i - 1][0], p[i - 1][1], p[i][0], p[i][1], o); return z; };
    z.PK = function (k, p, o) { return z.P(k, p.concat([p[0]]), o); };
    z.R = function (k, x, y, w, h) { E.push({ t: 'R', k: k, x: X(x), y: V(y), w: w * s, h: h * s }); return z; };
    z.C = function (k, x, y, r, dolu) { E.push({ t: 'C', k: k, x: X(x), y: V(y), r: r * s, f: !!dolu }); return z; };
    z.F = function (k, p) { E.push({ t: 'F', k: k, p: p.map(function (q) { return [X(q[0]), V(q[1])]; }) }); return z; };
    z.T = function (x, y, h, t, o) { o = o || {}; t = String(t); var q = { t: 'T', k: o.k || Y, x: X(x), y: V(y), h: h, s: t }; if (o.b) q.b = 1; if (o.al === 'c') { q.al = 'c'; q.cx = X(x); q.x = q.cx - gen(t, h) / 2; } else if (o.al === 'r') q.x -= gen(t, h); if (o.rot) q.rot = o.rot; E.push(q); return z; };
    z.M = function (x, y, h, t, w, o) { var L = sar(t, h, w); L.forEach(function (q, i) { E.push(Object.assign({ t: 'T', k: Y, x: X(x), y: V(y) - i * h * 1.65, h: h, s: q }, o || {})); }); return L.length * h * 1.65; };
    // ölçü çizgisi: yatay (y sabit) ya da dikey (x sabit); etiket gerçek mm'den cm/m
    z.O = function (x1, y1, x2, y2, et) { var dik = Math.abs(x2 - x1) < 1e-6, t = 1.1 / s; z.L(CR, x1, y1, x2, y2); [[x1, y1], [x2, y2]].forEach(function (q) { z.L(CR, q[0] - t, q[1] - t, q[0] + t, q[1] + t); }); if (dik) z.T(x1 - 1 / s, (y1 + y2) / 2 - gen(et, 1.8) / 2 / s, 1.8, et, { rot: 90 }); else z.T((x1 + x2) / 2, y1 + 0.9 / s, 1.8, et, { al: 'c' }); return z; };
    // kılavuz çizgili etiket
    z.K = function (x, y, tx, ty, t, sag) { var w = Math.max.apply(null, [].concat(t).map(function (q) { return gen(q, 1.9); })); z.P(ET, [[x, y], [tx, ty], [tx + (sag === false ? -w : w) / s, ty]]); z.C(ET, x, y, 0.35 / s, true); [].concat(t).forEach(function (q, i) { z.T(sag === false ? tx - w / s : tx, ty + (0.8 - i * 3.4) / s, 1.9, q); }); return z; };
    return z;
  }
  // onaylı projedeki AutoCAD şekli (ogcizim.js): z'nin biriminde (x,y)'ye konur
  var OCK = { h: 'SEMA_HAT', s: 'SEMA_SEMBOL', t: 'SEMA_TOPRAK', k: 'SEMA_KORUMA' };
  function sek(z, ad, x, y) { OC[ad].forEach(function (e) { var k = OCK[e[1]], i, p; if (e[0] === 'C') { z.C(k, x + e[2], y + e[3], e[4]); return; } p = []; for (i = 2; i < e.length; i += 2) p.push([x + e[i], y + e[i + 1]]); z.P(k, p); }); return z; }
  function sargi(z, x, y, u, t) { if (t === 'D') z.PK(SY, [[x - u * 0.87, y - u * 0.6], [x + u * 0.87, y - u * 0.6], [x, y + u]]); else if (t === 'Z') z.P(SY, [[x - u * 0.7, y + u * 0.7], [x + u * 0.7, y + u * 0.7], [x - u * 0.7, y - u * 0.7], [x + u * 0.7, y - u * 0.7]]); else z.L(SY, x, y, x, y + u).L(SY, x, y, x - u * 0.8, y - u * 0.75).L(SY, x, y, x + u * 0.8, y - u * 0.75); }
  function topr(z, x, y) { z.L(TP, x - 2.6, y, x + 2.6, y).L(TP, x - 1.7, y - 0.9, x + 1.7, y - 0.9).L(TP, x - 0.8, y - 1.8, x + 0.8, y - 1.8); }
  function toprYan(z, x, y) { z.L(TP, x, y - 2.4, x, y + 2.4).L(TP, x + 0.9, y - 1.6, x + 0.9, y + 1.6).L(TP, x + 1.8, y - 0.8, x + 1.8, y + 0.8); }
  function kod(z, x, y, t) { if (!t) return; z.C(ET, x, y, 3.1).T(x, y - 0.75, 1.8, t, { al: 'c', b: 1 }); }
  function tablo(z, x, y, kol, bas, sat, o) {   // (x,y) sol üst; kol genişlikleri mm
    o = o || {}; var hy = o.h || 1.7, tw = kol.reduce(function (a, b) { return a + b; }, 0), y0 = y, xs = [x], i;
    kol.forEach(function (q) { xs.push(xs[xs.length - 1] + q); });
    if (o.ad) { z.R(CR, x, y - 5.2, tw, 5.2).T(x + tw / 2, y - 3.6, 2.1, o.ad, { al: 'c', b: 1 }); y -= 5.2; }
    var yb = y, sira = function (r, kal) { var H2 = r.map(function (q, j) { return sar(q == null ? '' : q, hy, kol[j] - 1.6); }), n = Math.max.apply(null, H2.map(function (q) { return q.length || 1; })), h = n * hy * 1.55 + 1.5; H2.forEach(function (L, j) { L.forEach(function (q, m) { z.T(xs[j] + 0.8, y - hy - 0.7 - m * hy * 1.55, hy, q, kal ? { b: 1 } : {}); }); }); y -= h; z.L(CR, x, y, x + tw, y); };
    z.L(CR, x, y, x + tw, y); if (bas) sira(bas, true); sat.forEach(function (r) { sira(r); });
    for (i = 0; i < xs.length; i++) z.L(CR, xs[i], yb, xs[i], y);
    return y;   // alt kenar
  }

  // ------------------------------------------------------------ antet (Form-14 bölümleri, onaylı projedeki sıra)
  var ATR = { idare: 'SEDAŞ', bolge: '', isAdi: '', il: '', ilce: '', mahalle: '', ada: '', parsel: '', projeNo: '', firma: '', firmaAdres: '', muellif: '', unvan: 'Elektrik Mühendisi', odaNo: '', smmNo: '', tarih: '', harita: '', haritaOda: '' };
  function antet(E, P, ad, olcek, no, top) {
    var z = Cz(E, 0, 0, 1), a = AX, w = AW, y0 = 10, ust = y0 + 142;
    z.R(AN, 10, 5, W - 15, H - 10); z.R(AN, 20, 10, W - 30, H - 20); z.L(AN, a, 10, a, H - 10);
    z.L(AN, a, ust, a + w, ust, { lw: 0.35 });
    z.T(a + w / 2, ust - 5, 2.2, P.bas1 || 'T.C. ENERJİ VE TABİİ KAYNAKLAR BAKANLIĞI', { al: 'c', b: 1 }).T(a + w / 2, ust - 9.4, 2.2, P.bas2 || 'TÜRKİYE ELEKTRİK DAĞITIM A.Ş. GENEL MÜDÜRLÜĞÜ', { al: 'c', b: 1 });
    if (P.bolge) z.T(a + w / 2, ust - 13.8, 2.2, P.bolge, { al: 'c', b: 1 });
    z.L(AN, a, ust - 17, a + w, ust - 17).T(a + 2, ust - 20.6, 1.8, 'ONAY');
    var y = ust - 62; z.L(AN, a, y, a + w, y).L(AN, a + w / 2, y, a + w / 2, y - 31).L(AN, a, y - 5.5, a + w, y - 5.5);
    z.T(a + w / 4, y - 3.9, 2, P.idare || 'DAĞITIM ŞİRKETİ', { al: 'c', b: 1 }).T(a + w * 0.75, y - 3.9, 2, 'PROJE FİRMASI', { al: 'c', b: 1 });
    var fy0 = y - 10; if (P.firma) fy0 -= z.M(a + w / 2 + 2, fy0, 2.1, P.firma, w / 2 - 4, { b: 1 }) + 0.8; if (P.firmaAdres) z.M(a + w / 2 + 2, fy0, 1.6, P.firmaAdres, w / 2 - 4);
    y -= 31; z.L(AN, a, y, a + w, y).L(AN, a + w - 32, y, a + w - 32, y - 24).L(AN, a + w - 17, y, a + w - 17, y - 24).L(AN, a + w - 32, y - 8, a + w, y - 8).L(AN, a + w - 32, y - 16, a + w, y - 16);
    z.T(a + 2, y - 4, 1.7, 'İŞİN ADI'); z.M(a + 2, y - 8, 2.2, P.isAdi || '', w - 38, { b: 1 }); z.T(a + 2, y - 18.3, 1.7, 'PAFTANIN ADI').T(a + 2, y - 22.4, 2.5, ad, { b: 1 });
    [['ADA', P.ada], ['PARSEL', P.parsel], ['PAFTA NO', no + '/' + top]].forEach(function (q, i) { z.T(a + w - 31, y - 3 - 8 * i, 1.5, q[0]).T(a + w - 31, y - 6.8 - 8 * i, 2, q[1] || '', { b: 1 }); });
    [['ÖLÇEK', olcek], ['PROJE NO', P.projeNo], ['TARİH', P.tarih]].forEach(function (q, i) { z.T(a + w - 16, y - 3 - 8 * i, 1.5, q[0]).T(a + w - 16, y - 6.8 - 8 * i, 1.8, q[1] || '', { b: 1 }); });
    y -= 24; z.L(AN, a, y, a + w, y).T(a + w / 2, y - 3.6, 1.9, 'PROJE SORUMLUSU / SORUMLULARI', { al: 'c', b: 1 });
    y -= 5; tablo(z, a, y, [17, 31, 27, 17, 18], ['', 'ADI SOYADI', 'ÜNVANI', 'ODA NO', 'SMM NO'], [['Elk. Müh.', P.muellif, P.unvan, P.odaNo, P.smmNo]].concat(P.harYok ? [] : [['Har. Müh.', P.harita, P.harita ? 'Harita Mühendisi' : '', P.haritaOda, '']]), { h: 1.6 });
  }
  function notlar(E, bas, L, y) { var z = Cz(E, 0, 0, 1); y = y || H - 15; z.T(AX + 3, y, 2.3, bas, { b: 1 }); y -= 5; L.forEach(function (q, i) { y -= z.M(AX + 3, y, 1.75, (i + 1) + '. ' + q, AW - 6) + 1; }); return y; }

  // ------------------------------------------------------------ şema sembolleri (kâğıt mm)
  function yukAy(z, x, y) { z.L(SY, x - 2, y, x + 2, y).C(SY, x, y - 0.9, 0.9).L(SY, x - 4, y - 1.4, x, y - 9); }          // yük ayırıcısı, 9 mm
  function ayir(z, x, y) { z.L(SY, x - 2, y, x + 2, y).L(SY, x - 4, y - 0.6, x, y - 9); }
  function kesici(z, x, y) { z.L(SY, x - 1.4, y - 1.4, x + 1.4, y + 1.4).L(SY, x - 1.4, y + 1.4, x + 1.4, y - 1.4).L(SY, x - 4, y - 0.8, x, y - 9); }
  function sig(z, x, y) { z.R(KO, x - 1.7, y - 9, 3.4, 9).L(KO, x, y, x, y - 9);[2.4, 4.5, 6.6].forEach(function (d) { z.L(KO, x - 3.4, y - d, x + 3.4, y - d); }); }   // 3 fazlı sigorta, 9 mm
  function basl(z, x, y) { z.F(SY, [[x - 1.6, y], [x + 1.6, y], [x, y - 3]]); }
  function at(z, x, y) { z.C(SY, x, y, 2.2).L(HT, x, y + 2.2, x, y - 2.2); }
  function toprAy(z, x, y, L) { L = L || 11; z.L(HT, x, y, x + L - 6, y).L(TP, x + L - 6, y - 1.5, x + L - 6, y + 1.5).L(TP, x + L - 5.4, y + 2, x + L - 1, y).L(TP, x + L - 1, y, x + L, y); toprYan(z, x + L, y); }
  function gerG(z, x, y) { z.L(HT, x, y, x - 4, y).L(SY, x - 4, y - 1.6, x - 4, y + 1.6).L(SY, x - 5, y - 1.6, x - 5, y + 1.6).L(HT, x - 5, y, x - 7, y).C(SY, x - 9, y, 2).L(SY, x - 10.4, y - 1.4, x - 7.6, y + 1.4).L(SY, x - 10.4, y + 1.4, x - 7.6, y - 1.4); }
  function paraf(z, x, y) { z.R(KO, x - 1.8, y - 8, 3.6, 8).L(KO, x, y, x, y - 4.4).F(KO, [[x - 1, y - 3.6], [x + 1, y - 3.6], [x, y - 5.8]]).L(TP, x, y - 8, x, y - 10.5); topr(z, x, y - 10.5); }
  function trafo(z, x, y, bag) {   // üst uç y, alt uç y-22
    var r = 6.6; z.C(SY, x, y - r, r).C(SY, x, y - 22 + r, r); var a = y - r + 0.4, b = y - 22 + r - 0.6;
    if (bag === 'Yzn11') { z.L(SY, x, a, x, a - 2.4).L(SY, x, a, x - 2, a + 1.5).L(SY, x, a, x + 2, a + 1.5); z.P(SY, [[x - 1.6, b + 1.8], [x + 1.6, b + 1.8], [x - 1.6, b - 1.8], [x + 1.6, b - 1.8]]); }
    else { z.PK(SY, [[x - 2.2, a - 1.6], [x + 2.2, a - 1.6], [x, a + 2.2]]); z.L(SY, x, b, x, b - 2.4).L(SY, x, b, x - 2, b + 1.5).L(SY, x, b, x + 2, b + 1.5); }
  }
  function dsya(z, x, y) { z.L(KO, x - 1.4, y, x + 1.4, y).L(KO, x, y - 9, x - 3.6, y - 1.4); var a = [x - 3.6, y - 1.4], b = [x, y - 9], ux = (b[0] - a[0]) / 8.4, uy = (b[1] - a[1]) / 8.4, nx = -uy, ny = ux, p = function (t, n) { return [a[0] + ux * t + nx * n, a[1] + uy * t + ny * n]; }; z.PK(KO, [p(1.6, 1.1), p(6.4, 1.1), p(6.4, -1.1), p(1.6, -1.1)]);[2.8, 4, 5.2].forEach(function (t) { z.L(KO, p(t, 1.9)[0], p(t, 1.9)[1], p(t, -1.9)[0], p(t, -1.9)[1]); }); }

  // antedin üstünde işaret listesi (md. 7/7). liste: [çizen(z), genişlik merkezine göre, ad]
  function lejant(E, L, st) {
    st = st || 2; var sw = 108 / st, sh = st > 2 ? 5.2 : 6.4, n = Math.ceil(L.length / st), y0 = 155 + n * sh, z = Cz(E, 0, 0, 1); z.L(AN, AX, y0 + 5, AX + AW, y0 + 5).T(AX + 3, y0 + 1, 2, 'İŞARETLER', { b: 1 });
    L.forEach(function (q, i) { var x = AX + 9 + (i % st) * sw, y = y0 - 4 - Math.floor(i / st) * sh, t = [], c = Cz(t, 0, 0, 1), k = q[2] || 0.42; q[0](c); t.forEach(function (e) { ['x', 'x1', 'x2', 'cx'].forEach(function (a) { if (e[a] != null) e[a] = x + e[a] * k; }); ['y', 'y1', 'y2'].forEach(function (a) { if (e[a] != null) e[a] = y + e[a] * k; }); ['w', 'h', 'r'].forEach(function (a) { if (e[a] != null) e[a] *= k; }); if (e.p) e.p = e.p.map(function (v) { return [x + v[0] * k, y + v[1] * k]; }); E.push(e); }); z.T(x + 7.5, y - 0.8, 1.7, q[1]); });
  }
  var LJ = {
    yuk: [function (z) { z.L(HT, 0, 7, 0, 4.5).L(HT, 0, -4.5, 0, -7); yukAy(z, 0, 4.5); }, 'yük ayırıcısı'], ayir: [function (z) { z.L(HT, 0, 7, 0, 4.5).L(HT, 0, -4.5, 0, -7); ayir(z, 0, 4.5); }, 'ayırıcı'], kes: [function (z) { z.L(HT, 0, 7, 0, 4.5).L(HT, 0, -4.5, 0, -7); kesici(z, 0, 4.5); }, 'kesici / şalter'],
    sig: [function (z) { z.L(HT, 0, 7, 0, 4.5).L(HT, 0, -4.5, 0, -7); sig(z, 0, 4.5); }, 'OG sigortası'], tay: [function (z) { toprAy(z, -7, 0, 12); }, 'toprak ayırıcısı'], bas: [function (z) { z.L(HT, 0, 6, 0, 1.5).L(HT, 0, -1.5, 0, -6); basl(z, 0, 1.5); }, 'kablo başlığı', 0.5], at: [function (z) { z.L(HT, 0, 6, 0, -6); at(z, 0, 0); }, 'akım trafosu', 0.5], gt: [function (z) { z.C(SY, 0, 1.5, 2.2).C(SY, 0, -1.5, 2.2); }, 'gerilim trafosu', 0.5],
    ger: [function (z) { gerG(z, 6, 0); }, 'gerilim göstergesi', 0.5], par: [function (z) { paraf(z, 0, 6); }, 'parafudr', 0.36], tr: [function (z) { z.C(SY, 0, 3, 4.6).C(SY, 0, -3, 4.6); }, 'trafo', 0.34], top: [function (z) { z.L(TP, 0, 3, 0, 0); topr(z, 0, 0); }, 'topraklama', 0.6], kod: [function (z) { z.C(ET, 0, 0, 3.1); }, 'Form-13 kodu', 0.6],
    ds: [function (z) { dsya(z, 1.6, 4.5); }, 'sigortalı yük ayırıcısı (DSYA)'], sy: [function (z) { z.L(HT, -8, 0, 8, 0); sigY(z, 0, 0, ''); }, 'sigorta', 0.5], kon: [function (z) { z.L(HT, -5, 0, -1, 0).L(SY, -1, -3, -1, 3).L(SY, 1, -3, 1, 3); }, 'kondansatör', 0.6],
    kaz: [function (z) { z.C(TP, 0, 0, 1.8).C(TP, 0, 0, 0.8, true); }, 'topraklama kazığı', 1], ser: [function (z) { z.L(TP, -5, 0, 5, 0, { lw: 0.4 }); }, 'galvanizli şerit 30x3,5 mm', 1], bn: [function (z) { z.C(TP, 0, 0, 0.7, true); }, 'topraklama bağlantı noktası', 1], pdb: [function (z) { z.R(KO, -5, -1, 10, 2); }, 'potansiyel dengeleme barası', 1],
    kab: [function (z) { z.L('AG_KABLO', -5, 0, 5, 0); }, 'kablo', 1], lev: [function (z) { z.F(KO, [[-1.7, -1.4], [1.7, -1.4], [0, 1.6]]); }, 'ölüm tehlikesi levhası', 1], ibn: [function (z) { z.L(KO, -5, 0, 5, 0, { lw: 0.5, d: 1 }); }, 'ikaz bandı', 1], tug: [function (z) { z.R(KO, -5, -0.9, 10, 1.8); }, 'tuğla ya da plaka', 1], bor: [function (z) { z.C(SY, 0, 0, 2).C('AG_KABLO', 0, -0.6, 1); }, 'boru içinde kablo', 1], ogd: [function (z) { z.C('AG_KABLO', -1, -0.8, 1).C('AG_KABLO', 1, -0.8, 1).C('AG_KABLO', 0, 0.9, 1); }, 'OG kablosu, üçgen demet', 1],
    yhv: [function (z) { z.L(HT, -5, 0, 5, 0, { lw: 0.5 }); }, 'YG hattı (havai)', 1], yk: [function (z) { z.L(HT, -5, 0, 5, 0, { lw: 0.5, d: 1 }); }, 'YG kablosu', 1], agk: [function (z) { z.L('AG_KABLO', -5, 0, 5, 0, { lw: 0.4 }); }, 'AG kablosu', 1], ydt: [function (z) { z.C(SY, 0, 0, 2.4).F(SY, [[-1.4, -1], [1.4, -1], [0, 1.6]]); }, 'yeni direk tipi trafo', 1], ybk: [function (z) { z.R(SY, -4, -1.6, 8, 3.2).F(SY, [[-1.2, -0.9], [1.2, -0.9], [0, 1.2]]); }, 'yeni beton köşk', 1], bgn: [function (z) { z.C(SY, 0, 0, 1.6).C(SY, 0, 0, 0.5, true); }, 'bağlantı noktası', 1], prs: [function (z) { z.L('AG_PARSEL', -5, 0, 5, 0, { lw: 0.35 }); }, 'parsel sınırı', 1], pan: [function (z) { z.R(SY, -2.4, -1.2, 4.8, 2.4).L(SY, -2.4, -1.2, 2.4, 1.2); }, 'AG pano', 1], ist: [function (z) { z.C(TP, 0, 0, 1.2); }, 'işletme topraklaması', 1]
  };
  function ok(z, x, y, yon) { z.F(HT, yon === 'a' ? [[x - 1.1, y + 1.4], [x + 1.1, y + 1.4], [x, y - 1.4]] : yon === 'r' ? [[x - 1.4, y - 1.1], [x - 1.4, y + 1.1], [x + 1.4, y]] : [[x + 1.4, y - 1.1], [x + 1.4, y + 1.1], [x - 1.4, y]]); }
  function UT(R) { return R.Um === 36 ? '33' : fy(R.g.Un); }

  // ------------------------------------------------------------ AG çıkışları
  var IZ = null;
  // IEC 60364-5-52 Çizelge B.52.18: doğrudan toprakta, kablolar arası açıklık bir kablo çapı (kanal paftasındaki dizilişle aynı)
  var DK = [1, 1, 0.8, 0.7, 0.6, 0.55, 0.55];
  function kabloSec(In, kat) {   // en çok 3 paralel kablo; Iz = en küçük(havada, toprakta × kat)
    IZ = IZ || KR.tablo('kablo.vatan.yvv').filter(function (q) { return q[0] >= 6 && q[0] <= 240; });
    for (var a = 1; a <= 3; a++) for (var i = 0; i < IZ.length; i++) { var iz = a * (kat ? Math.min(IZ[i][3], IZ[i][4] * kat) : IZ[i][3]); if ((a === 1 || IZ[i][0] >= 95) && 1.45 * iz >= 1.6 * In - 1e-9) return { S: IZ[i][0], N: IZ[i][5], iz: iz, adet: a }; }
    return null;
  }
  var BUS = [25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400];
  function cikislar(R, L) {
    var g = R.g, poz = []; (R.cikis || [[250, g.cikis]]).forEach(function (q) { for (var i = 0; i < q[1]; i++) poz.push(q[0]); });
    var gir = (L || []).filter(function (q) { return q && (q.ad || num(q.kW) > 0); }), kul = poz.map(function () { return null; }), tas = [];
    gir.map(function (q, i) { return { q: q, i: i, kW: num(q.kW) }; }).sort(function (a, b) { return b.kW - a.kW; }).forEach(function (o) {
      var In = o.kW / (Math.sqrt(3) * 0.4 * g.cos), b = BUS.filter(function (x) { return x >= In; })[0], k = -1; poz.forEach(function (p, j) { if (!kul[j] && b && p >= b && (k < 0 || p < poz[k])) k = j; });
      var c = { ad: o.q.ad || 'Çıkış', kW: o.kW, L: num(o.q.L), I: In, bus: b || null, sira: o.i };
      if (k >= 0) kul[k] = c; else tas.push(c);
    });
    // aynı kanalda (en çok 6 kablo) giden kablo sayısı değişmeyene kadar kesit seçilir
    var D = kul.filter(function (c) { return c && c.bus && c.kW > 0; }), hv = g.cikDos === 'hava', n = D.length, kat = 1, tur, m;
    for (tur = 0; tur < 8; tur++) { kat = hv ? 0 : DK[Math.min(6, Math.max(1, n))]; m = 0; D.forEach(function (c) { c.kb = kabloSec(c.bus, kat); m += c.kb ? c.kb.adet : 0; }); if (m <= n) break; n = m; }
    D.forEach(function (c) { var kb = c.kb; if (!kb) return; var ks = kb.S > 16 ? '3x' + kb.S + '+' + kb.N : '4x' + kb.S; c.S = kb.S; c.adet = kb.adet; c.kablo = (kb.adet > 1 ? kb.adet + 'x(' + ks + ')' : ks) + ' mm² NYY'; c.iz = kb.iz; if (c.L) c.du = Math.sqrt(3) * c.I * c.L * (g.cos / (56 * kb.S) + 0.00008 * Math.sqrt(1 - g.cos * g.cos)) / kb.adet / 400 * 100; if (c.L) c.dp = 3 * c.I * c.I * c.L / (56 * kb.S * kb.adet) / 1000; });
    return { poz: poz, c: kul, tasan: tas, kat: kat, n: n, kanal: hv ? 0 : Math.ceil(n / 6) };
  }

  // ------------------------------------------------------------ 1. vaziyet planı
  function vaz0(R) { return { bag: [6, 50], tr: [36, 50], pano: R.g.tip === 'direk' ? [44, 44] : null, yapi: [68, 26], isl: null }; }
  function uz(p) { var t = 0; for (var i = 1; i < p.length; i++) t += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return t; }
  function icinde(p, K) { var c = false; for (var i = 0, j = K.length - 1; i < K.length; j = i++) if ((K[i][1] > p[1]) !== (K[j][1] > p[1]) && p[0] < (K[j][0] - K[i][0]) * (p[1] - K[i][1]) / (K[j][1] - K[i][1]) + K[i][0]) c = !c; return c; }
  function vaziyet(R, P, V, tam) {
    V = V || {}; var E = [], temsil = !(V.parsel && V.parsel.length > 2), par = temsil ? [[0, 0], [88, 4], [84, 60], [4, 56]] : V.parsel, d = vaz0(R), n = {}, cx = 0, cy = 0, x1 = 1e18, x2 = -1e18, y1 = 1e18, y2 = -1e18;
    par.forEach(function (q) { x1 = Math.min(x1, q[0]); x2 = Math.max(x2, q[0]); y1 = Math.min(y1, q[1]); y2 = Math.max(y2, q[1]); });
    ['bag', 'tr', 'pano', 'yapi', 'isl'].forEach(function (k) { n[k] = V[k] || (d[k] ? [x1 + d[k][0] / 88 * (x2 - x1), y1 + d[k][1] / 60 * (y2 - y1)] : null); });
    if (R.g.tip !== 'direk' || R.panoDirek) n.pano = null;
    var ogY = [n.bag].concat(V.kog || [], [n.tr]), agY = [n.pano || n.tr].concat(V.kag || [], [n.yapi]);
    ogY.concat(agY, n.isl ? [n.isl] : []).forEach(function (q) { x1 = Math.min(x1, q[0]); x2 = Math.max(x2, q[0]); y1 = Math.min(y1, q[1]); y2 = Math.max(y2, q[1]); });
    var ol = [100, 200, 250, 500, 1000, 2000, 5000].filter(function (o) { return (x2 - x1) * 1000 / o <= ICW - 34 && (y2 - y1) * 1000 / o <= ICH - 90; })[0] || 10000;
    var s = 1000 / ol, z = Cz(E, ICX + ICW / 2 - (x1 + x2) / 2 * s, ICY + 74 + (ICH - 74) / 2 - (y1 + y2) / 2 * s, s), q = Cz(E, 0, 0, 1), px = function (v) { return v / s; };
    z.PK('AG_PARSEL', par, { lw: 0.35 }); par.forEach(function (c, i) { z.C('AG_PARSEL', c[0], c[1], px(0.8)); if (!temsil && par.length <= 24) z.T(c[0] + px(1.2), c[1] + px(1.2), 1.7, 'P' + (i + 1)); });
    par.forEach(function (c, i) { cx += c[0] / par.length; cy += c[1] / par.length; });
    // hatlar
    var kab = R.g.ogKablo, kutu = [], nokta = function (p, o) { var t = uz(p) * o, i = 1, L = 0; for (; i < p.length; i++) { L = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (t <= L || i === p.length - 1) break; t -= L; } var k = L ? t / L : 0; return { x: z.X(p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k), y: z.Y(p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k) }; };
    [ogY, agY, par.concat([par[0]])].concat(n.isl ? [[n.tr, n.isl]] : []).forEach(function (p) { for (var i = 1; i < p.length; i++) { var a = [z.X(p[i - 1][0]), z.Y(p[i - 1][1])], b = [z.X(p[i][0]), z.Y(p[i][1])], m = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5)); for (var j = 0; j <= m; j++) { var x = a[0] + (b[0] - a[0]) * j / m, y = a[1] + (b[1] - a[1]) * j / m; kutu.push([x - 0.3, y - 0.3, x + 0.3, y + 0.3]); } } });
    [[n.tr, 3.4], [n.bag, 2], [n.isl, 1.6]].forEach(function (v) { if (v[0]) kutu.push([z.X(v[0][0]) - v[1], z.Y(v[0][1]) - v[1], z.X(v[0][0]) + v[1], z.Y(v[0][1]) + v[1]]); }); if (n.pano) kutu.push([z.X(n.pano[0]) - 2.6, z.Y(n.pano[1]) - 1.4, z.X(n.pano[0]) + 16, z.Y(n.pano[1]) + 1.4]); kutu.push([z.X(n.yapi[0]) - 7.4, z.Y(n.yapi[1]) - 13, z.X(n.yapi[0]) + 7.4, z.Y(n.yapi[1]) + 5.4]);
    if (merkezBoy(R) > 7500 && R.g.tip === 'kosk') kutu.push([z.X(n.tr[0]) - merkezBoy(R) / 2000 * s, z.Y(n.tr[1]) - 2, z.X(n.tr[0]) + merkezBoy(R) / 2000 * s, z.Y(n.tr[1]) + 2]);
    if (n.isl) { var iw = gen('işletme topraklaması', 1.7); kutu.push([z.X(n.isl[0]) + 1.5, z.Y(n.isl[1]) - 1, z.X(n.isl[0]) + 2 + iw, z.Y(n.isl[1]) + 1.8]); }
    if (!temsil && par.length <= 24) par.forEach(function (c) { kutu.push([z.X(c[0]) - 1, z.Y(c[1]) - 1, z.X(c[0]) + 5, z.Y(c[1]) + 3]); });
    // adaylar: [x, y (üst satır tabanı), hiza]; boş yer bulunana kadar denenir
    var koy = function (L, aday) {
      var w = Math.max.apply(null, L.map(function (s, i) { return gen(s, L.h || 1.9) * (i ? 1 : 1.04); })), sec = null, enaz = 1e9; aday.forEach(function (a) { var x = a[2] === 'c' ? a[0] - w / 2 : a[2] === 'r' ? a[0] - w : a[0], b = [x, a[1] - (L.length - 1) * 3.2 - 0.5, x + w, a[1] + 2.1], c = 0; if (b[0] < ICX || b[2] > ICX + ICW - 2 || b[1] < ICY + 66 || b[3] > H - 28) c += 50; kutu.forEach(function (k) { if (Math.min(k[2], b[2]) > Math.max(k[0], b[0]) && Math.min(k[3], b[3]) > Math.max(k[1], b[1])) c++; }); if (c < enaz) { enaz = c; sec = [x, a[1], b, a]; } });
      L.forEach(function (s, i) { q.T(sec[3][2] === 'c' ? sec[3][0] : sec[0], sec[1] - i * 3.2, L.h || 1.9, s, { al: sec[3][2] === 'c' ? 'c' : 'l', b: L.kalin && !i ? 1 : 0 }); }); kutu.push(sec[2]);
    };
    z.P(HT, ogY, { lw: 0.5, d: kab ? 1 : 0 }); z.P(R.dm ? HT : 'AG_KABLO', agY, R.dm ? { lw: 0.5, d: 1 } : { lw: 0.4 });
    var Lo = uz(ogY), La = uz(agY), b = n.bag, t = n.tr, cc = tumCikis(R, tam || []).sort(function (a, b) { return b.kW - a.kW; }), top = cc.reduce(function (a, c) { return a + c.kW; }, 0);
    var nk = function (c, L, u, kalin) { var x = z.X(c[0]), y = z.Y(c[1]), h = (L.length - 1) * 3.2; L.kalin = kalin; koy(L, [[x, y + u + h, 'c'], [x, y - u - 2, 'c'], [x + u + 0.6, y + h / 2 - 0.8, 'l'], [x - u - 0.6, y + h / 2 - 0.8, 'r'], [x + u, y + u + h, 'l'], [x - u, y + u + h, 'r'], [x + u, y - u - 2, 'l'], [x - u, y - u - 2, 'r'], [x - 3, y - u - 2, 'c'], [x + 3, y - u - 2, 'c'], [x - 6, y - u - 2, 'c'], [x + 5, y + u + h, 'l'], [x, y - u - 5, 'c'], [x - 4, y - u - 5, 'c']]); };
    z.C(SY, b[0], b[1], px(1.6)).C(SY, b[0], b[1], px(0.5), true); nk(b, [P.bagAd || 'Mevcut YG bağlantısı'], 2.6, 1);
    if (R.g.tip === 'direk') z.C(SY, t[0], t[1], px(3)).F(SY, [[t[0] - px(1.7), t[1] - px(1.2)], [t[0] + px(1.7), t[1] - px(1.2)], [t[0], t[1] + px(2)]]);
    else z.R(SY, t[0] - merkezBoy(R) / 2000, t[1] - R.g.koskW / 2000, merkezBoy(R) / 1000, R.g.koskW / 1000).F(SY, [[t[0] - px(1.4), t[1] - px(1)], [t[0] + px(1.4), t[1] - px(1)], [t[0], t[1] + px(1.6)]]);
    nk(t, R.dm ? ['DAĞITIM MERKEZİ', 'yeni beton köşk'] : [R.trs.length ? trYazi(R) : 'TR-1, ' + f(R.S) + ' kVA', R.g.tip === 'direk' ? 'yeni direk tipi trafo' : 'yeni beton köşk'], 4, 1);
    var hat = function (p, L) { var A = []; [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8].forEach(function (o) { var c = nokta(p, o); A.push([c.x, c.y + 1.4 + (L.length - 1) * 3.2, 'c'], [c.x, c.y - 3.4, 'c'], [c.x + 2, c.y + 1, 'l'], [c.x - 2, c.y + 1, 'r'], [c.x + 2, c.y + 3 + (L.length - 1) * 3.2, 'l'], [c.x + 2, c.y - 4, 'l'], [c.x - 2, c.y + 3 + (L.length - 1) * 3.2, 'r'], [c.x - 2, c.y - 4, 'r']); }); koy(L, A); };
    hat(ogY, kab && R.ogKesit ? ['3x(1x' + R.ogKesit + '/' + R.siper + ') mm² XLPE ' + R.g.ogMalz + ', ' + f(R.g.ogL) + ' m', 'kanal TİP-1, güzergâh ' + f(Lo) + ' m'] : ['YG havai hat, ' + f(Lo) + ' m']);
    hat(agY, R.dm ? ['YG çıkış fideri, güzergâh ' + f(La) + ' m'].concat(R.g.cikBilgi ? [R.g.cikBilgi] : []) : cc.length ? [cc[0].kablo + (cc[0].L ? ', ' + f(cc[0].L) + ' m' : '') + (cc.length > 1 ? ' + ' + (cc.length - 1) + ' çıkış' : ''), 'kanal TİP-2, güzergâh ' + f(La) + ' m'] : ['AG kablosu, güzergâh ' + f(La) + ' m']);
    if (n.pano) z.R(SY, n.pano[0] - px(2.4), n.pano[1] - px(1.2), px(4.8), px(2.4)).L(SY, n.pano[0] - px(2.4), n.pano[1] - px(1.2), n.pano[0] + px(2.4), n.pano[1] + px(1.2)).T(n.pano[0] + px(3.4), n.pano[1] - px(0.6), 1.8, 'AG pano');
    z.R(CR, n.yapi[0] - px(7), n.yapi[1] - px(5), px(14), px(10)).T(n.yapi[0], n.yapi[1] - px(8), 1.9, P.yapiAd || (R.dm ? 'Beslenen fider / merkez' : 'Beslenen tesis'), { al: 'c' }); if (R.dm) z.T(n.yapi[0], n.yapi[1] - px(11.4), 1.8, 'toplam ' + f(R.ST) + ' kVA', { al: 'c' }); else if (top || R.g.talepKW) z.T(n.yapi[0], n.yapi[1] - px(11.4), 1.8, 'talep ' + f(R.trs.length ? OG.trafolar(R).reduce(function (a, q) { return a + (q.g.talepKW || 0); }, 0) || top : R.g.talepKW || top, 1) + ' kW', { al: 'c' });
    if (n.isl) { z.C(TP, n.isl[0], n.isl[1], px(1.2)).T(n.isl[0] + px(2), n.isl[1] - px(0.6), 1.7, 'işletme topraklaması'); z.L(TP, t[0], t[1], n.isl[0], n.isl[1], { d: 1 }); }
    // kuzey oku
    var kx = ICX + ICW - 12, ky = H - 40; q.L(SY, kx, ky, kx, ky + 18).F(SY, [[kx - 2.4, ky + 11], [kx, ky + 12.4], [kx, ky + 20]]).P(SY, [[kx, ky + 12.4], [kx + 2.4, ky + 11], [kx, ky + 20]]).T(kx, ky + 21, 3, 'K', { al: 'c', b: 1 });
    q.T(ICX + 3, H - 17, 3, 'YG/AG GÜÇ DAĞITIM VAZİYET PLANI', { b: 1 }).T(ICX + 3, H - 21.5, 2, 'Ölçek 1/' + ol + (temsil ? '' : (V.sis ? ', ' + V.sis : '')));
    if (temsil) q.T(ICX + 3, H - 26, 2, 'Parsel dosyası yüklenmedi: sınır ve konumlar temsilîdir.', { b: 1 });
    // alt tablolar
    var kt = [], ek = function (ad, c) { if (c) kt.push([ad, V.x0 != null ? f(c[0] + V.x0, 2) : f(c[0], 2), V.x0 != null ? f(c[1] + V.y0, 2) : f(c[1], 2)]); };
    ek('Bağlantı noktası', n.bag); ek(R.dm ? 'Dağıtım merkezi' : R.trs.length ? 'Trafo merkezi' : 'TR-1', n.tr); ek('AG pano', n.pano); ek('İşletme topraklaması', n.isl); if (!temsil) par.slice(0, 11).forEach(function (c, i) { ek('P' + (i + 1), c); });
    if (kt.length <= 8) tablo(q, ICX + 3, ICY + 60, [32, 26, 28], ['Nokta', 'Y (sağa) m', 'X (yukarı) m'], kt, { ad: temsil ? 'KOORDİNATLAR (yerel, temsilî)' : 'KOORDİNATLAR', h: 1.7 });
    else { tablo(q, ICX + 3, ICY + 60, [32, 26, 28], ['Nokta', 'Y (sağa) m', 'X (yukarı) m'], kt.slice(0, 8), { ad: 'KOORDİNATLAR', h: 1.7 }); tablo(q, ICX + 92, ICY + 60, [20, 26, 28], ['Nokta', 'Y (sağa) m', 'X (yukarı) m'], kt.slice(8, 16), { ad: 'KOORDİNATLAR (devam)', h: 1.7 }); }
    var An = []; [0, -9, 9, -18, 18, -27, 27, -36, 36].forEach(function (dy) { [0, -16, 16, -32, 32].forEach(function (dx) { An.push([z.X(cx) + dx, z.Y(cy) + dy, 'c']); }); }); var aL = [temsil ? 'PARSEL (temsilî)' : (P.ada || '-') + ' / ' + (P.parsel || '-')]; aL.kalin = 1; aL.h = 2.4; koy(aL, An);
    if (cc.length) tablo(q, ICX + 176, ICY + 60, [38, 14, 40], ['AG kablosu: beslenen yer', 'kW', 'Kesit, boy'], cc.slice(0, 9).map(function (c) { return [(R.trs.length ? 'TR-' + c.tr + ' ' : '') + c.ad, f(c.kW, 1), c.kablo + (c.L ? ', ' + f(c.L) + ' m' : '')]; }), { ad: 'TOPLU YÜKLER', h: 1.6 });
    lejant(E, [kab ? LJ.yk : LJ.yhv].concat(R.dm ? [] : [LJ.agk], [ R.g.tip === 'direk' ? LJ.ydt : LJ.ybk, LJ.bgn, LJ.prs]).concat(n.pano ? [LJ.pan] : [], n.isl ? [LJ.ist] : []));
    notlar(E, 'NOTLAR', ['Güzergâh ve merkez yeri uygulamadan önce yerinde kontrol edilir; altyapı kuruluşlarından yer altı bilgisi alınır.', 'Merkezin yeri imar planına ve yol genişlemesine uygun seçilir; araçla ulaşım ve teçhizat değişimi için serbest alan bırakılır.', R.dm ? 'Çıkış fiderlerinin güzergâhı ve gittiği merkezler dağıtım şirketinin şebeke planına göre işlenir.' : 'Koruma ve işletme topraklayıcıları arasında en az 20 m bırakılır.', 'Güzergâh boyları plan üzerinden ölçülmüştür; kablo boylarında iniş, çıkış ve başlık payı vardır. Kanal kesitleri Kablo Kanalı Detayları paftasındadır.']);
    return { ad: 'VAZİYET PLANI', kisa: 'Vaziyet', olcek: '1/' + ol, E: E, ogU: Lo, agU: La, temsil: temsil, isl: n.isl ? Math.hypot(n.isl[0] - n.tr[0], n.isl[1] - n.tr[1]) : null, enL: cc[0] ? cc[0].L || 0 : 0, dis: temsil ? [] : [['Trafo merkezi', n.tr], ['İşletme topraklaması', n.isl], ['AG pano', n.pano]].filter(function (v) { return v[1] && !icinde(v[1], par); }).map(function (v) { return v[0]; }), don: { ox: z.X(0), oy: z.Y(0), s: s } };
  }

  // ------------------------------------------------------------ 2. YG tek hat
  function ygTekHat(R, P) {
    var E = [], z = Cz(E, 0, 0, 1), g = R.g, dir = g.tip === 'direk', kv = fy(R.Um) + ' kV', kA = R.ik1 > 16 ? '25 kA' : '16 kA', pr = {}, x0 = ICX + 4;
    R.primer.forEach(function (q) { pr[q[0].toUpperCase().replace(/[A-Z]$/, function (m) { return m; })] = q[0]; }); var KB = function (re) { var o = R.primer.filter(function (q) { return re.test(q[0]); })[0]; return o ? o[0] : ''; };
    z.T(x0, H - 17, 3, 'YG TEK HAT ŞEMASI', { b: 1 }).T(x0, H - 21.5, 2, fy(g.Un) + ' kV şebeke, ' + (R.dm ? 'dağıtım merkezi, toplam ' + f(R.ST) + ' kVA' : UT(R) + '/0,4 kV ' + OG.trafolar(R).map(function (q) { return f(q.S); }).join(' + ') + ' kVA ') + (R.dm ? '' : dir ? 'direk tipi trafo merkezi' : 'beton köşk'));
    // besleme zinciri
    var y = H - 38, m = R.tm; z.R(CR, x0, y - 12, 180, 20); z.T(x0 + 2, y + 4.4, 1.8, 'MEVCUT ŞEBEKE (onay kapsamı dışı)', { b: 1 });
    z.R(SY, x0 + 8, y - 5, 7, 6).P(SY, [[x0 + 7, y + 1], [x0 + 11.5, y + 3.4], [x0 + 16, y + 1]]).C(SY, x0 + 24, y - 2, 2.6).C(SY, x0 + 27.6, y - 2, 2.6).L(HT, x0 + 15, y - 2, x0 + 21.4, y - 2).L(HT, x0 + 30.2, y - 2, x0 + 160, y - 2); ok(z, x0 + 150, y - 2, 'r');
    z.T(x0 + 4, y - 9.6, 1.8, m ? (g.tmAd || 'İndirici merkez') + ' ' + f(g.tmS) + ' MVA, uk %' + fy(g.tmUk) : 'İndirici merkez (bilgisi SEDAŞ\'tan alınacak)');
    var hx = x0 + 66; if (m) m.hat.forEach(function (q, i) { z.C(SY, hx + 46 * i - 4, y - 2, 0.7, true).T(hx + 46 * i, y - 0.6, 1.8, q[0]).T(hx + 46 * i, y - 5.4, 1.8, fy(q[1]) + ' km'); });
    z.C(SY, x0 + 160, y - 2, 0.9, true).T(x0 + 131, y - 9.6, 1.8, 'Bağlantı: Ik" = ' + f(R.ik1, 1) + ' kA');
    z.L(HT, x0 + 160, y - 2, x0 + 160, y - 20);
    var alt;
    if (dir) {
      // direk tipi: hat → (kablo) → parafudr → sigortalı ayırıcı → trafo → pano
      var x = x0 + 84, yy = y - 20, bas0 = E.length, yb = yy; z.L(HT, x, yy, x, yy - 10); yy -= 10;
      if (R.ogKesit) { basl(z, x, yy); kod(z, x - 7, yy - 1.5, KB(g.bagTip === 'merkez' ? /^2B$/i : /^2A$/i)); ok(z, x, yy - 14, 'a'); z.L(HT, x, yy - 3, x, yy - 21, { d: 1 }).T(x + 4, yy - 10, 2, '3x(1x' + R.ogKesit + '/' + R.siper + ') mm² XLPE ' + g.ogMalz).T(x + 4, yy - 13.6, 2, f(g.ogL) + ' m, yeni tesis'); basl(z, x, yy - 21); kod(z, x - 7, yy - 22.5, KB(/^2A$/i)); yy -= 24; z.L(HT, x, yy, x, yy - 5); yy -= 5; }
      var yk = yy + 2; z.C(HT, x, yy - 3, 0.6, true).L(HT, x, yy, x, yy - 9).L(HT, x, yy - 3, x - 22, yy - 3).L(HT, x - 22, yy - 3, x - 22, yy - 6); paraf(z, x - 22, yy - 6); kod(z, x - 29, yy - 10, KB(/^6/)); z.T(x - 33, yy - 9.4, 1.9, 'OG parafudr', { al: 'r' }).T(x - 33, yy - 12.6, 1.7, '3 x ' + kv + ', 10 kA', { al: 'r' }).T(x - 33, yy - 15.6, 1.7, R.paraf.replace(', 10 kA', ''), { al: 'r' });
      yy -= 9; ayir(z, x, yy); kod(z, x + 8, yy - 3, KB(/^4/)); z.T(x + 13, yy - 2, 2, 'Sigortalı ayırıcı (toprak bıçaklı)', { b: 1 }).T(x + 13, yy - 5.4, 1.9, kv + ', 630 A, ' + kA); yy -= 9; z.L(HT, x, yy, x, yy - 3); toprAy(z, x, yy - 1.5, 13); yy -= 3; sig(z, x, yy); kod(z, x + 8, yy - 5, KB(/^10/)); z.T(x + 13, yy - 4.4, 2, 'OG sigortası', { b: 1 }).T(x + 13, yy - 7.8, 1.9, '3 x ' + fy(R.ogSig) + ' A, ' + kv); yy -= 9; z.L(HT, x, yy, x, yy - 6); yy -= 6;
      alt = trKisim(z, x, yy, R, KB, 38); z.R(CR, x - 60, alt.y - 2, 168, yk - alt.y + 2); z.T(x + 13, yk - 3.4, 2.2, 'DİREK TİPİ TRAFO MERKEZİ, YENİ TESİS', { b: 1 }); alt = alt.y - 2;
      // boş kalan alana göre büyüt (en çok 1,4 kat)
      var lu = ICY + 28 + Math.min(17, R.primer.length) * 4.7, bk = Math.max(1, Math.min(1.4, (yb - lu - 6) / (yb - alt))), sx = function (v) { return x + (v - x) * bk; }, sy = function (v) { return yb + (v - yb) * bk; };
      E.slice(bas0).forEach(function (e) { ['x', 'x1', 'x2', 'cx'].forEach(function (k) { if (e[k] != null) e[k] = sx(e[k]); }); ['y', 'y1', 'y2'].forEach(function (k) { if (e[k] != null) e[k] = sy(e[k]); }); ['w', 'h', 'r'].forEach(function (k) { if (e[k] != null) e[k] *= bk; }); if (e.p) e.p = e.p.map(function (q) { return [sx(q[0]), sy(q[1])]; }); });
      z.L(HT, x0 + 160, yb, x, yb).T(x + 12, yb + 1.2, 1.9, P.bagAd || 'Mevcut YG hattı');
    } else {
      // köşk: hücreler kullanıcının sırasıyla
      var HL = R.huc, nh = HL.length, hx0 = nh > 3 ? x0 + 54 : x0 + 64, hw = nh > 3 ? Math.floor((ICX + ICW - 2 - hx0) / nh * 10) / 10 : nh === 3 ? 56 : 62, hy = y - 33, hh = 78, hb = hy - 15, ya = hy - hh, FW = nh * hw, cx = function (i) { return hx0 + hw * (i + 0.5); }, dar = hw < 50, TL = OG.trafolar(R), tNo = [], Rh = function (i) { return TL[tNo.indexOf(i)] || R; }, KBi = kodu; HL.forEach(function (h, i) { if (h.trafo) tNo.push(i); });
      z.T(hx0 + FW / 2, hy + 2, 2.4, (R.dm ? 'DAĞITIM MERKEZİ, BETON KÖŞK' : (TL.length > 1 ? TL.map(function (q, i) { return 'TR-' + (i + 1); }).join(', ') : 'TR-1') + ' BETON KÖŞK') + (g.koskTip ? ' ' + OG.koskAd(g.koskTip, R.dm).toLocaleUpperCase('tr') : '') + ' (' + f(g.koskL) + 'x' + f(g.koskW) + 'x' + f(g.koskH) + ' mm), YENİ TESİS', { al: 'c', b: 1 }); z.R(CR, hx0, ya, FW, hh).L(CR, hx0, hy - 9, hx0 + FW, hy - 9);
      HL.forEach(function (h, i) { var X = hx0 + i * hw; if (i) z.L(CR, X, hy, X, ya); z.L(CR, X + 9, hy, X + 9, hy - 9).T(X + 4.5, hy - 6, 2.6, h.no, { al: 'c', b: 1 }); var L = sar(h.ad, 1.7, hw - 10.5).slice(0, 2); L.forEach(function (q, k) { z.T(X + 10, hy - (L.length > 1 ? 3.9 : 5.3) - 2.9 * k, 1.7, q); }); });
      // bara: seri hücrelerde bölünür
      var yks = function (i) { var q = HL[i + 1]; return HL[i] && HL[i].seri && !/^(by|ay)$/.test(HL[i].tip) && q && /^(by|ay)$/.test(q.tip); };   // i. hücre altta kalır, i+1. hücre barayı yükseltir
      var bs = Math.max(hx0 + 1.5, cx(0) - 12), sonB; HL.forEach(function (h, i) { if (!h.seri) return; if (yks(i - 1)) { bs = cx(i); return; } var sol = cx(i) - 9; if (sol > bs) z.L(HT, bs, hb, sol, hb, { lw: 0.6 }); bs = yks(i) ? cx(i + 1) : cx(i) + 13; }); sonB = Math.min(hx0 + FW - 1.5, Math.max(cx(nh - 1) + 12, bs)); if (sonB > bs) z.L(HT, bs, hb, sonB, hb, { lw: 0.6 });
      z.T(hx0 + 1.5, hb + 1.4, 1.6, kv + ', 630 A bara');
      var kes3 = function (x, yy, sagda) { ayir(z, x, yy); z.T(x + 3, yy - 4, 1.6, 'ayırıcı'); yy -= 9; z.L(HT, x, yy, x, yy - 3); yy -= 3; kesici(z, x, yy); z.T(x + 3, yy - 1.4, 1.6, 'kesici').T(x + 3, yy - 4, 1.6, '630 A').T(x + 3, yy - 6.6, 1.6, '16 kA'); yy -= 9; z.L(HT, x, yy, x, yy - 2); at(z, x, yy - 4.2); z.T(x + 3, yy - 3.4, 1.6, R.krAT + '/5 5P10').T(x + 3, yy - 6, 1.6, '50/51').T(x + 3, yy - 8.6, 1.6, '50N/51N'); return yy - 6.4; };
      HL.forEach(function (h, i) {
        var x = cx(i), yy = hb; if (h.tip === 'bos') { z.T(x, hy - 40, 2, 'BOŞ', { al: 'c' }); return; }
        var K = function () { return KB(new RegExp('^' + h.kod + '$', 'i')); }, gtr = function (gx, y1) { z.L(HT, gx, y1, gx, y1 - 2); z.R(KO, gx - 1.2, y1 - 6, 2.4, 4).L(KO, gx, y1 - 2, gx, y1 - 6).L(HT, gx, y1 - 6, gx, y1 - 7.4).C(SY, gx, y1 - 9.6, 2.2).C(SY, gx, y1 - 12.6, 2.2).L(TP, gx, y1 - 14.8, gx, y1 - 16.6); topr(z, gx, y1 - 16.6); kod(z, gx - 7, y1 - 11, KB(/^9A/i)); z.T(gx + 3.4, y1 - 8.6, 1.5, fy(g.Un) + '/√3').T(gx + 3.4, y1 - 11.2, 1.5, '0,1/√3 kV').T(gx + 3.4, y1 - 13.8, 1.5, 'sigorta 2 A'); };
        var olc = function (x1, y1) { at(z, x1, y1 - 2.2); z.T(x1 + 3, y1 - 1.4, 1.6, '3x' + R.olAT + '/5 A').T(x1 + 3, y1 - 4.2, 1.6, '0,5S 10 VA'); kod(z, x1 + 6, y1 - 9.6, KB(/^3P/i)); };
        if (h.seri && yks(i - 1)) {   // bara yükseltme: alttan gelir, baraya çıkar
          var ay0 = ya + 12; z.L(HT, hx0 + i * hw, ay0, x, ay0).C(HT, x, hb, 0.5, true); kod(z, x + 8, hb - 5, K()); if (h.tip === 'ay') { z.L(HT, x, ay0, x, hb - 24.4).L(HT, x, hb - 20, x, hb); olc(x, hb - 20); } else z.L(HT, x, ay0, x, hb); return;
        }
        if (h.seri) {
          var alta = yks(i), xl = x - 9, xr = x + 13, yb2 = ya + (h.tip === 'ol' && !alta ? 26 : 12); z.L(HT, xl, yy, xl, yy - 3).C(HT, xl, hb, 0.5, true); if (!alta) z.L(HT, xr, hb, xr, yb2).C(HT, xr, hb, 0.5, true); yy -= 3; kod(z, x + 7, hb - 5, K());
          if (h.kesici) { yy = kes3(xl, yy); toprAy(z, xl, yb2 + 6, 13); }
          else if (h.tip === 'ym' || h.tip === 'kp') { yy -= 5; z.L(HT, xl, yy + 5, xl, yy); (h.tip === 'ym' ? yukAy : ayir)(z, xl, yy); z.T(xl + 3, yy - 4, 1.6, h.tip === 'ym' ? 'yük ayırıcısı' : 'ayırıcı').T(xl + 3, yy - 6.8, 1.6, '630 A, 16 kA'); yy -= 9; toprAy(z, xl, yb2 + 6, 13); }
          else if (h.olc) { yy -= 6; z.L(HT, xl, yy + 6, xl, yy); olc(xl, yy); yy -= 4.4; if (h.tip === 'ol') { z.C(HT, x + 1, alta ? yb2 + 18 : yb2, 0.5, true); if (alta) z.L(HT, xl, yb2 + 18, x + 1, yb2 + 18); gtr(x + 1, alta ? yb2 + 18 : yb2); if (!alta) z.T(x, yb2 + 2, 1.6, 'OG sayacı', { al: 'c' }); } }
          z.L(HT, xl, yy, xl, yb2).L(HT, xl, yb2, alta ? hx0 + (i + 1) * hw : xr, yb2); return;
        }
        if (h.tip === 'gt') { z.C(HT, x, hb, 0.5, true).L(HT, x, yy, x, yy - 5); ayir(z, x, yy - 5); kod(z, x + 8, yy - 6, K()); z.L(HT, x, yy - 14, x, yy - 24); toprAy(z, x, yy - 18, 13); gtr(x, yy - 24); return; }
        z.C(HT, x, hb, 0.5, true).L(HT, x, yy, x, yy - 3); yy -= 3;
        if (h.kesici) { kod(z, x - 9.5, yy - 5, K()); yy = kes3(x, yy); }
        else if (h.tip === 'kb') { kod(z, x + 8, yy - 3, K()); z.T(x - 2, yy - 2.6, 1.6, '630 A', { al: 'r' }); }
        else { (h.tip === 'af' ? ayir : yukAy)(z, x, yy); kod(z, x + 8, yy - 3, K()); [kv, h.tip === 'sg' ? '200 A' : '630 A', '16 kA'].forEach(function (t, k) { z.T(x - 5, yy - 2.6 - 2.9 * k, 1.6, t, { al: 'r' }); }); yy -= 9;
          if (h.tip === 'sg') { z.L(HT, x, yy, x, yy - 6); toprAy(z, x, yy - 3, 13); yy -= 6; var Ri = Rh(i); if (Ri.ogSig) { sig(z, x, yy); kod(z, x + 8, yy - 5.4, KBi(Ri, /^10/)); z.T(x + 4, yy - 12, 1.6, '3x' + fy(Ri.ogSig) + ' A'); yy -= 9; } } }
        var yg = ya + 13; z.L(HT, x, yy, x, ya + 4); gerG(z, x, yg); toprAy(z, x, yg, 13); basl(z, x, ya + 4); kod(z, x + 8, ya + 4.4, h.trafo ? KB(/^2C/i) : KB(/^2B/i)); z.L(HT, x, ya + 1, x, ya);
        if (h.kablo && !h.giris) z.L(HT, x, ya, x, ya - 5).F(HT, [[x - 1, ya - 4], [x + 1, ya - 4], [x, ya - 6.6]]).T(x + 2, ya - 3.4, 1.6, 'çıkış fideri'); if (h.kablo && !h.giris && g.cikBilgi) z.M(x + 2, ya - 6.2, 1.5, g.cikBilgi, hw - 3);
      });
      // besleme: bağlantı noktası → giriş hücresi
      var gi = 0; HL.forEach(function (h, i) { if (h.giris) gi = i; }); var a = cx(gi), dd = { d: g.ogKablo ? 1 : 0 };
      z.L(HT, x0 + 160, y - 20, x0 + 160, y - 23).L(HT, x0 + 160, y - 23, x0 + 20, y - 23).L(HT, x0 + 20, y - 23, x0 + 20, ya - 9, dd).L(HT, x0 + 20, ya - 9, a, ya - 9, dd).L(HT, a, ya, a, ya - 9, dd);
      z.C(HT, x0 + 20, y - 23, 0.7, true).L(HT, x0 + 20, y - 23, x0 + 20, y - 58); z.M(x0 + 1, y - 27, 1.9, P.bagAd || 'Mevcut YG bağlantı noktası', 17); if (g.bagTip !== 'merkez') { z.C(HT, x0 + 20, y - 34, 0.6, true).L(HT, x0 + 20, y - 34, x0 + 31, y - 34).L(HT, x0 + 31, y - 34, x0 + 31, y - 37); paraf(z, x0 + 31, y - 37); kod(z, x0 + 38, y - 41, KB(/^6/)); z.T(x0 + 35, y - 48.6, 1.8, '3 x ' + kv).T(x0 + 35, y - 51.6, 1.8, 'parafudr'); } else z.M(x0 + 23, y - 40, 1.7, 'mevcut merkezin çıkış hücresinden', 26); if (g.ogKablo) { basl(z, x0 + 20, y - 58); kod(z, x0 + 13, y - 59.4, KB(g.bagTip === 'merkez' ? /^2B$/i : /^2A/i)); }
      if (R.ogKesit) z.T(x0 + 22, ya - 7.6, 1.7, '3x(1x' + R.ogKesit + '/' + R.siper + ') mm² XLPE ' + g.ogMalz).T(x0 + 22, ya - 12.2, 1.7, f(g.ogL) + ' m'); ok(z, a - 6, ya - 9, 'r');
      var rx = nh > 3 ? x0 + 6 : hx0 + FW + 7, ry = nh > 3 ? ya - 34 : hy - 44; z.R(SY, rx, ry, 9, 13).L(SY, rx, ry + 13, rx + 9, ry); if (nh > 3) { kod(z, rx + 14, ry + 10, KB(/^11/)); z.T(rx + 11, ry + 3.6, 1.8, 'Akü-redresör').T(rx + 11, ry + 0.6, 1.8, '24 V, 26 Ah'); } else { kod(z, rx + 4.5, hy - 26, KB(/^11/)); z.T(rx - 3, ry - 4, 1.8, 'Akü-redresör').T(rx - 3, ry - 7, 1.8, '24 V, 26 Ah'); }
      // trafo: koruma hücresinden; sağda yer kalmazsa sola alınır
      if (R.dm) alt = ya - 16;
      else if (TL.length > 1) {
        var nT = TL.length, TX = nT === 2 ? [x0 + 96, x0 + 196] : [x0 + 62, x0 + 140, x0 + 217], nP2 = Math.min(14, R.primer.length), yT2 = ICY + (nP2 > 10 ? 4 + (nP2 + 1) * 4.14 : 8 + nP2 * 4.7 + 12) + 8, sag = 0, yG2 = ya - 12 - 3 * (nT - 1) - 5; TL.forEach(function (q, i) { if (tNo[i] != null && TX[i] > cx(tNo[i])) sag++; });
        // yatay parçalar kesişmesin: sola gidenlerde sonraki, sağa gidenlerde önceki daha aşağıda
        TL.forEach(function (q, i) { q.trNo = i + 1; if (tNo[i] == null) { alt = trKisim(z, TX[i], yG2, q, function (re) { return KBi(q, re); }, yG2 - yT2).y; return; } var b = cx(tNo[i]), sg2 = TX[i] > b, sv = sg2 ? nT - 1 - i : i, yj2 = ya - 12 - 3 * sv; z.P(HT, [[b, ya], [b, yj2], [TX[i], yj2], [TX[i], yG2]]); z.T(TX[i] + 3, yG2 + 0.9, 1.6, '3x(1x' + (q.ogSig ? 50 : 95) + '/16) mm² XLPE Cu'); alt = trKisim(z, TX[i], yG2, q, function (re) { return KBi(q, re); }, yG2 - yT2).y; });
      }
      else if (R.trH >= 0) { var bx0 = cx(R.trH), tx0 = Math.max(x0 + 92, Math.min(bx0, ICX + ICW - 66)), yj = ya - (HL.some(function (h) { return h.kablo && !h.giris; }) || gi > R.trH || a > tx0 - 4 ? 12 : 5); if (Math.abs(bx0 - tx0) < 0.5) yj = ya - 8; z.L(HT, bx0, ya, bx0, yj); if (Math.abs(bx0 - tx0) >= 0.5) z.L(HT, bx0, yj, tx0, yj).L(HT, tx0, yj, tx0, yj - 3); z.T(Math.max(tx0, Math.min(bx0, tx0)) + 4, yj - (Math.abs(bx0 - tx0) < 0.5 ? -3 : 2.6), 1.8, '3x(1x' + (R.ogSig ? 50 : 95) + '/16) mm² XLPE Cu'); var nP = Math.min(17, R.primer.length), yT = ICY + (nP > 10 ? 4 + (nP + 1) * 4.14 : 8 + nP * 4.7 + 12) + 8, yG = Math.abs(bx0 - tx0) < 0.5 ? yj : yj - 3; alt = trKisim(z, tx0, yG, R, KB, yG - yT).y; }
      else { z.T(hx0 + 60, ya - 24, 2.4, 'TRAFO KORUMA HÜCRESİ SEÇİLMEDİ', { b: 1 }); alt = ya - 30; }
    }
    // primer teçhizat listesi
    var sat0 = R.primer.map(function (q) { return [q[0], q[1], q[2], String(q[3]), 'YENİ']; }), nS = R.trs.length ? 14 : 17, sat = sat0.slice(0, nS), devam = sat0.slice(nS), sk1 = sat.length > 10, son = tablo(z, x0, sk1 ? ICY + 4 + (sat.length + 1) * 4.14 : ICY + 8 + sat.length * 4.7 + 12, [16, 82, 106, 14, 18], ['KOD', 'MALZEME', 'KARAKTERİSTİK', 'ADET', 'DURUM'], sat, { ad: 'PRİMER TEÇHİZAT LİSTESİ (Form-13 kodları)', h: sk1 ? 1.7 : 1.9 });
    var yn = notlar(E, 'NOTLAR', ['Kısa devre akımları: OG ' + f(R.ik1, 1) + ' kA (' + (g.skqKay === 'tm' ? 'indirici merkezden hesaplandı' : g.skqKay === 'elle' ? 'dağıtım şirketi değeri ' + f(g.skq) + ' MVA' : 'şartname sistem değeri ' + f(g.skq) + ' MVA, SEDAŞ değeriyle doğrulanacak') + ')' + (R.dm ? '.' : ', AG ' + OG.trafolar(R).map(function (q) { return f(q.ik2, 1); }).join(' / ') + ' kA.'), R.dm ? 'Fider röle ayarları dağıtım şirketinin koordinasyon değerleriyle kesinleşir.' : R.ogSig ? 'OG sigortası değeri, seçilen imalatçının trafo koruma cetveliyle doğrulanır; üç faz birlikte değiştirilir.' + (R.role ? ' Kesici rölesi ön ayarı: 51 I> ' + f(R.role.I) + ' A TMS ' + f(R.role.tms, 2) + ', 50 I>> ' + f(R.role.II) + ' A.' : '') : 'Koruma rölesi ön ayarı' + (R.role ? ': 51 I> ' + f(R.role.I) + ' A TMS ' + f(R.role.tms, 2) + ', 50 I>> ' + f(R.role.II) + ' A' : '') + '; üst fiderle seçiciliği dağıtım şirketiyle kesinleşir.', R.dm ? 'Merkezin toplam akımı ' + f(R.I1T, 1) + ' A; bütün giriş ve çıkışlar kesicili hücreyle yapılır.' : 'Trafo ' + R.tTip + ', ' + R.baglanti + ', uk %' + fy(R.uk) + '; P0 ve Pk değerleri ' + R.K.trafo.split(' (')[0] + ' sınırları içindedir.', 'Toprak ayırıcısı ile ana ayırıcı arasında mekanik kilit bulunur. Enerji, görünür açma, kilitleme, gerilim yokluğu kontrolü ve topraklama yapılmadan çalışılmaz.', 'Teçhizatın tamamı yürürlükteki TEDAŞ şartnamelerine uygun, tip testli ve markalı olur.', R.dm ? 'Ringde açık tutulacak nokta dağıtım şirketinin işletme düzenine göre belirlenir.' : 'Trafo AG buşingleri dokunmaya karşı yalıtılır.'].concat(R.S >= 630 ? ['630 kVA ve üstünde trafo koruma rölesi (sıcaklık, basınç, gaz) açma devresine bağlanır.'] : []));
    var hv = R.huc || [], var1 = function (fn) { return hv.some(fn); }; lejant(E, (dir ? [LJ.ayir, LJ.sig] : [].concat(var1(function (h) { return /^(ya|sg|ym)$/.test(h.tip); }) ? [LJ.yuk] : [], var1(function (h) { return h.kesici || /^(af|gt|kp)$/.test(h.tip); }) ? [LJ.ayir] : [], var1(function (h) { return h.kesici; }) ? [LJ.kes] : [], var1(function (h) { return h.tip === 'sg'; }) ? [LJ.sig] : [], [LJ.ger], R.olAT || R.krAT ? [LJ.at] : [], var1(function (h) { return h.gt; }) ? [LJ.gt] : [])).concat([LJ.tay, LJ.bas, LJ.par, LJ.tr, LJ.top, LJ.kod]).filter(function (q) { return !(q === LJ.tr && R.dm) && !(q === LJ.par && !dir && g.bagTip === 'merkez') && !(q === LJ.bas && dir && !R.ogKesit); }), devam.length ? 3 : 2);
    if (devam.length) tablo(z, AX + 3, yn - 6, [11, 40, 42, 11], ['KOD', 'MALZEME', 'KARAKTERİSTİK', 'ADET'], devam.map(function (q) { return q.slice(0, 4); }), { ad: 'PRİMER TEÇHİZAT LİSTESİ (devam)', h: 1.6 });
    return { ad: 'YG TEK HAT ŞEMASI', kisa: 'YG tek hat', olcek: '-', E: E, son: son, alt: alt };
  }
  // trafodan AG panoya inen kısım: onaylı projedeki TR-1 kutusu. (x,y) trafo girişindeki hat ucu, yk: kullanılabilir yükseklik (mm)
  function trKisim(z, x, y, R, KB, yk) {
    var g = R.g, bir = g.topTip === 'birlesik', k = Math.max(0.0265, Math.min(0.045, (yk || 36) / 1330)), c = Cz(z.E, x, y - 1, k), b = R.baglanti, h = Math.max(1.4, 42 * k), sg = 654 * k, T0 = 140;
    z.L(HT, x, y, x, y - 1 - 239.8 * k); sek(c, 'y_govde', 0, 0); sek(c, 'y_ok', 0, 0); if (R.S >= 630) sek(c, 'y_role', 0, 0);
    sargi(c, 0, -330, 42, /^Y/.test(b) ? 'Y' : 'D'); sargi(c, 0, -450, 42, /zn/.test(b) ? 'Z' : 'Y');
    kod(z, x - 302 * k - 4, y - 5, KB(/^8/)); var TN = 'TR-' + (R.trNo || 1), M = [[TN, h * 1.25, 1], [f(R.S) + ' kVA', h * 1.25, 1], [UT(R) + '/0,4-0,231 kV', h], [b + ', uk %' + fy(R.uk), h], [R.tTip, h]], yy = y - 1 - 95 * k; if (sg - T0 * k < 18) M.shift();
    M.forEach(function (q) { z.T(x + T0 * k, yy - q[1] * 0.75, q[1], q[0], q[2] ? { b: 1 } : {}); yy -= q[1] * 1.45; }); if (sg - T0 * k < 18) z.T(x + sg + 1.5, y - 3.4, 2.4, TN, { b: 1 });
    sek(c, 'y_koruma', 0, 0); z.T(x - 302 * k - 2.6, y - 1 - 585 * k, 1.6, (bir ? 'birleşik topr. ' : 'koruma topr. '), { al: 'r' }).T(x - 302 * k - 2.6, y - 1 - 585 * k - 2.7, 1.6, g.tip === 'direk' ? '95 mm² çelik' : '1x' + (R.S > 1000 ? 240 : 120) + ' mm² Cu', { al: 'r' });
    if (!bir) { sek(c, 'y_isletme', 0, 0); z.T(x + 646 * k + 1.5, y - 1 - 540 * k, 1.6, 'işletme topr.').T(x + 646 * k + 1.5, y - 1 - 540 * k - 2.7, 1.6, '1x' + islK(R) + ' NYY 20 m'); }
    var ya = y - 1 - 1041 * k; c.L(HT, 0, -1041, 570, -1041).L(HT, 0, -1041, 15, -1022); z.T(x + 28 * k + 0.5, ya + 0.8, 1.7, (R.kabloYazi || 'bara') + ', ' + f(g.agL) + ' m').T(x + 160 * k, ya - 2.4, 1.6, 'yeni tesis');
    z.T(x + 340 * k, y - 1 - 1240 * k, 2, 'AG pano ' + f(R.S) + ' kVA', { b: 1 }).T(x + 340 * k, y - 1 - 1240 * k - 3, 1.7, 'ana şalter 3x' + f(R.salter) + ' A');
    return { y: y - 1 - 1315 * k };
  }
  // trafo ya da sigorta kodunda, o trafonun kendi satırı aranır
  function kodu(q, re) { var L = q.primer.filter(function (v) { return re.test(v[0]); }), ay = /10/.test(re.source) ? fy(q.ogSig) + ' A' : /8/.test(re.source) ? ', ' + f(q.S) + ' kVA' : '', o = ay && L.filter(function (v) { return (', ' + v[2]).indexOf(ay) >= 0; })[0] || L[0]; return o ? o[0] : ''; }
  function islK(R) { return R.S >= 1000 ? 185 : R.S >= 630 ? 95 : 50; }

  // ------------------------------------------------------------ 3. AG tek hat
  function agTekHat(R, P, ck, cok) {
    var E = [], z = Cz(E, 0, 0, 1), g = R.g, C = cikislar(R, ck), n = C.poz.length, x0 = ICX + 4, ust = H - 28, m = x0 + 118, alt = ust - 160, i;
    z.T(x0, H - 17, 3, 'AG TEK HAT ŞEMASI', { b: 1 }).T(x0, H - 21.5, 2, (cok ? 'TR-' + R.trNo + ' ' : '') + 'AG dağıtım panosu ' + f(R.S) + ' kVA, ' + R.panoTip + ', 400/231 V, 50 Hz');
    // onaylı projedeki AG pano çizimi: K mm/birim; px(x), py(y) çizimdeki yer (y aşağı)
    var K = 0.0776, X0 = ICX + 6 + 1043 * K, Y0 = H - 25.5, px = function (v) { return X0 + (v - 1102.4) * K; }, py = function (v) { return Y0 - v * K; }, c = Cz(E, X0, Y0, K), kk = g.tip === 'kosk', KB = function (re) { return kodu(R, re); }, sok = !!g.sokak, y;
    sek(c, 'a_ust', 0, 0); sargi(c, 0, -268, 34, /^Y/.test(R.baglanti) ? 'Y' : 'D'); sargi(c, 0, -345, 34, /zn/.test(R.baglanti) ? 'Z' : 'Y'); kod(z, px(1217), py(273), KB(/^8/)); if (R.ogKesit || kk) kod(z, px(1006), py(198), KB(/^2C$/i) || KB(/^2A$/i));
    if (kk) z.L(HT, px(1102.4), py(33), px(560), py(33)).T(px(1080), py(33) + 0.9, 1.9, '3x(1x' + (R.ogSig ? 50 : 95) + '/16) mm² XLPE Cu', { al: 'r' }); else z.T(px(1080), py(60), 1.9, 'OG sigortalı ayırıcıdan', { al: 'r' });
    z.T(px(1300), py(150), 2.6, 'TR-' + (R.trNo || 1) + '  ' + f(R.S) + ' kVA', { b: 1 }).T(px(1300), py(205), 2, UT(R) + '/0,4-0,231 kV, ' + R.baglanti).T(px(1130), py(440), 1.9, (R.kabloYazi || 'bara') + ', ' + f(g.agL) + ' m').T(ICX + ICW - 8, py(480), 2.2, 'AG DAĞITIM PANOSU', { al: 'r', b: 1 }).T(ICX + ICW - 8, py(525), 1.8, 'TEDAŞ tip, ' + R.K.pano.split(' (')[0], { al: 'r' });
    // ana şalter: çizimdeki doğrudan bağlantı boşluğuna konur
    c.C(SY, 0, -640, 7).C(SY, 0, -688, 7).L(SY, -3, -682, -30, -636).L(HT, 0, -628, 0, -633).L(HT, 0, -695, 0, -700); z.T(px(1060) - 3.5, py(655), 2, 'Ana şalter 3x' + f(R.salter) + ' A TMŞ', { al: 'r', b: 1 }).T(px(1060) - 3.5, py(692), 1.7, 'Icu ' + R.icu + ' kA, termik ' + f(R.I2) + ' A', { al: 'r' });
    // iç ihtiyaç, sabit kondansatör, voltmetre
    var sgK = BUS.filter(function (b) { return b >= R.sabit * 1000 / (Math.sqrt(3) * 400) * 1.6; })[0] || 125, kbK = kabloSec(sgK, 0);
    z.T(px(556), py(600), 1.7, 'aydınlatma 40 W').T(px(470), py(676), 1.7, 'iç ihtiyaç', { al: 'r' }).T(px(663), py(805), 1.7, 'C 1x10 A', { al: 'c' }).T(px(560), py(1000), 1.7, 'priz 10 A');
    z.T(px(1297), py(660), 1.6, 'TMŞ ' + f(sgK) + ' A', { al: 'c' }).T(px(1460), py(676), 1.6, 'kontaktör', { al: 'c' }).T(px(1635), py(610), 1.6, kbK ? (kbK.S > 16 ? '3x' + kbK.S + '+' + kbK.N : '4x' + kbK.S) + ' NYY' : '', { al: 'c' }).T(px(1822), py(616), 2, fy(R.sabit) + ' kVAr', { b: 1 }).T(px(1822), py(652), 1.7, 'sabit').T(px(1541), py(805), 1.7, 'C 3x6 A', { al: 'c' }).T(px(1791), py(846), 2.2, 'V', { al: 'c', b: 1 }).T(px(1850), py(846), 1.7, '0-500 V');
    // AG parafudr (yürürlükteki pano şartnamesi istiyor; eski çizimde yok)
    y = py(935); z.C(HT, X0, y, 0.5, true).L(HT, X0, y, X0 + 32, y).L(HT, X0 + 32, y, X0 + 32, y - 1); sigY(z, X0 + 16, y, 'gG 125 A'); paraf(z, X0 + 32, y - 1); z.T(X0 + 36.5, y - 0.6, 1.7, 'AG parafudr Tip 1+2').T(X0 + 36.5, y - 3.4, 1.6, 'Uc ≥ 253 V');
    if (kk) { sek(c, 'a_ac', 0, 0); [['redresör AC besleme', 1117], ['köşk iç aydınlatma', 1178], ['hücre AC besleme', 1232]].forEach(function (q) { z.T(px(548), py(q[1] + 8), 1.6, q[0], { al: 'r' }).T(px(780), py(q[1] - 12), 1.5, '6 A', { al: 'r' }); }); c.L(HT, -258.4, -1178, -232.4, -1178); }
    // ölçü
    c.L(HT, 0, -1210, 0, -1475).L(HT, 0, -1380, 591, -1380); z.T(X0 - 3, py(1290), 2, '3 x ' + R.pano[3] + ' A', { al: 'r', b: 1 }).T(X0 - 3, py(1325), 1.6, 'cl 0,5S, 5 VA, FS 5', { al: 'r' }).T(px(1403), py(1105), 1.7, 'TR', { al: 'c' }).T(px(1655), py(1068), 1.6, 'enerji', { al: 'c' }).T(px(1655), py(1100), 1.6, 'ölçeri', { al: 'c' }).T(px(1790), py(1043), 1.5, 'A', { al: 'c' }).T(px(1790), py(1087), 1.5, 'A', { al: 'c' }).T(px(1790), py(1131), 1.5, 'A', { al: 'c' }).T(px(1730), py(1246), 1.6, 'NH 63 A');
    // bara ve çıkışlar
    var xs = ICX + 6, xe = ICX + ICW - 6, yb = py(1475), pay = sok ? 77 : 14, bas = xs + 14.5, adim = Math.min(27, (xe - pay - bas - 4) / Math.max(1, n - 1)), ya = py(1506); z.R(HT, xs, py(1506), xe - xs, 31 * K); sek(Cz(E, xs, yb, K), 'a_rst', 0, 0); ['L1', 'L2', 'L3'].forEach(function (q, i) { z.T(xs + (25.5 + 38.5 * i) * K, py(1420), 1.3, q, { al: 'c' }); }); z.T(xs + 13, py(1450), 1.9, 'Ana bara ' + R.pano[4] + ' mm² Cu, ' + f(R.pano[1]) + ' A'); z.T(sok ? X0 + 60 : xe, py(1450), 1.8, '400/231 V, 50 Hz', sok ? {} : { al: 'r' });
    var boy = { 160: '00', 250: '1', 400: '2' };
    for (i = 0; i < n; i++) {
      var x = bas + adim * i, q = C.c[i], cc = Cz(E, x, ya, K); sek(cc, 'a_cik', 0, 0); cc.R(SY, -39, -892, 78, 38).L(SY, -39, -892, 39, -854).L(SY, -39, -854, 39, -892);
      z.T(x - 0.8, ya - 3.4, 1.8, 'Ç' + (i + 1), { al: 'r', b: 1 }); [C.poz[i] + ' A', 'DSYA', 'boy ' + (boy[C.poz[i]] || '-')].concat(q && q.bus ? ['gG ' + q.bus] : []).forEach(function (s, k) { z.T(x - 5.4 + (k > 1 ? 1.6 : 0), ya - 9.4 - k * 2.6, 1.5, s, { al: 'r' }); });
      if (q && q.kablo) z.T(x + 3.4, ya - 65, 1.8, q.kablo + (q.L ? ', ' + f(q.L) + ' m' : ''), { rot: 90 });
      sar(q ? q.ad : 'Yedek', 1.8, adim - 1.5).slice(0, 2).forEach(function (s, j) { z.T(x, ya - 72.6 - 3 * j, 1.8, s, { al: 'c', b: q ? 1 : 0 }); });
    }
    if (sok) { var sx = xe - 63; sek(Cz(E, sx, ya, K), 'a_sok', 0, 0); z.L(HT, px(1693), py(1380), sx + 15.6 * K, py(1380)).T(sx + 26, ya - 73, 1.7, 'sokak aydınlatma çıkışları', { al: 'c' }).T(sx - 5.4, ya - 9.4, 1.5, '250 A', { al: 'r' }).T(sx - 5.4, ya - 12, 1.5, 'DSYA', { al: 'r' }).T(sx + 16, ya - 35.4, 1.5, '100/5 A', { al: 'r' }).T(sx + 4.1, py(1066), 1.5, 'sokak', { al: 'c' }).T(sx + 4.1, py(1100), 1.5, 'sayacı', { al: 'c' }); }
    else { x = xe - 5; z.L(TP, x, ya, x, ya - 22); topr(z, x, ya - 22); z.T(x - 1, ya - 4, 1.7, 'N/PEN', { al: 'r' }).T(x + 2, ya - 27.4, 1.7, 'işletme top.', { al: 'r' }).T(x + 2, ya - 30.2, 1.6, '1x' + islK(R) + ' NYY', { al: 'r' }); }
    alt = ya - 58;
    // tablo
    var S = C.c.map(function (c, j) { return c ? ['Ç' + (j + 1), c.ad, c.kW ? f(c.kW, 1) : '-', c.kW ? f(c.I, 1) : '-', C.poz[j] + ' / ' + (c.bus || '-'), c.kablo || '-', c.iz ? f(c.iz) : '-', c.L ? f(c.L) : '-', c.du != null ? f(c.du, 2) : '-'] : null; }).filter(Boolean);
    if (S.length) tablo(z, x0, alt - 22, [12, 66, 22, 22, 32, 44, 18, 22, 26], ['No', 'Beslenen yer', 'Güç (kW)', 'Akım (A)', 'DSYA / gG (A)', 'Kablo', 'Iz (A)', 'Boy (m)', 'Düşüm (%)'], S, { ad: 'PANO ÇIKIŞLARI', h: 1.8 });
    else z.T(x0, alt - 26, 2, 'Çıkış yükleri girilmedi; bütün çıkışlar yedek gösterildi.');
    notlar(E, 'NOTLAR', ['Pano ' + R.K.pano.split(' (')[0] + ' şartnamesine uygun, tip testli olur.', 'DSYA: dikey sigortalı yük ayırıcısı; buşonlar gG sınıfıdır.', 'Kablo seçimi: 1,6 x gG anma akımı ≤ 1,45 x Iz (IEC 60364-4-43). ' + (g.cikDos === 'hava' ? 'Iz Vatan YVV, havada (kablolar arası açıklık en az bir kablo çapı).' : 'Iz = Vatan YVV toprakta x ' + fy(C.kat) + ' (aynı kanalda ' + Math.min(6, Math.max(1, C.n)) + ' kablo, IEC 60364-5-52 B.52.18), havadaki değeri aşmaz.'), 'Toplam kompanzasyon ihtiyacı ' + f(R.qc) + ' kVAr (cos φ ' + fy(g.cos1) + ' → ' + fy(g.cos2) + '): sabit ' + fy(R.sabit) + ' kVAr' + (R.kademe ? ' + otomatik ' + R.kademe.n + ' kademe (2 x ' + fy(R.kademe.a) + ' + ' + (R.kademe.n - 2) + ' x ' + fy(R.kademe.b) + ' kVAr)' : '') + '. Otomatik kompanzasyon panosu beslenen tesistedir.', 'AG kısa devre akımı trafo çıkışında ' + f(R.ik2, 1) + ' kA (3 faz), ' + f(R.ik1f, 1) + ' kA (faz-toprak).']);
    lejant(E, [LJ.kes, LJ.ds, LJ.sy, LJ.at, LJ.par, LJ.kon].concat(sok ? [] : [LJ.top]));
    return { ad: 'AG TEK HAT ŞEMASI' + (cok ? ', TR-' + R.trNo : ''), kisa: 'AG tek hat' + (cok ? ' TR-' + R.trNo : ''), olcek: '-', E: E, cikis: C, R: R, tr: R.trNo || 1 };
  }
  function sigY(z, x, y, t) { z.R(KO, x - 4, y - 1.5, 8, 3);[-1.6, 0, 1.6].forEach(function (d) { z.L(KO, x + d, y - 2.6, x + d, y + 2.6); }); z.T(x, y + 3.6, 1.7, t, { al: 'c' }); }

  // ------------------------------------------------------------ 4. yerleşim / montaj
  // temsilî trafo ölçüleri (mm): boy, en, yükseklik
  var TRO = { 50: [900, 650, 1250], 100: [1000, 700, 1400], 160: [1150, 750, 1450], 250: [1300, 800, 1550], 400: [1450, 900, 1650], 630: [1650, 1000, 1800], 800: [1750, 1050, 1850], 1000: [1850, 1100, 1900], 1250: [1950, 1200, 2050], 1600: [2050, 1250, 2200] };
  function trOn(z, x, y, L, h) {   // trafo ön görünüşü: tekerlek altı (x,y) sol alt
    var g = L * 0.62, gx = x + (L - g) / 2, t = 130, kh = h * 0.6; [0.12, 0.8].forEach(function (q) { z.C(SY, gx + g * q + 40, y + 60, 60); }); z.R(SY, gx - 30, y + t - 10, g + 60, 60).R(SY, gx, y + t + 50, g, kh - 50).R(SY, gx - 40, y + t + kh, g + 80, 45);
    [x, gx + g].forEach(function (q) { var w = (L - g) / 2, i; z.R(SY, q, y + t + 100, w, kh - 160); for (i = 1; i < 5; i++) z.L(SY, q + w * i / 5, y + t + 100, q + w * i / 5, y + t + kh - 60); });
    var ty = y + t + kh + 45; [0.2, 0.5, 0.8].forEach(function (q) { var bx = gx + g * q, bh = h - (ty - y), i; for (i = 0; i < 3; i++) z.R(SY, bx - 60 + i * 12, ty + bh * i / 3.6, 120 - 24 * i, bh / 3.6); z.L(SY, bx, ty + bh * 3 / 3.6, bx, ty + bh); }); return [gx + g / 2, y + h];
  }
  function hucG(h) { return /^(ol|gt)$/.test(h.tip) ? 1000 : 750; }   // temsilî hücre genişliği, mm
  // köşk bölmeleri: rahat ölçü sığmazsa şartnamedeki en küçük iç ölçülere iner (TEDAŞ-MLZ/2020-069 EK-1A: b 1700/2250, c 550 mm)
  function bolme(R) {
    var dv = 120, tr = TRO[R.S], hT = R.huc.map(hucG).reduce(function (a, b) { return a + b; }, 0), bMin = R.S > 1000 ? 2250 : 1700, trR = Math.max(1900, tr[1] + 900, tr[0] + 500, bMin), sab = 2 * dv + 200, og = hT + 460, bos = R.g.koskL - sab - og, trO, agO;
    agO = Math.max(600, Math.min(900, bos - bMin)); trO = Math.max(bMin, Math.min(trR, bos - agO)); return { dv: dv, trO: trO, agO: agO, ogO: R.g.koskL - sab - agO - trO, hT: hT, bMin: bMin, trR: trR, gerek: Math.ceil((sab + og + bMin + 600) / 100) * 100 };
  }
  function kosk(R, P) {
    var E = [], g = R.g, L = g.koskL, B = g.koskW, Hk = g.koskH, s = 1 / 50, ol = '1/50'; if (L > 7500) { s = 1 / 75; ol = '1/75'; } if (L > 12000) { s = 1 / 100; ol = '1/100'; }
    var x0 = ICX + 12, q = Cz(E, 0, 0, 1), BL = bolme(R), dv = BL.dv, tr = TRO[R.S], agO = BL.agO, trO = BL.trO, ogO = BL.ogO, hd = 1400, hh = 2250, HL = R.huc, hG = HL.map(hucG), hT = hG.reduce(function (a, b) { return a + b; }, 0), gerek = BL.gerek, td = 800, Hu = Hk - td, s3 = L > 10500 ? 1 / 100 : 1 / 75, o3 = L > 10500 ? '1/100' : '1/75';
    q.T(ICX + 4, H - 17, 3, 'KÖŞK YERLEŞİM PLANI', { b: 1 }).T(ICX + 4, H - 21.5, 2, 'Ölçek ' + ol + ' (cepheler ' + o3 + '). Teçhizat ölçüleri temsilîdir, imalatçı ölçüsüyle kesinleşir.');
    // üst görünüş
    var z = Cz(E, x0, H - 40 - B * s, s), x1 = dv + ogO, x2 = x1 + 100 + trO, kx = Math.max(dv + 20, x1 - hT - 60), hX = [], kc = kx; hG.forEach(function (w) { hX.push(kc); kc += w; }); var pr = R.trH >= 0 ? hX[R.trH] + hG[R.trH] / 2 : null; q.T(x0, H - 29.5, 2.3, 'ÜST GÖRÜNÜŞ (çatı alınmış)', { b: 1 });
    z.R(HT, 0, 0, L, B).R(HT, dv, dv, L - 2 * dv, B - 2 * dv).L(HT, x1, dv, x1, B - dv).L(HT, x1 + 100, dv, x1 + 100, B - dv).L(HT, x2, dv, x2, B - dv).L(HT, x2 + 100, dv, x2 + 100, B - dv);
    HL.forEach(function (h, i) { var w = hG[i], c = hX[i] + w / 2, yh = s < 1 / 90 ? 1.2 : 1.5, sL = sar(h.kisa, yh, w * s - 0.6); z.R(SY, hX[i], B - dv - hd, w, hd).T(c, B - dv - hd / 2 + 60, 2.6, h.no, { al: 'c', b: 1 }); sL.forEach(function (q, k) { z.T(c, B - dv - hd / 2 - (2.4 + k * yh * 1.6) / s, yh, q, { al: 'c' }); }); });
    z.R(SY, dv + 30, B / 2 - 250, 350, 500).T(dv + 205, B / 2 - 40, 1.7, 'RED.', { al: 'c' });
    var tx = x1 + 100 + (trO - tr[1]) / 2, ty = (B - Math.min(tr[0], B - 500)) / 2, tl = Math.min(tr[0], B - 500); z.R(SY, tx, ty, tr[1], tl);[0.22, 0.5, 0.78].forEach(function (k) { z.C(SY, tx + tr[1] * 0.3, ty + tl * k, 85).C(SY, tx + tr[1] * 0.3, ty + tl * k, 35); });[0.16, 0.38, 0.6, 0.82].forEach(function (k) { z.C(SY, tx + tr[1] * 0.72, ty + tl * k, 45); });
    z.T(tx + tr[1] / 2, ty + 50, 1.7, f(R.S) + ' kVA', { al: 'c' }).R(SY, x2 + 110, dv + 150, 520, B - 2 * dv - 300).T(x2 + 370, B / 2, 1.8, 'AG', { al: 'c', b: 1 }).T(x2 + 370, B / 2 - 150, 1.8, 'pano', { al: 'c' });
    // kablo yolları
    if (pr != null) z.P('AG_KABLO', [[pr, B - dv - hd], [pr, dv + 180], [tx - 150, dv + 180], [tx - 150, ty + tl / 2], [tx + tr[1] * 0.3 - 90, ty + tl / 2]]); z.P('AG_KABLO', [[tx + tr[1] * 0.72 + 50, ty + tl * 0.5], [x2 + 110, ty + tl * 0.5]]);
    // kapılar
    var kp = [[dv + 350, 1200, 'OG'], [x1 + 100 + (trO - 1500) / 2, 1500, 'trafo']]; if (g.koskTip === '1C' ? ogO > 2600 : ogO > 3300) kp.unshift([Math.min(dv + 1900, x1 - 1080), 1000, 'OG']); kp.forEach(function (k) { z.L(SY, k[0], 0, k[0], -k[1] / 2).L(SY, k[0] + k[1], 0, k[0] + k[1], -k[1] / 2); yay(z, k[0], 0, k[1] / 2, -90, 0); yay(z, k[0] + k[1], 0, k[1] / 2, 180, 270); }); z.L(SY, L, dv + 150, L + 600, dv + 150).L(SY, L, B - dv - 150, L + 600, B - dv - 150);
    z.O(0, B + 250, L, B + 250, f(L)); z.O(-250, 0, -250, B, f(B));
    z.O(dv, -1000, x1, -1000, f(ogO)).O(x1 + 100, -1000, x2, -1000, f(trO)).O(x2 + 100, -1000, L - dv, -1000, f(L - dv - x2 - 100));
    // A-A kesiti
    var y2 = H - 40 - B * s - 27 - (Hu + 200) * s; z = Cz(E, x0, y2, s); q.T(x0 + L * s + 8, y2 + Hu * s, 2.3, 'A-A KESİTİ', { b: 1 }); kabuk(z, L, Hu, dv);   // td: tank/temel bölümü (iç en az 690 mm + taban)
    z.R(HT, 0, -td, L, td).L(HT, dv, 0, L - dv, 0).L(HT, x1, 0, x1, Hu).L(HT, x1 + 100, 0, x1 + 100, Hu).L(HT, x2, 0, x2, Hu).L(HT, x2 + 100, 0, x2 + 100, Hu);
    HL.forEach(function (h, i) { var hx = hX[i], w = hG[i]; z.R(SY, hx, 0, w, hh).T(hx + w / 2, hh * 0.1, 2.2, h.no, { al: 'c', b: 1 }); if (h.tip === 'bos') return; z.L(SY, hx, hh * 0.62, hx + w, hh * 0.62).L(SY, hx, hh * 0.82, hx + w, hh * 0.82).R(SY, hx + 150, hh * 0.68, w - 300, 170).R(SY, hx + 200, hh * 0.3, w - 400, 200); });
    z.R(SY, dv + 30, 900, 350, 500).T(dv + 205, 1120, 1.6, 'RED.', { al: 'c' }); var tb = trOn(z, tx - (Math.max(tr[1], 900) - tr[1]) / 2, 0, Math.max(tr[1], 900), tr[2]);
    if (pr != null) z.P('AG_KABLO', [[pr, 0], [pr, -400], [x1 + 160, -400], [x1 + 160, tr[2] + 250], [tb[0] - 250, tr[2] + 250], [tb[0] - 250, tr[2]]]); z.P('AG_KABLO', [[tb[0] + 250, tr[2]], [tb[0] + 250, tr[2] + 380], [x2 + 330, tr[2] + 380], [x2 + 330, 2000]]).R(SY, x2 + 110, 0, 520, 2000).L(SY, x2 + 110, 1500, x2 + 630, 1500);
    z.O(-250, 0, -250, Hu, f(Hu)).O(-250, -td, -250, 0, f(td)); z.T(dv + 200, -450, 1.7, 'tank / temel bölümü (kablo bodrumu)');
    // cepheler
    var y3 = ICY + 18, x3 = x0 + L * s3 + 22, x4 = x3 + B * s3 + 22; z = Cz(E, x0, y3, s3); kabuk(z, L, Hu, 0); q.T(x0 + L * s3 / 2, y3 - 10, 2.3, 'ÖN GÖRÜNÜŞ (' + o3 + ')', { al: 'c', b: 1 });
    kp.forEach(function (k) { z.R(SY, k[0], 60, k[1], 2300).L(SY, k[0] + k[1] / 2, 60, k[0] + k[1] / 2, 2360); if (k[2] === 'trafo') [0, 1].forEach(function (i) { var px = k[0] + 80 + i * k[1] / 2, j; z.R(SY, px, 250, k[1] / 2 - 160, 750); for (j = 1; j < 8; j++) z.L(SY, px, 250 + j * 94, px + k[1] / 2 - 160, 250 + j * 94); }); z.F(KO, [[k[0] + k[1] / 2 - 420, 1500], [k[0] + k[1] / 2 - 180, 1500], [k[0] + k[1] / 2 - 300, 1710]]); });
    z.T(kp[kp.length - 1][0] + 750, Math.max(2420, Hu - 380), 2.4, 'TR-1', { al: 'c', b: 1 }).O(0, -260, L, -260, f(L));
    [[x3, 'YAN GÖRÜNÜŞ, AG'], [x4, 'YAN GÖRÜNÜŞ, OG']].forEach(function (v, i) { z = Cz(E, v[0], y3, s3); kabuk(z, B, Hu, 0); q.T(v[0] + B * s3 / 2, y3 - 10, 2.3, v[1], { al: 'c', b: 1 }); if (!i) z.R(SY, 400, 60, B - 800, 2300).L(SY, B / 2, 60, B / 2, 2360); else { z.R(SY, 700, Hu - 700, B - 1400, 500); [1, 2, 3, 4].forEach(function (n) { z.L(SY, 700, Hu - 700 + n * 100, B - 700, Hu - 700 + n * 100); }); } z.O(0, -260, B, -260, f(B)); if (i) z.O(B + 500, 0, B + 500, Hu, f(Hu)); });
    if (x0 + L * s + 110 <= ICX + ICW + 0.01) tablo(q, x0 + L * s + 20, H - 40, [44, 46], ['Teçhizat', 'Ölçü (mm) boy x en x yük.'], [['OG hücresi (' + HL.filter(function (h) { return hucG(h) < 1000; }).length + ' adet)', '750x' + hd + 'x' + hh]].concat(HL.some(function (h) { return hucG(h) > 999; }) ? [['Ölçü / gerilim trafosu hücresi', '1000x' + hd + 'x' + hh]] : [], [ ['Trafo ' + f(R.S) + ' kVA', tr.join('x')], ['AG pano', (B - 2 * dv - 300) + 'x' + '520x2000'], ['Akü-redresör', '500x350x500'], [g.koskTip ? 'Köşk, Tip-' + g.koskTip : 'Köşk', L + 'x' + B + 'x' + Hk]]), { ad: 'TEÇHİZAT ÖLÇÜLERİ (temsilî)', h: 1.7 });
    notlar(E, 'NOTLAR', ['Köşk TEDAŞ onaylı tip proje ve tip test raporuyla kullanılır; ölçüler imalatçının onaylı çizimiyle değiştirilir.', 'Kapılar dışa açılır, içeriden anahtarsız açılabilir olur. Her kapıya "Ölüm Tehlikesi" levhası konur.', 'Hücre önünde yalıtkan halı, merkezde tek hat şeması, ilk yardım levhası, manevra eldiveni ve ıstanka bulundurulur.', 'Trafo altında yağ toplama çukuru tüm yağı alacak hacimde yapılır.', 'Zemin tesviye betonu ve köşk çevresinde 1 m tretuvar yapılır.', 'Kapı, panjur ve bütün metal kısımlar potansiyel dengeleme barasına bağlanır (Topraklama planı).']);
    lejant(E, [LJ.kab, LJ.lev]);
    return { ad: 'KÖŞK YERLEŞİM PLANI', kisa: 'Köşk yerleşim', olcek: ol === o3 ? ol : ol + ', ' + o3, E: E, sigmiyor: ogO < hT + 459, gerek: gerek, hesap: [['Hücrelerin toplam boyu', f(hT) + ' mm', hG.join(' + ') + ' mm'], ['OG bölmesi', f(ogO) + ' mm', 'gereken en az ' + f(hT + 460) + ' mm (hücreler + redresör + boşluk)'], ['Trafo bölmesi', f(trO) + ' mm', 'trafo ' + tr.join('x') + ' mm (boy x en x yükseklik); şartname iç ölçüsü en az ' + f(BL.bMin) + ' mm'], ['AG bölmesi', f(agO) + ' mm', 'şartname iç ölçüsü en az 550 mm'], ['Duvarlar', f(2 * dv + 200) + ' mm', '2 x ' + dv + ' dış, 2 x 100 ara duvar'], ['Gereken köşk boyu', 'en az ' + f(gerek) + ' mm', 'seçilen ' + f(L) + ' mm' + (gerek > L ? ', yetmiyor' : ', yeterli'), 'Teçhizat ölçüleri temsilî; imalatçı ölçüsüyle kesinleşir', 'varsayım'], ['Köşk yüksekliği', f(Hk) + ' mm', 'zemin üstü ' + f(Hu) + ' + tank/temel ' + f(td) + ' mm'], ['Hücre önü boşluğu', f(B - 2 * dv - hd) + ' mm', 'köşk eni ' + f(B) + ' - duvarlar - hücre derinliği ' + f(hd)]] };
  }
  function kabuk(z, L, h, dv) { z.R(HT, 0, 0, L, h); if (dv) z.L(HT, dv, 0, dv, h).L(HT, L - dv, 0, L - dv, h); z.PK(HT, [[-80, h], [L + 80, h], [L, h + 200], [0, h + 200]]); }
  function yay(z, x, y, r, a1, a2) { var n = 10, p = [], i; for (i = 0; i <= n; i++) { var a = (a1 + (a2 - a1) * i / n) * Math.PI / 180; p.push([x + r * Math.cos(a), y + r * Math.sin(a)]); } z.P(SY, p); }
  function egri(z, k, p0, p1, p2) { var p = [], i, t; for (i = 0; i <= 12; i++) { t = i / 12; p.push([(1 - t) * (1 - t) * p0[0] + 2 * t * (1 - t) * p1[0] + t * t * p2[0], (1 - t) * (1 - t) * p0[1] + 2 * t * (1 - t) * p1[1] + t * t * p2[1]]); } z.P(k, p); }
  function izol(z, x, y, h, yat) { for (var i = 0; i < 3; i++) { if (yat) z.R(SY, yat > 0 ? x + h * i / 3 : x - h * (i + 1) / 3, y - 70 + i * 8, h / 3, 140 - 16 * i); else z.R(SY, x - 70 + i * 8, y + h * i / 3, 140 - 16 * i, h / 3); } }
  // direk gövdesi: gömme gm, zemin üstü hu; taban genişliği wa, tepe wt; merkez x=0
  function govde(z, hu, gm, wa, wt, demir) {
    var ge = function (y) { return wa + (wt - wa) * (y + gm) / (hu + gm); }; z.L(HT, -ge(-gm) / 2, -gm, -ge(hu) / 2, hu).L(HT, ge(-gm) / 2, -gm, ge(hu) / 2, hu).L(HT, -ge(hu) / 2, hu, ge(hu) / 2, hu).L(HT, -ge(-gm) / 2, -gm, ge(-gm) / 2, -gm);
    if (demir) { var y = -gm, sg = 1; while (y < hu - 250) { var y2 = Math.min(hu, y + ge(y) * 0.8); z.L(CR, sg * ge(y) / 2, y, -sg * ge(y2) / 2, y2); sg = -sg; y = y2; } } return ge;
  }
  function direk(R, P) {
    var E = [], g = R.g, q = Cz(E, 0, 0, 1), gm = 2000, hu = Math.max(9, g.direkBoy) * 1000 - gm, dem = g.direkTip !== 'beton', ol = hu + gm > 14500 ? 100 : 75, s = 1 / ol, tr = TRO[R.S], kv = fy(R.Um) + ' kV', wt = dem ? 550 : 350, wa = dem ? 900 : 650;
    q.T(ICX + 4, H - 17, 3, 'DİREK TİPİ TRAFO MONTAJ PLANI', { b: 1 }).T(ICX + 4, H - 21.5, 2, 'Ölçek 1/' + ol + '. Teçhizat ölçüleri temsilîdir, imalatçı ölçüsüyle kesinleşir.');
    var zy = ICY + 44, z = Cz(E, ICX + 92, zy, s), ph = Math.round(hu * 0.56 / 100) * 100, ge = govde(z, hu, gm, wa, wt, dem);
    q.T(ICX + 92, zy - 38, 2.4, 'YAN GÖRÜNÜŞ', { al: 'c', b: 1 }); z.L(HT, -6300, 0, 4600, 0, { lw: 0.4 }).R(CR, -800, -gm - 100, 1600, gm + 250);
    // tepe: izolatörler ve hat
    z.R(SY, -650, hu - 90, 1300, 90); izol(z, 0, hu, 330); izol(z, -650, hu - 45, 330, -1); izol(z, 650, hu - 45, 330, 1); if (!R.ogKesit) z.L(HT, -980, hu - 45, -3600, hu + 20).K(-3000, hu + 5, -3600, hu + 420, [P.bagAd || 'YG hattı']); else { var kx = -ge(3000) / 2 - 190; z.P('AG_KABLO', [[-5400, -1000], [-ge(0) / 2 - 190, -1000], [kx, 3000], [-ge(hu - 1800) / 2 - 190, hu - 1800], [-1300, hu - 1300], [-1300, hu - 420]]).F(SY, [[-1360, hu - 420], [-1240, hu - 420], [-1300, hu - 220]]).P(HT, [[-1300, hu - 220], [-980, hu - 45]]).K(kx, 3300, -1900, 3500, ['OG kablosu 3x(1x' + R.ogKesit + '/' + R.siper + ') ' + g.ogMalz, P.bagAd || ''], false).K(-1300, hu - 330, -2300, hu + 200, ['harici kablo başlığı'], false); } egri(z, HT, [-980, hu - 45], [0, hu + 760], [980, hu - 45]);
    // parafudr solda
    var py = hu - 900; z.R(SY, -1000, py - 700, 1000 - ge(py) / 2, 80).R(KO, -960, py - 620, 130, 560); for (var i = 1; i < 6; i++) z.L(KO, -990, py - 620 + i * 95, -800, py - 620 + i * 95); egri(z, HT, [-895, py - 60], [-820, hu - 400], [-980, hu - 45]); egri(z, TP, [-895, py - 620], [-880, py - 1150], [-ge(py - 1200) / 2, py - 1250]);
    z.K(-960, py - 340, -2500, py - 340, ['OG parafudr, 3 adet', kv + ', 10 kA'], false);
    // sigortalı ayırıcı sağda
    var ax = ge(hu - 900) / 2 + 60, ay = hu - 1900; z.R(SY, ax, ay, 110, 1500);[0, 640, 1400].forEach(function (d) { izol(z, ax + 110, ay + 60 + d, 330, 1); }); z.L(SY, ax + 470, ay + 1460, ax + 470, ay + 700).L(SY, ax + 470, ay + 700, ax + 820, ay + 1240).R(KO, ax + 430, ay + 60, 80, 600); egri(z, HT, [980, hu - 45], [1150, hu - 300], [ax + 470, ay + 1460]); z.K(ax + 470, ay + 1000, 2300, ay + 1450, ['Sigortalı ayırıcı, toprak bıçaklı', kv + ', 630 A, ' + (R.ik1 > 16 ? 25 : 16) + ' kA', 'sigorta 3 x ' + fy(R.ogSig) + ' A']);
    // platform ve trafo
    var tb0 = ge(ph) / 2 + 350, pl = tb0 + tr[0] + 350; z.R(HT, -ge(ph) / 2, ph - 100, pl + ge(ph) / 2, 100).L(SY, ge(ph - 900) / 2, ph - 900, pl - 300, ph - 100).L(SY, pl - 40, ph, pl - 40, ph + 1000).L(SY, pl, ph, pl, ph + 1000).L(SY, pl - 40, ph + 1000, pl, ph + 1000); var tt = trOn(z, tb0, ph, tr[0], tr[2]); egri(z, HT, [ax + 470, ay + 60], [ax + 700, tt[1] + 500], [tt[0], tt[1]]); z.K(tb0 + tr[0] * 0.8, ph + 700, 3000, ph + 1250, ['Trafo ' + f(R.S) + ' kVA', UT(R) + '/0,4 kV, ' + R.baglanti]);
    // tırmanma engeli ve levha
    z.R(KO, -ge(4000) / 2 - 150, 4000, ge(4000) + 300, 60);[-0.5, 0, 0.5].forEach(function (k) { z.L(KO, k * (ge(4000) + 300), 4060, k * (ge(4000) + 420), 4200); }); z.K(ge(4000) / 2 + 150, 4030, 1300, 4030, ['Tırmanma engeli, en az 4 m']); z.F(KO, [[-130, 2500], [130, 2500], [0, 2730]]).K(130, 2540, 1300, 2540, ['Ölüm tehlikesi levhası, en az 2,5 m']);
    // pano
    var dp = R.panoDirek, pw = 800, phh = dp ? 1100 : 1500, bx, by; if (dp) { bx = -ge(1700) / 2 - 60 - 420; by = 1200; z.R(SY, bx, by, 420, phh).R(SY, bx - 40, by + phh, 500, 50); z.K(bx, by + 700, -2300, by + 900, ['AG pano ' + f(R.S) + ' kVA', 'ana şalter 3x' + f(R.salter) + ' A'], false); z.P('AG_KABLO', [[tb0, ph + 350], [ge(ph) / 2, ph + 250], [-ge(ph) / 2 - 40, ph + 250], [-ge(3000) / 2 - 40, by + phh + 50]]); }
    else { bx = -4200; by = 250; z.R(SY, bx - 60, 0, pw + 120, by).R(SY, bx, by, pw, phh).L(SY, bx + pw / 2, by, bx + pw / 2, by + phh).R(SY, bx - 80, by + phh, pw + 160, 60); z.K(bx + pw / 2, by + phh + 60, bx - 1300, by + phh + 700, ['AG pano ' + f(R.S) + ' kVA, 3x' + f(R.salter) + ' A']); z.P('AG_KABLO', [[tb0, ph + 350], [ge(ph) / 2, ph + 250], [-ge(ph) / 2 - 40, ph + 250], [-ge(300) / 2 - 40, 300], [-ge(0) / 2 - 40, -700], [bx + 300, -700], [bx + 300, by]]); }
    z.K(-ge(ph - 1200) / 2 - 40, ph - 1300, -1900, ph - 1000, [R.kabloYazi || '', f(g.agL) + ' m'], false);
    // topraklama inişleri
    z.P(TP, [[ge(200) / 2, 400], [ge(200) / 2 + 60, -500], [4000 + 450, -500]]).R(TP, 4410, -2500, 80, 2000); z.K(4410, -1500, 3000, -2350, ['Koruma top. kazığı', 'L 65x65x7, ' + fy(g.cubukL) + ' m'], false);
    // ölçüler
    z.O(-6000, 0, -6000, hu, f(hu / 1000, 1) + ' m').O(-6000, -gm, -6000, 0, f(gm / 1000, 1) + ' m').O(5450, 0, 5450, ph, f(ph / 1000, 1) + ' m').O(ge(0) / 2, -650, 4450, -650, '4 m');
    // ön görünüş
    var x2 = ICX + 210, z2 = Cz(E, x2, zy, s); ge = govde(z2, hu, gm, wa, wt, dem); q.T(x2, zy - 38, 2.4, 'ÖN GÖRÜNÜŞ', { al: 'c', b: 1 }); z2.L(HT, -3200, 0, 3600, 0, { lw: 0.4 }).R(CR, -800, -gm - 100, 1600, gm + 250).R(HT, -1500, hu - 180, 3000, 120);[-1350, 0, 1350].forEach(function (x) { izol(z2, x, hu - 60 + (x ? 0 : 60), 330); });
    [-1100, 0, 1100].forEach(function (x) { z2.R(KO, x - 55, hu - 1700, 110, 520).L(SY, x, hu - 1180, x, hu - 620).L(HT, x, hu - 620, x * 1.227, hu + 200); }); z2.R(HT, -1300, hu - 1850, 2600, 90);
    z2.R(HT, -1200, ph - 100, 2400, 100); var t2 = Math.max(tr[1], 800); trOn(z2, -t2 / 2, ph, t2, tr[2]);[-1200, 1160].forEach(function (x) { z2.R(SY, x, ph, 40, 1000); }); z2.L(SY, -1200, ph + 1000, 1200, ph + 1000); [-420, 0, 420].forEach(function (x, i) { egri(z2, HT, [(i - 1) * 1100, hu - 1700], [(i - 1) * 900, ph + tr[2] + 500], [(i - 1) * t2 * 0.186, ph + tr[2]]); });
    z2.R(KO, -ge(4000) / 2 - 150, 4000, ge(4000) + 300, 60).F(KO, [[-130, 2500], [130, 2500], [0, 2730]]); if (dp) z2.R(SY, -300, 1200, 600, phh).L(SY, 0, 1200, 0, 1200 + phh);
    z2.O(-1500, hu + 700, 1500, hu + 700, '3 m').O(-1200, ph - 500, 1200, ph - 500, '').T(1200 + 2 / s, ph - 500 - 0.7 / s, 1.8, '2,4 m').O(3000, ph, 3000, hu - 1700, f((hu - 1700 - ph) / 1000, 1) + ' m');
    // üst görünüş (platform)
    var uy = H - 34 - 1200 * s, z3 = Cz(E, ICX + 150, uy, s), hw3 = ge(ph) / 2; z3.R(HT, -hw3, -1200, hw3 + pl, 2400).R(HT, -hw3, -hw3, 2 * hw3, 2 * hw3).L(HT, -hw3, -hw3, hw3, hw3).L(HT, -hw3, hw3, hw3, -hw3).R(SY, tb0, -tr[1] / 2, tr[0], tr[1]);[-1, 0, 1].forEach(function (k) { z3.C(SY, tb0 + tr[0] / 2, k * tr[1] * 0.3, 70); }); z3.T(tb0 + tr[0] / 2, tr[1] / 2 + 130, 1.8, 'TR-1', { al: 'c', b: 1 }).O(-hw3, -1200 - 260, pl, -1200 - 260, f((hw3 + pl) / 1000, 1) + ' m').O(pl + 420, -1200, pl + 420, 1200, '2,4 m'); q.T(z3.X((pl - hw3) / 2), uy + 1200 * s + 2, 2.3, 'ÜST GÖRÜNÜŞ (platform)', { al: 'c', b: 1 });
    lejant(E, [LJ.kab, LJ.lev, LJ.ser]);
    notlar(E, 'NOTLAR', ['Direk: ' + (dem ? 'galvanizli demir' : 'beton') + ' trafo direği, ' + f(g.direkBoy) + ' m, gömme en az 2 m. Tepe kuvveti hat, rüzgâr/buz ve trafo için ' + (R.direkEk || 500) + ' kg ek yükle statik hesaptan seçilir; bu hesap paftada yoktur.', 'Trafo platformu, korkuluk ve bütün metal kısımlar koruma topraklamasına bağlanır.', 'Parafudr trafoya olabildiğince yakın konur; toprak bağlantısı en az 25 mm² örgülü bakırdır.', 'Ayırıcı kumanda kolu kilitlenebilir olur; kol altında 3 m yarıçaplı alan 10 cm grobetonla kaplanır ve kol topraklanır.', 'Tırmanma engeli en az 4 m, tehlike levhası en az 2,5 m yüksekliğe konur.', 'Direkteki kablo zeminden 2,5 m yüksekliğe kadar galvanizli boru ile korunur.', 'YG hattı, yol ve yapılara yaklaşma mesafeleri Kuvvetli Akım Tesisleri Yönetmeliğine göre yerinde kontrol edilir.']);
    return { ad: 'TRAFO MONTAJ PLANI', kisa: 'Direk montaj', olcek: '1/' + ol, E: E, hesap: [['Direk', f(g.direkBoy) + ' m ' + (dem ? 'galvanizli demir' : 'beton'), 'zemin üstü ' + f(hu / 1000, 1) + ' m, gömme ' + f(gm / 1000, 1) + ' m'], ['Platform yüksekliği', f(ph / 1000, 1) + ' m', 'zemin üstü boyun %56\'sı, T-15 çizimindeki oran', '', 'varsayım'], ['Trafo ek yükü', (R.direkEk || 500) + ' kg', 'tepe kuvvetine eklenir; direk statik hesabı bu sürümde yok', 'MEGEP YG Tesis Proje ve Şemaları'], ['Trafo ölçüsü', tr.join('x') + ' mm', 'temsilî; imalatçı ölçüsüyle kesinleşir', '', 'varsayım'], ['AG pano', R.panoTip, ''], ['Tırmanma engeli / levha', 'en az 4 m / 2,5 m', '', '3. Şahıs Tesisleri Yapım ve Kabul Esasları'], ['Koruma kazığı', 'direkten 4 m', '', 'T-15 trafo direği çizimi']] };
  }

  // ------------------------------------------------------------ 5. topraklama
  // köşk topraklama şeması: onaylı Tip-1C çizimi; sol, orta ve sağ parça köşk boyuna göre kaydırılır (birim mm, köşkün sol alt dış köşesi 0,0)
  function toprKosk(E, R, kz, nk, ni, bir) {
    var g = R.g, L = Math.max(5000, g.koskL), s = L <= 7500 ? 1 / 40 : L <= 9500 ? 1 / 50 : 1 / 70, z = Cz(E, ICX + 32, 181, s), h = 1.7, sol = 361, sag = L - 3420, ara = sag - sol, w, p1, p2;
    sek(z, 't_sol', 0, 0); sek(z, 't_sag', L, 0);
    // sol ve sağ parça arasında kalan duvar ve şerit
    [2595.6, 2505.4].forEach(function (y) { z.L(HT, 695, y, L - 4278, y); }); [2541.4, 50.5].forEach(function (y) { z.L(TP, 695, y, L - 4278, y); });
    // OG kapıları: yer varsa iki çift kanat, yoksa bir
    if (ara >= 2460) { w = Math.min(1590, (ara - 560) / 2); p1 = sol + w + 280; p2 = sag - w - 280; sek(z, 't_soldan', p1, 0); sek(z, 't_sagdan', p2, 0); z.L(HT, p1 - 295, 88.4, p2 + 297, 88.4).L(HT, p1 - 224, -4.6, p2 + 225, -4.6); }
    // hücreler ve OG koruma barasına bağlantıları
    var hG = R.huc.map(hucG), hT = hG.reduce(function (a, b) { return a + b; }, 0), x0 = 470, k = Math.min(1, (L - 3132 - 40 - x0) / hT), x = x0, son = -1, C = []; z.R(SY, 100, 944, 360, 1452).T(280, 1700, 1.6, 'akü', { al: 'c' }).T(280, 1700 - 2.4 / s, 1.6, 'redr.', { al: 'c' });
    R.huc.forEach(function (q, i) { var b = hG[i] * k, c = x + b / 2; z.R(SY, x, 944, b, 1452).T(c, 1850, 2.6, q.no, { al: 'c', b: 1 }); sar(q.kisa, 1.6, b * s - 0.8).slice(0, 3).forEach(function (t, n) { z.T(c, 1700 - n * 2.6 / s, 1.6, t, { al: 'c' }); }); if (q.tip !== 'bos') { C.push(c); sek(z, 't_pabuc', c, 944); } x += b; });
    son = C.length - 1; C.forEach(function (c, i) { if (i < son) z.L(TP, c, 583, c, 502); }); if (son > 0) z.L(TP, C[0], 502, Math.max(C[son - 1], L - 3772), 502); if (son >= 0) z.L(TP, C[son], 583, L - 3711, 583);
    // yazılar
    z.T(L - 2090, 2215, 1.9, 'TR-1  ' + f(R.S) + ' kVA', { b: 1 }).T(L + 90, 1530, h, 'işletme barası', {}).T(L + 90, 640, h, 'AG koruma', {}).T(L + 90, 640 - 2.5 / s, h, 'barası 40x5', {}).T(L - 1950, 2680, h, 'havalandırma penceresi', { al: 'c' });
    z.K(L - 3900, 170, L - 4060, -420, ['OG koruma barası', '40x5 mm Cu'], false); z.K(900, 2541, 1150, 2760, ['30x3,5 mm galvanizli şerit']); z.K(L - 2620, 200, L - 2560, -330, ['1x' + (R.S > 1000 ? 240 : 120) + ' mm² örgülü bakır']); z.K(L - 2950, -130, L - 2560, -700, ['kapılar 1x35 mm² NYY']);
    z.T(190, 3180, h, kz + ' galv. kazık').T(L - 190, 3180, h, kz, { al: 'r' }).T(L + 170, -640, h, kz.split(', ')[0].replace(' mm', ''), {}).T(L + 170, -640 - 2.6 / s, h, fy(g.cubukL) + ' m', {});
    if (R.mOnlem) { z.PK(TP, [[-900, -1180], [L + 1180, -1180], [L + 1180, 3560], [-900, 3560]], { d: 1 }); z.T(L / 2 - 200, 3600, h, 'potansiyel düzenleme halkası: köşkten 1 m, en çok 50 cm derinde, 30x3,5 mm şerit', { al: 'c' }); }
    // işletme topraklaması
    if (bir) z.P(TP, [[L - 400, 1440], [L - 230, 1440], [L - 230, 1000], [L - 63, 1000]]).C(TP, L - 63, 1000, 25);
    else {
      var X = L + 1520, y; z.P(TP, [[L - 400, 1440], [X, 1440], [X, 700]]).L(TP, X, 560, X, -100).L(TP, X - 110, 650, X + 110, 750).L(TP, X - 110, 510, X + 110, 610); y = -100;
      var u = [[X, y], [X - 210, y - 364], [X + 210, y - 364]]; z.PK(TP, u); u.slice(0, Math.min(3, ni)).forEach(function (q) { z.C(TP, q[0], q[1], 75).C(TP, q[0], q[1], 38, true); });
      z.T(X + 330, y - 620, h, 'İŞLETME', { al: 'r', b: 1 }).T(X + 330, y - 620 - 2.7 / s, h, 'TOPR. ' + Math.min(3, ni) + ' ad.', { al: 'r', b: 1 }).T(X + 80, 900 + 5.2 / s, h, '1x' + islK(R), {}).T(X + 80, 900 + 2.6 / s, h, 'NYY', {}).T(X + 80, 900, h, '≥ 20 m', {});
    }
  }
  function topraklama(R, P) {
    var E = [], g = R.g, q = Cz(E, 0, 0, 1), dir = g.tip === 'direk', bir = R.dm || g.topTip === 'birlesik', oz = ozel(R), kz = (g.kazikL ? 'L 65x65x7 mm' : 'Ø' + fy(g.cubukCap) + ' mm') + ', ' + fy(g.cubukL) + ' m', s = !dir && g.koskL > 8000 ? 1 / 100 : 1 / 75, hesap = g.topCizim !== 'tip', nk = R.nk || (dir ? 3 : 6), ni = R.ni || 3, tab = dir ? 3 : 4;
    q.T(ICX + 4, H - 17, 3, 'TOPRAKLAMA PLANI', { b: 1 }).T(ICX + 4, H - 21.5, 2, dir ? 'Ölçek 1/75; kırık çizgili bölümler ölçeksizdir.' : (R.dm ? 'Dağıtım merkezi' : R.trs.length ? trYazi(R) : 'TR-1') + (g.koskTip ? ' ' + OG.koskAd(g.koskTip, R.dm) : '') + ' topraklama şeması, ölçeksiz');
    var kazik = function (z, x, y) { z.C(TP, x, y, 130).C(TP, x, y, 60, true); }, z, cx, cy, isX, isY;
    if (dir) {
      z = Cz(E, ICX + 92, H - 84, s); z.R(HT, -400, -400, 800, 800).L(HT, -400, -400, 400, 400).L(HT, -400, 400, 400, -400).T(0, 620, 2, 'Trafo direği', { al: 'c', b: 1 });
      [[4400, 0], [-4400, 0], [0, -4400]].slice(0, Math.min(3, nk)).forEach(function (k) { z.L(TP, Math.sign(k[0]) * 400, Math.sign(k[1]) * 400, k[0], k[1], { lw: 0.4 }); kazik(z, k[0], k[1]); });
      z.O(400, 350, 4400, 350, '4 m').K(-2200, 0, -3100, -1000, ['30x3,5 mm galvanizli şerit'], false).T(-4400, 350, 1.8, kz, { al: 'c' }).T(300, -4500, 1.8, kz); isX = 1500; isY = -1700; z.P(TP, [[400, -250], [900, -900]]);
      cx = 0; cy = 0; z.C(CR, 0, 0, 3000).T(450, 1900, 1.7, 'R = 3 m grobeton', {}).T(450, 1650, 1.7, '10 cm', {}); if (R.mOnlem) { z.C(TP, 0, 0, 1400).K(-990, 990, -2000, 2500, ['potansiyel düzenleme halkası', 'direkten 1 m, 50 cm derinde'], false); }
    } else {
      (oz ? toprGen : toprKosk)(E, R, kz, nk, ni, bir);
    }
    // işletme topraklaması
    if (!bir && dir) {
      var ix = isX, iy = isY; if (dir) { ix = 900; iy = -900; z.P(TP, [[900, -900], [5600, -900]]); } var kx = dir ? 5600 : ix, ky = dir ? -900 : isY;
      if (dir) { z.L(TP, 5500, -1100, 5700, -700).L(TP, 5650, -1100, 5850, -700).L(TP, 5750, -900, 7600, -900).T(3120, -800, 1.8, 'işletme: 1x' + islK(R) + ' mm² NYY'); z.O(400, -1500, 7600, -1500, 'en az 20 m'); ucgen(z, 7600, -900, 0); }
      else { z.L(TP, kx - 180, ky - 60, kx + 180, ky + 60).L(TP, kx - 180, ky - 180, kx + 180, ky - 60).L(TP, kx, ky - 120, kx, ky - 900); z.T(kx + 250, ky - 300, 1.8, '1x' + islK(R) + ' mm² NYY, en az 20 m'); ucgen(z, kx, ky - 900, 1); }
    }
    function ucgen(zz, x, y, alt) { var u = 2000, h = u * 0.866, p = alt ? [[x, y], [x - u / 2, y - h], [x + u / 2, y - h]] : [[x, y], [x + h, y + u / 2], [x + h, y - u / 2]]; zz.PK(TP, p, { lw: 0.4 }); p.slice(0, Math.min(3, ni)).forEach(function (k) { kazik(zz, k[0], k[1]); }); zz.T(alt ? x + u / 2 + 250 : x + h + 300, alt ? y - h + 200 : y + 250, 2, 'İŞLETME TOPRAKLAMASI', { b: 1 }).T(alt ? x + u / 2 + 250 : x + h + 300, alt ? y - h - 60 : y, 1.8, Math.min(3, ni) + ' x ' + kz).T(alt ? x + u / 2 + 250 : x + h + 300, alt ? y - h - 300 : y - 250, 1.8, 'ara 2 m'); }
    function kazikBag(zz, x, y) { zz.C(TP, x, y, 45, true); }
    // ilave kazık hattı (hesaba göre)
    var y0 = ICY + 116, qx = ICX + 6, ilk = nk - tab, ili = bir ? 0 : ni - 3; if (ilk > 0 || ili > 0) {
      var hat = function (yy, ad, k, nere) { q.T(qx, yy + 5, 1.9, ad + ': ' + k + ' ilave kazık, ' + fy(g.aralik) + ' m arayla, ' + f(k * g.aralik) + ' m şerit (' + nere + ' uzatılır)', { b: 1 }); q.L(TP, qx, yy, qx + 64, yy, { lw: 0.4 }).L(TP, qx + 64, yy - 2, qx + 67, yy + 2).L(TP, qx + 67, yy - 2, qx + 70, yy + 2).L(TP, qx + 69, yy, qx + 104, yy, { lw: 0.4 });[12, 34, 56, 92].forEach(function (d, i) { q.C(TP, qx + d, yy, 1.7).C(TP, qx + d, yy, 0.8, true).T(qx + d, yy - 4.6, 1.7, ['1', '2', '3', String(k)][i], { al: 'c' }); }); };
      if (ilk > 0) { hat(y0, 'Koruma', ilk, 'şeritten'); y0 -= 17; } if (ili > 0) hat(y0, 'İşletme', ili, 'üçgenden');
    }
    // alt sıra: kazık detayı, PDB detayı, tablo
    var d = Cz(E, ICX + 26, ICY + 72, 1 / 75); q.T(ICX + 4, ICY + 80, 2.2, 'KAZIK DETAYI (1/75)', { b: 1 }); d.L(HT, -1300, 0, 3600, 0, { lw: 0.35 }).L(CR, -1300, -500, 300, -500).R(TP, 0, -500 - g.cubukL * 1000, 90, g.cubukL * 1000).L(TP, 45, -500, 3400, -500, { lw: 0.4 }).T(-1300, 60, 1.7, '').O(-900, -500 - g.cubukL * 1000, -900, -500, fy(g.cubukL) + ' m').T(700, -430, 1.7, '30x3,5 mm şerit').T(1400, -240, 1.7, 'en az 50 cm').T(250, -1500, 1.7, g.kazikL ? 'L 65x65x7 mm' : 'Ø' + fy(g.cubukCap) + ' mm').T(250, -1760, 1.7, 'galvanizli');
    var bx = ICX + 86, by = ICY + 62; if (dir) q.T(bx, ICY + 80, 2.2, 'POTANSİYEL DENGELEME BARASI', { b: 1 }).R(KO, bx, by, 62, 6);
    var p200 = OG.trafolar(R).some(function (q) { return q.S > 1000; }) ? 240 : 120, bl = ['trafo gövdesi 1x95', 'parafudr 1x50', 'ayırıcı ve kol 1x50', 'pano gövdesi 1x50', 'direk 95 mm² çelik']; if (dir) bl.forEach(function (t, i) { var x = bx + 6 + 12.5 * i; q.C(TP, x, by + 3, 1).L(TP, x, by + 2, x, by - 6 - 4 * i).L(TP, x, by - 6 - 4 * i, bx + 66, by - 6 - 4 * i).T(bx + 67, by - 6.7 - 4 * i, 1.8, t + (/çelik/.test(t) ? '' : ' mm² Cu')); });
    if (dir) q.T(bx, by + 8, 1.8, 'direk dibinde, 30x5 mm bakır bara');
    else tablo(q, bx, ICY + 82, [66, 84], ['Bağlantı', 'İletken'], [[R.dm ? 'OG koruma topraklama barası' : 'OG ve AG koruma topraklama barası', '40x5 mm bakır'], ['Hücreler – OG barası', '1x95 mm² örgülü bakır ya da çelik'], ['Trafo gövdesi – OG barası', '1x' + p200 + ' mm² örgülü bakır'], ['Bara – topraklama şeridi', '1x95 mm² örgülü çelik'], ['Kapı ve panjurlar', '1x35 mm² NYY ya da esnek iletken'], ['Köşk içi ve dışı şerit', '30x3,5 mm galvanizli çelik'], [bir ? 'Trafo nötrü' : 'İşletme topraklaması', '1x' + islK(R) + ' mm² NYY']].filter(function (v) { return !(R.dm && /^Trafo/.test(v[0])); }), { ad: 'TOPRAKLAMA İLETKENLERİ', h: 1.7 });
    var sn = bir ? [[R.dm ? 'Koruma' : 'Birleşik', fy(Math.floor(R.reMax * 100) / 100) + ' Ω', f(R.RE, 2) + ' Ω', String(nk), String(R.nkHesap || '> 80')]] : [['Koruma', fy(Math.floor(R.reMax * 100) / 100) + ' Ω', f(R.RE, 2) + ' Ω', g.reOlcum > 0 ? 'ölçüldü' : String(nk), String(R.nkHesap || '> 80')], ['İşletme', '2 Ω', f(R.RB, 2) + ' Ω', g.rbOlcum > 0 ? 'ölçüldü' : String(ni), String(R.niHesap || '> 80')]];
    tablo(q, ICX + 4, ICY + 15, [40, 52, 52, 52, 68], ['Topraklama', 'Sınır direnç', 'Bu düzenin hesabı', 'Çizilen kazık', 'Hesaba göre kazık (ρ = ' + f(g.rho) + ' Ω·m)'], sn, { h: 1.8 });
    notlar(E, 'NOTLAR', ['Topraklama direnci ölçülür; sınır değer sağlanana kadar kazık ve şerit eklenir. Ölçüm tutanağı olmadan tesis işletmeye alınmaz.', 'Koruma topraklaması sınırı: toprak hatası ' + (g.tHata === 'uzun' ? 'uzun süreli' : fy(+g.tHata) + ' s') + ' için izin verilen dokunma gerilimi ' + f(R.Utp) + ' V, OG nötr direnci ' + fy(g.rn) + ' Ω.', R.dm ? 'Merkezde trafo olmadığından işletme topraklaması yapılmaz.' : bir ? 'Koruma ve işletme topraklaması birleşiktir.' : 'Koruma ile işletme topraklayıcıları arası en az 20 m olur; işletme iletkeni yalıtkan kabloyla ve boru içinde götürülür. İlave kazık hatları bu aralığı azaltmayacak yönde uzatılır.', 'Şerit en az 50 cm derinlikte döşenir; ekler çift cıvatalı klemens ya da termokaynakla yapılır, korozyona karşı korunur.', dir ? 'Direk, platform, ayırıcı kolu ve pano gövdesi koruma topraklamasına bağlanır.' : 'Köşk tavan donatısı da topraklanır. ' + 'Kapı, panjur, hücre, trafo gövdesi, tavan ve taban donatısı potansiyel dengeleme barasına bağlanır.', 'Toprak özdirenci yerinde ölçülerek hesap yenilenir.'].concat(R.mOnlem ? ['UE = ' + f(R.UE) + ' V, ' + (R.UE > 4 * R.Utp ? '4 x UTp sınırının üstündedir; direnç düşürülmeden kabul edilmez. ' : '2 x UTp ile 4 x UTp arasındadır. ') + 'M ek önlemi: ' + (dir ? 'direğin 1 m çevresinde' : 'köşkün 1 m dışında') + ', en çok 50 cm derinlikte potansiyel düzenleme halkası; ' + (dir ? 'ayırıcı kolu ve pano önünde yalıtkan zemin (grobeton).' : 'hücre ve pano önünde yalıtkan halı.')] : []));
    lejant(E, [LJ.kaz, LJ.ser, LJ.bn, LJ.top].concat(dir ? [] : [LJ.pdb]));
    return { ad: 'TOPRAKLAMA PLANI', kisa: 'Topraklama', olcek: dir ? '1/75' : '-', E: E };
  }

  // ------------------------------------------------------------ v213: dağıtım merkezi, çok trafolu merkez (Tip-2) ve Tip-3 köşk
  function ozel(R) { return R.g.tip === 'kosk' && (R.dm || (R.trs || []).length > 0 || /^[23]/.test(R.g.koskTip || '')); }
  function tip3(R) { return R.g.koskTip === '3' && !R.dm && !(R.trs || []).length; }
  function boy2T(S) { return S > 1000 ? 3200 : 2500; }
  function hucG3(h) { return /^(ol|ao|gt|ay)$/.test(h.tip) ? 750 : h.kesici ? 500 : h.tip === 'bos' ? 0 : 375; }   // gaz yalıtımlı hücrede temsilî genişlik, mm
  // merkezin parçaları: H = YG bölümü (2H), T = trafo + AG pano bölümü (2T), 3 = Tip-3
  function yerles(R) {
    if (tip3(R)) return [{ x: 0, L: R.g.koskL, tur: '3', R: R }]; var o = [{ x: 0, L: R.g.koskL, tur: 'H' }], x = R.g.koskL + 100;
    OG.trafolar(R).forEach(function (q, i) { var L = boy2T(q.S); o.push({ x: x, L: L, tur: 'T', R: q, no: i + 1 }); x += L + 1200; }); return o;
  }
  function merkezBoy(R) { if (!ozel(R)) return R.g.koskL; var Y = yerles(R), s = Y[Y.length - 1]; return s.x + s.L; }
  function tumCikis(R, ck) { return OG.trafolar(R).reduce(function (a, q, i) { return a.concat(cikislar(q, i ? q.ck : ck).c.filter(function (c) { return c && c.kablo; }).map(function (c) { c.tr = i + 1; return c; })); }, []); }
  function trYazi(R) { return OG.trafolar(R).map(function (q, i) { return 'TR-' + (i + 1) + ' ' + f(q.S) + ' kVA'; }).join(', '); }
  function kapi(z, x, w) { z.L(SY, x, 0, x, -w / 2).L(SY, x + w, 0, x + w, -w / 2); yay(z, x, 0, w / 2, -90, 0); yay(z, x + w, 0, w / 2, 180, 270); }
  function kapiOn(z, x, w, panjur) { z.R(SY, x, 60, w, 2300).L(SY, x + w / 2, 60, x + w / 2, 2360); if (panjur) [0, 1].forEach(function (i) { var px = x + 80 + i * w / 2, j; z.R(SY, px, 250, w / 2 - 160, 750); for (j = 1; j < 8; j++) z.L(SY, px, 250 + j * 94, px + w / 2 - 160, 250 + j * 94); }); z.F(KO, [[x + w / 2 - 420, 1500], [x + w / 2 - 180, 1500], [x + w / 2 - 300, 1710]]); }
  function trUst(z, tx, ty, en, boy) { z.R(SY, tx, ty, en, boy);[0.22, 0.5, 0.78].forEach(function (k) { z.C(SY, tx + en * 0.3, ty + boy * k, 85).C(SY, tx + en * 0.3, ty + boy * k, 35); });[0.16, 0.38, 0.6, 0.82].forEach(function (k) { z.C(SY, tx + en * 0.72, ty + boy * k, 45); }); }
  function hucOn(z, x, w, hh, h, bas) { z.R(SY, x, 0, w, hh).T(x + w / 2, hh * 0.1, 2, h.no, { al: 'c', b: 1 }); if (h.tip === 'bos') return; z.L(SY, x, hh * 0.62, x + w, hh * 0.62).L(SY, x, hh * 0.82, x + w, hh * 0.82).R(SY, x + w * 0.2, hh * 0.68, w * 0.6, 170).R(SY, x + w * 0.27, hh * 0.3, w * 0.46, 200); }

  function kosk2(R, P) {
    var E = [], g = R.g, q = Cz(E, 0, 0, 1), B = g.koskW, Hk = g.koskH, td = 800, Hu = Hk - td, Y = yerles(R), top = merkezBoy(R), dv = 120, HL = R.huc, hG = HL.map(hucG), hT = hG.reduce(function (a, b) { return a + b; }, 0), hd = 1400, hh = 2250, gerek = Math.ceil((hT + 2 * dv + 460) / 100) * 100, N = OG.trafolar(R).length;
    var ol = [75, 100, 125, 150].filter(function (o) { return (top + B) / o + 16 <= 252; })[0] || 200, s = 1 / ol, x0 = ICX + 14, yU = H - 40 - B * s, yA = yU - 27 - (Hu + 200) * s, yO = yA - td * s - 14 - (Hu + 200) * s, z, Tc = [];
    HL.forEach(function (h, i) { if (h.trafo) Tc.push(i); });
    q.T(ICX + 4, H - 17, 3, R.dm ? 'DAĞITIM MERKEZİ YERLEŞİM PLANI' : 'KÖŞK YERLEŞİM PLANI', { b: 1 }).T(ICX + 4, H - 21.5, 2, 'Ölçek 1/' + ol + '. ' + (R.dm ? 'YG bölümü ' + OG.koskAd(g.koskTip || '2D', true) + '.' : 'YG bölümü 2H, her trafo ve AG panosu kendi 2T bölümünde (TEDAŞ-MLZ/2020-069 EK-1B).') + ' Teçhizat ölçüleri temsilîdir.');
    // üst görünüş
    z = Cz(E, x0, yU, s); q.T(x0, H - 29.5, 2.3, 'ÜST GÖRÜNÜŞ (çatı alınmış)', { b: 1 }); var hx = Math.max(dv + 420, Y[0].L - dv - hT - 40), hX = []; hG.forEach(function (w) { hX.push(hx); hx += w; });
    Y.forEach(function (b, bi) {
      z.R(HT, b.x, 0, b.L, B).R(HT, b.x + dv, dv, b.L - 2 * dv, B - 2 * dv); z.O(b.x, -1050, b.x + b.L, -1050, f(b.L)); if (bi && bi < Y.length - 1) z.O(b.x + b.L, -1050, Y[bi + 1].x, -1050, f(Y[bi + 1].x - b.x - b.L));
      if (b.tur === 'H') {
        HL.forEach(function (h, i) { var w = hG[i], c = hX[i] + w / 2; z.R(SY, hX[i], B - dv - hd, w, hd).T(c, B - dv - hd / 2 + 1.6 / s, 2.2, h.no, { al: 'c', b: 1 }); sar(h.kisa, 1.3, w * s - 0.5).slice(0, 4).forEach(function (t, k) { z.T(c, B - dv - hd / 2 - (1.6 + k * 2.1) / s, 1.3, t, { al: 'c' }); }); });
        z.R(SY, dv + 30, B / 2 - 250, 350, 500).T(dv + 205, B / 2 - 60, 1.3, 'RED.', { al: 'c' }); kapi(z, dv + 350, 1200); if (b.L > 5000) kapi(z, b.L - dv - 1600, 1200);
      } else {
        var tr = TRO[b.R.S], tl = Math.min(tr[0], B - 500), tx = b.x + dv + (b.L - 2 * dv - 550 - tr[1]) / 2, ty = (B - tl) / 2, px = b.x + b.L - dv - 540; trUst(z, tx, ty, tr[1], tl); z.R(SY, px, dv + 150, 520, B - 2 * dv - 300).T(px + 260, B / 2, 1.5, 'AG', { al: 'c', b: 1 }).T(px + 260, B / 2 - 2.4 / s, 1.5, 'pano', { al: 'c' }).L(CR, px - 40, dv, px - 40, B - dv, { d: 1 });
        z.T(b.x + b.L / 2, -1050 - 4.4 / s, 1.9, 'TR-' + b.no + ', ' + f(b.R.S) + ' kVA', { al: 'c', b: 1 }); kapi(z, b.x + dv + (b.L - 2 * dv - 550 - 1300) / 2, 1300); z.L(SY, b.x + b.L, dv + 150, b.x + b.L + 500, dv + 150).L(SY, b.x + b.L, B - dv - 150, b.x + b.L + 500, B - dv - 150);
        var ci = Tc[b.no - 1]; if (ci != null) { var pr = hX[ci] + hG[ci] / 2, yy = B + 130 + 130 * (N - b.no + 1); z.P('AG_KABLO', [[pr, B - dv], [pr, yy], [tx + tr[1] * 0.3, yy], [tx + tr[1] * 0.3, ty + tl * 0.78]]); } z.L('AG_KABLO', tx + tr[1] * 0.72 + 50, ty + tl / 2, px, ty + tl / 2);
      }
    });
    z.T(Y[0].L / 2, -1050 - 4.4 / s, 1.9, 'YG bölümü', { al: 'c', b: 1 }); z.O(-250, 0, -250, B, f(B)); if (N) z.T(Y[0].L + 100, B + 200 + 130 * N, 1.5, 'YG kabloları, bölümler arasında kanalda');
    // A-A kesiti
    z = Cz(E, x0, yA, s); q.T(x0, yA + (Hu + 200) * s + 2, 2.3, 'A-A KESİTİ', { b: 1 }); z.L(HT, -500, 0, top + 500, 0, { lw: 0.35 });
    Y.forEach(function (b) {
      var c = Cz(E, z.X(b.x), yA, s); kabuk(c, b.L, Hu, dv); c.R(HT, 0, -td, b.L, td);
      if (b.tur === 'H') { HL.forEach(function (h, i) { hucOn(c, hX[i], hG[i], hh, h); }); c.R(SY, dv + 30, 900, 350, 500); }
      else { var tr = TRO[b.R.S], w = Math.max(tr[1], 900), ox = dv + (b.L - 2 * dv - 550 - w) / 2; trOn(c, ox, 0, w, tr[2]); c.R(SY, b.L - dv - 540, 0, 520, 2000).L(SY, b.L - dv - 540, 1500, b.L - dv - 20, 1500); }
    });
    z.O(-250, 0, -250, Hu, f(Hu)).O(-250, -td, -250, 0, f(td)); z.T(dv + 200, -td / 2 - 60, 1.6, 'tank / temel bölümü');
    // ön ve yan görünüş
    z = Cz(E, x0, yO, s); q.T(x0, yO + (Hu + 200) * s + 2, 2.3, 'ÖN GÖRÜNÜŞ', { b: 1 }); z.L(HT, -500, 0, top + 500, 0, { lw: 0.35 });
    Y.forEach(function (b) { var c = Cz(E, z.X(b.x), yO, s); kabuk(c, b.L, Hu, 0); if (b.tur === 'H') { kapiOn(c, dv + 350, 1200); if (b.L > 5000) kapiOn(c, b.L - dv - 1600, 1200); c.T(b.L / 2, Math.max(2420, Hu - 380), 2, R.dm ? 'DAĞITIM MERKEZİ' : 'YG', { al: 'c', b: 1 }); } else { kapiOn(c, dv + (b.L - 2 * dv - 550 - 1300) / 2, 1300, 1); c.T(b.L / 2, Math.max(2420, Hu - 380), 2, 'TR-' + b.no, { al: 'c', b: 1 }); } });
    var xy = x0 + top * s + 14, yz = Cz(E, xy, yO, s); kabuk(yz, B, Hu, 0); q.T(xy, yO + (Hu + 200) * s + 2, 2.3, 'YAN', { b: 1 }); if (N) kapiOn(yz, 400, B - 800); else { yz.R(SY, 700, Hu - 700, B - 1400, 500);[1, 2, 3, 4].forEach(function (n) { yz.L(SY, 700, Hu - 700 + n * 100, B - 700, Hu - 700 + n * 100); }); } yz.O(0, -260, B, -260, f(B));
    var sat = [['YG bölümü ' + OG.koskAd(g.koskTip || '2D', true), g.koskL + 'x' + B + 'x' + Hk], ['OG hücresi (' + HL.length + ' adet)', hG.filter(function (v, i, a) { return a.indexOf(v) === i; }).map(function (v) { return v + 'x' + hd + 'x' + hh; }).join(', ')]].concat(OG.trafolar(R).map(function (t, i) { return ['TR-' + (i + 1) + ' bölümü ' + (t.S > 1000 ? 'Tip-2T/B' : 'Tip-2T/A') + ', trafo ' + f(t.S) + ' kVA', boy2T(t.S) + 'x' + B + 'x' + Hk + ', trafo ' + TRO[t.S].join('x')]; }), [['Akü-redresör', '500x350x500']]);
    tablo(q, x0, yO - 9, [92, 92], ['Bölüm / teçhizat', 'Ölçü (mm) boy x en x yükseklik'], sat, { ad: 'BÖLÜMLER VE TEÇHİZAT (temsilî)', h: 1.7 });
    notlar(E, 'NOTLAR', ['Köşk TEDAŞ onaylı tip proje ve tip test raporuyla kullanılır; ölçüler imalatçının onaylı çizimiyle değiştirilir.'].concat(N > 1 ? ['Şartnamedeki Tip-2 bir YG ve bir trafo bölümünden oluşur; birden fazla 2T bölümü kullanımı için dağıtım şirketi ve imalatçı onayı alınır.', 'Trafo bölümleri arasında AG pano önü için 1.200 mm bırakılmıştır.'] : [], ['Kapılar dışa açılır, içeriden anahtarsız açılabilir olur. Her kapıya "Ölüm Tehlikesi" levhası konur.', 'Hücre önündeki işletme koridoru en az 800 mm olur; koridorda yalıtkan halı, manevra eldiveni ve ıstanka bulundurulur.'], N ? ['Trafo altında yağ toplama çukuru tüm yağı alacak hacimde yapılır.'] : [], ['Bölümler ortak koruma topraklamasına bağlanır (Topraklama planı).']));
    lejant(E, [LJ.kab, LJ.lev]);
    return { ad: R.dm ? 'DM YERLEŞİM PLANI' : 'KÖŞK YERLEŞİM PLANI', kisa: R.dm ? 'DM yerleşim' : 'Köşk yerleşim', olcek: '1/' + ol, E: E, sigmiyor: g.koskL < gerek, gerek: gerek, hesap: [['Hücrelerin toplam boyu', f(hT) + ' mm', hG.join(' + ') + ' mm'], ['Gereken YG bölümü boyu', 'en az ' + f(gerek) + ' mm', 'hücreler + 2 x ' + dv + ' duvar + redresör ve boşluk; seçilen ' + f(g.koskL) + ' mm', 'Teçhizat ölçüleri temsilî; imalatçı ölçüsüyle kesinleşir', 'varsayım'], ['Hücre önü koridoru', f(B - 2 * dv - hd) + ' mm', 'en az 800 mm olmalı', 'TEDAŞ-MLZ/2020-069 EK-1B']].concat(OG.trafolar(R).map(function (t, i) { return ['TR-' + (i + 1) + ' bölümü', f(boy2T(t.S)) + ' mm', t.S > 1000 ? 'Tip-2T/B, en çok 3.200 mm' : 'Tip-2T/A, en çok 2.500 mm', 'TEDAŞ-MLZ/2020-069 EK-1B']; }), [['Merkezin toplam boyu', f(top) + ' mm', N > 1 ? 'bölümler arası 1.200 mm boşluk dahil' : '']]) };
  }

  function kosk3(R, P) {
    var E = [], g = R.g, q = Cz(E, 0, 0, 1), L = g.koskL, B = g.koskW, Hk = g.koskH, td = 800, Hu = Hk - td, s = 1 / 50, dv = 100, x0 = ICX + 16, HL = R.huc.filter(function (h) { return h.tip !== 'bos'; }), w3 = HL.map(hucG3), wT = w3.reduce(function (a, b) { return a + b; }, 0), sig3 = B - 2 * dv - 500, tr = TRO[R.S], tl = Math.min(tr[0], B - 500), yU = H - 42 - B * s, x1 = dv + 1200, x2 = L - dv - 600, z = Cz(E, x0, yU, s), hh = 1900, hd = 850, y = B - dv - 40;
    q.T(ICX + 4, H - 17, 3, 'KÖŞK YERLEŞİM PLANI, TİP-3', { b: 1 }).T(ICX + 4, H - 21.5, 2, 'Gaz yalıtımlı, dışarıdan işletilen tek parça köşk (TEDAŞ-MLZ/2020-069 EK-1C). Ölçek 1/50; teçhizat ölçüleri temsilîdir.');
    q.T(x0, H - 29.5, 2.3, 'ÜST GÖRÜNÜŞ (çatı alınmış)', { b: 1 }); z.R(HT, 0, 0, L, B).R(HT, dv, dv, L - 2 * dv, B - 2 * dv).L(HT, x1, dv, x1, B - dv).L(HT, x2, dv, x2, B - dv);
    var kk = Math.min(1, (B - 2 * dv - 560) / Math.max(1, wT)); HL.forEach(function (h, i) { var w = w3[i] * kk; y -= w; z.R(SY, dv + 60, y, hd, w).T(dv + 60 + hd / 2, y + w / 2 - 40, 1.7, h.no, { al: 'c', b: 1 }); }); z.R(SY, dv + 60, dv + 30, 500, 350).T(dv + 310, dv + 170, 1.4, 'akü-red.', { al: 'c' });
    var tx = x1 + (x2 - x1 - tr[1]) / 2, ty = (B - tl) / 2; trUst(z, tx, ty, tr[1], tl); z.T(tx + tr[1] / 2, ty - 130, 1.7, f(R.S) + ' kVA', { al: 'c' }).R(SY, x2 + 40, dv + 150, 520, B - 2 * dv - 300).T(x2 + 300, B / 2, 1.7, 'AG', { al: 'c', b: 1 }).T(x2 + 300, B / 2 - 130, 1.7, 'pano', { al: 'c' });
    z.P('AG_KABLO', [[dv + 60 + hd, B - dv - 200], [x1 + 90, B - dv - 200], [x1 + 90, ty + tl * 0.78], [tx + tr[1] * 0.3 - 90, ty + tl * 0.78]]).L('AG_KABLO', tx + tr[1] * 0.72 + 50, ty + tl / 2, x2 + 40, ty + tl / 2); var kw = Math.min(1500, x2 - x1 - 150); kapi(z, x1 + (x2 - x1 - kw) / 2, kw);
    [[0, -1], [L, 1]].forEach(function (v) { z.L(SY, v[0], dv + 100, v[0] + v[1] * 550, dv + 100).L(SY, v[0], B - dv - 100, v[0] + v[1] * 550, B - dv - 100); }); z.O(dv, -950, x1, -950, f(x1 - dv)).O(x1, -950, x2, -950, f(x2 - x1)).O(x2, -950, L - dv, -950, f(L - dv - x2)); z.O(0, B + 150, L, B + 150, f(L)); z.O(-590, 0, -590, B, f(B));
    // kesit
    var xk = x0 + L * s + 42, yk = H - 42 - (Hu + 200) * s; z = Cz(E, xk, yk, s); q.T(xk, H - 38, 2.3, 'A-A KESİTİ', { b: 1 }); kabuk(z, L, Hu, dv); z.R(HT, 0, -td, L, td).L(HT, x1, 0, x1, Hu).L(HT, x2, 0, x2, Hu).L(HT, -500, 0, L + 500, 0, { lw: 0.35 }); z.R(SY, dv + 60, 0, hd, hh).L(SY, dv + 60, hh * 0.35, dv + 60 + hd, hh * 0.35).L(SY, dv + 60, hh * 0.75, dv + 60 + hd, hh * 0.75).T(dv + 60 + hd / 2, hh * 0.5, 1.7, 'YG', { al: 'c', b: 1 }); var tw = Math.max(tr[1], 900); trOn(z, x1 + (x2 - x1 - tw) / 2, 0, tw, tr[2]); z.R(SY, x2 + 40, 0, 520, 2000).L(SY, x2 + 40, 1500, x2 + 560, 1500); z.O(-250, 0, -250, Hu, f(Hu)).O(-250, -td, -250, 0, f(td)); z.T(x1 + 150, -td / 2 - 60, 1.6, 'tank / temel bölümü');
    // görünüşler
    var yG = Math.min(yk - td * s, yU - 24) - 14 - (Hu + 200) * s; z = Cz(E, x0, yG, s); kabuk(z, L, Hu, 0); q.T(x0 + L * s / 2, yG - 9, 2.3, 'ÖN GÖRÜNÜŞ', { al: 'c', b: 1 }); kapiOn(z, x1 + (x2 - x1 - kw) / 2, kw, 1); z.T(L / 2, Math.max(2420, Hu - 380), 2.2, 'TR-1', { al: 'c', b: 1 });
    [[x0 + L * s + 20, 'YAN, YG KAPISI'], [x0 + (L + B) * s + 40, 'YAN, AG KAPISI']].forEach(function (v) { z = Cz(E, v[0], yG, s); kabuk(z, B, Hu, 0); kapiOn(z, 250, B - 500); q.T(v[0] + B * s / 2, yG - 9, 2.3, v[1], { al: 'c', b: 1 }); });
    tablo(q, x0, yG - 14, [70, 60, 120], ['Bölüm / teçhizat', 'Ölçü (mm)', 'Şartname'], [['Köşk, Tip-3', L + 'x' + B + 'x' + Hk, 'boy 1000 kVA 4000, 1600 kVA 4350; en çok 2550 x 3700'], ['YG bölümü', f(x1 - dv), 'iç ölçü en az 1200'], ['Trafo bölümü', f(x2 - x1), 'iç ölçü en az ' + (R.S > 1000 ? '2250' : '1700')], ['AG bölümü', f(L - dv - x2), 'iç ölçü en az 550'], ['Trafo ' + f(R.S) + ' kVA', tr.join('x'), 'imalatçı ölçüsüyle kesinleşir'], ['Gaz yalıtımlı hücre dizisi', f(wT) + 'x' + hd + 'x' + hh, HL.map(function (h, i) { return h.no + ' ' + w3[i]; }).join(', ')]], { ad: 'ÖLÇÜLER', h: 1.7 });
    notlar(E, 'NOTLAR', ['Köşk TEDAŞ onaylı tip proje ve tip test raporuyla kullanılır; ölçüler imalatçının onaylı çizimiyle değiştirilir.', 'Bütün manevralar dışarıdan yapılır: YG hücrelerine ve AG panoya yan kapılardan, trafoya ön kapıdan ulaşılır.', 'Gaz yalıtımlı hücrelerde gaz basınç göstergesi bulunur; basınç düşükken manevra yapılmaz.', 'Her kapıya "Ölüm Tehlikesi" levhası konur; kapı önlerinde manevra için boşluk ve yalıtkan zemin bırakılır.', 'Trafo altında yağ toplama çukuru tüm yağı alacak hacimde yapılır.', 'Kapı, panjur ve bütün metal kısımlar potansiyel dengeleme barasına bağlanır.']);
    lejant(E, [LJ.kab, LJ.lev]);
    return { ad: 'KÖŞK YERLEŞİM PLANI', kisa: 'Köşk yerleşim', olcek: '1/50', E: E, dar3: wT > sig3 ? 'Tip-3 köşkün YG bölümüne yan yana en çok ' + f(sig3) + ' mm hücre sığar; seçilen hücreler ' + f(wT) + ' mm. Hücre azaltın ya da Tip-1 / Tip-2 seçin.' : '', hesap: [['YG hücrelerinin eni', f(wT) + ' mm', w3.join(' + ') + ' mm; sığan ' + f(sig3) + ' mm', 'Hücre ölçüleri temsilî; imalatçı ölçüsüyle kesinleşir', 'varsayım'], ['YG bölümü', f(x1 - dv) + ' mm', 'en az 1.200 mm', 'TEDAŞ-MLZ/2020-069 EK-1C'], ['Trafo bölümü', f(x2 - x1) + ' mm', 'en az ' + (R.S > 1000 ? '2.250' : '1.700') + ' mm', 'TEDAŞ-MLZ/2020-069 EK-1C'], ['AG bölümü', f(L - dv - x2) + ' mm', 'en az 550 mm', 'TEDAŞ-MLZ/2020-069 EK-1C']] };
  }

  // parça parça merkezlerde topraklama şeması
  function toprGen(E, R, kz, nk, ni, bir) {
    var g = R.g, Y = yerles(R), top = merkezBoy(R), B = g.koskW, isl = !bir && !R.dm, m = R.mOnlem ? 1500 : 500, s = Math.min(1 / 40, 98 / (B + 2 * m) , 250 / (top + 2 * m + (isl ? 2900 : 300))), o = R.mOnlem ? 550 : Math.max(500, 5 / s), z, h = 1.6, son = top + o; m = Math.max(m, o); z = Cz(E, ICX + 5 + m * s, 148 + (R.mOnlem ? 6 : 0) + m * s, s);
    z.PK(TP, [[-o, -o], [son, -o], [son, B + o], [-o, B + o]], { lw: 0.4 }); var K = [[-o, B + o], [son, B + o], [-o, -o], [son, -o]]; K.slice(0, Math.max(1, Math.min(4, nk))).forEach(function (k) { z.C(TP, k[0], k[1], 1.9 / s).C(TP, k[0], k[1], 0.9 / s, true); });
    z.T(-o + 3 / s, B + o + 1.4 / s, h, '30x3,5 mm galvanizli şerit, köşe kazıkları ' + kz); if (R.mOnlem) z.PK(TP, [[-m, -m], [top + m, -m], [top + m, B + m], [-m, B + m]], { d: 1 }).T(top / 2, -m - 3 / s, h, 'potansiyel düzenleme halkası: 1 m dışta, en çok 50 cm derinde', { al: 'c' });
    var bara = function (x, w, y, ad, alt) { z.R(KO, x, y, w, 1.6 / s); if (ad) z.T(x + w / 2, y + (alt ? -2.3 : 2.1) / s, 1.5, ad, { al: 'c' }); }, sayI = [];
    Y.forEach(function (b) {
      z.R(HT, b.x, 0, b.L, B).R(HT, b.x + 100, 100, b.L - 200, B - 200); var yb = 330, cx = b.x + b.L / 2;
      if (b.tur !== 'T') {
        var HL = R.huc, u3 = b.tur === '3', L0 = u3 ? 1200 : b.L - 240, G = HL.map(hucG), t = G.reduce(function (a, v) { return a + v; }, 0), k = Math.min(1, (L0 - (u3 ? 60 : 420)) / t), x = b.x + (u3 ? 130 : 480); bara(b.x + 160, u3 ? 1080 : b.L - 320, yb, 'YG koruma barası 40x5 Cu', 1);
        HL.forEach(function (q, n) { var w = G[n] * k, c = x + w / 2; z.R(SY, x, B * 0.42, w, B * 0.46).T(c, B * 0.62, Math.min(2.2, w * s * 0.5), q.no, { al: 'c', b: 1 }); if (q.tip !== 'bos') z.L(TP, c, B * 0.42, c, yb + 1.6 / s).C(TP, c, yb + 1.6 / s, 0.5 / s, true); x += w; }); z.L(TP, b.x + 300, yb, b.x + 300, -o).C(TP, b.x + 300, -o, 0.7 / s, true); if (!u3) { z.L(TP, b.x + b.L - 300, yb, b.x + b.L - 300, -o).C(TP, b.x + b.L - 300, -o, 0.7 / s, true); }
      }
      if (b.tur !== 'H') {
        var xT = b.tur === '3' ? b.x + 1350 : b.x + 160, xP = b.x + b.L - 640, tw = Math.min(TRO[b.R.S][1], xP - xT - 160), tcx = (xT + xP) / 2 - 40; trUst(z, tcx - tw / 2, B * 0.3, tw, B * 0.5); z.T(tcx, B * 0.84, 1.7, 'TR-' + (b.no || 1) + ' ' + f(b.R.S) + ' kVA', { al: 'c', b: 1 }); z.R(SY, xP, B * 0.3, 440, B * 0.5).T(xP + 220, B * 0.52, 1.4, 'AG', { al: 'c' });
        bara(xT, xP - xT + 440, yb, 'koruma barası', 1); z.L(TP, tcx - tw / 4, B * 0.3, tcx - tw / 4, yb + 1.6 / s).L(TP, xP + 110, B * 0.3, xP + 110, yb + 1.6 / s).L(TP, tcx, yb, tcx, -o).C(TP, tcx, -o, 0.7 / s, true);
        if (bir) z.P(TP, [[tcx + tw / 4, B * 0.3], [tcx + tw / 4, yb + 1.6 / s]]); else sayI.push([xP + 330, B * 0.8]);
      }
    });
    if (isl) {   // trafo nötrleri ortak işletme topraklamasına yalıtkan kabloyla gider
      var yi = B + m + (R.mOnlem ? 3 : 6.5) / s, X = top + m + Math.max(1200, 9 / s); sayI.forEach(function (p) { z.L(TP, p[0], p[1], p[0], yi, { d: 1 }).C(TP, p[0], yi, 0.6 / s, true); }); z.L(TP, sayI[0][0], yi, X, yi, { d: 1 }).L(TP, X, yi, X, B * 0.55, { d: 1 }); z.T(X - 2 / s, yi + 1.2 / s, h, (sayI.length > 1 ? 'işletme (ortak) ' : 'işletme ') + '1x' + OG.islK(R) + ' mm² NYY, boru içinde, en az 20 m', { al: 'r' });
      var u = 8 / s, p3 = [[X, B * 0.55], [X - u / 2, B * 0.55 - u], [X + u / 2, B * 0.55 - u]]; z.PK(TP, p3); p3.slice(0, Math.min(3, ni)).forEach(function (q) { z.C(TP, q[0], q[1], 1.5 / s).C(TP, q[0], q[1], 0.7 / s, true); }); z.T(X, B * 0.55 - u - 5 / s, h, 'İŞLETME', { al: 'c', b: 1 }).T(X, B * 0.55 - u - 8 / s, h, Math.min(3, ni) + ' kazık', { al: 'c' });
    }
  }

  // ------------------------------------------------------------ 6. kablo kanalı
  function capAg(S) { return S >= 240 ? 62 : S >= 185 ? 56 : S >= 150 ? 51 : S >= 120 ? 47 : S >= 95 ? 43 : S >= 70 ? 38 : S >= 50 ? 33 : S >= 35 ? 30 : S >= 25 ? 27 : 22; }   // yaklaşık dış çap, mm
  function kanal(R, P, ck) {
    var E = [], g = R.g, q = Cz(E, 0, 0, 1), s = 1 / 20, C = tumCikis(R, ck), og = R.dm || !!R.ogKesit, okS = R.ogKesit || 240, dog = og ? Math.round((26 + Math.sqrt(okS) * 1.13) * 2.15) : 0, dag = C.length ? C.reduce(function (a, c) { for (var i = 0; i < c.adet; i++) a.push(capAg(c.S)); return a; }, []) : [capAg((R.kablo || {}).S || 120)];
    q.T(ICX + 4, H - 17, 3, 'KABLO KANALI DETAYLARI', { b: 1 }).T(ICX + 4, H - 21.5, 2, 'Ölçek 1/20');
    var gen2 = function (D) { var t = 140; D.forEach(function (d, i) { t += d + (i ? Math.max(70, d, D[i - 1]) : 0); }); return Math.max(400, Math.ceil(t / 100) * 100); };
    var kes = function (ox, oy, ad, w, h, satir, yol) {   // satir: [{D:[çap], ad, uc}] alttan üste
      var z = Cz(E, ox, oy, s), y = -h, i; q.T(ox + w * s / 2, oy + 9, 2.3, ad, { al: 'c', b: 1 }); z.L(HT, -260, 0, w + 260, 0, { lw: 0.35 }).R(HT, 0, -h, w, h); if (yol) { z.R(CR, -260, -150, w + 520, 150); for (i = 0; i < 8; i++) z.L(CR, -260 + i * (w + 520) / 8, -150, -260 + (i + 1) * (w + 520) / 8, 0); }
      satir.forEach(function (st) { var D = st.D, t = D.reduce(function (a, d, j) { return a + d + (j ? Math.max(70, d, D[j - 1]) : 0); }, 0), x = (w - t) / 2, dm = Math.max.apply(null, D); z.L(CR, 0, y + 100, w, y + 100, { d: 1 }); D.forEach(function (d, j) { if (j) x += Math.max(70, d, D[j - 1]); var r = d / 2; if (yol) z.C(SY, x + r, y + 100 + 55, 55).C('AG_KABLO', x + r, y + 100 + 26, 25); if (st.uc) { var rr = d / 4.3; z.C('AG_KABLO', x + r - rr, y + 100 + rr, rr).C('AG_KABLO', x + r + rr, y + 100 + rr, rr).C('AG_KABLO', x + r, y + 100 + rr * 2.73, rr); } else if (!yol) z.C('AG_KABLO', x + r, y + 100 + r, r); x += d; }); var yk = y + 100 + (yol ? 110 : dm) + 100; z.L(CR, 0, yk, w, yk, { d: 1 }); z.K(w * 0.8, y + 100 + dm / 2, w + 330, y + 100 + dm / 2 + 20, [st.ad]); z.R(KO, 40, yk, w - 80, 50); z.K(w * 0.9, yk + 25, w + 330, yk + 130, ['tuğla / plaka']); y = yk + 50; });
      z.K(w * 0.9, -h + 50, w + 330, -h - 20, ['elenmiş kum 10 + 10 cm']); if (y + 150 < -200) z.L(KO, 30, -300, w - 30, -300, { lw: 0.5, d: 1 }).K(w * 0.9, -300, w + 330, -270, ['ikaz bandı']); z.K(w * 0.9, -190, w + 330, -110, yol ? ['yol kaplaması ve', 'stabilize dolgu'] : ['sıkıştırılmış dolgu']); z.O(0, -h - 160, w, -h - 160, 'G = ' + f(w / 10) + ' cm'); z.O(-330, -h, -330, 0, f(h / 10) + ' cm');
    };
    var ogT = og ? { D: [dog], ad: 'OG 3x(1x' + okS + (R.siper ? '/' + R.siper : '') + ') üçgen demet', uc: 1 } : null, agT = { D: dag.slice(0, 6), ad: C.length ? 'AG kabloları (' + Math.min(6, dag.length) + ' adet)' : 'AG kablosu' }, y1 = H - 46, y2 = H - 150, yer = [[ICX + 26, y1], [ICX + 158, y1], [ICX + 26, y2], [ICX + 158, y2]], n = 0, T = [], koy = function (ad, w, h, st, yol, ac) { var p = yer[n++]; kes(p[0], p[1], ad, w, h, st, yol); T.push([ad, f(w / 10), f(h / 10), ac]); };
    if (og) koy('TİP-1  OG KABLO KANALI', gen2([dog]), 1000, [ogT], false, R.dm ? 'tek fider' : 'merkez besleme kablosu');
    if (R.dm) { koy('TİP-2  İKİ OG FİDERİ', gen2([dog, dog]), 1000, [{ D: [dog, dog], ad: 'iki OG fideri, üçgen demet', uc: 1 }], false, 'çıkış fiderleri yan yana'); koy('TİP-3  İKİ KATLI OG KANALI', gen2([dog, dog]), 1300, [{ D: [dog, dog], ad: 'OG fiderleri, alt sıra', uc: 1 }, { D: [dog, dog], ad: 'OG fiderleri, üst sıra', uc: 1 }], false, 'merkez çıkışı, dört fidere kadar'); } else {
    koy('TİP-2  AG KABLO KANALI', gen2(agT.D), 800, [agT], false, 'pano çıkış kabloları' + (dag.length > 6 ? '; ' + dag.length + ' kablo, ' + Math.ceil(dag.length / 6) + ' ayrı kanal' : ''));
    koy('TİP-3  AG YOL GEÇİŞİ', gen2(agT.D.map(function () { return 110; })), 1000, [{ D: agT.D.map(function () { return 110; }), ad: 'Ø110 mm boru içinde AG' }], true, 'araç geçen yol, boru içinde');
    if (og) koy('TİP-4  OG VE AG BİRLİKTE', Math.max(gen2([dog]), gen2(agT.D)), 1200, [ogT, agT], false, 'OG altta, AG üstte');
    }
    tablo(q, ICX + 4, ICY + 42, [70, 34, 34, 126], ['Kanal tipi', 'Genişlik (cm)', 'Derinlik (cm)', 'Kullanıldığı yer'], T, { ad: 'KANAL ÖLÇÜLERİ', h: 1.9 });
    notlar(E, 'NOTLAR', ['Kanal genişliği G = kablo çapları + aralıklar + 2 x 7 cm; 10 cm\'lik dilime yuvarlanır. Kablo dış çapı 7 cm\'yi geçerse aralık kablo çapı kadar alınır.', 'Bir AG kanalına en çok 6 kablo konur; kablolar arası açıklık en az bir kablo çapıdır (akım taşıma hesabı bu dizilişe göredir).', 'Araç geçen yolda derinlik en az 1 m, karayolu, demiryolu ve su kanalı altında koruyucunun üstü en az 1,5 m derinde olur.', 'Kablo, elenmiş kum yatağa serilir; üstü kum ve tuğla ya da plaka ile örtülür, ikaz bandı çekilir.', 'Boru içindeki geçişlerde boru çapı kablo dış çapının en az 1,5 katıdır; boş boru ağızları kapatılır.', 'Gaz, su, kanalizasyon ve haberleşme hatlarına yaklaşma ve kesişme mesafeleri ilgili yönetmeliğe göre uygulanır.', 'Kablo dış çapları yaklaşıktır; imalatçı değerleriyle kontrol edilir.']);
    lejant(E, (og ? [LJ.ogd] : []).concat([LJ.kab, LJ.ibn, LJ.tug, LJ.bor]));
    return { ad: 'KABLO KANALI DETAYLARI', kisa: 'Kablo kanalı', olcek: '1/20', E: E, hesap: T.map(function (q) { return [q[0].replace(/\s+/g, ' '), 'genişlik ' + q[1] + ' cm, derinlik ' + q[2] + ' cm', q[3]]; }).concat([['Genişlik kuralı', 'çaplar + aralıklar + 2 x 7 cm', 'kablo arası 7 cm, 10 cm\'lik dilime yuvarlanır; kablo çapları yaklaşık', 'Onaylı projedeki kanal notları', 'varsayım']]) };
  }

  // ------------------------------------------------------------ takım
  function takim(R, G) {
    if (!R || R.eksik) return []; G = G || {}; var P = {}, k; for (k in ATR) P[k] = G[k] != null && G[k] !== '' ? String(G[k]) : ATR[k]; P.bagAd = G.bagAd || ''; P.yapiAd = G.yapiAd || ''; if (!P.isAdi) P.isAdi = [P.il, P.ilce, P.mahalle].filter(Boolean).join(' ') + (P.il ? ' ' : '') + (G.ad || '') + (R.dm ? ' dağıtım merkezi projesi' : ' ' + OG.trafolar(R).map(function (q) { return f(q.S); }).join(' + ') + ' kVA trafo merkezi projesi'); P.isAdi = P.isAdi.trim();
    var L = [vaziyet(R, P, G.vaz, G.ck), ygTekHat(R, P), null, R.g.tip === 'direk' ? direk(R, P) : tip3(R) ? kosk3(R, P) : ozel(R) ? kosk2(R, P) : kosk(R, P), topraklama(R, P), kanal(R, P, G.ck)], TUR = ['vaz', 'yg', 'ag', 'yer', 'top', 'kan']; L.forEach(function (q, i) { if (q) q.tur = TUR[i]; });
    var TRL = OG.trafolar(R); TRL.forEach(function (q, i) { q.trNo = i + 1; }); L = L.slice(0, 2).concat(TRL.map(function (q, i) { var p = agTekHat(q, P, i ? q.ck : G.ck, TRL.length > 1); p.tur = 'ag'; return p; }), L.slice(3)); var LY = L.filter(function (q) { return q.tur === 'yer'; })[0];
    L.kont = []; var v0 = L[0], uk0 = function (ad, a) { L.kont.push({ sev: 'UYARI', ad: ad, acik: a, kaynak: 'TEDAŞ Proje Onay Usul ve Esasları 2016/1 md. 7.2 (paftalar ve hesaplar uyumlu olmalı)' }); };
    if (!v0.temsil) {
      if (R.ogKesit && (R.g.ogL < v0.ogU - 0.5 || R.g.ogL > v0.ogU * 1.15 + 25)) uk0('Plan – hesap uyumu', 'YG kablosu hesapta ' + f(R.g.ogL) + ' m, plandaki güzergâh ' + f(v0.ogU) + ' m. Kablo boyu güzergâhtan kısa olamaz, iniş-çıkış payından çok da uzun olmamalı.');
      if (!R.dm && v0.enL && v0.enL < v0.agU - 0.5) uk0('Plan – hesap uyumu', 'En yüklü AG kablosu ' + f(v0.enL) + ' m, plandaki AG güzergâhı ' + f(v0.agU) + ' m.');
      if (!R.dm && R.g.topTip !== 'birlesik') { if (v0.isl == null) uk0('İşletme topraklaması yeri', 'Vaziyet planında işletme topraklamasının yeri işaretlenmedi.'); else if (v0.isl < 20) L.kont.push({ sev: 'KRİTİK', ad: 'İşletme topraklaması yeri', acik: 'Planda trafoya ' + f(v0.isl, 1) + ' m; koruma topraklamasından en az 20 m uzakta olmalı.', kaynak: 'Elektrik Tesislerinde Topraklamalar Yönetmeliği' }); }
      if (v0.dis.length) uk0('Parsel sınırı', v0.dis.join(', ') + ' parselin dışında. Kendi parselinizde değilse yer teslimi ya da geçiş hakkı belgesi gerekir.');
    } else uk0('Vaziyet planı', 'Parsel yüklenmedi; vaziyet planı temsilî. Bu haliyle onaya sunulamaz.');
    var KT = OG.KOSK[R.g.koskTip]; if (R.g.tip === 'kosk' && KT) { var ks = 'TEDAŞ-MLZ/2020-069 EK-1' + { 1: 'A', 2: 'B', 3: 'C' }[R.g.koskTip[0]], enc = R.g.koskTip === '3' && R.S <= 1000 ? 4000 : KT[1], kr = function (sev, ad, a) { L.kont.push({ sev: sev, ad: ad, acik: a, kaynak: ks }); };
      if (R.g.koskL > enc) kr('KRİTİK', 'Köşk tipi', OG.koskAd(R.g.koskTip, R.dm) + ' en çok ' + f(enc) + ' mm olabilir, girilen ' + f(R.g.koskL) + ' mm. Üst tipi seçin.');
      if (R.g.koskW > 2550) kr('KRİTİK', 'Köşk eni', 'Dıştan dışa en çok 2.550 mm olabilir.'); if (R.g.koskH > 3700) kr('KRİTİK', 'Köşk yüksekliği', 'Tank/temel bölümüyle en çok 3.700 mm olabilir.');
      if (R.g.koskW - 240 < 2300) kr('UYARI', 'Köşk eni', 'İç genişlik en az 2.300 mm olmalı; 120 mm duvarla dış en 2.540 mm ve üstü gerekir.'); if (R.g.koskH < 3500) kr('UYARI', 'Köşk yüksekliği', 'İç yükseklik en az 2.650 mm, tank en az 690 mm olmalı.');
    }
    if (LY.dar3) L.kont.push({ sev: 'KRİTİK', ad: 'Tip-3 köşk', acik: LY.dar3, kaynak: 'TEDAŞ-MLZ/2020-069 EK-1C' });
    if (tip3(R) && R.g.yalitim !== 'gaz') L.kont.push({ sev: 'KRİTİK', ad: 'Tip-3 köşk', acik: 'Tip-3 yalnız gaz yalıtımlı hücreyle kurulur. Hücre yalıtımını “gaz” seçin.', kaynak: 'TEDAŞ-MLZ/2020-069 EK-1C' });
    if (R.g.tip === 'kosk' && !R.dm && R.trs.length && !/^2/.test(R.g.koskTip)) L.kont.push({ sev: /^[13]/.test(R.g.koskTip) ? 'KRİTİK' : 'UYARI', ad: 'Köşk tipi', acik: 'Tip-1 ve Tip-3 tek trafo içindir. Birden fazla trafoda YG bölümü 2H, her trafo ayrı 2T bölümünde çizildi; köşk tipini Tip-2H seçin.', kaynak: 'TEDAŞ-MLZ/2020-069 EK-1B' });
    if (R.dm && /^[13]/.test(R.g.koskTip)) L.kont.push({ sev: 'UYARI', ad: 'Köşk tipi', acik: 'Dağıtım merkezinde trafo bölümü yoktur; Tip-2H (YG bölümü) seçin.', kaynak: 'TEDAŞ-MLZ/2020-069 EK-1B' });
    if (LY.sigmiyor) L.kont.push({ sev: 'KRİTİK', ad: 'Köşk boyu', acik: 'Hücreler köşke sığmıyor; en az ' + f(LY.gerek) + ' mm gerekir.', kaynak: '' });
    L.forEach(function (q, i) { q.no = i + 1; var A = []; antet(A, P, q.ad, q.olcek, i + 1, L.length); q.E = A.concat(q.E); });
    return L;
  }
  // bütün paftalar tek çizimde yan yana (DXF)
  function yanYana(L) { var E = []; L.forEach(function (p, i) { var dx = i * (W + 30); p.E.forEach(function (e) { var c = Object.assign({}, e); ['x', 'x1', 'x2', 'cx'].forEach(function (k) { if (c[k] != null) c[k] += dx; }); if (c.p) c.p = c.p.map(function (q) { return [q[0] + dx, q[1]]; }); E.push(c); }); }); return E; }
  var api = { takim: takim, yanYana: yanYana, cikislar: cikislar, merkezBoy: merkezBoy, ATR: ATR, W: W, H: H, ic: { Cz: Cz, sar: sar, gen: gen, antet: antet, notlar: notlar, lejant: lejant, tablo: tablo, trafo: trafo, kesici: kesici, yukAy: yukAy, at: at, topr: topr, paraf: paraf, ok: ok, LJ: LJ, ICX: ICX, ICY: ICY, ICW: ICW, ICH: ICH, AX: AX } };
  if (typeof module !== 'undefined') module.exports = api; else root.TuelsanOGPafta = api;
})(typeof window !== 'undefined' ? window : this);
