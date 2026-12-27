// v227: aydınlatma projesi çekirdeği (DOM'suz). Oda içinde nokta nokta aydınlık (yayvan / Lambert dağılım kabulü), düzgünlük ve acil aydınlatma yerleşimi.
// Dayanak: TS EN 12464-1 (E, U0 tipik değerleri), Binaların Yangından Korunması Hakkında Yönetmelik md. 71-73 (2007, 1.1.2028'e kadar yürürlükte), TS EN 1838.
(function (root) {
  function kucuk(s) { return String(s || '').replace(/İ/g, 'i').replace(/I/g, 'ı').toLocaleLowerCase('tr'); }
  // düzgünlük sınırı U0 = Emin / Eort, mahal adına göre tipik (TS EN 12464-1); konutta sınır yoktur
  var U0 = [[/ofis|büro|toplantı|yönetim|derslik|sınıf|atölye|montaj|laboratuvar|muayene|kasa|mutfak/, 0.6], [/koridor|hol|merdiven|depo|arşiv|otopark|wc|tuvalet|soyunma|teknik|kazan|antre|giriş|satış|mağaza|market|dükkan|bekleme|kantin|yemekhane/, 0.4]];
  function u0Sinir(ad) { var a = kucuk(ad); for (var i = 0; i < U0.length; i++) if (U0[i][0].test(a)) return U0[i][1]; return null; }
  // bir armatürün düşey altından r uzaklıktaki yatay aydınlık: I0 = Φ/π, E = I0·cos⁴θ/h² (θ: düşeyle açı)
  function E1(phi, h, r) { var d2 = h * h + r * r; return phi / Math.PI * h * h / (d2 * d2); }
  function E(L, h, x, y) { var t = 0; for (var i = 0; i < L.length; i++) { var dx = x - L[i].x, dy = y - L[i].y; t += E1(L[i].phi, h, Math.sqrt(dx * dx + dy * dy)); } return t; }
  // oda noktaları: duvardan en az kenar (m) içeride (dar odada bulunamazsa hepsi)
  function noktalar(K, Mi, o, adim, kenar) { var P = K.odaNoktalari(Mi, o, adim), iz = K.izgara(Mi), k = kenar / iz.res, I = P.filter(function (p) { var c = iz.hc(p[0], p[1]); return c >= 0 && iz.dist[c] >= k; }); return I.length >= Math.min(4, P.length) ? I : P; }
  // odanın aydınlığı. a: { h (m), phi (lm, armatür çıkışı), eta, d (kirlenme), L: [{x, y, phi?}] }
  // Doğrudan bileşen nokta nokta; lümen yöntemi ortalaması doğrudandan büyükse aradaki fark (yansıyan ışık) odaya eşit dağılmış sayılır.
  function oda(K, Mi, o, a) {
    var L = a.L.map(function (q) { return { x: q.x, y: q.y, phi: (q.phi || a.phi) / a.d }; }), P = noktalar(K, Mi, o, 0.5, 0.5); if (!L.length || !P.length || !(a.h > 0) || !(a.phi > 0)) return null;
    var v = P.map(function (p) { return E(L, a.h, p[0], p[1]); }), top = v.reduce(function (t, x) { return t + x; }, 0), dOrt = top / v.length, lum = a.eta > 0 ? L.reduce(function (t, q) { return t + q.phi; }, 0) * a.eta / o.A : 0, ek = Math.max(0, lum - dOrt), k = lum > 0 && dOrt > lum ? lum / dOrt : 1;
    var mn = Infinity, mx = 0; v.forEach(function (x) { var t = x * k + ek; if (t < mn) mn = t; if (t > mx) mx = t; }); var ort = dOrt * k + ek; return { n: L.length, Eort: ort, Emin: mn, Emax: mx, U0: ort > 0 ? mn / ort : 0, sinir: u0Sinir(o.ad || o.isim) };
  }
  // ---- acil aydınlatma: kaçış yolu ekseninde en az 1 lx (md. 72/4), 60 m²'den büyük açık alanda 0,5 lx (TS EN 1838)
  var KACIS = /koridor|\bhol\b|hol$|antre|giriş|fuaye|merdiven|sahanlık|lobi/, OZEL = /otopark|garaj|kazan|jeneratör|trafo|pano odası|pompa|makine|asansör|teknik/;
  function acilTur(o) { var a = kucuk(o.ad || o.isim); return KACIS.test(a) ? 'kacis' : OZEL.test(a) ? 'ozel' : o.A > 60 ? 'alan' : ''; }
  function acilHedef(t) { return t === 'alan' ? 0.5 : 1; }
  // ay: { phi (lm), h (m), d }; zorunlu: [{x,y,neden}] (çıkış kapısı, ihbar butonu, yangın paneli yanları); var olan armatürler L
  function acilOner(K, Mi, pl, ay) {
    var s = pl.semboller || [], O = K.odalar(Mi), yeni = [], phi = ay.phi / ay.d, h = ay.h, varO = s.filter(function (q) { return q.t === 'acil'; });
    var zor = K.cikisKapilari(Mi).map(function (k) { return { x: k.x, y: k.y, ix: k.x, iy: k.y, neden: 'çıkış kapısı' }; }).concat(s.filter(function (q) { return q.t === 'yanbtn' || q.t === 'yanpanel'; }).map(function (q) { var a = q.r == null ? null : q.r * Math.PI / 180; return { x: q.x, y: q.y, ix: q.x + (a == null ? 0 : Math.cos(a) * 0.3), iy: q.y + (a == null ? 0 : Math.sin(a) * 0.3), neden: q.t === 'yanbtn' ? 'ihbar butonu' : 'yangın paneli' }; }));
    // her zorunlu yer, iç yanındaki tek odaya aittir: 0,3 m içerideki noktaya en yakın oda noktası
    var ON = O.map(function (o) { return { i: o.i, p: K.odaNoktalari(Mi, o, 0.25) }; });
    zor.forEach(function (z) { var bd = 1.2; z.oda = -1; ON.forEach(function (n) { n.p.forEach(function (p) { var e = Math.hypot(p[0] - z.ix, p[1] - z.iy); if (e < bd) { bd = e; z.oda = n.i; } }); }); });
    O.forEach(function (o) {
      var t = acilTur(o), ic = zor.filter(function (z) { return z.oda === o.i; }); if (!t && !ic.length) return; var P = noktalar(K, Mi, o, 0.5, 0.4), hd = acilHedef(t || 'kacis'); if (!P.length) return;
      var L = varO.filter(function (q) { return K.odadaMi(Mi, o, q.x, q.y); }).map(function (q) { return { x: q.x, y: q.y, phi: phi }; }), ekle = function (p) { L.push({ x: p[0], y: p[1], phi: phi }); yeni.push({ t: 'acil', x: +p[0].toFixed(2), y: +p[1].toFixed(2), r: null }); };
      // önce zorunlu yerler: 2 m içinde armatür yoksa odanın en yakın iç noktasına (TS EN 1838 "yakınında": 2 m)
      ic.forEach(function (z) { if (L.some(function (q) { return Math.hypot(q.x - z.x, q.y - z.y) <= 2; })) return; var en = null, ed = 1e9; P.forEach(function (p) { var d = Math.hypot(p[0] - z.x, p[1] - z.y); if (d < ed) { ed = d; en = p; } }); if (en && ed <= 2.5) ekle(en); });
      if (!t) return;
      // düzenli dizilim önce: uzun koridorda uçtaki armatürler arasına eşit aralık, öbür mahalde ızgara; yetmezse açgözlü yerleşim
      var tamam = function (L2) { return P.every(function (p) { return E(L2, h, p[0], p[1]) >= hd - 1e-9; }); }, dene = null, w = o.x2 - o.x1, b = o.y2 - o.y1, yat = w >= b; if (tamam(L)) return;
      var yakin = function (p) { var en = p, ed = 1e9; P.forEach(function (q) { var d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < ed) { ed = d; en = q; } }); return ed < 0.5 ? p : en; };
      for (var k = 1; k <= 24 && !dene; k++) {
        var A = null; if (L.length && Math.max(w, b) > 3 * Math.min(w, b)) { var S = L.map(function (q) { return yat ? q.x : q.y; }).sort(function (p, q) { return p - q; }), u0 = L.length > 1 ? S[0] : yat ? o.x1 : o.y1, u1 = L.length > 1 ? S[S.length - 1] : yat ? o.x2 : o.y2, ort = L.length ? L.reduce(function (t, q) { return t + (yat ? q.y : q.x); }, 0) / L.length : 0; A = []; for (var i = 1; i <= k; i++) { var u = u0 + (u1 - u0) * i / (k + 1); A.push(yakin(yat ? [u, ort] : [ort, u])); } } else if (!L.length) A = K.odaYerlesim(Mi, o, k).p;
        if (A && tamam(L.concat(A.map(function (p) { return { x: p[0], y: p[1], phi: phi }; })))) dene = A;
      }
      var nY = yeni.length;
      // sonra açgözlü: yetersiz nokta kaldıkça en çok noktayı kurtaran yere
      var ad = P.length > 400 ? P.filter(function (p, i) { return i % Math.ceil(P.length / 400) === 0; }) : P; for (var tur = 0; tur < 60; tur++) { var ac = P.filter(function (p) { return E(L, h, p[0], p[1]) < hd - 1e-9; }); if (!ac.length) break; var en2 = null, ep = -1; ad.forEach(function (p) { if (L.some(function (q) { return Math.hypot(q.x - p[0], q.y - p[1]) < 1; })) return; var c = 0, m = 0; ac.forEach(function (q) { var e = E(L, h, q[0], q[1]) + E1(phi, h, Math.hypot(q[0] - p[0], q[1] - p[1])); if (e >= hd) c++; m += Math.hypot(q[0] - p[0], q[1] - p[1]); }); var pn = c - m / ac.length * 0.02; if (pn > ep) { ep = pn; en2 = p; } }); if (!en2) break; ekle(en2); }
      if (dene && dene.length <= yeni.length - nY + 1) { yeni.length = nY; dene.forEach(function (p) { yeni.push({ t: 'acil', x: +p[0].toFixed(2), y: +p[1].toFixed(2), r: null }); }); }
    }); yeni.forEach(function (q) { K.tavanKaydir(s, q, O.filter(function (o) { return K.odadaMi(Mi, o, q.x, q.y); })[0], Mi); }); return yeni;
  }
  function acilDenetim(K, Mi, pl, ay) {
    var A = (pl.semboller || []).filter(function (q) { return q.t === 'acil'; }), out = []; K.odalar(Mi).forEach(function (o) { var t = acilTur(o); if (!t) return; var L = A.filter(function (q) { return K.odadaMi(Mi, o, q.x, q.y); }).map(function (q) { return { x: q.x, y: q.y, phi: ay.phi / ay.d }; }), P = noktalar(K, Mi, o, 0.5, 0.4), hd = acilHedef(t), mn = Infinity, mx = 0; P.forEach(function (p) { var e = E(L, ay.h, p[0], p[1]); mn = Math.min(mn, e); mx = Math.max(mx, e); }); if (!P.length) mn = 0; out.push({ oda: o.isim, A: o.A, tur: t, n: L.length, Emin: mn, Emax: mx, hedef: hd, oran: mn > 0 ? mx / mn : Infinity, uygun: mn >= hd - 1e-9 && mx <= 40 * mn, x: o.x, y: o.y }); }); return out;
  }
  function acilSure(kisi) { return kisi > 200 ? 120 : 60; }   // md. 72/3
  var A = { E1: E1, E: E, oda: oda, u0Sinir: u0Sinir, acilTur: acilTur, acilHedef: acilHedef, acilOner: acilOner, acilDenetim: acilDenetim, acilSure: acilSure, noktalar: noktalar };
  if (typeof module !== 'undefined' && module.exports) module.exports = A; else root.TuelsanIsik = A;
})(typeof window !== 'undefined' ? window : this);
