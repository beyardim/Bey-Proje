/* v199: AutoCAD çizimindeki (DXF) sembol bloklarını tesisat planı sembollerine çevirir. Saf modül: DOM yok, Node'da test edilir (test_cizim_sembol.js).
   Girdi: TuelsanPlan.oku(buf, { geometri: true }). Konumlar çizim birimindedir; plana taşıma mimariHazirla'nın kx, ky, f değerleriyle yapılır.
   Cihaz prizleri iki yolla tanınır: ayrı adlı blok (FIRIN, BULASIK…) ya da normal prizin yanındaki / bloğun içindeki kısa yazı (F, BM, ÇM, KM…). */
(function (root) {
  'use strict';
  var TURLER = [['', '— alınmaz —'], ['pano', 'Pano'], ['priz', 'Priz'], ['etanj', 'Etanj priz'], ['priz3', 'Trifaze priz'], ['lamba', 'Tavan armatürü'], ['aplik', 'Aplik'], ['etanjL', 'Etanj armatür'], ['spot', 'Spot'], ['avize', 'Avize'],
    ['anahtar', 'Anahtar'], ['komutator', 'Komütatör'], ['vaviyen', 'Vaviyen'], ['firin', 'Fırın'], ['ocak', 'Ocak'], ['bulasik', 'Bulaşık makinesi'], ['camasir', 'Çamaşır makinesi'], ['kurutma', 'Kurutma makinesi'],
    ['klima', 'Klima'], ['kombi', 'Kombi'], ['termosifon', 'Termosifon'], ['suisitici', 'Su ısıtıcısı'], ['kasa', 'Kasa çıkışı'], ['tabela', 'Tabela çıkışı'], ['data', 'Data prizi'], ['tel', 'Telefon prizi'], ['tv', 'TV prizi'], ['zil', 'Zil'], ['zilbtn', 'Zil butonu'], ['ktk', 'KTK (telefon)']];
  var AD = {}; TURLER.forEach(function (t) { AD[t[0]] = t[1]; });
  var CIHAZ = { firin: 1, ocak: 1, bulasik: 1, camasir: 1, kurutma: 1, klima: 1, kombi: 1, termosifon: 1, suisitici: 1, kasa: 1, tabela: 1 }, PRIZ = { priz: 1, etanj: 1, priz3: 1 };
  function sade(s) { return String(s == null ? '' : s).replace(/[İIı]/g, 'i').toLowerCase().replace(/ş/g, 's').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/i̇/g, 'i'); }

  function adTur(ad) {   // null: tanınmadı, '': bilerek alınmaz
    var a = sade(ad);
    if (/(^|[^a-z])zil/.test(a)) return /but/.test(a) ? 'zilbtn' : 'zil';
    if (/(^|[^a-z])ktk([^a-z]|$)/.test(a)) return 'ktk';
    if (/dedekt|duman|ihbar|buton|hoparl|diafon|kamera|siren|zayif/.test(a)) return '';
    if (/pano(?!ram)/.test(a)) return 'pano';
    if (/vaviyen|vavien|veavien/.test(a)) return 'vaviyen';
    if (/komutator|komitator/.test(a)) return 'komutator';
    if (/anahtar|switch/.test(a)) return 'anahtar';
    if (/kurutma/.test(a)) return 'kurutma';
    if (/firin|oven/.test(a)) return 'firin';
    if (/bulasi/.test(a)) return 'bulasik';
    if (/camasi/.test(a)) return 'camasir';
    if (/ocak/.test(a)) return 'ocak';
    if (/klima|split/.test(a)) return 'klima';
    if (/kombi(?!n)/.test(a)) return 'kombi';
    if (/termosif|sofben/.test(a)) return 'termosifon';
    if (/su[ _-]*isit|kettle/.test(a)) return 'suisitici';
    if (/avize/.test(a)) return 'avize';
    if (/data|rj ?45/.test(a)) return 'data';
    if (/telefon/.test(a)) return 'tel';
    if (/(^|[^a-z])tv([^a-z]|$)|televizyon/.test(a)) return 'tv';
    var uf = /(^|[^0-9])3 ?[-_]? ?f|trifaz|uc ?faz|380|400 ?v/.test(a);
    if (/priz|socket|outlet/.test(a)) return uf ? 'priz3' : /etanj|ip ?44/.test(a) ? 'etanj' : 'priz';
    if (/(^|[^0-9])3 ?[-_]? ?faz|trifaz/.test(a)) return 'priz3';
    if (/aplik/.test(a)) return 'aplik';
    if (/spot|downl/.test(a)) return 'spot';
    if (/armat|lamba|avize|floresan|fluor|(^|[^a-z])led([^a-z]|$)|isik|aydinlat|light|lamp|projekt|glop/.test(a)) return /etanj/.test(a) ? 'etanjL' : 'lamba';
    if (/etanj/.test(a)) return 'etanj';
    return null;
  }
  function turBul(ad, katman) { var t = adTur(ad); return t == null ? adTur(katman) : t; }

  // prizin yanındaki kısa yazı → cihaz türü. Tek harften yalnız F kabul edilir (T, O, K başka anlamlara gelir); kısaltmalar büyük harf olmalı ("cm", "km" ölçü sayılmaz)
  var KISA = { F: 'firin', FR: 'firin', BM: 'bulasik', BMAK: 'bulasik', 'ÇM': 'camasir', CM: 'camasir', 'ÇMAK': 'camasir', KM: 'kurutma', KMAK: 'kurutma', 'ÇKM': 'kurutma', KL: 'klima', KB: 'kombi', TS: 'termosifon' };
  function etiketTur(s) {
    var h = String(s == null ? '' : s).trim(); if (!h || h.length > 24) return null;
    var k = h.replace(/[\s.()\-_/]/g, ''); if (KISA[k]) return KISA[k];
    var a = sade(h).replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim(), son = '( prizi?| mak(ina|ine)?(si|sinesi)?)*$';
    if (new RegExp('^(camasir )?kurutma' + son).test(a)) return 'kurutma';
    if (new RegExp('^(elektrikli )?(firin|ankastre firin)' + son).test(a)) return 'firin';
    if (new RegExp('^bulasik' + son).test(a)) return 'bulasik';
    if (new RegExp('^camasir' + son).test(a)) return 'camasir';
    if (new RegExp('^(elektrikli )?ocak' + son).test(a)) return 'ocak';
    if (new RegExp('^(klima|kombi|termosifon|sofben)' + son).test(a)) return /^klima/.test(a) ? 'klima' : /^kombi/.test(a) ? 'kombi' : 'termosifon';
    return null;
  }

  function icinde(px, py, p) { var c = false; for (var i = 0, j = p.length - 1; i < p.length; j = i++) if (((p[i][1] > py) !== (p[j][1] > py)) && px < (p[j][0] - p[i][0]) * (py - p[i][1]) / (p[j][1] - p[i][1] + 1e-12) + p[i][0]) c = !c; return c; }
  function alan(p) { var a = 0; for (var i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j][0] + p[i][0]) * (p[j][1] - p[i][1]); return Math.abs(a / 2); }
  var DAIRE_RE = /daire|bolge|bölge|sınır|sinir|abone/i;

  // çizimdeki blok adları, tahmini türleri; hafiza: önceki projelerde seçilen { blokAdı: tür }
  function tara(g, hafiza) {
    var B = {}, polyK = {}; hafiza = hafiza || {};
    g.semboller.forEach(function (s) { if (g.kap[s.ad] || /^\*/.test(s.ad)) return; var b = B[s.ad] = B[s.ad] || { ad: s.ad, n: 0, katman: {} }; b.n++; b.katman[s.katman] = 1; });
    var L = Object.keys(B).map(function (k) { var b = B[k], h = hafiza[k]; b.katman = Object.keys(b.katman); var t = h != null ? h : turBul(k, b.katman.join(' ')); b.tur = t || ''; b.bilinmiyor = t == null; return b; }).sort(function (a, b) { return b.n - a.n; });
    g.poligonlar.forEach(function (q) { polyK[q.katman] = (polyK[q.katman] || 0) + 1; });
    var esle = {}; L.forEach(function (b) { esle[b.ad] = b.tur; });
    return { bloklar: L, esle: esle, polyK: polyK, daireKatman: Object.keys(polyK).filter(function (k) { return DAIRE_RE.test(k); })[0] || '' };
  }
  // sembolü alınan blokların çizgileri mimariden çıkarılır (duvar sanılmasın, iki kez çizilmesin); daire sınırı katmanı da
  function ayikla(g, esle, daireKatman) {
    var at = []; g.semboller.forEach(function (s, i) { at[i] = !!(esle[s.ad] && !g.kap[s.ad]) || (s.ust >= 0 && at[s.ust]); });
    var kal = function (katman, sem) { return !(sem >= 0 && at[sem]) && !(daireKatman && katman === daireKatman); };
    var o = Object.assign({}, g); o.cizgiler = g.cizgiler.filter(function (c) { return kal(c[4], c[5]); }); o.yayNesne = (g.yayNesne || []).filter(function (a) { return kal(a.katman, a.sem); });
    if (at.some(Boolean)) o.yazilar = (g.yazilar || []).filter(function (y) { return !/^\s*[A-ZÇĞİÖŞÜ]{0,2}\d?\s*[-–]?\s*(\d+\s*[x×*]\s*)?\d+\s*W\s*$/i.test(String(y.s)); });   // v204: armatür tip yazısı (N-2x20W) yeniden yazılır, çizimdeki altta kalmasın
    return o;
  }
  // cihaz yazıları: en yakın prizle birebir eşleşir. R: arama yarıçapı (çizim birimi). Dönüş: { liste: [{ s, t, x, y, supheli }], bos: [yazı] }
  function etiketle(sem, yazilar, R) {
    var E = []; yazilar.forEach(function (y) { var t = etiketTur(y.s); if (t) { var h = y.h || 0; E.push({ s: y.s, t: t, x: y.x + h * 0.35 * String(y.s).length, y: y.y + h / 2 }); } });
    var cift = [], alindi = [], sonuc = [];
    E.forEach(function (e, i) { sem.forEach(function (q, j) { var hazir = q.t === e.t; if (!PRIZ[q.t] && !hazir) return; var d = Math.hypot(q.x - e.x, q.y - e.y); if (d <= R) cift.push([d, i, j, hazir]); }); });
    cift.sort(function (a, b) { return a[0] - b[0]; });
    cift.forEach(function (c) {
      var e = E[c[1]], q = sem[c[2]]; if (e.son || alindi[c[2]]) return;
      e.son = q; e.d = c[0]; e.hazir = c[3]; alindi[c[2]] = true;
    });
    E.forEach(function (e) {
      if (!e.son) return;
      if (e.hazir) return;   // yanında zaten o cihazın bloğu var
      var ikinci = Infinity; sem.forEach(function (q, j) { if (q === e.son || !PRIZ[q.t] || alindi[j]) return; ikinci = Math.min(ikinci, Math.hypot(q.x - e.x, q.y - e.y)); });
      sonuc.push({ s: e.s, t: e.t, x: e.son.x, y: e.son.y, supheli: ikinci <= Math.max(e.d * 1.35, e.d + R * 0.1), q: e.son });
    });
    sonuc.forEach(function (e) { e.q.t = e.t; e.q.yazi = e.s; delete e.q; });
    return { liste: sonuc, bos: E.filter(function (e) { return !e.son; }).map(function (e) { return e.s; }) };
  }
  // ayar: { esle, mod: 'tek' | 'sinir', daireKatman, etiket: bool, f: metre / çizim birimi, yaricap (m), adlar: [abone adları] }
  // dönüş: { gruplar: [{ ad, poly, sem: [{ t, x, y, yazi }], pano, panoFazla, sayim, etiket }], disarida }
  // aynı yerdeki eş sembollerin ilki dışındakiler
  function kopyaBul(L, r) {
    var ilk = {}, out = []; L.forEach(function (q) { var a = ilk[q.blok] = ilk[q.blok] || []; if (a.some(function (w) { return Math.hypot(w.x - q.x, w.y - q.y) <= r; })) out.push(q); else a.push(q); }); return out;
  }
  function coz(g, ayar) {
    var es = ayar.esle || {}, R = (ayar.yaricap || 1) / (ayar.f || 1), top = [];
    g.semboller.forEach(function (s) {
      var t = es[s.ad]; if (!t || g.kap[s.ad]) return;
      var q = { t: t, x: s.x, y: s.y }; Object.defineProperty(q, 'blok', { value: s.ad + '|' + (s.yon == null ? '' : s.yon), enumerable: false });
      if (PRIZ[t] && ayar.etiket !== false) {   // bloğun kendi yazısı ya da niteliği (attribute) cihazı söylüyorsa
        var ic = (s.ic || []).concat(Object.keys(s.attr || {}).map(function (k) { return s.attr[k]; })).map(function (v) { return [v, etiketTur(v)]; }).filter(function (v) { return v[1]; })[0];
        if (ic) { q.t = ic[1]; q.yazi = ic[0]; }
      }
      top.push(q);
    });
    var gr = [], disarida = 0;
    // gece 2026-12-27: çizimde aynı yere iki kez konmuş sembol (aynı blok, aynı yön, 2 cm içinde) iki sorti sayılır; bildirilir, istenirse (ayar.tekle) bir kez alınır
    var kopyalar = kopyaBul(top, 0.02 / (ayar.f || 1)); var kTur = kopyalar.map(function (q) { return q.t; }); if (ayar.tekle && kopyalar.length) top = top.filter(function (q) { return kopyalar.indexOf(q) < 0; });
    if (ayar.mod === 'sinir') {
      var adlar = (ayar.adlar || []).map(sade);
      var P = g.poligonlar.filter(function (q) { return q.katman === ayar.daireKatman; }).sort(function (a, b) { return alan(a.p) - alan(b.p); });
      P.forEach(function (q, k) {
        var ici = g.yazilar.filter(function (y) { return icinde(y.x, y.y, q.p); });
        var y = ici.filter(function (y) { return adlar.indexOf(sade(y.s)) >= 0; })[0] || ici.filter(function (y) { return /^[A-Za-zÇĞİÖŞÜçğıöşü]{1,8}\s*[- ]?\s*\d{1,3}$/.test(y.s) && !etiketTur(y.s) && !/^L\s*\d+$/i.test(y.s); })[0];
        gr.push({ ad: y ? y.s : 'Bölge ' + (k + 1), adsiz: !y, poly: q.p, sem: [] });
      });
      top.forEach(function (q) { var b = gr.filter(function (x) { return icinde(q.x, q.y, x.poly); })[0]; if (b) b.sem.push(q); else disarida++; });
      gr = gr.filter(function (x) { return x.sem.length; });
    } else gr.push({ ad: '', poly: null, sem: top });
    gr.forEach(function (x) {
      x.etiket = ayar.etiket === false ? { liste: [], bos: [] } : etiketle(x.sem, g.yazilar.filter(function (y) { return !x.poly || icinde(y.x, y.y, x.poly); }), R);
      var pn = x.sem.filter(function (q) { return q.t === 'pano'; }); x.pano = pn[0] || null; x.panoFazla = Math.max(0, pn.length - 1);
      x.sem = x.sem.filter(function (q) { return q.t !== 'pano'; });
      x.sayim = {}; x.sem.forEach(function (q) { x.sayim[q.t] = (x.sayim[q.t] || 0) + 1; });
    });
    gr.sort(function (a, b) { return String(a.ad).localeCompare(String(b.ad), 'tr', { numeric: true }); });
    gr.forEach(function (x) { x.kopya = {}; kopyalar.forEach(function (q, i) { if (!x.poly || icinde(q.x, q.y, x.poly)) x.kopya[kTur[i]] = (x.kopya[kTur[i]] || 0) + 1; }); });
    return { gruplar: gr, disarida: disarida, kopya: kopyalar.length };
  }
  // bir dairenin mimarisi: sınır kutusu + pay içindeki çizgi, yay ve yazılar
  function kirp(g, poly, pay) {
    var x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity; poly.forEach(function (p) { x1 = Math.min(x1, p[0]); x2 = Math.max(x2, p[0]); y1 = Math.min(y1, p[1]); y2 = Math.max(y2, p[1]); });
    x1 -= pay; y1 -= pay; x2 += pay; y2 += pay; var ic = function (x, y) { return x >= x1 && x <= x2 && y >= y1 && y <= y2; };
    var kes = function (c) {   // Liang–Barsky: kutuya giren parça
      var t0 = 0, t1 = 1, dx = c[2] - c[0], dy = c[3] - c[1], p = [-dx, dx, -dy, dy], q = [c[0] - x1, x2 - c[0], c[1] - y1, y2 - c[1]];
      for (var i = 0; i < 4; i++) { if (p[i] === 0) { if (q[i] < 0) return null; } else { var r = q[i] / p[i]; if (p[i] < 0) { if (r > t1) return null; if (r > t0) t0 = r; } else { if (r < t0) return null; if (r < t1) t1 = r; } } }
      return [c[0] + t0 * dx, c[1] + t0 * dy, c[0] + t1 * dx, c[1] + t1 * dy, c[4], c[5]];
    };
    var o = Object.assign({}, g); o.cizgiler = g.cizgiler.map(kes).filter(Boolean); o.yayNesne = (g.yayNesne || []).filter(function (a) { return ic(a.c[0], a.c[1]); }); o.yazilar = g.yazilar.filter(function (y) { return ic(y.x, y.y); });
    return o;
  }
  // çizim koordinatı → plan metresi (M: mimariHazirla sonucu)
  function tasi(q, M) { return { t: q.t, x: +((q.x - M.kx) * M.f).toFixed(3), y: +((q.y - M.ky) * M.f).toFixed(3) }; }
  var api = { TURLER: TURLER, AD: AD, CIHAZ: CIHAZ, turBul: turBul, etiketTur: etiketTur, tara: tara, ayikla: ayikla, etiketle: etiketle, coz: coz, kirp: kirp, tasi: tasi };
  if (typeof module !== 'undefined') module.exports = api; else root.TuelsanCizimSembol = api;
})(typeof window !== 'undefined' ? window : globalThis);
