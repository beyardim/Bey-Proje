/* Oda oda sembol sayımı (gece 2026-12-30, fikir): plandaki her sembol bir odaya yazılır; satır toplamı, sütun toplamı ve plan toplamı birbirini tutar. Hesap ve sınır içermez,
   planı değiştirmez. Odalar kat.js'ten, sembolün odası (duvardaki sembol baktığı odaya) tesisat_duzen.js'ten okunur. DOM'suz; Node'da da çalışır. */
(function (root) {
  'use strict';
  var nd = typeof module !== 'undefined' && module.exports;
  function Kt() { return nd ? require('./kat.js') : root.TuelsanKat; }
  function Dz() { return nd ? require('./tesisat_duzen.js') : root.TuelsanDuzen; }
  // { tur: [{ t, ad, n }], oda: [{ ad, A, n, say: { t: [sembol sırası…] } }], n }; "Oda dışı" satırı yalnız oraya düşen sembol varsa, en sonda
  function say(pl, Mi) {
    var K = Kt(), S = (pl && pl.semboller) || [], O = Mi ? K.odalar(Mi) : [], sira = Object.keys(K.TUR), M = {}, T = {}, dis = { ad: 'Oda dışı', A: null, n: 0, say: {} }, cok = K.bolgeler && Mi ? K.bolgeler(Mi).length > 1 : false;
    var oda = O.map(function (o) { return M[o.i] = { ad: (cok && o.kat ? o.kat + ' · ' : '') + o.isim, A: o.A, n: 0, say: {} }; });
    S.forEach(function (q, i) { if (!K.TUR[q.t]) return; var no = Mi ? Dz().sortiOda(Mi, q) : -1, r = M[no] || dis; (r.say[q.t] = r.say[q.t] || []).push(i); r.n++; T[q.t] = (T[q.t] || 0) + 1; });
    if (dis.n) oda.push(dis);
    var tur = Object.keys(T).sort(function (a, b) { return sira.indexOf(a) - sira.indexOf(b); }).map(function (t) { return { t: t, ad: K.TUR[t].ad, n: T[t], zayif: K.TUR[t].g === 'zayif' }; });
    return { tur: tur, oda: oda, n: tur.reduce(function (t, x) { return t + x.n; }, 0) };
  }
  // Excel'e yapıştırılacak sekmeli metin
  function metin(r) {
    var hc = function (s) { return String(s == null ? '' : s).replace(/[\t\r\n]+/g, ' '); };
    return [['Oda', 'Alan (m²)'].concat(r.tur.map(function (x) { return hc(x.ad); }), 'Toplam')].concat(r.oda.map(function (o) { return [hc(o.ad), o.A == null ? '' : (Math.round(o.A * 100) / 100).toFixed(2).replace('.', ',')].concat(r.tur.map(function (x) { return (o.say[x.t] || []).length || ''; }), o.n); }), [['Toplam', ''].concat(r.tur.map(function (x) { return x.n; }), r.n)]).map(function (L) { return L.join('\t'); }).join('\n');
  }
  var api = { say: say, metin: metin };
  if (nd) module.exports = api; else root.TuelsanOdaSayim = api;
})(typeof window !== 'undefined' ? window : this);
