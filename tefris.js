/* Tefriş tanıma (v245): mutfakta tezgâh, evye, ocak; banyoda küvet, duş ve öbür vitrifiye. Önce blok adı (DXF / DWG), sonra çizim biçimi. Bulunan yerler dairekur.js'te cihaz ve priz
   yerine, odaeksik.js'te EİTY md. 63 denetimine (küvet ve duş teknesinin kenarından 60 cm içinde priz ve anahtar olmaz) girer. DOM'suz; Node'da da çalışır. */
(function (root) {
  'use strict';
  var nd = typeof module !== 'undefined' && module.exports, KORUMA = 0.6;   // EİTY md. 63
  function Kt() { return nd ? require('./kat.js') : root.TuelsanKat; }
  function Dz() { return nd ? require('./tesisat_duzen.js') : root.TuelsanDuzen; }
  function Dk() { return nd ? require('./dairekur.js') : root.TuelsanDaireKur; }
  var AD = { tezgah: 'tezgâh', evye: 'evye', ocak: 'ocak', kuvet: 'küvet', dus: 'duş', makine: 'çamaşır makinesi', diger: 'vitrifiye' };
  var BLOK = [['kuvet', /küvet|kuvet|bath ?tub|\btub\b|jakuzi|jacuzzi/], ['dus', /\bdu[şs]|du[şs]akabin|shower/], ['evye', /evye|eviye|sink|bula[şs][ıi]k tekne/], ['ocak', /\bocak|set ?[üu]st|cook|stove|\bhob\b|range/], ['makine', /[çc]ama[şs][ıi]r|wash/], ['diger', /klozet|lavabo|bide|pisuvar|toilet|\bwc\b|basin|vitrifiye|hela/]];
  function kucuk(s) { return String(s || '').replace(/İ/g, 'i').replace(/I/g, 'ı').toLocaleLowerCase('tr').replace(/[_\-.]+/g, ' '); }
  function blokTur(ad) { var a = kucuk(ad); for (var i = 0; i < BLOK.length; i++) if (BLOK[i][1].test(a)) return BLOK[i][0]; return ''; }
  // mimariHazirla için: çizimdeki tefriş blokları, metre ve plan kökeninde kutu olarak [{ t, x1, y1, x2, y2 }]
  function bloklar(geo, f, x0, y0) {
    var T = (geo.semboller || []).map(function (s) { return blokTur(s.ad); }); if (!T.some(Boolean)) return []; var K = {};
    (geo.cizgiler || []).forEach(function (c) { var i = c[5], n = 0; while (i >= 0 && !T[i] && n++ < 6) i = geo.semboller[i].ust; if (!(i >= 0) || !T[i]) return; var k = K[i] = K[i] || { t: T[i], x1: 1e9, y1: 1e9, x2: -1e9, y2: -1e9 }; [[c[0], c[1]], [c[2], c[3]]].forEach(function (p) { var x = (p[0] - x0) * f, y = (p[1] - y0) * f; k.x1 = Math.min(k.x1, x); k.x2 = Math.max(k.x2, x); k.y1 = Math.min(k.y1, y); k.y2 = Math.max(k.y2, y); }); });
    return Object.keys(K).map(function (i) { var k = K[i]; ['x1', 'y1', 'x2', 'y2'].forEach(function (a) { k[a] = +k[a].toFixed(3); }); return k; }).filter(function (k) { var a = Math.min(k.x2 - k.x1, k.y2 - k.y1), b = Math.max(k.x2 - k.x1, k.y2 - k.y1); return a > 0.2 && b < 3; }).slice(0, 400);
  }
  function uzak(k, p) { return Math.hypot(Math.max(k.x1 - p.x, 0, p.x - k.x2), Math.max(k.y1 - p.y, 0, p.y - k.y2)); }   // kutuya uzaklık

  // Mo: çizimin bütün çizgileri (kapalı katmanlar dahil), Mi: temizlenmiş mimari. Dönüş: { oda.i: { ad, tezgah: [duvar yüzü noktası], L: [{ t, x1, y1, x2, y2 }] } }
  function bul(Mo, Mi) {
    Mo = Mo || Mi; if (Mi._tefris && Mi._tefris.Mo === Mo) return Mi._tefris.R;
    var K = Kt(), D = Dz(), Dt = Dk(), R = {}, O = K.odalar(Mi).filter(function (o) { return /^(mutfak|banyo|wc|camasir)$/.test(Dt.tur(o.isim)); }), KP = O.length ? D.kapilar(Mi) : [], DV = K.duvarlar(Mi), yasak = (Mo.katmanlar || []).map(function (k) { return /^(olcu|tarama|yazi|aks)$/.test(K.katmanKategori(k.ad)); }), M = Mo.mob || [];
    O.forEach(function (o) {
      var mut = Dt.tur(o.isim) === 'mutfak', Y = Dt.yuzler(Mi, o, true), gir = function (x, y) { return x > o.x1 - 0.3 && x < o.x2 + 0.3 && y > o.y1 - 0.3 && y < o.y2 + 0.3 && D.odaNo(Mi, x, y, 1) === o.i; }, S = [], L = [], sg = Mo.seg;
      // odanın içindeki, duvar çizgisi ve kapı kanadı olmayan çizgiler
      for (var i = 0; i < sg.length; i += 5) {
        if (yasak[sg[i + 4]]) continue; var a = [sg[i], sg[i + 1]], b = [sg[i + 2], sg[i + 3]], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (!gir(mx, my)) continue;
        if (DV.some(function (w) { var ux = (w[2] - w[0]) / w[4], uy = (w[3] - w[1]) / w[4]; return [a, b].every(function (p) { var dx = p[0] - w[0], dy = p[1] - w[1], t = dx * ux + dy * uy; return Math.abs(-dx * uy + dy * ux) < 0.02 && t > -0.1 && t < w[4] + 0.1; }); })) continue;
        if (KP.some(function (d) { return d.kanatAlan && Math.hypot(mx - d.kanatAlan.c[0], my - d.kanatAlan.c[1]) < d.kanatAlan.r + 0.04 && [a, b].every(function (p) { return Math.hypot(p[0] - d.kanatAlan.c[0], p[1] - d.kanatAlan.c[1]) < d.kanatAlan.r + 0.06; }) || Math.abs((mx - d.x) * d.nx + (my - d.y) * d.ny) < d.t / 2 + 0.05 && Math.abs((mx - d.x) * d.ux + (my - d.y) * d.uy) < d.w / 2 + 0.05; })) continue;
        S.push([a[0], a[1], b[0], b[1]]);
      }
      M.forEach(function (k) { if (gir((k.x1 + k.x2) / 2, (k.y1 + k.y2) / 2)) L.push({ t: k.t, x1: k.x1, y1: k.y1, x2: k.x2, y2: k.y2, blok: true }); });
      S = S.filter(function (s) { return !L.some(function (k) { return [[s[0], s[1]], [s[2], s[3]]].every(function (p) { return p[0] > k.x1 - 0.02 && p[0] < k.x2 + 0.02 && p[1] > k.y1 - 0.02 && p[1] < k.y2 + 0.02; }); }); });
      var tez = mut ? tezgah(Y, S) : [], C = kume(S);
      if (mut) mutfak(C, S, L, Y, o); else if (Dt.tur(o.isim) !== 'wc') banyo(C, S, L, Y, o); C.forEach(function (c) { var g = c.x2 - c.x1, h = c.y2 - c.y1; if (!c.al && !mut && Math.min(g, h) > 0.25 && Math.max(g, h) < 1.2) L.push(kutu(c, 'diger')); });
      R[o.i] = { ad: o.isim, tezgah: tez, L: L };
    });
    try { Object.defineProperty(Mi, '_tefris', { value: { Mo: Mo, R: R }, enumerable: false, configurable: true }); } catch (e) { } return R;
  }
  function kutu(c, t) { return { t: t, x1: +c.x1.toFixed(3), y1: +c.y1.toFixed(3), x2: +c.x2.toFixed(3), y2: +c.y2.toFixed(3) }; }
  // duvar yüzüne paralel, 45–75 cm önündeki çizgi tezgâhın ön kenarıdır; önünde bu çizgi olan duvar noktaları (toplam en az 1 m)
  function tezgah(Y, S) {
    var out = []; Y.forEach(function (g) { var ek = g.n[0] ? 1 : 0, c = [], K = []; S.forEach(function (s) { if (Math.abs(s[ek ? 0 : 1] - s[ek ? 2 : 3]) > 0.02) return; var a = Math.min(s[ek], s[ek + 2]), b = Math.max(s[ek], s[ek + 2]), d = (s[1 - ek] - g.L[0][ek ? 'x' : 'y']) * g.n[1 - ek]; if (b - a < 0.35 || d < 0.45 || d > 0.75) return; K.push([a, b]); });
      if (!K.length) return; g.L.forEach(function (p) { if (K.some(function (k) { return p.t > k[0] - 0.02 && p.t < k[1] + 0.02; })) c.push(p); }); if (c.length >= 5) out = out.concat(c); });
    return out.length >= 9 ? out : [];
  }
  // uç uca değen çizgiler tek parça sayılır
  function kume(S) {
    var P = S.map(function (_, i) { return i; }), bul = function (i) { while (P[i] !== i) i = P[i] = P[P[i]]; return i; }, H = {}, C = {};
    S.forEach(function (s, i) { [[s[0], s[1]], [s[2], s[3]]].forEach(function (p) { var a = Math.round(p[0] / 0.02), b = Math.round(p[1] / 0.02); for (var x = -1; x <= 1; x++) for (var y = -1; y <= 1; y++) { var k = (a + x) + ':' + (b + y); if (H[k] != null) P[bul(i)] = bul(H[k]); } H[a + ':' + b] = i; }); });
    S.forEach(function (s, i) { var k = bul(i), c = C[k] = C[k] || { x1: 1e9, y1: 1e9, x2: -1e9, y2: -1e9, s: [] }; c.s.push(s); c.x1 = Math.min(c.x1, s[0], s[2]); c.x2 = Math.max(c.x2, s[0], s[2]); c.y1 = Math.min(c.y1, s[1], s[3]); c.y2 = Math.max(c.y2, s[1], s[3]); });
    return Object.keys(C).map(function (k) { var c = C[k], w = c.x2 - c.x1, h = c.y2 - c.y1, x = (c.x1 + c.x2) / 2, y = (c.y1 + c.y2) / 2, r = (w + h) / 4; c.cap = c.s.length >= 6 && w > 0.02 && Math.abs(w - h) < 0.15 * Math.max(w, h) + 0.02 && c.s.every(function (s) { return Math.abs(Math.hypot(s[0] - x, s[1] - y) - r) < r * 0.15 + 0.012; }) ? r * 2 : 0; return c; });
  }
  function icinde(a, b, pay) { return a !== b && a.x1 >= b.x1 - pay && a.x2 <= b.x2 + pay && a.y1 >= b.y1 - pay && a.y2 <= b.y2 + pay; }
  function mutfak(C, S, L, Y, o) {
    var D = C.filter(function (c) { return c.cap >= 0.09 && c.cap <= 0.32; }), v = {};   // ocak gözleri: birbirine yakın en az üç daire
    D.forEach(function (c, i) { if (v[i]) return; var G = D.filter(function (d) { return Math.abs(d.x1 + d.x2 - c.x1 - c.x2) < 1.5 && Math.abs(d.y1 + d.y2 - c.y1 - c.y2) < 1; }), k = { x1: 1e9, y1: 1e9, x2: -1e9, y2: -1e9 }; if (G.length < 3) return; G.forEach(function (d) { v[D.indexOf(d)] = 1; d.al = 1; k.x1 = Math.min(k.x1, d.x1); k.y1 = Math.min(k.y1, d.y1); k.x2 = Math.max(k.x2, d.x2); k.y2 = Math.max(k.y2, d.y2); });
      if (L.some(function (q) { return q.t === 'ocak'; }) || k.x2 - k.x1 > 1 || k.y2 - k.y1 > 1) return; var cer = C.filter(function (q) { return !q.al && icinde(k, q, 0.02) && q.x2 - q.x1 < 1 && q.y2 - q.y1 < 1; })[0]; if (cer) { cer.al = 1; k = cer; } L.push(kutu(k, 'ocak')); });
    if (L.some(function (q) { return q.t === 'evye'; })) return;
    var en = null; C.forEach(function (c) { if (c.al || c.cap && c.cap < 0.32) return; var a = Math.min(c.x2 - c.x1, c.y2 - c.y1), b = Math.max(c.x2 - c.x1, c.y2 - c.y1); if (a < 0.28 || a > 0.62 || b < 0.3 || b > 1.4) return; if (L.some(function (q) { return uzak(q, { x: (c.x1 + c.x2) / 2, y: (c.y1 + c.y2) / 2 }) === 0; })) return;
      var dv = Math.min.apply(null, [c.x1 - o.x1, o.x2 - c.x2, c.y1 - o.y1, o.y2 - c.y2].map(Math.abs).concat([].concat.apply([], Y.map(function (g) { return g.L.map(function (p) { return uzak(c, p); }); })))), gider = C.some(function (d) { return d.cap > 0.02 && d.cap < 0.14 && icinde(d, c, 0); }), ic = C.some(function (d) { return !d.cap && icinde(d, c, 0) && d.x2 - d.x1 > 0.2 && d.y2 - d.y1 > 0.2; }); if (dv > 0.3) return;
      var pu = (gider ? 3 : 0) + (ic ? 1 : 0) + (dv > 0.02 ? 1 : 0); if (pu >= 1 && (!en || pu > en.pu)) en = { pu: pu, c: c }; });
    if (en) { C.forEach(function (d) { if (icinde(d, en.c, 0)) d.al = 1; }); en.c.al = 1; L.push(kutu(en.c, 'evye')); }
  }
  function banyo(C, S, L, Y, o) {
    var yuz = function (c) { var n = {}; Y.forEach(function (g) { var ek = g.n[0] ? 1 : 0, w = g.L[0][ek ? 'x' : 'y'], a = g.n[1 - ek] > 0 ? c[ek ? 'x1' : 'y1'] - w : w - c[ek ? 'x2' : 'y2']; if (Math.abs(a) < 0.14 && g.L.some(function (p) { return p.t > c[ek ? 'y1' : 'x1'] - 0.35 && p.t < c[ek ? 'y2' : 'x2'] + 0.35; })) n[g.n.join()] = w; }); return n; };
    C.sort(function (a, b) { return (b.x2 - b.x1) * (b.y2 - b.y1) - (a.x2 - a.x1) * (a.y2 - a.y1); }).forEach(function (c) {
      if (c.al) return; var n = yuz(c), k = Object.keys(n), z = { x1: c.x1, y1: c.y1, x2: c.x2, y2: c.y2 }; if (!k.length) return; k.forEach(function (q) { if (q === '1,0') z.x1 = n[q]; else if (q === '-1,0') z.x2 = n[q]; else if (q === '0,1') z.y1 = n[q]; else z.y2 = n[q]; });   // duvara dayalı kenar duvar çizgisidir
      // tekne iki komşu duvara dayalı tek "L" çizgiyle de çizilir; tek ön çizgi (duvardan duvara) da küvet sayılır
      var a = Math.min(z.x2 - z.x1, z.y2 - z.y1), b = Math.max(z.x2 - z.x1, z.y2 - z.y1), t = '', ic = C.some(function (d) { return d !== c && icinde(d, z, 0.01); });
      if (a >= 0.6 && a <= 0.98 && b >= 1.3 && b <= 2.05) t = 'kuvet'; else if (a >= 0.68 && b <= 1.3 && a / b > 0.6 && k.length >= 2 && (ic || c.s.length <= 3 || c.s.length > 5 || c.s.some(function (s) { return Math.abs(s[0] - s[2]) > 0.4 && Math.abs(s[1] - s[3]) > 0.4; }))) t = 'dus';
      else if (a < 0.05 && b >= 1.3 && b <= 2.05) { [[1, 0], [0, 1]].forEach(function (e) { if ((c.x2 - c.x1 > c.y2 - c.y1) !== !!e[1]) return; Y.forEach(function (g) { if (Math.abs(g.n[e[0] ? 0 : 1]) !== 1 || t) return; var w = g.L[0][e[0] ? 'x' : 'y'], d = ((e[0] ? c.x1 : c.y1) - w) * g.n[e[0] ? 0 : 1]; if (d > 0.62 && d < 0.95) { t = 'kuvet'; if (e[0]) { z.x1 = Math.min(w, c.x1); z.x2 = Math.max(w, c.x2); } else { z.y1 = Math.min(w, c.y1); z.y2 = Math.max(w, c.y2); } } }); }); }
      if (!t || L.some(function (q) { return q.t === t || /^(kuvet|dus)$/.test(q.t) && Math.min(q.x2, z.x2) - Math.max(q.x1, z.x1) > 0.2 && Math.min(q.y2, z.y2) - Math.max(q.y1, z.y1) > 0.2; })) return; c.al = 1; C.forEach(function (d) { if (icinde(d, z, 0.02)) d.al = 1; }); L.push(kutu(z, t));
    });
  }
  // küvet ve duşun koruma bölgesinde mi: { u: uzaklık (m), t } ya da null
  function korumada(R, no, p) { var en = null; ((R[no] || {}).L || []).forEach(function (k) { if (!/^(kuvet|dus)$/.test(k.t)) return; var u = uzak(k, p); if (u < KORUMA - 0.005 && (!en || u < en.u)) en = { u: u, t: AD[k.t] }; }); return en; }
  // "Mutfak: tezgâh 3,2 m, evye, ocak. Banyo: küvet"
  function ozet(R) { return Object.keys(R).map(function (i) { var r = R[i], g = {}; r.L.forEach(function (k) { if (k.t !== 'diger') g[AD[k.t]] = 1; }); var l = (r.tezgah.length ? ['tezgâh ' + (r.tezgah.length / 10).toFixed(1).replace('.', ',') + ' m'] : []).concat(Object.keys(g)); return l.length ? r.ad + ': ' + l.join(', ') : ''; }).filter(Boolean).join('. '); }
  var api = { bul: bul, bloklar: bloklar, blokTur: blokTur, uzak: uzak, korumada: korumada, ozet: ozet, KORUMA: KORUMA, AD: AD };
  if (nd) module.exports = api; else root.TuelsanTefris = api;
})(typeof window !== 'undefined' ? window : this);
