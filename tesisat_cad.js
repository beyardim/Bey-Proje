/* Tesisat planı manuel CAD katmanı (v176). Saf modül (DOM yok, Node'da da çalışır). Koordinatlar metre.
   İLKE: çizimi kullanıcı yapar, yazılım yalnızca yakalar, hizalar, ölçer, bağlantıyı yönetir ve hesaplar.
   - Geometri (pl.cad.hatlar: polyline) ile elektriksel model (hat.linye, pl.cad.baglar, pl.cad.dugumler) AYRIDIR.
     Birbirini kesen iki çizgi elektriksel olarak bağlanmaz; yalnız kullanıcının kurduğu bağlantı (cihaz, pano, T düğümü) sayılır.
   - Hesap: yeni formül yok. Linye uzunluğu ve gerilim düşümü boyu (panodan en uzak sortiye) polyline grafından okunur;
     kat.js linyeler() bu sonucu kullanır, gerisini (iniş, pano çıkışı, pay, calc.js) aynen sürdürür.
   - Her nesnenin kalıcı kimliği vardır (h1, d1, b1, pn1); kayıt / yeniden açma sonrası korunur.
   Veri (pl.cad): { v, hatlar:[{id, pts:[[x,y]..], ad, linye:null|{no,ad,tur,pano,faz,kablo,kesit,koruma,aciklama,renk}}],
     dugumler:[{id, ana, x, y, dallar:[{hat,k}]}], baglar:[{id, hat, k, hedef:{tip:'sembol'|'pano', id, bp}}],
     panolar:[{id,x,y,r,ad,bp}], ayar:{...}, sayac:{h,d,b,pn}, sonNo } */
(function (root) {
  'use strict';
  var BIRIM_AD = 'm';
  var VARSAYILAN_AYAR = {
    ofsetMm: 50,   // OFFSET varsayılan aralığı (mm): merkez çizgiden merkez çizgiye, gerçek koordinat (metre) birimiyle
    osnapAcik: true, ortho: false, polar: true, polarAci: [0, 45, 90, 135, 180, 225, 270, 315], polarTol: 4,
    osnap: { sembol: 1, pano: 1, dugum: 1, uc: 1, orta: 1, kesisim: 1, merkez: 1, dik: 0, yakin: 0, mimari: 1 },
    yakalaPx: 12, noYeniden: 'hayir', renkProfil: 'linye', panoYasla: 'Hayır'
  };
  var RENK = [['#d62728', 1], ['#1f6fd1', 5], ['#2a9d3a', 3], ['#e07b00', 30], ['#8e44ad', 6], ['#8c564b', 34], ['#d6338a', 211], ['#0e9aa7', 4], ['#9a8b00', 50], ['#555555', 8]];
  var FAZ_RENK = { R: ['#c92a2a', 1], S: ['#e0a800', 2], T: ['#1f6fd1', 5], RST: ['#555555', 8] };
  var TUR_RENK = { priz: ['#a07800', 2], priz3: ['#a07800', 2], isik: ['#c2187a', 6], cihaz: ['#1f4fd1', 5] };
  var KATMAN = { pano: 'ELEKTRIK_PANO', linye: 'ELEKTRIK_LINYE', priz: 'ELEKTRIK_PRIZ', isik: 'ELEKTRIK_AYDINLATMA', anahtar: 'ELEKTRIK_ANAHTAR', baglanti: 'ELEKTRIK_BAGLANTI', gecis: 'ELEKTRIK_KAT_GECISI', zayif: 'ZAYIF_AKIM', mimari: 'MIMARI' };
  var PANO_W = 0.56, PANO_H = 0.28;   // kat.js panoE (sz = 0,35 m) ile aynı ölçüler; bağlantı noktaları bu geometriden çıkar

  // ------------------------------------------------------------------ yardımcılar
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function kopya(o) { return JSON.parse(JSON.stringify(o)); }
  function yuvarla(v) { return Math.round(v * 1000) / 1000; }
  function bos(v) { return v == null || String(v).trim() === ''; }
  function sayiAl(v) { return +String(v == null ? '' : v).trim().replace(',', '.'); }
  function uzunluk(pts) { var s = 0; for (var i = 1; i < pts.length; i++) s += dist(pts[i - 1], pts[i]); return s; }
  function sinir(pts) { var x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity; pts.forEach(function (p) { x1 = Math.min(x1, p[0]); y1 = Math.min(y1, p[1]); x2 = Math.max(x2, p[0]); y2 = Math.max(y2, p[1]); }); return [x1, y1, x2, y2]; }
  // doğru parçası a-b üzerinde p'ye en yakın nokta: { p, t (0..1), d }
  function segYakin(a, b, p) {
    var dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = l2 < 1e-18 ? 0 : ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2;
    t = Math.max(0, Math.min(1, t)); var q = [a[0] + dx * t, a[1] + dy * t]; return { p: q, t: t, d: dist(p, q) };
  }
  // polyline üzerinde en yakın nokta: { p, seg, t, d, s (başlangıçtan boy) }
  function polyYakin(pts, p) {
    var en = null, s0 = 0;
    for (var i = 1; i < pts.length; i++) { var r = segYakin(pts[i - 1], pts[i], p), L = dist(pts[i - 1], pts[i]); if (!en || r.d < en.d) en = { p: r.p, seg: i - 1, t: r.t, d: r.d, s: s0 + L * r.t }; s0 += L; }
    return en;
  }
  // iki doğru parçasının kesişimi (uç dokunuşları dahil): { p, t, u } ya da null (paralel / kesişmez)
  function segKesis(a, b, c, d) {
    var rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], den = rx * sy - ry * sx;
    if (Math.abs(den) < 1e-12) return null;
    var t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / den, u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / den, e = 1e-9;
    if (t < -e || t > 1 + e || u < -e || u > 1 + e) return null;
    return { p: [a[0] + rx * t, a[1] + ry * t], t: Math.max(0, Math.min(1, t)), u: Math.max(0, Math.min(1, u)) };
  }
  // sonsuz doğru kesişimi (miter köşesi için)
  function dogruKesis(a, b, c, d) {
    var rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], den = rx * sy - ry * sx;
    if (Math.abs(den) < 1e-12) return null; var t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / den; return [a[0] + rx * t, a[1] + ry * t];
  }
  // iki polyline'ın kesişimleri: [{p, ia, ta, ib, tb, sa, sb}] (sa / sb: kendi başlangıcından boy)
  function kesisimler(A, B) {
    var out = [], sa = 0;
    for (var i = 1; i < A.length; i++) { var La = dist(A[i - 1], A[i]), sb = 0;
      for (var j = 1; j < B.length; j++) { var Lb = dist(B[j - 1], B[j]), k = segKesis(A[i - 1], A[i], B[j - 1], B[j]);
        if (k) out.push({ p: k.p, ia: i - 1, ta: k.t, ib: j - 1, tb: k.u, sa: sa + La * k.t, sb: sb + Lb * k.u }); sb += Lb; }
      sa += La; }
    return out;
  }
  // kendi içinde kesişen (komşu olmayan parçalar) var mı
  function kendiKesen(pts) {
    for (var i = 1; i < pts.length; i++) for (var j = i + 2; j < pts.length; j++) { var k = segKesis(pts[i - 1], pts[i], pts[j - 1], pts[j]); if (k) return true; }
    return false;
  }
  // iki doğru parçası aynı doğru üstünde ve üst üste biniyor mu (uzunluğu > tol)
  function ustUste(a, b, c, d, tol) {
    var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 1e-9) return false;
    var ux = dx / L, uy = dy / L, n1 = Math.abs((c[0] - a[0]) * uy - (c[1] - a[1]) * ux), n2 = Math.abs((d[0] - a[0]) * uy - (d[1] - a[1]) * ux);
    if (n1 > 1e-6 || n2 > 1e-6) return false;
    var t1 = (c[0] - a[0]) * ux + (c[1] - a[1]) * uy, t2 = (d[0] - a[0]) * ux + (d[1] - a[1]) * uy, lo = Math.max(0, Math.min(t1, t2)), hi = Math.min(L, Math.max(t1, t2));
    return hi - lo > (tol || 1e-6);
  }
  function aciDeg(a, b) { var d = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; return d < 0 ? d + 360 : d; }
  function normAci(d) { d = d % 360; return d < 0 ? d + 360 : d; }

  // ------------------------------------------------------------------ veri
  function veri(pl) {
    if (!pl) return null;
    var c = pl.cad;
    if (!c || typeof c !== 'object') c = pl.cad = {};
    c.v = c.v || 1; c.hatlar = c.hatlar || []; c.dugumler = c.dugumler || []; c.baglar = c.baglar || []; c.panolar = c.panolar || [];
    c.sayac = c.sayac || { h: 0, d: 0, b: 0, pn: 0 }; c.sonNo = c.sonNo || 0;
    var a = c.ayar = c.ayar || {};
    Object.keys(VARSAYILAN_AYAR).forEach(function (k) { if (a[k] == null) a[k] = kopya(VARSAYILAN_AYAR[k]); });
    Object.keys(VARSAYILAN_AYAR.osnap).forEach(function (k) { if (a.osnap[k] == null) a.osnap[k] = VARSAYILAN_AYAR.osnap[k]; });
    if (a.osnapV !== 2) { a.osnapV = 2; a.osnap.mimari = 1; }   // v240: mimari uçlarına yapışma artık açık gelir; kullanıcı kapatırsa kapalı kalır
    return c;
  }
  function varMi(pl) { return !!(pl && pl.cad && pl.cad.hatlar && pl.cad.hatlar.length); }
  function kimlik(c, tur) { var on = { h: 'h', d: 'd', b: 'b', pn: 'pn' }[tur]; c.sayac[tur] = (c.sayac[tur] || 0) + 1; return on + c.sayac[tur]; }
  function hatBul(pl, id) { var H = (pl.cad && pl.cad.hatlar) || []; for (var i = 0; i < H.length; i++) if (H[i].id === id) return H[i]; return null; }
  function sembolBul(pl, id) { var S = pl.semboller || []; for (var i = 0; i < S.length; i++) if (S[i].id === id) return S[i]; return null; }
  function sembolSira(pl, id) { var S = pl.semboller || []; for (var i = 0; i < S.length; i++) if (S[i].id === id) return i; return -1; }
  function ayar(pl) { return veri(pl).ayar; }
  function ofsetM(pl) { var v = sayiAl(ayar(pl).ofsetMm); return v > 0 ? v / 1000 : 0.05; }

  // ------------------------------------------------------------------ bağlantı noktaları (pano ve sembol)
  function panoGeo(p) {
    var r = p.r, n = r == null || r === '' ? null : [Math.cos(+r * Math.PI / 180), Math.sin(+r * Math.PI / 180)], nn = n || [0, 1], t = [nn[1], -nn[0]], v0 = n ? 0 : -PANO_H / 2;
    var P = function (u, v) { return [p.x + u * t[0] + v * nn[0], p.y + u * t[1] + v * nn[1]]; };
    var bp = [{ id: 'on', ad: 'Ön', p: P(0, v0 + PANO_H) }, { id: 'arka', ad: 'Arka', p: P(0, v0) }, { id: 'sol', ad: 'Sol', p: P(-PANO_W / 2, v0 + PANO_H / 2) }, { id: 'sag', ad: 'Sağ', p: P(PANO_W / 2, v0 + PANO_H / 2) }, { id: 'merkez', ad: 'Merkez', p: P(0, v0 + PANO_H / 2) }];
    (p.bp || []).forEach(function (b) { if (b && b.id && isFinite(+b.u) && isFinite(+b.v)) bp.push({ id: b.id, ad: b.ad || b.id, p: P(+b.u, v0 + PANO_H / 2 + +b.v), ozel: true }); });
    return { merkez: P(0, v0 + PANO_H / 2), bp: bp, t: t, n: nn, v0: v0 };
  }
  function panolar(pl) {
    var o = []; if (pl.pano) o.push(Object.assign({ id: 'ana', ad: 'Ana pano' }, pl.pano, { id: 'ana' }));
    ((pl.cad && pl.cad.panolar) || []).forEach(function (q) { o.push(q); }); return o;
  }
  function panoBul(pl, id) { var L = panolar(pl); for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i]; return null; }
  function sembolBP(q) {
    var r = q.r, n = r == null || r === '' ? [0, 1] : [Math.cos(+r * Math.PI / 180), Math.sin(+r * Math.PI / 180)], t = [n[1], -n[0]];
    var bp = [{ id: 'c', ad: 'Merkez', p: [q.x, q.y] }];
    (q.bp || []).forEach(function (b) { if (b && b.id && isFinite(+b.u) && isFinite(+b.v)) bp.push({ id: b.id, ad: b.ad || b.id, p: [q.x + +b.u * t[0] + +b.v * n[0], q.y + +b.u * t[1] + +b.v * n[1]], ozel: true }); });
    return bp;
  }
  function hedefNokta(pl, h) {
    if (!h) return null;
    if (h.tip === 'pano') { var pn = panoBul(pl, h.id); if (!pn) return null; var g = panoGeo(pn), b = g.bp.filter(function (x) { return x.id === (h.bp || 'on'); })[0]; return b ? b.p.slice() : g.merkez.slice(); }
    if (h.tip === 'sembol') { var q = sembolBul(pl, h.id); if (!q) return null; var s = sembolBP(q), b2 = s.filter(function (x) { return x.id === (h.bp || 'c'); })[0]; return b2 ? b2.p.slice() : [q.x, q.y]; }
    return null;
  }

  // ------------------------------------------------------------------ OSNAP
  var OSNAP_AD = { sembol: 'Sembol bağlantısı', pano: 'Pano bağlantısı', dugum: 'Düğüm', uc: 'Uç nokta', kesisim: 'Kesişim', orta: 'Orta nokta', merkez: 'Merkez', dik: 'Dik', yakin: 'En yakın', mimari: 'Mimari' };
  var OSNAP_SIRA = ['sembol', 'pano', 'dugum', 'uc', 'kesisim', 'orta', 'merkez', 'dik', 'yakin'];
  // w: fare konumu (m); opt: { tol (m), ref: önceki nokta (dik için), haric: {hat, k}, mod: {…aç/kapa geçersiz kıl}, Mi }
  function yakala(pl, w, opt) {
    opt = opt || {}; var A = ayar(pl), tol = opt.tol || 0.1, mod = Object.assign({}, A.osnap, opt.mod || {});
    if (A.osnapAcik === false && !opt.zorla) return null;
    var aday = [], ekle = function (tip, p, ek) { var d = dist(p, w); if (d <= tol) aday.push(Object.assign({ tip: tip, p: p, d: d, ad: OSNAP_AD[tip] }, ek || {})); };
    var haric = opt.haric || null, segs = [];
    (pl.cad.hatlar || []).forEach(function (h) {
      var pts = h.pts; if (haric && haric.hat === h.id && haric.tum) return;
      var b = sinir(pts); if (w[0] < b[0] - tol || w[0] > b[2] + tol || w[1] < b[1] - tol || w[1] > b[3] + tol) return;
      for (var i = 0; i < pts.length; i++) { if (haric && haric.hat === h.id && haric.k === i) continue; if (mod.uc) ekle('uc', pts[i].slice(), { hat: h.id, k: i }); }
      for (var j = 1; j < pts.length; j++) {
        var a = pts[j - 1], c = pts[j];
        if (mod.orta) ekle('orta', [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], { hat: h.id, seg: j - 1 });
        var yk = segYakin(a, c, w);
        if (yk.d <= tol) { segs.push({ a: a, b: c, hat: h.id, seg: j - 1 });
          if (mod.yakin) ekle('yakin', yk.p, { hat: h.id, seg: j - 1, t: yk.t });
          if (mod.dik && opt.ref) { var dx = c[0] - a[0], dy = c[1] - a[1], l2 = dx * dx + dy * dy; if (l2 > 1e-12) { var tt = ((opt.ref[0] - a[0]) * dx + (opt.ref[1] - a[1]) * dy) / l2; if (tt > 0 && tt < 1) ekle('dik', [a[0] + dx * tt, a[1] + dy * tt], { hat: h.id, seg: j - 1 }); } } }
      }
    });
    if (mod.kesisim) {
      var kn = Mi_segs(opt.Mi, w, tol, mod.mimari);
      var tum = segs.concat(kn);
      for (var i1 = 0; i1 < tum.length; i1++) for (var j1 = i1 + 1; j1 < tum.length; j1++) { var s1 = tum[i1], s2 = tum[j1]; if (s1.hat && s1.hat === s2.hat && Math.abs(s1.seg - s2.seg) < 2) continue; if (!s1.hat && !s2.hat && (dist(s1.a, s2.a) < 0.002 || dist(s1.a, s2.b) < 0.002 || dist(s1.b, s2.a) < 0.002 || dist(s1.b, s2.b) < 0.002)) continue; var k = segKesis(s1.a, s1.b, s2.a, s2.b); if (k) ekle('kesisim', k.p, { hat: s1.hat, hat2: s2.hat }); }
    }
    // v240: duvar ve kapı uçları. Kapı yayı gibi eğrilerin ara noktaları uç sayılmaz; orta nokta yalnız 0,5 m'den uzun çizgide
    if (mod.mimari && opt.Mi) { var MS = Mi_segs(opt.Mi, w, tol, true), eg = function (s, p, o) { var n = 0, eg1 = false; MS.forEach(function (z) { if (z === s) return; var u = dist(z.a, p) < 0.002 ? z.b : dist(z.b, p) < 0.002 ? z.a : null; if (!u) return; n++; var c = ((p[0] - o[0]) * (u[0] - p[0]) + (p[1] - o[1]) * (u[1] - p[1])) / (dist(p, o) * dist(u, p) || 1); if (c > 0.77) eg1 = true; }); return n === 1 && eg1; };
      MS.forEach(function (s) { [[s.a, s.b], [s.b, s.a]].forEach(function (z) { if (dist(z[0], w) <= tol && !eg(s, z[0], z[1])) ekle('uc', z[0].slice(), { mimari: true, ad: 'Uç · mimari' }); }); if (mod.orta && dist(s.a, s.b) > 0.5) ekle('orta', [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2], { mimari: true, ad: 'Orta · mimari' }); }); }
    if (mod.dugum) (pl.cad.dugumler || []).forEach(function (d) { ekle('dugum', [d.x, d.y], { dugum: d.id }); });
    if (mod.pano) panolar(pl).forEach(function (pn) { panoGeo(pn).bp.forEach(function (b) { if (b.id === 'merkez') { if (mod.merkez) ekle('merkez', b.p.slice(), { pano: pn.id }); } else ekle('pano', b.p.slice(), { pano: pn.id, bp: b.id, ad: 'Pano bağlantısı · ' + (pn.ad || pn.id) + ' · ' + b.ad }); }); });
    (pl.semboller || []).forEach(function (q) {
      sembolBP(q).forEach(function (b) { if (b.id === 'c') { if (mod.merkez) ekle('merkez', b.p.slice(), { sembol: q.id }); if (mod.sembol) ekle('sembol', b.p.slice(), { sembol: q.id, bp: b.id, ad: 'Sembol bağlantısı · merkez' }); } else if (mod.sembol) ekle('sembol', b.p.slice(), { sembol: q.id, bp: b.id, ad: 'Sembol bağlantısı · ' + b.ad }); });
    });
    if (!aday.length) return null;
    aday.sort(function (x, y) { var ox = OSNAP_SIRA.indexOf(x.tip), oy = OSNAP_SIRA.indexOf(y.tip); if (ox < 0) ox = 99; if (oy < 0) oy = 99; return ox - oy || x.d - y.d; });
    // sembol / pano bağlantısı ve düğüm en önde; diğerlerinde en yakın olan kazanır (AutoCAD gibi: aynı mesafede öncelik sırası)
    var onc = aday.filter(function (a) { return a.tip === 'sembol' || a.tip === 'pano' || a.tip === 'dugum'; });
    if (onc.length) return onc.sort(function (x, y) { return x.d - y.d; })[0];
    aday.sort(function (x, y) { return x.d - y.d || OSNAP_SIRA.indexOf(x.tip) - OSNAP_SIRA.indexOf(y.tip); });
    return aday[0];
  }
  function Mi_segs(Mi, w, tol, ac) {
    var o = []; if (!ac || !Mi || !Mi.seg) return o;
    for (var i = 0; i < Mi.seg.length; i += 5) { var a = [Mi.seg[i], Mi.seg[i + 1]], b = [Mi.seg[i + 2], Mi.seg[i + 3]];
      if (Math.min(a[0], b[0]) - tol > w[0] || Math.max(a[0], b[0]) + tol < w[0] || Math.min(a[1], b[1]) - tol > w[1] || Math.max(a[1], b[1]) + tol < w[1]) continue; o.push({ a: a, b: b }); }
    return o;
  }

  // ------------------------------------------------------------------ v240: İZLEME (AutoCAD OTRACK) ve PENCERE SEÇİMİ
  // N: üzerinde beklenen noktalar. İmleç birinin yatay / düşey hizasına gelince o hizaya oturur; ikinci hiza (başka nokta ya da son tıklanan ref) varsa kesişimine. Dönüş: { p, cz: [[nokta, p]…] } | null
  function izle(N, ref, w, tol) {
    if (!N || !N.length) return null; var en = [null, null]; N.forEach(function (q) { [0, 1].forEach(function (k) { var d = Math.abs(w[k] - q[k]); if (d <= tol && Math.abs(w[1 - k] - q[1 - k]) > tol && (!en[k] || d < en[k].d - 1e-9)) en[k] = { d: d, q: q }; }); });
    if (!en[0] && !en[1]) return null; if (ref && !(en[0] && en[1])) { var b = en[0] ? 1 : 0, d2 = Math.abs(w[b] - ref[b]); if (d2 <= tol * 1.5 && Math.abs(w[1 - b] - ref[1 - b]) > tol) en[b] = { d: d2, q: ref }; }
    var p = [en[0] ? en[0].q[0] : w[0], en[1] ? en[1].q[1] : w[1]]; return { p: p, cz: en.filter(Boolean).map(function (e) { return [e.q.slice(), p]; }) };
  }
  // a → b soldan sağa: pencere (yalnız tamamen içinde kalanlar) · sağdan sola: kesen (değen her şey). Dönüş: { kesen, sem: [sıra], hat: [kimlik] }
  function pencereSec(pl, a, b, o) {
    o = o || {}; var kes = b[0] < a[0], x1 = Math.min(a[0], b[0]), x2 = Math.max(a[0], b[0]), y1 = Math.min(a[1], b[1]), y2 = Math.max(a[1], b[1]), ic = function (p) { return p[0] >= x1 && p[0] <= x2 && p[1] >= y1 && p[1] <= y2; }, K = [[x1, y1], [x2, y1], [x2, y2], [x1, y2]], sem = [], hat = [];
    (pl.semboller || []).forEach(function (q, i) { if (o.sembol && !o.sembol(q)) return; var r = 0.12, n = q.r == null || q.r === '' ? [0, 0] : [Math.cos(q.r * Math.PI / 180) * 0.12, Math.sin(q.r * Math.PI / 180) * 0.12], c = [q.x + n[0], q.y + n[1]]; if (kes ? c[0] + r >= x1 && c[0] - r <= x2 && c[1] + r >= y1 && c[1] - r <= y2 : ic([c[0] - r, c[1] - r]) && ic([c[0] + r, c[1] + r])) sem.push(i); });
    if (o.hatsiz !== true) ((pl.cad || {}).hatlar || []).forEach(function (h) { if (o.hat && !o.hat(h)) return; var t = h.pts.every(ic); if (!t && kes) t = h.pts.some(ic) || h.pts.some(function (p, i) { return i && K.some(function (k, j) { return !!segKesis(h.pts[i - 1], p, k, K[(j + 1) % 4]); }); }); if (t) hat.push(h.id); });
    return { kesen: kes, sem: sem, hat: hat };
  }

  // ------------------------------------------------------------------ ORTHO / POLAR / sayısal giriş
  // a: önceki nokta, w: fare. ayar: { ortho, polar, polarAci, polarTol }. Dönüş: { p, aci, uz, tip: 'ortho'|'polar'|'serbest' }
  function kisitla(a, w, ay) {
    var dx = w[0] - a[0], dy = w[1] - a[1], uz = Math.hypot(dx, dy), aci = uz < 1e-12 ? 0 : normAci(Math.atan2(dy, dx) * 180 / Math.PI);
    if (ay && ay.ortho) { var yatay = Math.abs(dx) >= Math.abs(dy); return { p: yatay ? [w[0], a[1]] : [a[0], w[1]], aci: yatay ? (dx >= 0 ? 0 : 180) : (dy >= 0 ? 90 : 270), uz: yatay ? Math.abs(dx) : Math.abs(dy), tip: 'ortho' }; }
    if (ay && ay.polar && uz > 1e-9) {
      var L = (ay.polarAci && ay.polarAci.length ? ay.polarAci : [0, 90, 180, 270]).concat(ay.ekAci || []).map(Number), tol = ay.polarTol == null ? 4 : +ay.polarTol, en = null;
      L.forEach(function (p) { var fark = Math.abs(((aci - p + 540) % 360) - 180); if (fark <= tol && (!en || fark < en.fark)) en = { aci: normAci(p), fark: fark }; });
      if (en) { var r = en.aci * Math.PI / 180, uu = dx * Math.cos(r) + dy * Math.sin(r); if (uu > 0) return { p: [a[0] + uu * Math.cos(r), a[1] + uu * Math.sin(r)], aci: en.aci, uz: uu, tip: 'polar' }; }
    }
    return { p: [w[0], w[1]], aci: aci, uz: uz, tip: 'serbest' };
  }
  // sayısal giriş: "2,5" (uzunluk, yön önceki yöndür), "2,5<45" (uzunluk<açı), "@1,2" / "1,2" (dx,dy)
  function girdiCoz(s, a, yonAci) {
    s = String(s == null ? '' : s).trim().replace(/\s+/g, ''); if (!s || !a) return null;
    var m = s.match(/^@?(-?[\d.,]+);(-?[\d.,]+)$/) || s.match(/^@(-?[\d.,]+),(-?[\d.,]+)$/);
    if (/^@?-?[\d.]+,-?[\d.]+$/.test(s) && s.indexOf(',') > 0 && /^@/.test(s)) m = s.match(/^@(-?[\d.]+),(-?[\d.]+)$/);
    if (m) { var dx = sayiAl(m[1]), dy = sayiAl(m[2]); if (!isFinite(dx) || !isFinite(dy)) return null; return { p: [a[0] + dx, a[1] + dy], uz: Math.hypot(dx, dy), aci: normAci(Math.atan2(dy, dx) * 180 / Math.PI) }; }
    var k = s.match(/^(\d+(?:[.,]\d+)?)(?:<(-?\d+(?:[.,]\d+)?))?$/); if (!k) return null;
    var L = sayiAl(k[1]), ac = k[2] != null ? normAci(sayiAl(k[2])) : (yonAci == null ? 0 : normAci(yonAci)); if (!(L > 0)) return null;
    var r = ac * Math.PI / 180; return { p: [yuvarla(a[0] + L * Math.cos(r)), yuvarla(a[1] + L * Math.sin(r))], uz: L, aci: ac };
  }

  // ------------------------------------------------------------------ OFFSET
  // pts'ı d (m) kadar yana öteler. taraf: 'sol' | 'sag' (çizim yönüne göre). Dönüş: { ok, pts } | { ok:false, hata }
  function offsetPoly(pts, d, taraf, kose) {   // kose: 'yuvarla' = dış köşelerde yay (kesikli doğrularla), varsayılan miter
    if (!(d > 0)) return { ok: false, hata: 'Offset mesafesi sıfırdan büyük olmalı' };
    // ardışık aynı noktaları ele
    var P = pts.filter(function (p, i) { return i === 0 || dist(p, pts[i - 1]) > 1e-9; });
    if (P.length < 2) return { ok: false, hata: 'Hat tek noktaya indirgenmiş, offset alınamaz' };
    var s = taraf === 'sag' ? -1 : 1, seg = [];
    for (var i = 1; i < P.length; i++) { var dx = P[i][0] - P[i - 1][0], dy = P[i][1] - P[i - 1][1], L = Math.hypot(dx, dy), nx = -dy / L * s * d, ny = dx / L * s * d; seg.push([[P[i - 1][0] + nx, P[i - 1][1] + ny], [P[i][0] + nx, P[i][1] + ny], [dx / L, dy / L]]); }
    var out = [seg[0][0]];
    for (var k = 1; k < seg.length; k++) {
      var s1 = seg[k - 1], s2 = seg[k], cr = s1[2][0] * s2[2][1] - s1[2][1] * s2[2][0], dt = s1[2][0] * s2[2][0] + s1[2][1] * s2[2][1];
      if (Math.abs(cr) < 1e-9) {   // doğrusal devam ya da geri dönüş
        if (dt < 0) return { ok: false, hata: 'Hat kendi üzerine geri dönüyor (180° dönüş): offset oluşturulamaz' };
        out.push(s1[1]); continue;
      }
      var m = dogruKesis(s1[0], s1[1], s2[0], s2[1]); if (!m) { out.push(s1[1]); continue; }
      // keskin köşe: miter uzunluğu mesafenin 4 katını aşarsa iki noktalı kesik (bevel) köşe kullanılır
      var dm = dist(m, P[k]);
      if (kose === 'yuvarla' && cr * s < 0) {   // dış köşe: P[k] merkezli, d yarıçaplı yay
        var a1 = Math.atan2(s1[1][1] - P[k][1], s1[1][0] - P[k][0]), a2 = Math.atan2(s2[0][1] - P[k][1], s2[0][0] - P[k][0]), da = a2 - a1; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
        var ns = Math.max(2, Math.ceil(Math.abs(da) / (Math.PI / 12))); for (var yi = 0; yi <= ns; yi++) { var aa = a1 + da * yi / ns; out.push([P[k][0] + d * Math.cos(aa), P[k][1] + d * Math.sin(aa)]); }
      }
      else if (dm > 4 * d && cr * s < 0) { out.push(s1[1]); out.push(s2[0]); } else out.push(m);
    }
    out.push(seg[seg.length - 1][1]);
    // geçerlilik: her parça yönünü korumalı (iç köşede parça tersine dönmesin) ve hat kendini kesmemeli
    for (var q = 1; q < out.length; q++) {
      var kaynak = null; // hangi özgün parçaya karşılık geldiğini yaklaşık yönle denetle
      var vx = out[q][0] - out[q - 1][0], vy = out[q][1] - out[q - 1][1], lv = Math.hypot(vx, vy);
      if (lv < 1e-9) continue;
      var ok = false; for (var z = 0; z < seg.length; z++) if (vx * seg[z][2][0] + vy * seg[z][2][1] > 0.999 * lv && Math.abs(vx * seg[z][2][1] - vy * seg[z][2][0]) < 1e-6 * Math.max(1, lv)) { ok = true; break; }
      if (!ok && !(out.length > seg.length + 1)) return { ok: false, hata: 'Offset mesafesi köşelere göre fazla büyük: hat kendi üzerine katlanıyor. Mesafeyi küçültün ya da hattı bölün' };
    }
    if (kendiKesen(out)) return { ok: false, hata: 'Offset sonucu kendini kesiyor (iç köşede mesafe fazla). Mesafeyi küçültün ya da hattı bölün' };
    return { ok: true, pts: out.map(function (p) { return [yuvarla(p[0]), yuvarla(p[1])]; }) };
  }

  // ------------------------------------------------------------------ hat ve nesne işlemleri
  function hatEkle(pl, pts, ozellik) {
    var c = veri(pl), P = pts.filter(function (p, i) { return i === 0 || dist(p, pts[i - 1]) > 1e-6; }).map(function (p) { return [yuvarla(p[0]), yuvarla(p[1])]; });
    if (P.length < 2) return { ok: false, msg: 'Hat için en az iki farklı nokta gerekir' };
    var h = Object.assign({ id: kimlik(c, 'h'), pts: P, linye: null }, ozellik || {}); c.hatlar.push(h); return { ok: true, hat: h };
  }
  function baglariKaldir(pl, f) { var c = veri(pl); c.baglar = c.baglar.filter(function (b) { return !f(b); }); }
  function koseTasi(pl, hatId, k, p) {
    var h = hatBul(pl, hatId); if (!h || k < 0 || k >= h.pts.length) return { ok: false, msg: 'Köşe bulunamadı' };
    var b = baglantiBul(pl, hatId, k); if (b && !(p && b.__izin)) return { ok: false, msg: 'Bu köşe ' + baglantiAd(pl, b) + ' bağlantısını taşıyor. Önce bağlantıyı koparın' };
    if (!b) { var dg = dugumBul(pl, hatId, k); if (dg) return { ok: false, msg: 'Bu köşe bir T bağlantısının ucu. Önce bağlantıyı koparın' }; }
    var d0 = (veri(pl).dugumler || []).filter(function (d) { return d.ana === hatId; });
    h.pts[k] = [yuvarla(p[0]), yuvarla(p[1])]; senkron(pl); return { ok: true, dugumGitti: d0.length };
  }
  function koseEkle(pl, hatId, seg, p) { var h = hatBul(pl, hatId); if (!h || seg < 0 || seg >= h.pts.length - 1) return { ok: false, msg: 'Parça bulunamadı' };
    // araya köşe eklemek bağ ve düğümlerin köşe numaralarını kaydırır
    h.pts.splice(seg + 1, 0, [yuvarla(p[0]), yuvarla(p[1])]);
    veri(pl).baglar.forEach(function (b) { if (b.hat === hatId && b.k > seg) b.k++; });
    veri(pl).dugumler.forEach(function (d) { d.dallar.forEach(function (x) { if (x.hat === hatId && x.k > seg) x.k++; }); });
    return { ok: true }; }
  function koseSil(pl, hatId, k) {
    var h = hatBul(pl, hatId); if (!h || k < 0 || k >= h.pts.length) return { ok: false, msg: 'Köşe bulunamadı' };
    if (h.pts.length <= 2) return { ok: false, msg: 'Hatta en az iki köşe kalmalı' };
    var b = baglantiBul(pl, hatId, k); if (b) return { ok: false, msg: 'Bu köşe ' + baglantiAd(pl, b) + ' bağlantısını taşıyor. Önce bağlantıyı koparın' };
    if (dugumBul(pl, hatId, k)) return { ok: false, msg: 'Bu köşe bir T bağlantısının ucu. Önce bağlantıyı koparın' };
    h.pts.splice(k, 1);
    veri(pl).baglar.forEach(function (x) { if (x.hat === hatId && x.k > k) x.k--; });
    veri(pl).dugumler.forEach(function (d) { d.dallar.forEach(function (x) { if (x.hat === hatId && x.k > k) x.k--; }); });
    senkron(pl); return { ok: true }; }
  // seçili hatları (id listesi), sembolleri (indeks) ve ana panoyu dx,dy kadar taşır. Hat uçları bağlı olduğu nesneyle taşınır.
  function tasi(pl, o, dx, dy) {
    var c = veri(pl), sayi = { hat: 0, sembol: 0, pano: 0 };
    (o.hatlar || []).forEach(function (id) { var h = hatBul(pl, id); if (!h) return; h.pts = h.pts.map(function (p) { return [yuvarla(p[0] + dx), yuvarla(p[1] + dy)]; }); sayi.hat++; });
    (o.semboller || []).forEach(function (i) { var q = (pl.semboller || [])[i]; if (!q) return; q.x = yuvarla(q.x + dx); q.y = yuvarla(q.y + dy); sayi.sembol++; });
    if (o.pano) { if (o.pano === 'ana' && pl.pano) { pl.pano.x = yuvarla(pl.pano.x + dx); pl.pano.y = yuvarla(pl.pano.y + dy); sayi.pano++; } else { var pn = (c.panolar || []).filter(function (x) { return x.id === o.pano; })[0]; if (pn) { pn.x = yuvarla(pn.x + dx); pn.y = yuvarla(pn.y + dy); sayi.pano++; } } }
    // taşınan hatlar bağlı oldukları (taşınmayan) nesnelerden kopmaz: ucu o nesnenin bağlantı noktasına geri çekilir (güzergâh yeniden çizilmez)
    senkron(pl); return { ok: true, say: sayi };
  }
  function kopyala(pl, hatId, dx, dy, elektrikli) {
    var h = hatBul(pl, hatId); if (!h) return { ok: false, msg: 'Hat bulunamadı' }; var c = veri(pl);
    var y = { id: kimlik(c, 'h'), pts: h.pts.map(function (p) { return [yuvarla(p[0] + dx), yuvarla(p[1] + dy)]; }), linye: null };
    if (h.katman) y.katman = h.katman;
    if (elektrikli && h.linye) { var no = yeniNo(pl); y.linye = Object.assign(kopya(h.linye), { no: no }); }
    c.hatlar.push(y); return { ok: true, hat: y };
  }
  // hatları siler; bağlantı kaybı raporu döner: { ok, kayip: [metin] }
  function sil(pl, idler) {
    var c = veri(pl), kayip = [], set = {}; idler.forEach(function (i) { set[i] = 1; });
    c.baglar.forEach(function (b) { if (set[b.hat]) kayip.push(baglantiAd(pl, b)); });
    c.dugumler.forEach(function (d) { if (set[d.ana]) kayip.push('T düğümü ' + d.id + ' (' + d.dallar.length + ' dal)'); d.dallar.forEach(function (x) { if (set[x.hat] && !set[d.ana]) kayip.push('T dalı ' + x.hat); }); });
    c.hatlar = c.hatlar.filter(function (h) { return !set[h.id]; });
    c.baglar = c.baglar.filter(function (b) { return !set[b.hat]; });
    c.dugumler.forEach(function (d) { d.dallar = d.dallar.filter(function (x) { return !set[x.hat]; }); });
    c.dugumler = c.dugumler.filter(function (d) { return !set[d.ana] && d.dallar.length; });
    return { ok: true, kayip: kayip };
  }
  // iki hattı uç uca birleştirir (uçlar arası ≤ tol); linyeleri farklıysa reddeder
  function birlestir(pl, id1, id2, tol) {
    var a = hatBul(pl, id1), b = hatBul(pl, id2), c = veri(pl); tol = tol || 0.002;
    if (!a || !b || id1 === id2) return { ok: false, msg: 'İki ayrı hat seçin' };
    if (a.linye && b.linye && a.linye.no !== b.linye.no) return { ok: false, msg: 'Hatlar farklı linyelere atanmış (L' + a.linye.no + ' ve L' + b.linye.no + '); birleştirilemez' };
    var A = a.pts, B = b.pts, e = [[dist(A[A.length - 1], B[0]), 0, 0], [dist(A[A.length - 1], B[B.length - 1]), 0, 1], [dist(A[0], B[0]), 1, 0], [dist(A[0], B[B.length - 1]), 1, 1]].sort(function (x, y) { return x[0] - y[0]; })[0];
    if (e[0] > tol) return { ok: false, msg: 'Hatların uçları uç uca gelmiyor (en yakın uçlar ' + (e[0] * 100).toFixed(1).replace('.', ',') + ' cm arayla)' };
    var aters = !!e[1], bters = !!e[2], P1 = aters ? A.slice().reverse() : A.slice(), P2 = bters ? B.slice().reverse() : B.slice(), n1 = P1.length;
    // bağlantı ve düğüm köşe numaralarını yeni hatta taşı
    var m1 = function (k) { return aters ? A.length - 1 - k : k; }, m2 = function (k) { return n1 - 1 + (bters ? B.length - 1 - k : k); };
    c.baglar.forEach(function (x) { if (x.hat === id1) x.k = m1(x.k); else if (x.hat === id2) { x.hat = id1; x.k = m2(x.k); } });
    c.dugumler.forEach(function (d) { if (d.ana === id2) d.ana = id1; d.dallar.forEach(function (x) { if (x.hat === id1) x.k = m1(x.k); else if (x.hat === id2) { x.hat = id1; x.k = m2(x.k); } }); });
    a.pts = P1.concat(P2.slice(1)); if (!a.linye && b.linye) a.linye = b.linye;
    c.hatlar = c.hatlar.filter(function (h) { return h.id !== id2; });
    // birleşme noktasındaki bağlar ortak köşede çakışırsa ikisi de korunur (aynı köşe)
    return { ok: true, hat: a };
  }
  // hattı p noktasında ikiye böler (BREAK); iki parça aynı linyeye ait kalır, bağlantılar ilgili parçaya geçer
  function kir(pl, hatId, p) {
    var h = hatBul(pl, hatId), c = veri(pl); if (!h) return { ok: false, msg: 'Hat bulunamadı' };
    var y = polyYakin(h.pts, p); if (!y || y.d > 0.15) return { ok: false, msg: 'Kırılacak nokta hat üzerinde değil' };
    var q = [yuvarla(y.p[0]), yuvarla(y.p[1])], i = y.seg, ilk = h.pts.slice(0, i + 1), son = h.pts.slice(i + 1);
    if (dist(q, h.pts[i]) > 1e-6) ilk.push(q); if (dist(q, h.pts[i + 1]) > 1e-6) son.unshift(q); else { /* köşeye denk geldi */ }
    if (ilk.length < 2 || son.length < 2) return { ok: false, msg: 'Hattın ucunda kırılamaz' };
    var nid = kimlik(c, 'h'), yeni = { id: nid, pts: son, linye: h.linye ? kopya(h.linye) : null }; if (h.katman) yeni.katman = h.katman;
    var n1 = ilk.length; var kaydir = i + 1 + (dist(q, h.pts[i]) > 1e-6 ? 1 : 0);   // eski k >= kaydir yeni hatta: k - kaydir + (q eklendiyse 1)
    var eklendi = dist(q, h.pts[i + 1]) > 1e-6 ? 1 : 0;
    var eski = function (k) { return k <= i ? { hat: hatId, k: k } : { hat: nid, k: k - (i + 1) + eklendi }; };
    c.baglar.forEach(function (x) { if (x.hat === hatId) { var r = eski(x.k); x.hat = r.hat; x.k = r.k; } });
    c.dugumler.forEach(function (d) { d.dallar.forEach(function (x) { if (x.hat === hatId) { var r = eski(x.k); x.hat = r.hat; x.k = r.k; } }); });
    c.dugumler.forEach(function (d) { if (d.ana === hatId) { var yy = polyYakin(h.pts, [d.x, d.y]); if (yy && yy.s > y.s + 1e-9) d.ana = nid; } });
    h.pts = ilk; c.hatlar.push(yeni); return { ok: true, hat: yeni };
  }
  // bağlantı yok sayılarak hattın en yakın kesen hattı ile kesişimleri
  function kesenler(pl, hat, haricId) {
    var out = []; (veri(pl).hatlar || []).forEach(function (o) { if (o.id === haricId) return; kesisimler(hat.pts, o.pts).forEach(function (k) { out.push(Object.assign({ diger: o.id }, k)); }); }); return out.sort(function (a, b) { return a.sa - b.sa; });
  }
  // TRIM: hattın p'ye en yakın kısmı, iki yanındaki en yakın kesişimler arasından silinir. Bağlı köşe silinecekse reddedilir.
  function trim(pl, hatId, p) {
    var h = hatBul(pl, hatId), c = veri(pl); if (!h) return { ok: false, msg: 'Hat bulunamadı' };
    var y = polyYakin(h.pts, p); if (!y || y.d > 0.2) return { ok: false, msg: 'Kesilecek parçayı hat üzerinde seçin' };
    var K = kesenler(pl, h, hatId).filter(function (k) { return Math.abs(k.sa) > 1e-6 && Math.abs(k.sa - uzunluk(h.pts)) > 1e-6 || true; });
    var oncesi = null, sonrasi = null; K.forEach(function (k) { if (k.sa < y.s - 1e-9) oncesi = k; else if (k.sa > y.s + 1e-9 && !sonrasi) sonrasi = k; });
    if (!oncesi && !sonrasi) return { ok: false, msg: 'Kesen hat bulunamadı: TRIM için seçilen parçanın en az bir yanında başka hat kesişmeli' };
    var s1 = oncesi ? oncesi.sa : 0, s2 = sonrasi ? sonrasi.sa : uzunluk(h.pts);
    // silinen aralıktaki köşelerde bağlantı var mı
    var cum = 0, silinenKose = []; h.pts.forEach(function (q, k) { if (k) cum += dist(h.pts[k - 1], q); if (cum > s1 + 1e-9 && cum < s2 - 1e-9) silinenKose.push(k); else if (cum >= s1 - 1e-9 && cum <= s2 + 1e-9 && ((k === 0 && s1 <= 1e-9) || (k === h.pts.length - 1 && s2 >= uzunluk(h.pts) - 1e-9))) silinenKose.push(k); });
    var cakisan = silinenKose.filter(function (k) { return baglantiBul(pl, hatId, k) || dugumBul(pl, hatId, k); });
    var dgAna = c.dugumler.some(function (d) { if (d.ana !== hatId) return false; var yy = polyYakin(h.pts, [d.x, d.y]); return yy && yy.s > s1 + 1e-9 && yy.s < s2 - 1e-9; });
    if (cakisan.length || dgAna) return { ok: false, msg: 'Silinecek kısımda elektriksel bağlantı var; TRIM bağlantıyı kendiliğinden koparmaz. Önce bağlantıyı koparın' };
    var al = function (s) { var cu = 0; for (var i = 1; i < h.pts.length; i++) { var L = dist(h.pts[i - 1], h.pts[i]); if (cu + L >= s - 1e-12) { var t = L < 1e-12 ? 0 : (s - cu) / L; return [h.pts[i - 1][0] + (h.pts[i][0] - h.pts[i - 1][0]) * t, h.pts[i - 1][1] + (h.pts[i][1] - h.pts[i - 1][1]) * t]; } cu += L; } return h.pts[h.pts.length - 1].slice(); };
    var bas = [], son = [], cu2 = 0;
    h.pts.forEach(function (q, k) { if (k) cu2 += dist(h.pts[k - 1], q); if (cu2 < s1 - 1e-9) bas.push(q); if (cu2 > s2 + 1e-9) son.push(q); });
    if (s1 > 1e-9) bas.push(al(s1)); if (s2 < uzunluk(h.pts) - 1e-9) son.unshift(al(s2));
    var onceki = h.pts.map(function (q) { return q; }), bagK = function (k) { return k; };
    // bağlar: baştaki parçada kalır (k < bas köşe sayısı) ya da son parçaya geçer
    var nid = null;
    if (bas.length >= 2 && son.length >= 2) { nid = kimlik(c, 'h'); }
    var yeniSonHat = nid ? { id: nid, pts: son.map(function (q) { return [yuvarla(q[0]), yuvarla(q[1])]; }), linye: h.linye ? kopya(h.linye) : null } : null;
    var sonBas = h.pts.length - (son.length - (s2 < uzunluk(h.pts) - 1e-9 ? 1 : 0));   // son parçanın özgün ilk köşesi
    var KE = h.pts.length;
    c.baglar.forEach(function (x) { if (x.hat !== hatId) return; if (nid && x.k >= sonBas) { x.hat = nid; x.k = x.k - sonBas + (s2 < uzunluk(h.pts) - 1e-9 ? 1 : 0); } });
    c.dugumler.forEach(function (d) { d.dallar.forEach(function (x) { if (x.hat !== hatId) return; if (nid && x.k >= sonBas) { x.hat = nid; x.k = x.k - sonBas + (s2 < uzunluk(h.pts) - 1e-9 ? 1 : 0); } }); });
    if (nid) c.dugumler.forEach(function (d) { if (d.ana === hatId) { var yy = polyYakin(onceki, [d.x, d.y]); if (yy && yy.s >= s2 - 1e-9) d.ana = nid; } });
    if (bas.length >= 2) h.pts = bas.map(function (q) { return [yuvarla(q[0]), yuvarla(q[1])]; });
    else if (son.length >= 2 && !nid) h.pts = son.map(function (q) { return [yuvarla(q[0]), yuvarla(q[1])]; });
    else { sil(pl, [hatId]); return { ok: true, silindi: true }; }
    if (yeniSonHat) c.hatlar.push(yeniSonHat);
    return { ok: true, hat: h, yeni: yeniSonHat };
  }
  // EXTEND: seçilen ucu, uç parçasının yönünde bir sonraki hatta (ya da hedef hatta) kadar uzatır
  function uzat(pl, hatId, p, hedefId) {
    var h = hatBul(pl, hatId), c = veri(pl); if (!h) return { ok: false, msg: 'Hat bulunamadı' };
    var n = h.pts.length, basMi = dist(p, h.pts[0]) <= dist(p, h.pts[n - 1]), ucK = basMi ? 0 : n - 1, u = h.pts[ucK], g = h.pts[basMi ? 1 : n - 2];
    if (baglantiBul(pl, hatId, ucK) || dugumBul(pl, hatId, ucK)) return { ok: false, msg: 'Bu uç bir bağlantıya bağlı; uzatmak bağlantıyı koparır. Önce bağlantıyı koparın' };
    var dx = u[0] - g[0], dy = u[1] - g[1], L = Math.hypot(dx, dy); if (L < 1e-9) return { ok: false, msg: 'Uç parça sıfır uzunlukta' };
    var BIG = 1000, dis = [u[0] + dx / L * BIG, u[1] + dy / L * BIG], en = null;
    c.hatlar.forEach(function (o) { if (o.id === hatId || (hedefId && o.id !== hedefId)) return;
      for (var i = 1; i < o.pts.length; i++) { var k = segKesis(u, dis, o.pts[i - 1], o.pts[i]); if (k) { var d0 = dist(u, k.p); if (d0 > 1e-6 && (!en || d0 < en.d)) en = { d: d0, p: k.p }; } } });
    if (!en) return { ok: false, msg: 'Uzatma doğrultusunda kesişen hat yok' };
    h.pts[ucK] = [yuvarla(en.p[0]), yuvarla(en.p[1])]; return { ok: true, uzunluk: en.d };
  }
  // STRETCH: pencere (x1,y1,x2,y2) içindeki serbest köşeleri dx,dy kadar taşır; bağlı köşeler taşınmaz (rapor edilir)
  function gerdir(pl, pen, dx, dy) {
    var say = 0, bagli = 0; veri(pl).hatlar.forEach(function (h) { h.pts.forEach(function (q, k) {
      if (q[0] >= pen[0] && q[0] <= pen[2] && q[1] >= pen[1] && q[1] <= pen[3]) { if (baglantiBul(pl, h.id, k) || dugumBul(pl, h.id, k)) { bagli++; return; } h.pts[k] = [yuvarla(q[0] + dx), yuvarla(q[1] + dy)]; say++; } }); });
    var sem = 0; (pl.semboller || []).forEach(function (q) { if (q.x >= pen[0] && q.x <= pen[2] && q.y >= pen[1] && q.y <= pen[3]) { q.x = yuvarla(q.x + dx); q.y = yuvarla(q.y + dy); sem++; } });
    if (sem) veri(pl).baglar.forEach(function (b) { var h = hatBul(pl, b.hat), p = hedefNokta(pl, b.hedef); if (h && p) h.pts[b.k] = [yuvarla(p[0]), yuvarla(p[1])]; });   // gerilen sembole bağlı uçlar onunla gider
    senkron(pl); return { ok: say > 0 || sem > 0, say: say, sembol: sem, bagli: bagli, msg: say || sem ? '' : 'Pencerede taşınabilir köşe yok' + (bagli ? ' (' + bagli + ' köşe bağlantılı)' : '') };
  }

  // ------------------------------------------------------------------ OFFSET komutu (tek ve toplu)
  // ids: hat kimlikleri; o: { mesafe (m), taraf: 'sol'|'sag'|'iki', adet }. Önizleme için uygula=false (hiçbir şey eklenmez).
  function offsetPlan(pl, ids, o) {
    var c = veri(pl), d = o.mesafe > 0 ? o.mesafe : ofsetM(pl), adet = Math.max(1, Math.min(50, Math.round(o.adet || 1))), taraflar = o.taraf === 'iki' ? ['sol', 'sag'] : [o.taraf === 'sag' ? 'sag' : 'sol'];
    var yeni = [], hata = [], uyari = [];
    ids.forEach(function (id) { var h = hatBul(pl, id); if (!h) { hata.push('Hat ' + id + ' bulunamadı'); return; }
      taraflar.forEach(function (tf) { for (var k = 1; k <= adet; k++) {
        var r = offsetPoly(h.pts, d * k, tf, o.kose);
        if (!r.ok) { hata.push((h.linye ? 'L' + h.linye.no : h.id) + ' ' + (tf === 'sol' ? 'sol' : 'sağ') + ' ' + k + '. kopya: ' + r.hata); break; }
        yeni.push({ kaynak: id, taraf: tf, sira: k, pts: r.pts }); } }); });
    // aralarında / özgün hatlarla üst üste binme (hata) ve kesişme (uyarı) denetimi
    var tum = yeni.map(function (y, i) { return { ad: 'yeni' + i, pts: y.pts, y: y }; });
    var mevcut = c.hatlar.map(function (h) { return { ad: h.id, pts: h.pts }; });
    for (var i = 0; i < tum.length; i++) {
      var karsi = mevcut.filter(function (m) { return !(m.ad === tum[i].y.kaynak) || false; }).concat(tum.slice(0, i));
      karsi.forEach(function (m) {
        var bind = false; for (var a = 1; a < tum[i].pts.length && !bind; a++) for (var b = 1; b < m.pts.length && !bind; b++) if (ustUste(tum[i].pts[a - 1], tum[i].pts[a], m.pts[b - 1], m.pts[b], 1e-4)) bind = true;
        if (bind) hata.push('Offset sonucu mevcut bir hatla üst üste biniyor (' + m.ad + ')');
        else if (kesisimler(tum[i].pts, m.pts).length && ids.indexOf(m.ad) < 0 && m.ad.indexOf('yeni') !== 0) (o.kesisimEngel ? hata : uyari).push('Yeni hat ' + m.ad + ' ile kesişiyor' + (o.kesisimEngel ? ' (kesişme engelle açık)' : ' (elektriksel bağlantı kurulmaz)'));
      });
    }
    return { ok: !hata.length && yeni.length > 0, yeni: yeni, hata: Array.from(new Set(hata)), uyari: Array.from(new Set(uyari)), mesafe: d };
  }
  function offsetUygula(pl, ids, o) {
    var p = offsetPlan(pl, ids, o); if (!p.ok) return p; var c = veri(pl), sonuc = [];
    p.yeni.forEach(function (y) { var kay = hatBul(pl, y.kaynak), h = { id: kimlik(c, 'h'), pts: y.pts, linye: null };
      if (kay && kay.katman) h.katman = kay.katman; c.hatlar.push(h); sonuc.push(h.id); });
    p.idler = sonuc; return p;
  }

  // ------------------------------------------------------------------ elektriksel model
  function kullanimdaNolar(pl) {
    var s = {}; (pl.semboller || []).forEach(function (q) { if (typeof q.l === 'number') s[q.l] = 1; });
    ((pl.cad && pl.cad.hatlar) || []).forEach(function (h) { if (h.linye && h.linye.no > 0) s[h.linye.no] = 1; }); return s;
  }
  // yeni linye numarası. Politika 'hayir' (varsayılan): silinen numara yeniden kullanılmaz; 'evet': en küçük boş numara
  function yeniNo(pl) {
    var c = veri(pl), s = kullanimdaNolar(pl), mx = Object.keys(s).reduce(function (m, k) { return Math.max(m, +k); }, 0), no;
    if (c.ayar.noYeniden === 'evet') { no = 1; while (s[no]) no++; } else no = Math.max(mx, c.sonNo || 0) + 1;
    c.sonNo = Math.max(c.sonNo || 0, no); return no;
  }
  function noCakisir(pl, no, hatId) { // başka bir linyenin (yalnız o hat dışında) bu numarayı kullanıp kullanmadığı
    var s = kullanimdaNolar(pl); if (!s[no]) return false; var h = hatId && hatBul(pl, hatId);
    if (h && h.linye && h.linye.no === no) return false; return true;
  }
  function linyeVarsayilan(pl, tur) { return { no: yeniNo(pl), ad: '', tur: tur || '', pano: 'ana', faz: '', kablo: 'NYM', kesit: '', koruma: '', aciklama: '', renk: null }; }
  // hatta (ve T dallarına) linye tanımı atar; dal hatlar aynı numarayı taşır
  function linyeAta(pl, hatId, ozellik, dallarlaBirlikte) {
    var h = hatBul(pl, hatId); if (!h) return { ok: false, msg: 'Hat bulunamadı' };
    var yeniMi = !h.linye, L = h.linye || linyeVarsayilan(pl, ozellik && ozellik.tur);
    Object.keys(ozellik || {}).forEach(function (k) { if (k === 'no') { var n = Math.round(+ozellik.no); if (n > 0) L.no = n; } else L[k] = ozellik[k]; });
    h.linye = L; var no = L.no;
    if (dallarlaBirlikte !== false) tumDallar(pl, hatId).forEach(function (id) { var d = hatBul(pl, id); if (d) d.linye = Object.assign({}, kopya(L), { no: no }); });
    veri(pl).sonNo = Math.max(veri(pl).sonNo || 0, no);
    return { ok: true, linye: L, yeni: yeniMi };
  }
  function linyeKaldir(pl, hatId) { var h = hatBul(pl, hatId); if (!h) return { ok: false }; h.linye = null; tumDallar(pl, hatId).forEach(function (id) { var d = hatBul(pl, id); if (d) d.linye = null; }); return { ok: true }; }
  function tumDallar(pl, hatId) { // T düğümleriyle bu hatta bağlı tüm dal hatları (özyinelemeli)
    var c = veri(pl), gor = {}, st = [hatId], out = []; gor[hatId] = 1;
    while (st.length) { var a = st.pop(); c.dugumler.forEach(function (d) { if (d.ana !== a) return; d.dallar.forEach(function (x) { if (!gor[x.hat]) { gor[x.hat] = 1; out.push(x.hat); st.push(x.hat); } }); }); }
    return out;
  }
  function baglantiBul(pl, hatId, k) { var B = veri(pl).baglar; for (var i = 0; i < B.length; i++) if (B[i].hat === hatId && B[i].k === k) return B[i]; return null; }
  function dugumBul(pl, hatId, k) { var D = veri(pl).dugumler; for (var i = 0; i < D.length; i++) for (var j = 0; j < D[i].dallar.length; j++) if (D[i].dallar[j].hat === hatId && D[i].dallar[j].k === k) return D[i]; return null; }
  function baglantiAd(pl, b) {
    var TURAD = (typeof module !== 'undefined' ? require('./kat.js') : root.TuelsanKat).TUR || {};
    if (b.hedef.tip === 'pano') { var pn = panoBul(pl, b.hedef.id); return (pn && pn.ad ? pn.ad : 'pano') + ' bağlantısı'; }
    var q = sembolBul(pl, b.hedef.id); return q ? (TURAD[q.t] ? TURAD[q.t].ad : q.t) + ' bağlantısı' : 'cihaz bağlantısı';
  }
  // hat ucunu (ya da bir köşesini) cihaza / panoya bağlar. hedef: {tip, id, bp}. Hattın linyesi yoksa yeni linye tanımlanır.
  // Cihaza bağlanınca cihazın linyesi (q.l) hattın linye numarası olur (yükleme tablosu ve hesap buradan beslenir).
  function baglanti(pl, hatId, k, hedef) {
    var h = hatBul(pl, hatId), c = veri(pl); if (!h || k < 0 || k >= h.pts.length) return { ok: false, msg: 'Hat köşesi bulunamadı' };
    var p = hedefNokta(pl, hedef); if (!p) return { ok: false, msg: 'Bağlanacak nesne bulunamadı' };
    var vm = baglantiBul(pl, hatId, k); if (vm) return { ok: false, msg: 'Bu köşe zaten ' + baglantiAd(pl, vm) + ' ile bağlı' };
    if (dugumBul(pl, hatId, k)) return { ok: false, msg: 'Bu köşe bir T bağlantısına ait' };
    var mesaj = [], yeniLinye = false;
    if (!h.linye) { linyeAta(pl, hatId, { tur: '' }); yeniLinye = true; mesaj.push('Hat elektriksel linye olarak tanımlandı: L' + h.linye.no); }
    if (hedef.tip === 'sembol') { var q = sembolBul(pl, hedef.id), onceki = q.l;
      if (typeof onceki === 'number' && onceki !== h.linye.no) mesaj.push('Cihaz L' + onceki + ' linyesinden L' + h.linye.no + ' linyesine alındı'); q.l = h.linye.no; }
    if (hedef.tip === 'pano') h.linye.pano = hedef.id;
    c.baglar.push({ id: kimlik(c, 'b'), hat: hatId, k: k, hedef: { tip: hedef.tip, id: hedef.id, bp: hedef.bp || (hedef.tip === 'pano' ? 'on' : 'c') } });
    h.pts[k] = [yuvarla(p[0]), yuvarla(p[1])];   // yalnız bu uç nokta bağlantı noktasına oturur
    return { ok: true, mesaj: mesaj, yeniLinye: yeniLinye };
  }
  function baglantiKopar(pl, bagId) {
    var c = veri(pl), n = c.baglar.length; c.baglar = c.baglar.filter(function (b) { return b.id !== bagId; }); return { ok: c.baglar.length < n };
  }
  // T BAĞLANTISI: ana hat üzerinde p noktasına düğüm kurar; yeni dal hat dalPts ile (ilk köşe düğümde) eklenir, ana hattın linyesini devralır
  function tBaglanti(pl, anaId, p, dalPts) {
    var ana = hatBul(pl, anaId), c = veri(pl); if (!ana) return { ok: false, msg: 'Ana hat bulunamadı' };
    var y = polyYakin(ana.pts, p); if (!y || y.d > 0.3) return { ok: false, msg: 'T bağlantısı ana hat üzerinde kurulur' };
    var q = [yuvarla(y.p[0]), yuvarla(y.p[1])];
    var P = [q].concat((dalPts || []).slice(dalPts && dist(dalPts[0], q) < 1e-6 ? 1 : 0).map(function (z) { return [yuvarla(z[0]), yuvarla(z[1])]; }));
    if (P.length < 2) return { ok: false, msg: 'Dal en az bir nokta daha içermeli' };
    // ana hattın uç noktalarında T kurulamaz (ucu bağlantıdır)
    if (dist(q, ana.pts[0]) < 1e-6 || dist(q, ana.pts[ana.pts.length - 1]) < 1e-6) return { ok: false, msg: 'Hattın ucu T bağlantısı olmaz; uçtan uzatmak için hattı uzatın ya da ara noktada kurun' };
    var kd = c.dugumler.filter(function (d) { return d.ana === anaId && dist([d.x, d.y], q) < 1e-3; })[0];
    if (!kd) { kd = { id: kimlik(c, 'd'), ana: anaId, x: q[0], y: q[1], dallar: [] }; c.dugumler.push(kd); }
    var dal = { id: kimlik(c, 'h'), pts: P, linye: ana.linye ? kopya(ana.linye) : null }; if (ana.katman) dal.katman = ana.katman;
    c.hatlar.push(dal); kd.dallar.push({ hat: dal.id, k: 0 });
    return { ok: true, dugum: kd, dal: dal, mesaj: ana.linye ? 'Dal L' + ana.linye.no + ' linyesine ait' : 'Ana hat elektriksel olarak tanımsız: dal da tanımsız (linye atandığında dallara da geçer)' };
  }
  // mevcut ayrı bir hattı (kendi ucu düğüme gelecek şekilde) ana hatta T ile bağlar
  function tBagla(pl, anaId, dalId, dalK, p) {
    var ana = hatBul(pl, anaId), dal = hatBul(pl, dalId), c = veri(pl); if (!ana || !dal || anaId === dalId) return { ok: false, msg: 'Ana ve dal hat farklı olmalı' };
    if (dalK !== 0 && dalK !== dal.pts.length - 1) return { ok: false, msg: 'Dalın ucu seçilmeli' };
    if (baglantiBul(pl, dalId, dalK) || dugumBul(pl, dalId, dalK)) return { ok: false, msg: 'Dal ucu zaten bağlı' };
    if (tumDallar(pl, dalId).indexOf(anaId) >= 0) return { ok: false, msg: 'Döngü: ana hat bu dalın dalı' };
    var y = polyYakin(ana.pts, p); if (!y || y.d > 0.3) return { ok: false, msg: 'T bağlantısı ana hat üzerinde kurulur' };
    var q = [yuvarla(y.p[0]), yuvarla(y.p[1])];
    if (dist(q, ana.pts[0]) < 1e-6 || dist(q, ana.pts[ana.pts.length - 1]) < 1e-6) return { ok: false, msg: 'Hattın ucu T bağlantısı olmaz' };
    var kd = c.dugumler.filter(function (d) { return d.ana === anaId && dist([d.x, d.y], q) < 1e-3; })[0];
    if (!kd) { kd = { id: kimlik(c, 'd'), ana: anaId, x: q[0], y: q[1], dallar: [] }; c.dugumler.push(kd); }
    kd.dallar.push({ hat: dalId, k: dalK }); dal.pts[dalK] = q;
    if (ana.linye) { dal.linye = kopya(ana.linye); tumDallar(pl, dalId).forEach(function (id) { var d = hatBul(pl, id); if (d) d.linye = kopya(ana.linye); }); }
    return { ok: true, dugum: kd };
  }
  function dalKopar(pl, dalId) { // dalı düğümden ayırır (geometri kalır, elektriksel bağ kopar)
    var c = veri(pl), n = 0; c.dugumler.forEach(function (d) { var m = d.dallar.length; d.dallar = d.dallar.filter(function (x) { return x.hat !== dalId; }); n += m - d.dallar.length; });
    c.dugumler = c.dugumler.filter(function (d) { return d.dallar.length; }); return { ok: n > 0 };
  }
  // geometri değişince bağlı uçları bağlantı noktalarına, düğümleri ana hat üzerine, dal uçlarını düğüme çeker (güzergâh yeniden çizilmez)
  function senkron(pl) {
    var c = veri(pl);
    c.baglar.forEach(function (b) { var h = hatBul(pl, b.hat), p = hedefNokta(pl, b.hedef); if (h && p && h.pts[b.k]) h.pts[b.k] = [yuvarla(p[0]), yuvarla(p[1])]; });
    c.dugumler.forEach(function (d) { var a = hatBul(pl, d.ana); if (!a) return; var y = polyYakin(a.pts, [d.x, d.y]); if (!y) return; d.x = yuvarla(y.p[0]); d.y = yuvarla(y.p[1]);
      d.dallar.forEach(function (x) { var h = hatBul(pl, x.hat); if (h && h.pts[x.k]) h.pts[x.k] = [d.x, d.y]; }); });
  }

  // ------------------------------------------------------------------ graf: uzunluk ve panodan uzaklık
  // linye no'ya ait hatlar ve düğümlerden graf; döner: { yatay, hatSayisi, dallar, uz: {sembolId: m}, panoBagli, bilesen, ulasilamayan, bagliSembol }
  function linyeOlcu(pl, no) {
    var c = veri(pl), H = c.hatlar.filter(function (h) { return h.linye && h.linye.no === no; });
    var r = { yatay: 0, hatSayisi: H.length, dallar: [], uz: {}, panoBagli: false, bilesen: 0, ulasilamayan: [], bagliSembol: [], hatlar: H.map(function (h) { return h.id; }), katGecisi: 0, montaj: 0, paralel: 1 };
    if (!H.length) return r;
    var L0 = H[0].linye || {}; r.katGecisi = Math.max(0, sayiAl(L0.katGecisi) || 0); r.montaj = Math.max(0, sayiAl(L0.montaj) || 0); r.paralel = Math.max(1, Math.round(sayiAl(L0.paralel) || 1));   // kullanıcı tanımlı kat geçişi ve montaj / bağlantı payı (m): yatay uzunluktan ayrı saklanır
    var key = function (p) { return Math.round(p[0] * 1000) + ',' + Math.round(p[1] * 1000); }, N = {}, adj = [], pozlar = [];
    var dugum = function (p) { var k = key(p), i = N[k]; if (i == null) { i = pozlar.length; N[k] = i; pozlar.push(p); adj.push([]); } return i; };
    var kenar = function (a, b, L) { if (a === b) return; adj[a].push([b, L]); adj[b].push([a, L]); };
    var hatIds = {}; H.forEach(function (h) { hatIds[h.id] = 1; });
    var dkn = c.dugumler.filter(function (d) { return hatIds[d.ana]; });
    H.forEach(function (h) {
      r.yatay += uzunluk(h.pts) + belFark(h); if (!c.dugumler.some(function (d) { return d.dallar.some(function (x) { return x.hat === h.id; }); }) || true) { }
      // bu hattaki düğüm noktaları parça üstüne eklenir (T bağlantısı hattın uzunluğunu değiştirmez, yalnız grafı böler)
      var ek = dkn.filter(function (d) { return d.ana === h.id; }).map(function (d) { var y = polyYakin(h.pts, [d.x, d.y]); return { s: y.s, p: [d.x, d.y] }; });
      if (h.linye && h.linye.kitap && !h.lamba) H.forEach(function (x) { if (x !== h) [x.pts[0], x.pts[x.pts.length - 1]].forEach(function (p) { var y = polyYakin(h.pts, p); if (y.d < 0.006) ek.push({ s: y.s, p: p }); }); });   // v250: ucu bu hattın ortasına değen kol (sembolden geçen hat)
      var tum = [], cu = 0; h.pts.forEach(function (p, k) { if (k) cu += dist(h.pts[k - 1], p) + (belParca(h) === k ? belFark(h) : 0); tum.push({ s: cu, p: p }); }); ek.forEach(function (e) { tum.push(e); });
      tum.sort(function (a, b) { return a.s - b.s; });
      for (var i = 1; i < tum.length; i++) kenar(dugum(tum[i - 1].p), dugum(tum[i].p), tum[i].s - tum[i - 1].s);
    });
    c.dugumler.forEach(function (d) { d.dallar.forEach(function (x) { if (!hatIds[x.hat] || !hatIds[d.ana]) return; var h = hatBul(pl, x.hat); if (h && h.pts[x.k]) kenar(dugum(h.pts[x.k]), dugum([d.x, d.y]), 0); }); });
    // kaynaklar: panoya bağlı uçlar
    var kaynak = [], sem = {};
    c.baglar.forEach(function (b) { if (!hatIds[b.hat]) return; var h = hatBul(pl, b.hat), p = h && h.pts[b.k]; if (!p) return;
      if (b.hedef.tip === 'pano') kaynak.push(dugum(p)); else { (sem[b.hedef.id] = sem[b.hedef.id] || []).push(dugum(p)); } });
    r.panoBagli = kaynak.length > 0; for (var kk = 1; kk < kaynak.length; kk++) kenar(kaynak[0], kaynak[kk], 0);   // panodan iki kol hâlinde çıkan linye tek parçadır
    // Dijkstra
    var D = pozlar.map(function () { return Infinity; }), gor = pozlar.map(function () { return false; }), kuy = [];
    var basla = kaynak.length ? kaynak : [dugum(H[0].pts[0])]; basla.forEach(function (s) { D[s] = 0; });
    for (;;) { var u = -1, en = Infinity; for (var i2 = 0; i2 < D.length; i2++) if (!gor[i2] && D[i2] < en) { en = D[i2]; u = i2; } if (u < 0) break; gor[u] = true; adj[u].forEach(function (e) { if (D[u] + e[1] < D[e[0]]) D[e[0]] = D[u] + e[1]; }); }
    // bileşen sayısı
    var bil = pozlar.map(function () { return -1; }), nb = 0; for (var s0 = 0; s0 < pozlar.length; s0++) { if (bil[s0] >= 0) continue; var st = [s0]; bil[s0] = nb; while (st.length) { var a2 = st.pop(); adj[a2].forEach(function (e) { if (bil[e[0]] < 0) { bil[e[0]] = nb; st.push(e[0]); } }); } nb++; }
    r.bilesen = nb;
    Object.keys(sem).forEach(function (sid) { r.bagliSembol.push(sid); var en2 = Infinity; sem[sid].forEach(function (n) { en2 = Math.min(en2, D[n]); }); if (en2 < Infinity) r.uz[sid] = en2; else r.ulasilamayan.push(sid); });
    // dal uzunlukları (T dalları: ayrı hesap)
    var dalSet = {}; c.dugumler.forEach(function (d) { d.dallar.forEach(function (x) { if (hatIds[x.hat]) dalSet[x.hat] = 1; }); });
    H.forEach(function (h) { if (dalSet[h.id]) r.dallar.push({ hat: h.id, uzunluk: uzunluk(h.pts) }); });
    return r;
  }
  // bir planın tüm CAD linye numaraları
  function linyeNolari(pl) { var s = {}; ((pl.cad && pl.cad.hatlar) || []).forEach(function (h) { if (h.linye && h.linye.no > 0) s[h.linye.no] = 1; }); return Object.keys(s).map(Number).sort(function (a, b) { return a - b; }); }

  // ------------------------------------------------------------------ kontrol raporu
  // Dönüş: [{ kod, ad, seviye: 'UYARI'|'KRİTİK'|'BİLGİ'|'UYGUN', deger, aciklama }]; çizim yoksa boş
  function kontrol(pl, TURS) {
    var c = pl.cad; if (!c || !c.hatlar || !c.hatlar.length) return [];
    TURS = TURS || (typeof module !== 'undefined' ? require('./kat.js') : root.TuelsanKat).TUR;
    var out = [], ek = function (kod, ad, seviye, deger, ac) { out.push({ kod: 'cad.' + kod, ad: ad, seviye: seviye, deger: deger, aciklama: ac }); };
    var bagSem = {}; c.baglar.forEach(function (b) { if (b.hedef.tip === 'sembol') (bagSem[b.hedef.id] = bagSem[b.hedef.id] || []).push(b); });
    var S = pl.semboller || [], gr = function (q) { return (TURS[q.t] || {}).g || ''; };
    var ad = function (q) { return (TURS[q.t] ? TURS[q.t].ad : q.t) + ' (' + q.x.toFixed(2).replace('.', ',') + '; ' + q.y.toFixed(2).replace('.', ',') + ')'; };
    [['priz', ['priz', 'priz3'], 'Bağlanmamış prizler'], ['isik', ['isik'], 'Bağlanmamış armatürler'], ['anahtar', ['anahtar'], 'Bağlantısız anahtarlar'], ['cihaz', ['cihaz'], 'Bağlanmamış cihaz çıkışları']].forEach(function (z) {
      var L = S.filter(function (q) { return z[1].indexOf(gr(q)) >= 0 && !bagSem[q.id]; });
      ek('baglanmamis.' + z[0], z[2], L.length ? 'UYARI' : 'UYGUN', L.length ? L.length + ' adet' : 'tamam', L.length ? L.slice(0, 8).map(ad).join(', ') + (L.length > 8 ? ' …' : '') + ': manuel çizilen hatlara BAĞLANTI komutuyla bağlanmamış, çizilen güzergâh bu cihazları kapsamıyor' : 'Her cihaz bir hatta bağlı');
    });
    var tanimsiz = c.hatlar.filter(function (h) { return !h.linye; });
    ek('tanimsiz', 'Elektriksel linyeye atanmamış çizim', tanimsiz.length ? 'BİLGİ' : 'UYGUN', tanimsiz.length ? tanimsiz.length + ' hat' : 'tamam', tanimsiz.length ? tanimsiz.map(function (h) { return h.id; }).join(', ') + ': yalnız geometri; metraja ve hesaba girmez' : 'Tüm hatlar linyeye atanmış');
    var pano = [], kopuk = [], ulas = [];
    linyeNolari(pl).forEach(function (no) { var o = linyeOlcu(pl, no); if (!o.panoBagli) pano.push('L' + no); if (o.bilesen > 1) kopuk.push('L' + no + ' (' + o.bilesen + ' parça)'); if (o.ulasilamayan.length) ulas.push('L' + no); });
    ek('panoyaUlasmayan', 'Panoya ulaşmayan linyeler', pano.length ? 'KRİTİK' : 'UYGUN', pano.length ? pano.join(', ') : 'tamam', pano.length ? 'Hiçbir ucu pano bağlantı noktasına bağlı değil: uzunluk ve gerilim düşümü boyu panodan değil hattın ilk noktasından alınıyor' : 'Tüm linyeler panoya bağlı');
    ek('kopuk', 'Kopuk linye parçaları', kopuk.length ? 'UYARI' : 'UYGUN', kopuk.length ? kopuk.join(', ') : 'tamam', kopuk.length ? 'Linyenin hatları birbirine T bağlantısı ya da uç uca birleşimle bağlı değil; cihaz bağlantıları ayrı parçalarda kalmış olabilir' : 'Linye hatları sürekli');
    if (ulas.length) ek('ulasilamayan', 'Panodan ulaşılamayan cihaz', 'UYARI', ulas.join(', '), 'Cihaza giden hat parçası panoya bağlı kısımla bağlantılı değil');
    var cok = []; S.forEach(function (q) { var B = bagSem[q.id] || []; var nolar = {}; B.forEach(function (b) { var h = hatBul(pl, b.hat); if (h && h.linye) nolar[h.linye.no] = 1; }); if (Object.keys(nolar).length > 1) cok.push(ad(q) + ' → L' + Object.keys(nolar).join(', L')); });
    ek('cokluHat', 'Aynı cihaz birden fazla linyede', cok.length ? 'KRİTİK' : 'UYGUN', cok.length ? cok.length + ' cihaz' : 'tamam', cok.length ? cok.join('; ') : 'Her cihaz tek linyede');
    var ayr = []; S.forEach(function (q) { var B = bagSem[q.id] || []; B.forEach(function (b) { var h = hatBul(pl, b.hat); if (h && h.linye && q.l !== h.linye.no) ayr.push(ad(q) + ' (cihaz L' + q.l + ', hat L' + h.linye.no + ')'); }); });
    ek('linyeUyumsuz', 'Cihaz linyesi ile bağlı olduğu hat uyuşmuyor', ayr.length ? 'UYARI' : 'UYGUN', ayr.length ? ayr.length + ' cihaz' : 'tamam', ayr.length ? ayr.join('; ') : 'Cihaz linye numaraları hatlarla tutarlı');
    var bos = c.dugumler.filter(function (d) { return !hatBul(pl, d.ana) || !d.dallar.length || d.dallar.some(function (x) { return !hatBul(pl, x.hat); }); });
    ek('bostaDugum', 'Boşta kalan bağlantı düğümleri', bos.length ? 'UYARI' : 'UYGUN', bos.length ? bos.length + ' düğüm' : 'tamam', bos.length ? bos.map(function (d) { return d.id; }).join(', ') + ': ana hat ya da dal yok' : 'Tüm düğümler bağlı');
    var tk = c.baglar.filter(function (b) { var h = hatBul(pl, b.hat); return !h || !hedefNokta(pl, b.hedef) || !h.pts[b.k]; });
    if (tk.length) ek('kopukBaglanti', 'Hedefi silinmiş bağlantı', 'KRİTİK', tk.length + ' bağlantı', 'Bağlı olduğu cihaz ya da pano silinmiş');
    return out;
  }

  // ------------------------------------------------------------------ renk ve çizim öğeleri (planE, PDF, DXF)
  function hatRenk(pl, h) {
    var A = ayar(pl), L = h.linye; if (!L) return ['#7a7f87', 8];
    if (L.renk && /^#[0-9a-f]{6}$/i.test(L.renk)) return [L.renk, 7];
    var pr = A.renkProfil;
    if (pr === 'faz') return FAZ_RENK[L.faz] || FAZ_RENK.RST;
    if (pr === 'tur') return TUR_RENK[L.tur] || ['#555555', 8];
    if (pr === 'pano') { var ids = panolar(pl).map(function (p) { return p.id; }), i = Math.max(0, ids.indexOf(L.pano || 'ana')); return RENK[i % RENK.length]; }
    return RENK[(Math.max(1, L.no) - 1) % RENK.length];
  }
  // planE'ye eklenecek öğeler: hatlar (ELEKTRIK_LINYE), düğümler / bağlantı noktaları (ELEKTRIK_BAGLANTI), linye numarası etiketi, ek panolar
  // v245: lamba hattının yayı. h.bel = kirişin ortasından yayın tepesine işaretli uzaklık (m; + : ilk uçtan sona bakınca sol). En uzun parçaya uygulanır; uçlar taşınınca yay da onlarla gider
  function belParca(h) { if (!h || !h.lamba || !h.bel || h.pts.length < 2) return 0; var en = 1; for (var i = 2; i < h.pts.length; i++) if (dist(h.pts[i - 1], h.pts[i]) > dist(h.pts[en - 1], h.pts[en]) + 1e-9) en = i; return en; }
  function belYay(a, b, s) {   // { c, r, a1, a2 (derece, saat yönünün tersine), ters: yay b'den a'ya mı }
    var L = dist(a, b); if (!(L > 0.05) || !(Math.abs(s) > 0.005)) return null; s = Math.max(-L / 2, Math.min(L / 2, s)); var n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L], R = (L * L / 4 + s * s) / (2 * Math.abs(s)), k = s - (s > 0 ? R : -R), m = [(a[0] + b[0]) / 2 + n[0] * k, (a[1] + b[1]) / 2 + n[1] * k];
    var ac = function (p) { return Math.atan2(p[1] - m[1], p[0] - m[0]) * 180 / Math.PI; }, ters = s > 0, a1 = ac(ters ? b : a), a2 = ac(ters ? a : b); if (a2 <= a1) a2 += 360; return { c: m, r: R, a1: a1, a2: a2, ters: ters };
  }
  function belNok(a, b, s, n) { var y = belYay(a, b, s); if (!y) return [a, b]; n = n || Math.max(8, Math.ceil((y.a2 - y.a1) / 6)); var o = []; for (var i = 0; i <= n; i++) { var t = (y.a1 + (y.a2 - y.a1) * i / n) * Math.PI / 180; o.push([y.c[0] + y.r * Math.cos(t), y.c[1] + y.r * Math.sin(t)]); } if (y.ters) o.reverse(); o[0] = a.slice(); o[n] = b.slice(); return o; }
  function gorPts(h, P) { P = P || h.pts; var k = belParca(h); if (!k) return P; return P.slice(0, k - 1).concat(belNok(P[k - 1], P[k], h.bel), P.slice(k + 1)); }   // ekranda görünen yol
  function belFark(h) { var k = belParca(h), y = k && belYay(h.pts[k - 1], h.pts[k], h.bel); return y ? y.r * (y.a2 - y.a1) * Math.PI / 180 - dist(h.pts[k - 1], h.pts[k]) : 0; }   // yayın kirişten fazla boyu
  function belE(E, a, b, s, e0) { var y = belYay(a, b, s); if (!y) return false; var P = belNok(a, b, s); if (y.ters) P.reverse(); for (var i = 1; i < P.length; i++) { var e = Object.assign({}, e0, { x1: P[i - 1][0], y1: P[i - 1][1], x2: P[i][0], y2: P[i][1], arkParca: true }); if (i === 1) e.ark = { a1: y.a1, a2: y.a2, n: P.length - 1 }; E.push(e); } return true; }
  function planE(E, pl, sz, opt, panoE) {   // katman kapatma: ayar.katmanKapali[katman] = 1 olanlar ekrana, PDF'e ve DXF'e girmez
    var n0 = E.length; planE0(E, pl, sz, opt, panoE); var kp = pl.cad && pl.cad.ayar && pl.cad.ayar.katmanKapali;
    if (kp) { var kalan = E.slice(n0).filter(function (e) { return !(e.dk && kp[e.dk]); }); E.length = n0; kalan.forEach(function (e) { E.push(e); }); }
  }
  var GZ = {};
  function planE0(E, pl, sz, opt, panoE) {
    opt = opt || {}; var c = pl.cad; if (!c) return;
    // kısa uçlar önceden bulunur: çizilmez, üstünden geçen hatta atlama yayı da konmaz
    GZ = {}; if (opt.kitapPj) (c.hatlar || []).forEach(function (h) { var kt = h.linye && opt.kitapNo[h.linye.no];
      // v251: yalnız duvar ile sembolün kendi hattı arasında, sembolün önündeki dik parça gizlenir (orada kırmızı sap var). Hat duvarın arkasına da geçiyorsa (sırt sırta priz, duvarın öbür yanındaki cihaz) hepsi çizilir, arada boşluk kalmaz
      var gz = {}; if (kt && !h.lamba) (pl.semboller || []).forEach(function (q) { if (q.l !== h.linye.no || q.r == null || !q.id) return; var ra = q.r * Math.PI / 180, on = [Math.cos(ra), Math.sin(ra)], v0 = opt.kitapOfs && opt.kitapOfs[q.id] ? Math.hypot(opt.kitapOfs[q.id][0], opt.kitapOfs[q.id][1]) : 0; if (!(v0 > 0.004)) return;
        var yer = function (p) { var dx = p[0] - q.x, dy = p[1] - q.y; return { v: dx * on[0] + dy * on[1], u: Math.abs(-dx * on[1] + dy * on[0]) }; };
        var tol = 0.03, gecen = function (uE) { return c.hatlar.some(function (x) { return !x.lamba && x.linye && x.linye.no === h.linye.no && x.pts.some(function (p, m) { if (!m) return false; var a = yer(x.pts[m - 1]), b = yer(p); return a.u < uE && b.u < uE && Math.min(a.v, b.v) < -0.02 && Math.max(a.v, b.v) > -0.03 || Math.abs(a.v) < 0.02 && Math.abs(b.v) < 0.02 && Math.min(a.u, b.u) < 0.01 && Math.max(a.u, b.u) > 0.04; }); }); };
        // gece 2026-12-29: linyenin gövdesi sembolün 1–4 cm yanından düz geçip duvarı aşıyorsa sembolün ayağı yine gizlenir (gövdenin yanında duvara kadar uzayan boş uç görünüyordu); gövdenin kendisi çizilir
        if (gecen(0.012)) return; if (gecen(0.04)) tol = 0.012;
        for (var j = 1; j < h.pts.length; j++) { var a = yer(h.pts[j - 1]), b = yer(h.pts[j]); if (a.u < tol && b.u < tol && Math.abs(a.v - b.v) > 0.004 && Math.min(a.v, b.v) > -0.015) { if (Math.max(a.v, b.v) < v0 + 0.008) gz[j] = 1; else if (Math.min(a.v, b.v) < v0 - 0.008) { var kp = [q.x + on[0] * v0, q.y + on[1] * v0]; (gz.kes = gz.kes || {})[j] = a.v < b.v ? [kp, h.pts[j]] : [h.pts[j - 1], kp]; } } } });   // gövdenin ötesinden gelen kol sembolün hattında biter, duvara kadar uzamaz
      // v246 (kullanıcı kararı): anahtar da priz gibi: lamba hattının anahtar sapı üstündeki parçası çizilmez (orada kırmızı sap var), öbür linyeler sapın üstünden yaysız düz geçer
      if (kt && h.lamba && h.pts.length > 2) [[0, 1, 1], [h.pts.length - 1, h.pts.length - 2, h.pts.length - 1]].forEach(function (u) { var a = h.pts[u[0]], b = h.pts[u[1]]; if ((pl.semboller || []).some(function (q) { if (q.r == null || !/^(anahtar|komutator|vaviyen)/.test(q.t)) return false; var ra = q.r * Math.PI / 180, n = [Math.cos(ra), Math.sin(ra)]; return [a, b].every(function (p) { var dx = p[0] - q.x, dy = p[1] - q.y, v = dx * n[0] + dy * n[1]; return Math.abs(-dx * n[1] + dy * n[0]) < 0.012 && v > -0.02 && v < 0.95; }); })) gz[u[2]] = 1; });
      GZ[h.id] = gz; });
    (c.hatlar || []).forEach(function (h) {
      var kt = opt.kitapPj && h.linye && opt.kitapNo[h.linye.no] ? (function (t) { return t === 'isik' ? 'isik' : t === 'cihaz' ? 'ozel' : 'priz'; })(opt.kitapTur && opt.kitapTur[h.linye.no] || h.linye.tur) : null;   // v233: çizerek bağlanan linye pafta görünümünde otomatik linyeyle aynı
      if (opt.yalnizNo && !(h.linye && opt.yalnizNo[h.linye.no])) return;
      var r = kt && !h.linye.renk ? opt.kitapPj.renk[kt] : hatRenk(pl, h), dk = h.katman || (kt ? opt.kitapPj.katman[kt] : KATMAN.linye);
      var hi = c.hatlar.indexOf(h);
      // hattan duvar sembolüne inen kısa uç çizilmez: sembolün ayağı zaten hattın üstünde
      var gz = GZ[h.id] || {};
      var hP = h.pts; if (kt && h.lamba && opt.kitapOfs) hP = h.pts.map(function (p, k) { var b = baglantiBul(pl, h.id, k), o = b && opt.kitapOfs[b.hedef.id], q; if (!o) (pl.semboller || []).some(function (w) { if (opt.kitapOfs[w.id] && Math.hypot(w.x - p[0], w.y - p[1]) < 0.005) { o = opt.kitapOfs[w.id]; return true; } return false; }); return o ? [p[0] + o[0], p[1] + o[1]] : p; });
      for (var i = 1; i < h.pts.length; i++) { if (gz[i]) continue; if (belParca(h) === i && belE(E, hP[i - 1], hP[i], h.bel, Object.assign({ t: 'L', k: 'TP_LINYE', dk: dk, c: r[0], ci: r[1], cad: h.id }, kt ? { ince: true } : null))) continue; if (hP !== h.pts) { E.push({ t: 'L', k: 'TP_LINYE', dk: dk, x1: hP[i - 1][0], y1: hP[i - 1][1], x2: hP[i][0], y2: hP[i][1], c: r[0], ci: r[1], cad: h.id, ince: true }); continue; }
        var zincir = c.ayar && c.ayar.sicrama === false ? gz.kes && gz.kes[i] || [h.pts[i - 1], h.pts[i]] : sicramaZinciri(pl, hi, i - 1, sz * 0.3, gz.kes && gz.kes[i]);
        for (var zi = 1; zi < zincir.length; zi++) E.push(Object.assign({ t: 'L', k: 'TP_LINYE', dk: dk, x1: zincir[zi - 1][0], y1: zincir[zi - 1][1], x2: zincir[zi][0], y2: zincir[zi][1], c: r[0], ci: r[1], cad: h.id }, kt ? (h.lamba ? { ince: true } : { lw: opt.kitapLw }) : null));
      }
      if (h.linye && !kt && opt.etiket !== false && !opt.hizli) { var yk = enUzunParca(h.pts), ml = [(yk[0][0] + yk[1][0]) / 2, (yk[0][1] + yk[1][1]) / 2], yatay = Math.abs(yk[1][1] - yk[0][1]) <= Math.abs(yk[1][0] - yk[0][0]);
        E.push({ t: 'T', k: 'TP_YAZI', dk: KATMAN.linye, x: ml[0], y: ml[1] + sz * (yatay ? 0.2 : 0), h: sz * 0.5, s: 'L' + h.linye.no, rot: 0, al: 'c', cx: ml[0] + (yatay ? 0 : sz * 0.45), c: r[0], ci: r[1], b: true }); }
    });
    var ktH = function (id) { var h = opt.kitapNo ? hatBul(pl, id) : null; return !!(h && h.linye && opt.kitapNo[h.linye.no]); };
    (c.dugumler || []).forEach(function (d) { if (opt.kitapPj && ktH(d.ana)) return; E.push({ t: 'C', k: 'TP_LINYE', dk: KATMAN.baglanti, x: d.x, y: d.y, r: sz * 0.1, c: '#111111', ci: 7 }); E.push({ t: 'F', k: 'TP_LINYE', dk: KATMAN.baglanti, c: '#111111', ci: 7, p: kare(d.x, d.y, sz * 0.1) }); });
    (c.baglar || []).forEach(function (b) { var h = hatBul(pl, b.hat), p = h && h.pts[b.k]; if (!p || (opt.kitapPj && ktH(b.hat))) return; E.push({ t: 'C', k: 'TP_LINYE', dk: KATMAN.baglanti, x: p[0], y: p[1], r: sz * 0.08, c: '#111111', ci: 7 }); });
    (c.panolar || []).forEach(function (pn) { var n0 = E.length; panoE(E, pn, sz); for (var i = n0; i < E.length; i++) E[i].dk = KATMAN.pano; if (pn.ad && opt.etiket !== false) { var g = panoGeo(pn); E.push({ t: 'T', k: 'TP_YAZI', dk: KATMAN.pano, x: g.merkez[0] + PANO_W / 2 + sz * 0.15, y: g.merkez[1] - sz * 0.15, h: sz * 0.36, s: pn.ad, rot: 0, c: '#111111', ci: 7 }); } });
  }
  function kare(x, y, r) { return [[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]]; }
  function enUzunParca(pts) { var en = [pts[0], pts[1]], eb = -1; for (var i = 1; i < pts.length; i++) { var L = dist(pts[i - 1], pts[i]); if (L > eb) { eb = L; en = [pts[i - 1], pts[i]]; } } return en; }


  // ================================================================== v182: ek işlemler
  // --- yay: üç noktadan geçen yay, doğru parçalı polyline olarak saklanır (DXF / PDF / hesap için); adım ≤ 7,5°
  function yayNoktalari(a, b, c3, adimDeg) {
    var d = 2 * (a[0] * (b[1] - c3[1]) + b[0] * (c3[1] - a[1]) + c3[0] * (a[1] - b[1])); if (Math.abs(d) < 1e-9) return null;
    var a2 = a[0] * a[0] + a[1] * a[1], b2 = b[0] * b[0] + b[1] * b[1], c2 = c3[0] * c3[0] + c3[1] * c3[1];
    var ux = (a2 * (b[1] - c3[1]) + b2 * (c3[1] - a[1]) + c2 * (a[1] - b[1])) / d, uy = (a2 * (c3[0] - b[0]) + b2 * (a[0] - c3[0]) + c2 * (b[0] - a[0])) / d, r = Math.hypot(a[0] - ux, a[1] - uy);
    var t0 = Math.atan2(a[1] - uy, a[0] - ux), tc = Math.atan2(c3[1] - uy, c3[0] - ux), ccw = ((b[0] - a[0]) * (c3[1] - b[1]) - (b[1] - a[1]) * (c3[0] - b[0])) > 0;
    var top = ccw ? ((tc - t0) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) : -(((t0 - tc) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI)), n = Math.max(2, Math.ceil(Math.abs(top) / ((adimDeg || 7.5) * Math.PI / 180))), o = [];
    for (var i = 0; i <= n; i++) { var t = t0 + top * i / n; o.push([yuvarla(ux + r * Math.cos(t)), yuvarla(uy + r * Math.sin(t))]); }
    o[0] = [yuvarla(a[0]), yuvarla(a[1])]; o[n] = [yuvarla(c3[0]), yuvarla(c3[1])]; return o;
  }
  function yayEkle(pl, a, b, c3, ozellik) {
    var p = yayNoktalari(a, b, c3, ozellik && ozellik.adim); if (!p) return { ok: false, msg: 'Üç nokta doğrusal: yay oluşturulamaz' };
    var r = hatEkle(pl, p, ozellik); if (r.ok) r.hat.yay = true; return r;
  }
  // --- hat boyunca nokta ve köşe garantisi
  function noktaBoy(pts, s) { var k = 0; for (var i = 1; i < pts.length; i++) { var L = dist(pts[i - 1], pts[i]); if (s <= k + L + 1e-9) { var t = L < 1e-12 ? 0 : (s - k) / L; return { p: [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t], seg: i - 1 }; } k += L; } return { p: pts[pts.length - 1].slice(), seg: pts.length - 2 }; }
  function koseGaranti(pl, h, p) {   // p'de köşe yoksa ekler; köşe sırasını döndürür
    for (var k = 0; k < h.pts.length; k++) if (dist(h.pts[k], p) < 0.02) return k;
    var y = polyYakin(h.pts, p); var r = koseEkle(pl, h.id, y.seg, [yuvarla(y.p[0]), yuvarla(y.p[1])]); return r.ok ? y.seg + 1 : -1;
  }
  // --- 1) otomatik bağlantı: hat köşeleri sembol / pano bağlantı noktasında ise bağ kurulur (yalnız istenirse çağrılır)
  function otoBagla(pl, hatId, tol) {
    var h = hatBul(pl, hatId), say = 0, mesaj = []; tol = tol || 0.06; if (!h) return { ok: false, say: 0, mesaj: [] };
    for (var k = 0; k < h.pts.length; k++) {
      if (baglantiBul(pl, hatId, k) || dugumBul(pl, hatId, k)) continue;
      var en = null;
      (pl.semboller || []).forEach(function (q) { if (!q.id) return; sembolBP(q).forEach(function (b) { var d = dist(b.p, h.pts[k]); if (d <= tol && (!en || d < en.d)) en = { d: d, h: { tip: 'sembol', id: q.id, bp: b.id } }; }); });
      panolar(pl).forEach(function (pn) { panoGeo(pn).bp.forEach(function (b) { var d = dist(b.p, h.pts[k]); if (d <= tol && (!en || d < en.d)) en = { d: d, h: { tip: 'pano', id: pn.id || 'ana', bp: b.id } }; }); });
      if (en) { var r = baglanti(pl, hatId, k, en.h); if (r.ok) { say++; (r.mesaj || []).forEach(function (m) { mesaj.push(m); }); } }
    }
    return { ok: true, say: say, mesaj: mesaj };
  }
  // --- 2) toplu bağlantı: hatta yakın (ya da pencere içindeki) bağlanmamış cihazlar; hat üzerindeyse köşe, değilse dik açılı dal ile bağlanır. Ana güzergâh değişmez.
  function cihazlariBagla(pl, hatId, o, TURS) {
    o = o || {}; var h = hatBul(pl, hatId), c = veri(pl), mes = o.mesafe > 0 ? o.mesafe : 1.0; if (!h) return { ok: false, say: 0, atlanan: [], msg: 'Hat bulunamadı' };
    var bagli = {}; c.baglar.forEach(function (b) { if (b.hedef.tip === 'sembol') bagli[b.hedef.id] = 1; });
    var adaylar = (pl.semboller || []).filter(function (q) { if (!q.id || bagli[q.id]) return false; if (TURS && TURS[q.t] && TURS[q.t].g === 'zayif') return false; if (o.turler && o.turler.indexOf(q.t) < 0) return false;
      if (o.pencere) return q.x >= o.pencere[0] && q.x <= o.pencere[2] && q.y >= o.pencere[1] && q.y <= o.pencere[3]; return polyYakin(h.pts, [q.x, q.y]).d <= mes; })
      .map(function (q) { var y = polyYakin(h.pts, [q.x, q.y]); return { q: q, y: y }; }).sort(function (a, b) { return a.y.s - b.y.s; });
    var say = 0, atlanan = [], mesaj = []; if (!h.linye) linyeAta(pl, hatId, {});
    adaylar.forEach(function (a) {
      var q = a.q, L = uzunluk(h.pts), y = polyYakin(h.pts, [q.x, q.y]);
      if (y.d <= 0.05) { var k = koseGaranti(pl, h, [q.x, q.y]); if (k < 0) { atlanan.push((q.t || 'sembol') + ' bağlanamadı'); return; } var r = baglanti(pl, hatId, k, { tip: 'sembol', id: q.id, bp: 'c' }); if (r.ok) { say++; (r.mesaj || []).forEach(function (m) { mesaj.push(m); }); } else atlanan.push(r.msg); return; }
      var s = Math.max(Math.min(y.s, L - 0.1), 0.1), pt = noktaBoy(h.pts, s).p, hedef = [q.x, q.y], dalP;   // uçta T olmaz: 10 cm içeriden
      var dik1 = [pt[0], hedef[1]], dik2 = [hedef[0], pt[1]], elb = o.dik === false ? null : (dist(dik1, pt) > 1e-3 && dist(dik1, hedef) > 1e-3 ? dik1 : (dist(dik2, pt) > 1e-3 && dist(dik2, hedef) > 1e-3 ? dik2 : null));
      dalP = elb ? [elb, hedef] : [hedef];
      var t = tBaglanti(pl, hatId, pt, dalP); if (!t.ok) { atlanan.push((q.t || 'sembol') + ': ' + t.msg); return; }
      var r2 = baglanti(pl, t.dal.id, t.dal.pts.length - 1, { tip: 'sembol', id: q.id, bp: 'c' }); if (r2.ok) { say++; (r2.mesaj || []).forEach(function (m) { mesaj.push(m); }); } else atlanan.push(r2.msg);
    });
    return { ok: say > 0, say: say, atlanan: atlanan, mesaj: mesaj, msg: say ? '' : 'Bağlanacak cihaz bulunamadı' };
  }
  // --- 3) aralıklı yerleştirme: hat boyunca her `aralik` m'de bir sembol; köşe + bağlantı otomatik. idUret: yeni sembol kimliği üretici
  function araliklaYerlestir(pl, hatId, o, idUret) {
    var h = hatBul(pl, hatId); if (!h) return { ok: false, msg: 'Hat bulunamadı' }; o = o || {};
    var aralik = +o.aralik, ilk = o.ilk == null ? aralik / 2 : +o.ilk; if (!(aralik >= 0.2)) return { ok: false, msg: 'Aralık en az 0,2 m olmalı' }; if (!o.t) return { ok: false, msg: 'Sembol türü seçilmedi' };
    var L = uzunluk(h.pts), yeni = []; if (!h.linye) linyeAta(pl, hatId, { tur: o.linyeTur || '' });
    for (var s = ilk; s <= L + 1e-9 && yeni.length < 200; s += aralik) {
      var np = noktaBoy(h.pts, Math.min(s, L)).p, q = { id: idUret ? idUret() : 's' + Math.random().toString(36).slice(2, 9), t: o.t, x: yuvarla(np[0]), y: yuvarla(np[1]), l: h.linye.no }; pl.semboller.push(q);
      var k = koseGaranti(pl, h, [q.x, q.y]); if (k >= 0 && !baglantiBul(pl, hatId, k) && !dugumBul(pl, hatId, k)) baglanti(pl, hatId, k, { tip: 'sembol', id: q.id, bp: 'c' }); yeni.push(q);
    }
    return { ok: yeni.length > 0, yeni: yeni, say: yeni.length };
  }
  // --- 4) duvar yönü: imlece yakın duvarların açıları (kisitla'ya ekAci olarak verilir); Mi.seg beşli diziler [x1,y1,x2,y2,tip]
  function yakinDuvarAci(Mi, w, r) {
    if (!Mi || !Mi.seg) return []; var out = {}, say = 0; r = r || 1.5;
    for (var i = 0; i + 3 < Mi.seg.length && say < 400; i += 5) {
      var a = [Mi.seg[i], Mi.seg[i + 1]], b = [Mi.seg[i + 2], Mi.seg[i + 3]]; if (segYakin(a, b, w).d > r || dist(a, b) < 0.05) continue;
      var ac = Math.round(normAci(aciDeg(a, b)) % 180 * 10) / 10; out[ac] = 1; out[Math.round((ac + 90) % 180 * 10) / 10] = 1; say++;
    }
    var L = []; Object.keys(out).forEach(function (k) { L.push(+k); L.push((+k + 180) % 360); }); return L;
  }
  // --- 5) duvardan sabit mesafe: tıklanan duvarın doğrultusundaki bitişik parçalar birleştirilir, tıklanan tarafa d kadar ötelenir
  function duvarOfset(pl, Mi, w, d, o) {
    if (!Mi || !Mi.seg) return { ok: false, msg: 'Mimari plan yok' }; if (!(d > 0)) return { ok: false, msg: 'Mesafe sıfırdan büyük olmalı' };
    var en = null; for (var i = 0; i + 3 < Mi.seg.length; i += 5) { var a = [Mi.seg[i], Mi.seg[i + 1]], b = [Mi.seg[i + 2], Mi.seg[i + 3]]; if (dist(a, b) < 0.05) continue; var y = segYakin(a, b, w); if (y.d <= ((o && o.tol) || 0.6) && (!en || y.d < en.d)) en = { d: y.d, a: a, b: b }; }
    if (!en) return { ok: false, msg: 'Yakında duvar bulunamadı' };
    var ux = (en.b[0] - en.a[0]) / dist(en.a, en.b), uy = (en.b[1] - en.a[1]) / dist(en.a, en.b), nx = -uy, ny = ux, par = [];
    for (var j = 0; j + 3 < Mi.seg.length; j += 5) { var p1 = [Mi.seg[j], Mi.seg[j + 1]], p2 = [Mi.seg[j + 2], Mi.seg[j + 3]], l2 = dist(p1, p2); if (l2 < 0.05) continue;
      var vx = (p2[0] - p1[0]) / l2, vy = (p2[1] - p1[1]) / l2; if (Math.abs(vx * uy - vy * ux) > 1e-3) continue;
      var o1 = (p1[0] - en.a[0]) * nx + (p1[1] - en.a[1]) * ny; if (Math.abs(o1) > 0.01) continue;
      var t1 = (p1[0] - en.a[0]) * ux + (p1[1] - en.a[1]) * uy, t2 = (p2[0] - en.a[0]) * ux + (p2[1] - en.a[1]) * uy; par.push([Math.min(t1, t2), Math.max(t1, t2)]); }
    par.sort(function (x, y) { return x[0] - y[0]; }); var t0 = 0, t1b = dist(en.a, en.b);   // tıklanan parçayı içeren bitişik zincir
    var ch2 = true; while (ch2) { ch2 = false; par.forEach(function (p) { if (p[0] < t0 - 0.05 && p[1] >= t0 - 0.05) { t0 = p[0]; ch2 = true; } if (p[1] > t1b + 0.05 && p[0] <= t1b + 0.05) { t1b = p[1]; ch2 = true; } }); }
    var yan = ((w[0] - en.a[0]) * nx + (w[1] - en.a[1]) * ny) >= 0 ? 1 : -1;
    var P1 = [yuvarla(en.a[0] + ux * t0 + nx * d * yan), yuvarla(en.a[1] + uy * t0 + ny * d * yan)], P2 = [yuvarla(en.a[0] + ux * t1b + nx * d * yan), yuvarla(en.a[1] + uy * t1b + ny * d * yan)];
    var r = hatEkle(pl, [P1, P2], o && o.ozellik); if (r.ok) r.uzunluk = dist(P1, P2); return r;
  }
  // --- 6) canlı uyarı (geometri düzeyi): panoya bağlı değil, kopuk uç, çok uzun hat
  function hatUyari(pl, hatId) {
    var h = hatBul(pl, hatId), u = []; if (!h) return u; var A = ayar(pl), L = h.linye ? linyeOlcu(pl, h.linye.no) : null;
    if (L && !L.panoBagli) u.push('Hat panoya bağlı değil');
    var ku = kopukUclar(pl).filter(function (x) { return x.hat === hatId; }); if (ku.length) u.push(ku.length + ' ucu hiçbir şeye bağlı değil');
    var lim = sayiAl(A.uzunUyari) || 30, g = L ? L.yatay : uzunluk(h.pts); if (g > lim) u.push('Toplam uzunluk ' + (Math.round(g * 10) / 10) + ' m (uyarı sınırı ' + lim + ' m)');
    return u;
  }
  // --- 7) kopuk uç: linyeye atanmış hatların hiçbir şeye bağlı olmayan uçları
  function kopukUclar(pl) {
    var o = []; ((pl.cad && pl.cad.hatlar) || []).forEach(function (h) { if (!h.linye) return;
      [0, h.pts.length - 1].forEach(function (k) { if (!baglantiBul(pl, h.id, k) && !dugumBul(pl, h.id, k) && !(h.linye.kitap && pl.cad.hatlar.some(function (x) { return x !== h && x.linye && x.linye.no === h.linye.no && polyYakin(x.pts, h.pts[k]).d < 0.005; }))) o.push({ hat: h.id, k: k, p: h.pts[k].slice() }); }); });
    return o;
  }
  // --- 8) sıçrama: ekranda / çıktıda, daha sonra çizilen hat önceki hattı kesen yerde küçük yayla atlar (elektriksel bağlantı yok)
  function sicramaZinciri(pl, hi, si, r, ab) {   // ab: parçanın çizilen kısmı (verilmezse tamamı)
    var H = pl.cad.hatlar, h = H[hi], a = ab ? ab[0] : h.pts[si], b = ab ? ab[1] : h.pts[si + 1], L = dist(a, b), kes = [];
    if (!(r > 0) || L < 4 * r) return [a, b];
    for (var j = 0; j < hi; j++) { var o = H[j]; if (!o) continue; if (o.linye && h.linye && o.linye.no === h.linye.no) continue; var oB = belParca(o), oP = oB ? gorPts(o) : o.pts; for (var m = 1; m < oP.length; m++) { if (!oB && GZ[o.id] && GZ[o.id][m]) continue; var oK = !oB && GZ[o.id] && GZ[o.id].kes && GZ[o.id].kes[m], k = segKesis(a, b, oK ? oK[0] : oP[m - 1], oK ? oK[1] : oP[m]); if (!k) continue;   // v248: yay yapılmış lamba hattında kesişme kirişte değil yayda aranır
     
      var t = dist(a, k.p) / L; if (t * L < 2 * r || (1 - t) * L < 2 * r) continue; if (dist(k.p, oP[m - 1]) < 1e-6 || dist(k.p, oP[m]) < 1e-6) continue; if (!oB && dugumBul(pl, o.id, m - 1) || dugumBul(pl, h.id, si)) continue; kes.push({ t: t * L, p: k.p }); } }
    if (!kes.length) return [a, b]; kes.sort(function (x, y) { return x.t - y.t; });
    var ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, nx = -uy, ny = ux, son = -1e9, z = [a];
    kes.forEach(function (c) { if (c.t - son < 2.2 * r) return; son = c.t; z.push([c.p[0] - ux * r, c.p[1] - uy * r]);
      for (var i = 1; i < 8; i++) { var an = Math.PI * i / 8; z.push([c.p[0] - ux * r * Math.cos(an) + nx * r * Math.sin(an), c.p[1] - uy * r * Math.cos(an) + ny * r * Math.sin(an)]); } z.push([c.p[0] + ux * r, c.p[1] + uy * r]); });
    z.push(b); return z;
  }
  // --- 9, 10) stil kopyalama ve çoklu seçimde toplu özellik
  var STIL_ALAN = ['tur', 'faz', 'kablo', 'kesit', 'koruma', 'pano', 'renk', 'katGecisi', 'montaj', 'paralel'];
  function topluLinye(pl, ids, oz) {
    var s = 0, g = []; ids.forEach(function (id) { var h = hatBul(pl, id); if (!h) return; var p = {}; Object.keys(oz || {}).forEach(function (k) { if (k !== 'no' && k !== 'ad') p[k] = oz[k]; });
      var yeni = !h.linye; var r = linyeAta(pl, id, p); if (r.ok) { s++; if (yeni) g.push(h.id); } });
    return { ok: s > 0, say: s, yeniLinye: g, msg: s ? '' : 'Hat bulunamadı' };
  }
  function stilAl(pl, hatId) { var h = hatBul(pl, hatId); if (!h || !h.linye) return null; var o = {}; STIL_ALAN.forEach(function (k) { if (h.linye[k] !== undefined) o[k] = h.linye[k]; }); return o; }
  function stilKopyala(pl, kaynakId, hedefIdler) { var st = stilAl(pl, kaynakId); if (!st) return { ok: false, msg: 'Kaynak hat bir linyeye atanmamış' }; return topluLinye(pl, hedefIdler.filter(function (i) { return i !== kaynakId; }), st); }
  // --- 11) katman yönetimi: göster / kilitle / izole
  function katmanAdlari() { return Object.keys(KATMAN).map(function (k) { return KATMAN[k]; }); }
  function katmanIzole(pl, ad) { var a = ayar(pl); a.katmanKapali = {}; katmanAdlari().forEach(function (k) { if (k !== ad) a.katmanKapali[k] = 1; }); }
  function katmanHepsiAc(pl) { var a = ayar(pl); a.katmanKapali = {}; a.katmanKilitli = {}; }
  function katmanKilitli(pl, h) { var a = ayar(pl), k = (h && h.katman) || KATMAN.linye; return !!(a.katmanKilitli && a.katmanKilitli[k]) || !!(a.katmanKapali && a.katmanKapali[k]); }
  // --- 12) sembol / pano bağlantı noktası tanımı (nesnenin kendi eksenlerine göre; döndürme ve taşımayla birlikte gider)
  function bpEkle(pl, hedef, p, ad) {
    var o, u, v;
    if (hedef.tip === 'sembol') { o = sembolBul(pl, hedef.id); if (!o) return { ok: false, msg: 'Sembol bulunamadı' }; var r = o.r, n = r == null || r === '' ? [0, 1] : [Math.cos(+r * Math.PI / 180), Math.sin(+r * Math.PI / 180)], t = [n[1], -n[0]]; u = (p[0] - o.x) * t[0] + (p[1] - o.y) * t[1]; v = (p[0] - o.x) * n[0] + (p[1] - o.y) * n[1]; }
    else if (hedef.tip === 'pano') { o = hedef.id === 'ana' ? pl.pano : (veri(pl).panolar.filter(function (x) { return x.id === hedef.id; })[0]); if (!o) return { ok: false, msg: 'Pano bulunamadı' }; var g = panoGeo(o); u = (p[0] - g.merkez[0]) * g.t[0] + (p[1] - g.merkez[1]) * g.t[1]; v = (p[0] - g.merkez[0]) * g.n[0] + (p[1] - g.merkez[1]) * g.n[1]; }
    else return { ok: false, msg: 'Bilinmeyen hedef' };
    o.bp = o.bp || []; var no = 1; while (o.bp.some(function (b) { return b.id === 'bp' + no; })) no++; var id = 'bp' + no; o.bp.push({ id: id, ad: ad || ('Nokta ' + no), u: yuvarla(u), v: yuvarla(v) }); return { ok: true, id: id };
  }
  function bpSil(pl, hedef, bpId) {
    var o = hedef.tip === 'sembol' ? sembolBul(pl, hedef.id) : (hedef.id === 'ana' ? pl.pano : veri(pl).panolar.filter(function (x) { return x.id === hedef.id; })[0]); if (!o || !o.bp) return { ok: false, msg: 'Nokta bulunamadı' };
    if (veri(pl).baglar.some(function (b) { return b.hedef.tip === hedef.tip && b.hedef.id === hedef.id && b.hedef.bp === bpId; })) return { ok: false, msg: 'Bu noktaya bağlı hat var; önce bağlantıyı kaldırın' };
    o.bp = o.bp.filter(function (b) { return b.id !== bpId; }); return { ok: true };
  }
  // --- eksik: ucu başka hattın gövdesine değen hat otomatik T (yalnız istenirse çağrılır)
  function otoT(pl, hatId, tol) {
    var h = hatBul(pl, hatId), say = 0; tol = tol || 0.05; if (!h) return { ok: false, say: 0 };
    [0, h.pts.length - 1].forEach(function (k) { if (baglantiBul(pl, hatId, k) || dugumBul(pl, hatId, k)) return;
      var en = null; veri(pl).hatlar.forEach(function (o) { if (o.id === hatId) return; var y = polyYakin(o.pts, h.pts[k]); if (y && y.d <= tol && dist(y.p, o.pts[0]) > 0.02 && dist(y.p, o.pts[o.pts.length - 1]) > 0.02 && (!en || y.d < en.d)) en = { d: y.d, o: o, p: y.p }; });
      if (en) { var r = tBagla(pl, en.o.id, hatId, k, en.p); if (r.ok) say++; } });
    return { ok: true, say: say };
  }

  var api = { belParca: belParca, belYay: belYay, belNok: belNok, gorPts: gorPts, belFark: belFark, izle: izle, pencereSec: pencereSec,
    VARSAYILAN_AYAR: VARSAYILAN_AYAR, KATMAN: KATMAN, RENK: RENK, PANO_W: PANO_W, PANO_H: PANO_H, OSNAP_AD: OSNAP_AD,
    veri: veri, varMi: varMi, ayar: ayar, ofsetM: ofsetM, hatBul: hatBul, sembolBul: sembolBul, sembolSira: sembolSira, panoBul: panoBul, panolar: panolar, panoGeo: panoGeo, sembolBP: sembolBP, hedefNokta: hedefNokta,
    uzunluk: uzunluk, polyYakin: polyYakin, segYakin: segYakin, segKesis: segKesis, kesisimler: kesisimler, kendiKesen: kendiKesen, ustUste: ustUste, aciDeg: aciDeg, sinir: sinir,
    yakala: yakala, kisitla: kisitla, girdiCoz: girdiCoz, offsetPoly: offsetPoly, offsetPlan: offsetPlan, offsetUygula: offsetUygula,
    hatEkle: hatEkle, koseTasi: koseTasi, koseEkle: koseEkle, koseSil: koseSil, tasi: tasi, kopyala: kopyala, sil: sil, birlestir: birlestir, kir: kir, trim: trim, uzat: uzat, gerdir: gerdir, kesenler: kesenler,
    yeniNo: yeniNo, noCakisir: noCakisir, linyeAta: linyeAta, linyeKaldir: linyeKaldir, tumDallar: tumDallar, baglantiBul: baglantiBul, dugumBul: dugumBul, baglantiAd: baglantiAd,
    baglanti: baglanti, baglantiKopar: baglantiKopar, tBaglanti: tBaglanti, tBagla: tBagla, dalKopar: dalKopar, senkron: senkron,
    linyeOlcu: linyeOlcu, linyeNolari: linyeNolari, kontrol: kontrol, hatRenk: hatRenk, planE: planE, yayNoktalari: yayNoktalari, yayEkle: yayEkle, noktaBoy: noktaBoy, koseGaranti: koseGaranti, otoBagla: otoBagla, cihazlariBagla: cihazlariBagla, araliklaYerlestir: araliklaYerlestir, yakinDuvarAci: yakinDuvarAci, duvarOfset: duvarOfset, hatUyari: hatUyari, kopukUclar: kopukUclar, sicramaZinciri: sicramaZinciri, STIL_ALAN: STIL_ALAN, topluLinye: topluLinye, stilAl: stilAl, stilKopyala: stilKopyala, katmanAdlari: katmanAdlari, katmanIzole: katmanIzole, katmanHepsiAc: katmanHepsiAc, katmanKilitli: katmanKilitli, bpEkle: bpEkle, bpSil: bpSil, otoT: otoT
  };
  if (typeof module !== 'undefined') module.exports = api; else root.TuelsanCad = api;
})(typeof window !== 'undefined' ? window : this);
