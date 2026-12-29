/* Yenilenen çizimi önceki planla karşılaştırır: AutoCAD'de değiştirip yeniden yüklenen planda eklenen, kalkan, taşınan, türü değişen sembolleri ve değişen odaları yeriyle listeler.
   İki çizimin başlangıç noktası ayrı olabilir: ortak kayma, aynı adlı odalardan ve aynı tür sembollerden oylamayla bulunur. Planlara dokunmaz, hesap yapmaz. DOM'suz; Node'da da çalışır. */
(function (root) {
  'use strict';
  var nd = typeof module !== 'undefined' && module.exports;
  function Kt() { return nd ? require('./kat.js') : root.TuelsanKat; }
  function Dz() { return nd ? require('./tesisat_duzen.js') : root.TuelsanDuzen; }
  var AYNI = 0.15, YAKIN = 1.5;   // m: bu kadar oynayan sembol aynı yerde, bu kadar uzağa giden aynı odadaysa taşınmış sayılır
  function kucuk(s) { return String(s || '').toLocaleLowerCase('tr').trim(); }
  function vir(v, n) { return (+v).toFixed(n == null ? 1 : n).replace('.', ','); }
  // karşılaştırmada aynı sayılan türler: anahtarın çeşidi değişince "türü değişti" denir
  function aile(t) { var T = Kt().TUR[t], g = T ? T.g : ''; return g === 'anahtar' || g === 'isik' || g === 'priz' || g === 'priz3' ? (g === 'priz3' ? 'priz' : g) : t; }
  function odalar(Mi) { return Mi ? Kt().odalar(Mi).filter(function (o) { return !/^mahal \d/i.test(o.isim || ''); }) : []; }
  function orta(o) { return [(o.x1 + o.x2) / 2, (o.y1 + o.y2) / 2]; }

  // eski → yeni ortak kayma [dx, dy]; bulunamazsa null
  function kayma(eS, yS, eO, yO) {
    var oy = [], ek = function (a, b, w) { oy.push([b[0] - a[0], b[1] - a[1], w]); };
    eO.forEach(function (a) { yO.forEach(function (b) { if (kucuk(a.isim) === kucuk(b.isim)) ek([a.x1, a.y1], [b.x1, b.y1], 2), ek([a.x2, a.y2], [b.x2, b.y2], 2); }); });
    eS.forEach(function (a) { yS.forEach(function (b) { if (a.t === b.t) ek([a.x, a.y], [b.x, b.y], 1); }); });
    var en = null; oy.forEach(function (v) { var w = 0, x = 0, y = 0; oy.forEach(function (u) { if (Math.abs(u[0] - v[0]) < 0.06 && Math.abs(u[1] - v[1]) < 0.06) { w += u[2]; x += u[0] * u[2]; y += u[1] * u[2]; } }); if (!en || w > en.w) en = { w: w, k: [x / w, y / w] }; });
    return en && en.w >= Math.max(3, Math.min(eS.length, yS.length) * 0.3) ? en.k : null;
  }

  // → { hata } | { kayma, ayni: sayı, L: [{ tur: 'eklendi' | 'kalktı' | 'taşındı' | 'türü değişti' | 'oda', mesaj, oda, x, y }] }; x, y yeni planın koordinatıdır
  function fark(eski, yeni, eMi, yMi) {
    var K = Kt(), D = Dz(), sem = function (pl) { return (pl.semboller || []).filter(function (q) { return K.TUR[q.t]; }).concat(pl.pano ? [{ t: 'pano', x: pl.pano.x, y: pl.pano.y, r: pl.pano.r }] : []); };
    var eS = sem(eski), yS = sem(yeni), eO = odalar(eMi), yO = odalar(yMi); if (!eS.length || !yS.length) return { hata: 'Karşılaştırmak için iki planda da sembol olmalı' };
    var k = kayma(eS, yS, eO, yO); if (!k) return { hata: 'İki çizim birbirine oturtulamadı: ortak oda adı ya da yerinde duran yeterli sembol yok' };
    var A = eS.map(function (q) { return { q: q, x: q.x + k[0], y: q.y + k[1], a: q.t === 'pano' ? 'pano' : aile(q.t) }; }), B = yS.map(function (q) { return { q: q, x: q.x, y: q.y, a: q.t === 'pano' ? 'pano' : aile(q.t) }; }), L = [], ayni = 0;
    var ad = function (t) { return t === 'pano' ? 'Pano' : (K.TUR[t] || {}).ad || t; }, odaAd = function (x, y, r) { if (!yMi) return ''; var i = D.sortiOda(yMi, { x: x, y: y, r: r }), o = K.odalar(yMi).filter(function (z) { return z.i === i; })[0]; return o ? o.isim : 'Daire dışı'; };
    // en yakın çift önce: önce aynı yer, sonra aynı odada yakın yer
    var cift = function (kosul, yap) { var C = []; A.forEach(function (a, i) { if (a.es) return; B.forEach(function (b, j) { if (b.es || a.a !== b.a) return; var u = Math.hypot(a.x - b.x, a.y - b.y); if (kosul(a, b, u)) C.push([u + (a.q.t === b.q.t ? 0 : 0.05), i, j, u]); }); }); C.sort(function (p, q) { return p[0] - q[0] || p[1] - q[1] || p[2] - q[2]; }).forEach(function (c) { var a = A[c[1]], b = B[c[2]]; if (a.es || b.es) return; a.es = b.es = 1; yap(a, b, c[3]); }); };
    cift(function (a, b, u) { return u <= AYNI; }, function (a, b) { if (a.q.t === b.q.t) { ayni++; return; } L.push({ tur: 'türü değişti', mesaj: ad(a.q.t) + ' → ' + ad(b.q.t), oda: odaAd(b.x, b.y, b.q.r), x: b.x, y: b.y }); });
    cift(function (a, b, u) { return a.a === 'pano' || u <= YAKIN && odaAd(a.x, a.y, a.q.r) === odaAd(b.x, b.y, b.q.r); }, function (a, b, u) { L.push({ tur: 'taşındı', mesaj: ad(b.q.t) + ' ' + vir(u) + ' m taşındı' + (a.q.t !== b.q.t ? ', türü de değişti (' + ad(a.q.t) + ' idi)' : ''), oda: odaAd(b.x, b.y, b.q.r), x: b.x, y: b.y }); });
    B.forEach(function (b) { if (!b.es) L.push({ tur: 'eklendi', mesaj: ad(b.q.t) + ' eklendi', oda: odaAd(b.x, b.y, b.q.r), x: b.x, y: b.y }); });
    A.forEach(function (a) { if (!a.es) L.push({ tur: 'kalktı', mesaj: ad(a.q.t) + ' yeni çizimde yok', oda: odaAd(a.x, a.y, a.q.r), x: a.x, y: a.y }); });
    // odalar: aynı addakiler en yakın merkeze göre eşlenir; alanı %3'ten ve 0,3 m²'den çok değişen yazılır
    var bul = {}; eO.forEach(function (o) { var c = orta(o), en = null; yO.forEach(function (z, i) { if (bul[i] || kucuk(z.isim) !== kucuk(o.isim)) return; var d = orta(z), u = Math.hypot(c[0] + k[0] - d[0], c[1] + k[1] - d[1]); if (!en || u < en.u) en = { u: u, i: i }; }); if (!en) { L.push({ tur: 'oda', mesaj: 'Bu adla oda yeni çizimde yok', oda: o.isim, x: c[0] + k[0], y: c[1] + k[1] }); return; }
      bul[en.i] = 1; var z = yO[en.i], d9 = orta(z); if (Math.abs(z.A - o.A) > Math.max(0.3, o.A * 0.03)) L.push({ tur: 'oda', mesaj: 'Alanı ' + vir(o.A) + ' m² iken ' + vir(z.A) + ' m² oldu', oda: z.isim, x: d9[0], y: d9[1] }); });
    yO.forEach(function (z, i) { if (bul[i]) return; var d9 = orta(z); L.push({ tur: 'oda', mesaj: 'Yeni oda (' + vir(z.A) + ' m²)', oda: z.isim, x: d9[0], y: d9[1] }); });
    L.sort(function (p, q) { return p.oda.localeCompare(q.oda, 'tr'); });
    return { kayma: k, ayni: ayni, L: L };
  }
  var api = { fark: fark, kayma: kayma };
  if (nd) module.exports = api; else root.TuelsanPlanFark = api;
})(typeof window !== 'undefined' ? window : this);
