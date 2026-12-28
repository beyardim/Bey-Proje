/* Pano kapağı linye listesi ve etiketleri: hangi sigorta hangi odayı besliyor. Tesisat planındaki linyelerden çıkar; hesap yapmaz. DOM'suz; Node'da da çalışır. */
(function (root) {
  'use strict';
  var nd = typeof module !== 'undefined' && module.exports;
  function Kt() { return nd ? require('./kat.js') : root.TuelsanKat; }
  function Dz() { return nd ? require('./tesisat_duzen.js') : root.TuelsanDuzen; }
  function kucuk(s) { return String(s || '').toLocaleLowerCase('tr'); }
  function bas(s) { return kucuk(s).replace(/(^|[\s.(-])(\S)/g, function (m, a, b) { return a + b.toLocaleUpperCase('tr'); }).replace(/\bWc\b/g, 'WC').replace(/\bTv\b/g, 'TV'); }
  // linyenin beslediği yerler: [{ no, tur: 'isik' | 'priz' | 'priz3' | 'cihaz', ne: 'Priz', oda: ['Salon', …], adet, rst }]; oda adları en çok sortisi olandan başlar
  function linyeler(pl, Mi) {
    var K = Kt(), D = Dz(), OM = {}, S = pl.semboller || []; if (Mi) K.odalar(Mi).forEach(function (o) { OM[o.i] = o; });
    return K.linyeler(pl, {}, Mi).filter(function (l) { return l.tur !== 'bos'; }).map(function (l) {
      var say = {}, ad = {}, cih = []; S.forEach(function (q) { var T = K.TUR[q.t] || {}; if (q.l !== l.no || T.g === 'anahtar' || T.g === 'zayif') return; if (T.g === 'cihaz' && cih.indexOf(T.ad) < 0) cih.push(T.ad); var i = Mi ? D.sortiOda(Mi, q) : -1, a = OM[i] ? bas(OM[i].isim) || 'Adsız mahal' : i >= 0 ? 'Adsız mahal' : l.tur === 'isik' && Mi ? 'Dış aydınlatma' : ''; if (!a) return; ad[a] = 1; say[a] = (say[a] || 0) + 1; });
      return { no: l.no, tur: l.tur, ne: l.tur === 'isik' ? 'Aydınlatma' : l.tur === 'priz3' ? 'Trifaze priz' : cih.length ? cih.join(', ') : l.tur === 'cihaz' ? l.ac || 'Cihaz' : 'Priz', oda: Object.keys(ad).sort(function (a, b) { return say[b] - say[a] || a.localeCompare(b, 'tr'); }), adet: l.sorti, rst: l.tur === 'priz3' || l.faz === 'RST' };
    }).sort(function (a, b) { return a.no - b.no; });
  }
  // etiket metni: dar etikete sığacak kısaltma. Dönüş: en çok n harflik satırlar, en çok 3 satır
  function etiket(l, n) {
    var K = { 'Bulaşık makinesi': 'Bulaşık', 'Çamaşır makinesi': 'Çamaşır', 'Kurutma makinesi': 'Kurutma', 'Su ısıtıcısı': 'Su ısıt.', 'Aydınlatma': 'Işık', 'Trifaze priz': '3~ priz' }, L = [K[l.ne] || l.ne], kis = function (s) { return s.replace(/ Odası/g, ' O.').replace(/Oturma/g, 'Oturma'); };
    if (l.tur !== 'cihaz') { L.push(kis(l.oda[0] || '')); if (l.oda.length > 1) L.push(l.oda.length === 2 ? kis(l.oda[1]) : '+' + (l.oda.length - 1) + ' yer'); } else if (l.oda[0]) L.push(kis(l.oda[0]));
    return L.filter(Boolean).slice(0, 3).map(function (s) { return s.length > n ? s.slice(0, n - 1) + '…' : s; });
  }
  var api = { linyeler: linyeler, etiket: etiket, bas: bas };
  if (nd) module.exports = api; else root.TuelsanPanoKapak = api;
})(typeof window !== 'undefined' ? window : this);
