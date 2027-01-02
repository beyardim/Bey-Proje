/* "Tesisatı kur" birkaç yönden (gece 2027-01-02). Güzergâh arayıcısı eşit uzunluktaki yollardan birini sırayla seçer; aynı daire aynalı ya da dönmüş çizilince kesişme sayısı
   çok değişiyordu (küçük 1+1: 9 ile 1 arası). Plan ve semboller geçici olarak aynalanır ya da döndürülür, aynı hesap orada yapılır, sonuç geri çevrilir; en düzgün olan kalır.
   Semboller yerinden oynamaz, yeni kural yoktur. DOM'suz; arka plan iş parçacıklarında ve Node'da çalışır. */
(function (root) {
  'use strict';
  var nd = typeof module !== 'undefined' && module.exports;
  function Kt() { return nd ? require('./kat.js') : root.TuelsanKat; }
  function Ld() { return nd ? require('./linyeduzen.js') : root.TuelsanLinyeDuzen; }
  function Ln() { return nd ? require('./linyele.js') : root.TuelsanLinye; }
  function Cd() { return nd ? require('./tesisat_cad.js') : root.TuelsanCad; }
  function kop(o) { return JSON.parse(JSON.stringify(o)); }
  function r4(v) { return Math.round(v * 1e4) / 1e4; }
  var YON = ['duz', 'r90a', 'r180', 'ayna', 'r90', 'duz2'];   // sıra: 12 örnek planda en çok kazandıran önce (az çekirdekte ilk iki, üç, dört yol denenir). duz2: aynı yönde, kapı menteşesinin yanındaki duvar yüzleri de güzergâhta duvar sayılarak
  // nokta ve sembol açısı (derece) çevirici; W, H: çevrilmeden önceki plan ölçüsü
  function cev(y, W, H) {
    if (y === 'ayna') return { W: W, H: H, p: function (x, z) { return [r4(W - x), z]; }, r: function (r) { return 180 - r; }, ters: true, g: function (x, z) { return [r4(W - x), z]; }, gr: function (r) { return 180 - r; } };
    if (y === 'r90') return { W: H, H: W, p: function (x, z) { return [r4(H - z), x]; }, r: function (r) { return r + 90; }, ters: false, g: function (x, z) { return [z, r4(H - x)]; }, gr: function (r) { return r - 90; } };
    if (y === 'r180') return { W: W, H: H, p: function (x, z) { return [r4(W - x), r4(H - z)]; }, r: function (r) { return r + 180; }, ters: false, g: function (x, z) { return [r4(W - x), r4(H - z)]; }, gr: function (r) { return r - 180; } };
    if (y === 'r90a') return { W: H, H: W, p: function (x, z) { return [z, x]; }, r: function (r) { return 90 - r; }, ters: true, g: function (x, z) { return [z, x]; }, gr: function (r) { return 90 - r; } };   // köşegene göre ayna
    return null;
  }
  function aci(r) { r = ((r % 360) + 360) % 360; return Math.round((r > 180 ? r - 360 : r) * 1000) / 1000; }
  // kayıtlı mimari (sikistir çıktısı) + temizlik ayarı → çevrilmiş mimari | null (elle düzeltilmiş açıklık varsa: düzeltme konum adıyla saklanır, çevrilemez)
  function mimari(mim, temiz, y) {
    var K = Kt(), M = K.ac(mim); if (y === 'duz') return temiz ? K.temizle(M, temiz) : M; if (temiz && temiz.duzelt && Object.keys(temiz.duzelt).length) return null;
    var C = cev(y, M.W, M.H), N = { katmanlar: M.katmanlar, W: C.W, H: C.H, seg: [], resim: M.resim }, P = function (q) { return q && C.p(q[0], q[1]); }, S = M.seg, i, a, b; if (!C) return null;
    for (i = 0; i < S.length; i += 5) { a = C.p(S[i], S[i + 1]); b = C.p(S[i + 2], S[i + 3]); N.seg.push(a[0], a[1], b[0], b[1], S[i + 4]); }
    N.yazilar = (M.yazilar || []).map(function (q) { var h = q.h || 0, w = String(q.s).length * h * 0.65, m = C.p.apply(null, q.m || [q.x + w / 2, q.y + h / 2]), o = Object.assign({}, q, { x: r4(m[0] - w / 2), y: r4(m[1] - h / 2) }); if (q.m) o.m = m; return o; });
    N.yaylar = (M.yaylar || []).map(function (q) { return Object.assign({}, q, { c: P(q.c), p1: P(q.p1), p2: P(q.p2), pm: P(q.pm) }); });
    N.mob = (M.mob || []).map(function (q) { var u = C.p(q.x1, q.y1), v = C.p(q.x2, q.y2); return Object.assign({}, q, { x1: Math.min(u[0], v[0]), y1: Math.min(u[1], v[1]), x2: Math.max(u[0], v[0]), y2: Math.max(u[1], v[1]) }); });
    if (!temiz) return N; var t = kop(temiz); (t.odaAd || []).forEach(function (q) { var m = C.p(+q.x, +q.y); q.x = m[0]; q.y = m[1]; }); (t.odaCiz || []).forEach(function (q) { q.a = C.p(+q.a[0], +q.a[1]); q.b = C.p(+q.b[0], +q.b[1]); }); return K.temizle(N, t);
  }
  // planın çizimi: semboller, pano (bağlantı noktalarıyla), buatlar, hatlar. geri: çevrilmişten asla döner
  function planCevir(pl, y, W, H, geri) {
    var C = cev(y, W, H); if (!C) return pl; var p = geri ? C.g : C.p, r = geri ? C.gr : C.r, nok = function (q) { if (!q) return; var m = p(q.x, q.y); q.x = m[0]; q.y = m[1]; if (q.r != null) q.r = aci(r(q.r)); };
    (pl.semboller || []).forEach(nok); nok(pl.pano); if (C.ters && pl.pano && pl.pano.bp) pl.pano.bp.forEach(function (b) { b.u = -b.u || 0; });
    (pl.buatlar || []).forEach(function (b) { nok(b); nok(b.kapi); }); if (pl.cad) { (pl.cad.hatlar || []).forEach(function (h) { h.pts = h.pts.map(function (q) { return p(q[0], q[1]); }); }); (pl.cad.dugumler || []).forEach(nok); }
    return pl;
  }
  // linye numaraları panodan çıkış sırasına göre: odadan panoya bakınca en sağdaki 1 (kat.js numaraSag ile aynı kural, çizilmiş hatlardan)
  function numarala(pl) {
    if (!pl.pano || pl.pano.r == null || !pl.cad) return; var a = pl.pano.r * Math.PI / 180, sag = [-Math.sin(a), Math.cos(a)], E = {}; pl.cad.hatlar.forEach(function (h) { if (!h.linye) return; h.pts.forEach(function (q) { var dx = q[0] - pl.pano.x, dy = q[1] - pl.pano.y, d = Math.hypot(dx, dy), n = h.linye.no; if (!E[n] || d < E[n].d - 1e-6) E[n] = { no: n, d: d, u: dx * sag[0] + dy * sag[1] }; }); });
    var L = Object.keys(E).map(function (n) { return E[n]; }), nos = L.map(function (q) { return q.no; }).sort(function (x, y) { return x - y; }), h = {}; L.sort(function (x, y) { return y.u - x.u || x.no - y.no; }).forEach(function (q, i) { h[q.no] = nos[i]; }); Kt().numaraEsle(pl, h);
  }
  // denenecek yönler: n kadarı, 'duz' her zaman ilk
  function yonler(pl, temiz, Mi, n) { if (!(n > 1) || !uygunMu(pl, temiz)) return ['duz']; return YON.filter(function (y) { return y !== 'duz2' || (Mi._menteseYuz || []).length && Mi._duvIdx; }).slice(0, n); }
  // çevrilebilir mi: elle çizilmiş hat, güzergâh noktası gibi konuma bağlı başka kayıt varsa yalnız düz hesap
  function uygunMu(pl, temiz) { return !!pl && !(temiz && temiz.duzelt && Object.keys(temiz.duzelt).length) && !((pl.cad || {}).hatlar || []).length && !['rotaNokta', 'rotaAlt', 'gecis', 'merkezler'].some(function (k) { return pl[k] && Object.keys(pl[k]).length; }); }
  // panodan sembole kesintisiz olmayan parça sayısı (linye linye, hat uçlarının değmesinden)
  function kopukParca(pl) {
    var N = {}, n = 0, g = Cd().segYakin; ((pl.cad || {}).hatlar || []).forEach(function (h) { if (h.linye) (N[h.linye.no] = N[h.linye.no] || []).push(h); });
    Object.keys(N).forEach(function (k) {
      var S = []; N[k].forEach(function (h) { for (var i = 1; i < h.pts.length; i++) S.push([h.pts[i - 1], h.pts[i], h.lamba]); }); if (!pl.pano) return;
      var deg = function (a, b) { return Math.min(g(b[0], b[1], a[0]).d, g(b[0], b[1], a[1]).d, g(a[0], a[1], b[0]).d, g(a[0], a[1], b[1]).d) < 0.012; }, gor = {}, kuy = [];
      S.forEach(function (s, i) { if (!s[2] && g(s[0], s[1], [pl.pano.x, pl.pano.y]).d < 0.75) { gor[i] = 1; kuy.push(i); } }); while (kuy.length) { var i = kuy.pop(); S.forEach(function (s, j) { if (!gor[j] && deg(S[i], s)) { gor[j] = 1; kuy.push(j); } }); }
      // ulaşılamayan parçalar: lamba hattı değilse kopuktur (lamba hattı anahtarın sapından çıkar, ayrıca denetlenir)
      S.forEach(function (s, j) { if (!gor[j] && !s[2]) n++; });
      // boşta duran köşe: hiçbir parçaya, sembole ya da panoya değmeyen parça ucu (1 cm'lik aralık da görünür)
      S.forEach(function (s, i) { if (!s[2]) [s[0], s[1]].forEach(function (p) { if (Math.hypot(p[0] - pl.pano.x, p[1] - pl.pano.y) < 0.75 || S.some(function (w, j) { return j !== i && g(w[0], w[1], p).d < 0.012; }) || pl.semboller.some(function (q) { return q.l === +k && Math.hypot(q.x - p[0], q.y - p[1]) < 0.02; })) return; n++; }); }); }); return n;
  }
  function olc(pl, Mi) { var p = kop(pl), X = Ln(), L = Ld(); X.toparla(p, Mi); L.lampKir(p, Mi); var k = L.kusur(p, Mi); k.kopuk = X.kopukSem(p).length + Cd().kopukUclar(p).length; k.parca = kopukParca(p); k.toplam = Math.round((k.puan + k.kesisme + k.lam + k.kapi * 1.5 + (k.kopuk + k.parca) * 20) * 100) / 100; return k; }
  // tek yön: çevir, kur, geri çevir, numarala, ölç. Dönüş: { pl, yan, k }
  function* birG(pl, mim, temiz, Mi, y, o) {
    var C = cev(y, Mi.W, Mi.H), Mc = C ? mimari(mim, temiz, y) : Mi; if (!Mc) return null; if (C) planCevir(pl, y, Mi.W, Mi.H);
    if (y === 'duz2') { Mc = mimari(mim, temiz, 'duz'); if (!Mc._duvIdx || !(Mc._menteseYuz || []).length) return null; Mc._menteseYuz.splice(0).forEach(function (i) { Mc._duvIdx.push(i); }); }
    var s = yield* Ld().kurHepsiG(pl, Mc, o); if (C) { planCevir(pl, y, Mi.W, Mi.H, true); delete pl.hatSecim; if (pl.numara === 'sag') numarala(pl); } return { pl: pl, yan: s.yan || 0, k: olc(pl, Mi), yon: y };
  }
  function sec(L) { L = L.filter(Boolean); return L.sort(function (a, b) { return a.k.toplam - b.k.toplam || YON.indexOf(a.yon) - YON.indexOf(b.yon); })[0]; }
  var api = { YON: YON, mimari: mimari, planCevir: planCevir, uygunMu: uygunMu, yonler: yonler, numarala: numarala, olc: olc, birG: birG, bir: function () { var g = birG.apply(null, arguments), q = g.next(); while (!q.done) q = g.next(); return q.value; }, sec: sec, kopukParca: kopukParca };
  if (nd) module.exports = api; else root.TuelsanYonKur = api;
})(typeof window !== 'undefined' ? window : this);
