/* AG bağlantı hattı tasarım yardımcıları (v187, adım 3): güzergâhı parsele göre ölçer (parsel içi / dışı), kofre ve direk yerleşimi önerir,
   malzeme listesini çıkarır. Saf modül (DOM yok). Koordinatlar vaziyet planı pikselidir; olcek = metre/piksel.
   Hat = [Z.direk (bağlantı noktası)] + Z.kablo (ara dönüşler) + [Z.kofre]. Hesaba (ΔU, akım, kısa devre) dokunmaz: o calc.js'te, Vatan Kablo tablolarıyla. */
(function (root) {
  'use strict';
  function d2(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function hat(Z) { return [Z.direk].concat(Z.kablo || [], [Z.kofre]).filter(function (q) { return q && q.length === 2; }); }
  function uzunluk(pts) { var s = 0; for (var i = 0; i + 1 < pts.length; i++) s += d2(pts[i], pts[i + 1]); return s; }
  function icinde(p, poly) {   // nokta çokgenin içinde mi (ışın yöntemi)
    var c = false; for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) { var a = poly[i], b = poly[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c;
  }
  function kesisimT(a, b, c, d) {   // [a,b] doğru parçasının [c,d] ile kesiştiği t (0..1) ya da null
    var rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], den = rx * sy - ry * sx; if (Math.abs(den) < 1e-12) return null;
    var t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / den, u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / den;
    return t > 1e-9 && t < 1 - 1e-9 && u >= 0 && u <= 1 ? t : null;
  }
  // hattın parsel içinde / dışında kalan uzunluğu (piksel); her doğru parça parsel kenarlarında bölünür, parçanın orta noktasına bakılır
  function ayir(pts, poly) {
    var ic = 0, dis = 0;
    if (!poly || poly.length < 3) return { ic: 0, dis: uzunluk(pts) };
    for (var i = 0; i + 1 < pts.length; i++) {
      var a = pts[i], b = pts[i + 1], ts = [0, 1];
      for (var j = 0; j < poly.length; j++) { var t = kesisimT(a, b, poly[j], poly[(j + 1) % poly.length]); if (t != null) ts.push(t); }
      ts.sort(function (x, y) { return x - y; });
      for (var k = 0; k + 1 < ts.length; k++) {
        var m = (ts[k] + ts[k + 1]) / 2, mp = [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m], L = (ts[k + 1] - ts[k]) * d2(a, b);
        if (icinde(mp, poly)) ic += L; else dis += L;
      }
    }
    return { ic: ic, dis: dis };
  }
  function enYakinSinir(poly, p) {
    var en = null;
    for (var i = 0; i < poly.length; i++) {
      var a = poly[i], b = poly[(i + 1) % poly.length], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, t = L2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)) : 0, q = [a[0] + dx * t, a[1] + dy * t], d = d2(p, q);
      if (!en || d < en.d) en = { d: d, p: q, i: i };
    }
    return en;
  }
  // güzergâh önerisi: kofre, bağlantı noktasına en yakın parsel sınırı noktasında (içeri 0,5 m çekilmiş); hat düz çizilir. Z değişmez.
  function oner(Z, olcek) {
    if (!Z.direk || !Z.parsel || Z.parsel.length < 3) return null;
    var en = enYakinSinir(Z.parsel, Z.direk), cx = 0, cy = 0; Z.parsel.forEach(function (q) { cx += q[0]; cy += q[1]; }); cx /= Z.parsel.length; cy /= Z.parsel.length;
    var ux = cx - en.p[0], uy = cy - en.p[1], L = Math.hypot(ux, uy) || 1, ic = 0.5 / (olcek || 1), kofre = [en.p[0] + ux / L * ic, en.p[1] + uy / L * ic];
    if (!icinde(kofre, Z.parsel)) kofre = en.p;
    return { kofre: [Math.round(kofre[0] * 1000) / 1000, Math.round(kofre[1] * 1000) / 1000], kablo: [] };
  }
  // havai hat için ara direkler: dönüş noktalarında ve açıklık aralikM'yi aşan her parçada eşit bölünerek (başlangıç = mevcut bağlantı noktası, son = kofre hariç)
  function direkler(pts, olcek, aralikM) {
    var o = [], ar = (aralikM > 0 ? aralikM : 40) / (olcek || 1);
    for (var i = 0; i + 1 < pts.length; i++) {
      var a = pts[i], b = pts[i + 1], L = d2(a, b), n = Math.max(1, Math.ceil(L / ar - 1e-9));
      for (var k = 1; k < n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
      if (i + 2 < pts.length) o.push([b[0], b[1]]);
    }
    return o.map(function (q) { return [Math.round(q[0] * 1000) / 1000, Math.round(q[1] * 1000) / 1000]; });
  }
  var f1 = function (v) { return (Math.round(v * 10) / 10).toFixed(1).replace('.', ','); };
  // hesap: calc.js agbHesapla sonucu (R.agb); Z: vaziyet; ayar: { pay: % , aralik: m }
  function malzeme(G, Z, ayar) {
    var o = Z.olcek || 0, rt = hat(Z), a = ayar || {}, pay = a.pay != null && a.pay !== '' ? +a.pay : 0, satir = [];
    if (!o || rt.length < 2) return { satir: [], olculdu: false };
    var ay = ayir(rt, Z.parsel), L = uzunluk(rt) * o, dis = ay.dis * o, ic = ay.ic * o, Lp = L * (1 + pay / 100), havai = G.tip === 'HAVAİ';
    var kes = G.kesitYazi ? G.kesitYazi + ' mm²' : '—', tip = (G.kablo || 'NYY') + ' ' + kes;
    var dir = havai ? (Z.direkler || []).length : 0;
    satir.push(['Kablo ' + tip, f1(Lp), 'm', pay ? 'Çizimde ' + f1(L) + ' m + %' + pay + ' pay (uç, kıvrım, çıkışlar)' : 'Çizimde ölçülen hat boyu (pay eklenmedi)']);
    if (!havai) {
      satir.push(['Koruge boru (kablo koruma)', f1(L), 'm', 'Yeraltı hattın tamamı']);
      satir.push(['Kablo ikaz bandı', f1(L), 'm', 'Kablo üstünde']);
    } else {
      satir.push(['Ara direk', String(dir), 'ad', 'Açıklık en çok ' + (a.aralik || 40) + ' m varsayımıyla, dönüşlerde direk; bağlantı noktası mevcut']);
    }
    satir.push(['Kofre (YKR)', '1', 'ad', G.sigorta ? 'Sigorta ' + G.sigorta + ' A' + (G.kA ? ', kesme kapasitesi ' + G.kA : '') : 'Sigorta değeri girilmedi']);
    satir.push(['Kablo ucu / başlığı', '2', 'takım', 'Bağlantı noktası ve kofre ucu']);
    satir.push(['Parsel dışı hat (yol / kaldırım)', f1(dis), 'm', 'Kazı ve yol izni gerektirir']);
    satir.push(['Parsel içi hat', f1(ic), 'm', '']);
    return { satir: satir, olculdu: true, L: L, dis: dis, ic: ic, Lp: Lp, direk: dir };
  }
  // hat tasarımı kontrolleri: komşu parselden geçiş (irtifak / muvafakat), kofre konumu, tek dönüşsüz uzun parça gibi uyarılar
  function kontrol(Z) {
    var u = [], o = Z.olcek, rt = hat(Z); if (!o || rt.length < 2) return u;
    (Z.acik || []).forEach(function (a) {
      if (a.k !== 'parsel' || !a.p || a.p.length < 4) return;
      var ay = ayir(rt, a.p.slice(0, -1)), m = ay.ic * o; if (m > 0.05) u.push('Hat komşu parselden ' + f1(m) + ' m geçiyor: geçiş izni (irtifak / muvafakat) gerekir');
    });
    if (Z.parsel && Z.parsel.length > 2 && Z.kofre) {
      if (!icinde(Z.kofre, Z.parsel)) { var en = enYakinSinir(Z.parsel, Z.kofre); if (en.d * o > 0.3) u.push('Kofre parsel sınırının ' + f1(en.d * o) + ' m dışında; kofre parsel sınırında ya da içinde olmalıdır'); }
    }
    if (Z.parsel && Z.parsel.length > 2 && Z.direk && icinde(Z.direk, Z.parsel)) u.push('Bağlantı noktası (Direk / TR) parselin içinde görünüyor; şebeke direği genellikle parsel dışındadır, kontrol edin');
    return u;
  }
  var api = { kontrol: kontrol, hat: hat, uzunluk: uzunluk, icinde: icinde, ayir: ayir, enYakinSinir: enYakinSinir, oner: oner, direkler: direkler, malzeme: malzeme };
  if (typeof module !== 'undefined') module.exports = api; else root.TuelsanAgbHat = api;
})(this);
