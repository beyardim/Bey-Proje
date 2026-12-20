/* Tesisat planı SERBEST ÇİZİM katmanı (v184). Saf modül (DOM yok, Node'da da çalışır). Koordinatlar metre.
   AutoCAD'deki genel çizim nesneleri: çizgi, çoklu çizgi, daire, yay, yazı, ölçü, tarama, blok.
   İLKE: bu nesneler HESABA GİRMEZ (linye, bağlantı, metraj, gerilim düşümü onlardan etkilenmez). Yalnız çizilir:
   ekranda, PDF'te ve DXF'te görünür; katman ve renk taşırlar. Elektriksel model (pl.cad.hatlar) ayrıdır.
   Veri: pl.cad.serbest = { v, n:[nesne..], bloklar:{ad:{n:[nesne..]}}, sayac }
   Nesne: { id, t, katman, ci (ACI renk 1-9), d (kesik çizgi) } + türe göre alanlar:
     cizgi {p1,p2} · pl {p:[..], kapali} · daire {x,y,r} · yay {x,y,r,a1,a2 (derece, saat yönünün tersi)} · yazi {x,y,h,s,rot}
     olcu {p1,p2,ofs,h,metin} · tarama {p:[..], aci, aralik, capraz, sinir} · ekle {blok,x,y,rot,olcek,ayna}
   Her dönüşüm (taşı, kopya, döndür, yansıt, ölçekle) tüm türlerde aynı yoldan geçer (don). DXF geri okuma: dxfAl. */
(function (root) {
  'use strict';
  var KATMAN0 = 'SERBEST', PI = Math.PI;
  var ACI = { 1: '#e03131', 2: '#d9a400', 3: '#2b9a3d', 4: '#0aa3b5', 5: '#2f55d4', 6: '#b432b4', 7: '#222222', 8: '#868e96', 9: '#adb5bd' };
  var TURLER = ['cizgi', 'pl', 'daire', 'yay', 'yazi', 'olcu', 'tarama', 'ekle'];
  var TUR_AD = { cizgi: 'Çizgi', pl: 'Çoklu çizgi', daire: 'Daire', yay: 'Yay', yazi: 'Yazı', olcu: 'Ölçü', tarama: 'Tarama', ekle: 'Blok' };
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function yv(v) { return Math.round(v * 10000) / 10000; }
  function nk(p) { return [yv(p[0]), yv(p[1])]; }
  function sayi(v) { return typeof v === 'number' && isFinite(v); }
  function nokta(p) { return p && sayi(p[0]) && sayi(p[1]); }
  function kopya(o) { return JSON.parse(JSON.stringify(o)); }
  function cad() { try { return typeof module !== 'undefined' ? require('./tesisat_cad.js') : root.TuelsanCad; } catch (e) { return null; } }

  // ------------------------------------------------------------------ veri
  function sv(pl) {
    if (!pl) return null;
    if (!pl.cad || typeof pl.cad !== 'object') { var C = cad(); if (C) C.veri(pl); else pl.cad = {}; }
    var s = pl.cad.serbest; if (!s || typeof s !== 'object') s = pl.cad.serbest = {};
    s.v = 1; s.n = s.n || []; s.bloklar = s.bloklar || {}; s.sayac = s.sayac || 0; return s;
  }
  function varMi(pl) { return !!(pl && pl.cad && pl.cad.serbest && pl.cad.serbest.n && pl.cad.serbest.n.length); }
  function bul(pl, id) { var N = (pl && pl.cad && pl.cad.serbest && pl.cad.serbest.n) || []; for (var i = 0; i < N.length; i++) if (N[i].id === id) return N[i]; return null; }
  function kimlik(s) { s.sayac = (s.sayac || 0) + 1; return 'z' + s.sayac; }
  function ayar(pl) { return (pl && pl.cad && pl.cad.ayar) || {}; }
  function katmanKapali(pl, k) { var A = ayar(pl); return !!(A.katmanKapali && A.katmanKapali[k]); }
  function katmanKilitli(pl, k) { var A = ayar(pl); return !!((A.katmanKilitli && A.katmanKilitli[k]) || (A.katmanKapali && A.katmanKapali[k])); }
  function katmanAdi(s) { s = String(s == null ? '' : s).replace(/[<>\/\\":;?*|=`,]/g, '_').trim().toUpperCase(); return s ? s.slice(0, 40) : KATMAN0; }

  // ------------------------------------------------------------------ doğrulama ve ekleme
  function dogrula(n) {
    if (!n || TURLER.indexOf(n.t) < 0) return 'Bilinmeyen nesne türü';
    var t = n.t;
    if (t === 'cizgi') { if (!nokta(n.p1) || !nokta(n.p2)) return 'Çizgi noktaları geçersiz'; if (dist(n.p1, n.p2) < 1e-4) return 'Çizgi uzunluğu sıfır'; }
    else if (t === 'pl') { if (!Array.isArray(n.p) || n.p.length < 2 || !n.p.every(nokta)) return 'Çoklu çizgi için en az iki geçerli nokta gerekir'; }
    else if (t === 'daire') { if (!sayi(n.x) || !sayi(n.y) || !(n.r > 1e-4)) return 'Daire merkezi ya da yarıçapı geçersiz'; }
    else if (t === 'yay') { if (!sayi(n.x) || !sayi(n.y) || !(n.r > 1e-4) || !sayi(n.a1) || !sayi(n.a2)) return 'Yay bilgileri geçersiz'; if (Math.abs(yayAcisi(n)) < 0.01) return 'Yay açısı sıfır'; }
    else if (t === 'yazi') { if (!sayi(n.x) || !sayi(n.y) || !(n.h > 0) || !String(n.s == null ? '' : n.s).length) return 'Yazı boş ya da yüksekliği geçersiz'; }
    else if (t === 'olcu') { if (!nokta(n.p1) || !nokta(n.p2) || dist(n.p1, n.p2) < 1e-4) return 'Ölçü noktaları geçersiz'; if (!sayi(n.ofs)) return 'Ölçü çizgisi uzaklığı geçersiz'; }
    else if (t === 'tarama') {
      if (!Array.isArray(n.p) || n.p.length < 3 || !n.p.every(nokta)) return 'Tarama sınırı en az üç nokta olmalı';
      if (!(n.aralik > 0)) return 'Tarama aralığı sıfırdan büyük olmalı';
      var b = sinirNokta(n.p), uz = Math.max(b[2] - b[0], b[3] - b[1]); if (uz / n.aralik > 1500) return 'Tarama aralığı bu alan için çok sık (en çok 1500 çizgi)';
    }
    else if (t === 'ekle') { if (!n.blok || !sayi(n.x) || !sayi(n.y)) return 'Blok yerleşimi geçersiz'; if (!(Math.abs(n.olcek == null ? 1 : n.olcek) > 1e-6)) return 'Blok ölçeği geçersiz'; }
    return '';
  }
  function yay3(a, b, c) {   // üç noktadan geçen yay (a → b → c); saat yönünün tersi tanımlıdır: yön ters ise uçlar yer değiştirir
    var d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1])); if (Math.abs(d) < 1e-9) return null;
    var a2 = a[0] * a[0] + a[1] * a[1], b2 = b[0] * b[0] + b[1] * b[1], c2 = c[0] * c[0] + c[1] * c[1];
    var ux = (a2 * (b[1] - c[1]) + b2 * (c[1] - a[1]) + c2 * (a[1] - b[1])) / d, uy = (a2 * (c[0] - b[0]) + b2 * (a[0] - c[0]) + c2 * (b[0] - a[0])) / d;
    var ang = function (p) { return mod360(Math.atan2(p[1] - uy, p[0] - ux) * 180 / PI); }, ccw = ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) > 0;
    return { x: yv(ux), y: yv(uy), r: yv(Math.hypot(a[0] - ux, a[1] - uy)), a1: yv(ccw ? ang(a) : ang(c)), a2: yv(ccw ? ang(c) : ang(a)) };
  }
  function yayAcisi(n) { var d = (n.a2 - n.a1) % 360; if (d <= 0) d += 360; return d; }
  function varsayilan(n) {
    n.katman = katmanAdi(n.katman); n.ci = n.ci >= 1 && n.ci <= 9 ? Math.round(n.ci) : 7; if (!n.d) delete n.d;
    if (n.t === 'pl') n.kapali = !!n.kapali; if (n.t === 'yazi') { n.rot = sayi(n.rot) ? n.rot : 0; n.s = String(n.s); }
    if (n.t === 'tarama') { n.aci = sayi(n.aci) ? n.aci : 45; n.capraz = !!n.capraz; n.sinir = n.sinir !== false; }
    if (n.t === 'ekle') { n.rot = sayi(n.rot) ? n.rot : 0; n.olcek = n.olcek == null ? 1 : n.olcek; n.ayna = !!n.ayna; }
    return n;
  }
  function ekle(pl, n0) {
    var n = kopya(n0), hata; n.katman = katmanAdi(n.katman); n = varsayilan(n); hata = dogrula(n); if (hata) return { ok: false, msg: hata };
    if (n.t === 'ekle' && !blokVar(pl, n.blok)) return { ok: false, msg: 'Blok bulunamadı: ' + n.blok };
    var s = sv(pl); n.id = kimlik(s); noktaYuvarla(n); s.n.push(n); return { ok: true, n: n };
  }
  function noktaYuvarla(n) {
    ['x', 'y', 'r'].forEach(function (k) { if (sayi(n[k])) n[k] = yv(n[k]); });
    ['p1', 'p2'].forEach(function (k) { if (n[k]) n[k] = nk(n[k]); }); if (n.p) n.p = n.p.map(nk);
  }
  function sil(pl, ids) {
    var s = sv(pl), k = {}; ids.forEach(function (i) { k[i] = 1; }); var onceki = s.n.length; s.n = s.n.filter(function (n) { return !k[n.id]; }); return { ok: true, say: onceki - s.n.length };
  }
  function ozellik(pl, ids, o) {
    var say = 0; ids.forEach(function (id) { var n = bul(pl, id); if (!n) return;
      if (o.katman != null) n.katman = katmanAdi(o.katman); if (o.ci != null) n.ci = o.ci >= 1 && o.ci <= 9 ? Math.round(o.ci) : n.ci;
      if (o.d != null) { if (o.d) n.d = true; else delete n.d; }
      if (n.t === 'yazi') { if (o.s != null && String(o.s).length) n.s = String(o.s); if (o.h > 0) n.h = o.h; if (sayi(o.rot)) n.rot = o.rot; }
      if (n.t === 'olcu') { if (o.metin != null) { if (String(o.metin).length) n.metin = String(o.metin); else delete n.metin; } if (sayi(o.ofs)) n.ofs = o.ofs; }
      if (n.t === 'daire' || n.t === 'yay') { if (o.r > 0) n.r = o.r; }
      if (n.t === 'tarama') { if (o.aralik > 0) { var b = sinirNokta(n.p); if (Math.max(b[2] - b[0], b[3] - b[1]) / o.aralik <= 1500) n.aralik = o.aralik; } if (sayi(o.aci)) n.aci = o.aci; if (o.capraz != null) n.capraz = !!o.capraz; if (o.sinir != null) n.sinir = !!o.sinir; }
      say++; });
    return { ok: say > 0, say: say, msg: say ? '' : 'Nesne bulunamadı' };
  }

  // ------------------------------------------------------------------ dönüşümler (tüm türler tek yoldan)
  // M: {tip:'tasi',dx,dy} | {tip:'dondur',c:[x,y],a:derece} | {tip:'yansit',a:[x,y],b:[x,y]} | {tip:'olcek',c:[x,y],k}
  function fp(M, p) {
    if (M.tip === 'tasi') return [p[0] + M.dx, p[1] + M.dy];
    if (M.tip === 'dondur') { var r = M.a * PI / 180, c = Math.cos(r), s = Math.sin(r), x = p[0] - M.c[0], y = p[1] - M.c[1]; return [M.c[0] + x * c - y * s, M.c[1] + x * s + y * c]; }
    if (M.tip === 'yansit') { var dx = M.b[0] - M.a[0], dy = M.b[1] - M.a[1], L = dx * dx + dy * dy; if (L < 1e-12) return p.slice(); var t = ((p[0] - M.a[0]) * dx + (p[1] - M.a[1]) * dy) / L, fx = M.a[0] + t * dx, fy = M.a[1] + t * dy; return [2 * fx - p[0], 2 * fy - p[1]]; }
    if (M.tip === 'olcek') return [M.c[0] + (p[0] - M.c[0]) * M.k, M.c[1] + (p[1] - M.c[1]) * M.k];
    return p.slice();
  }
  function acidon(M, a) {   // doğrultu açısının (derece) dönüşümü
    if (M.tip === 'dondur') return a + M.a; if (M.tip === 'yansit') { var th = Math.atan2(M.b[1] - M.a[1], M.b[0] - M.a[0]) * 180 / PI; return 2 * th - a; } return a;
  }
  function mod360(a) { return ((a % 360) + 360) % 360; }
  function don(n, M) {
    var o = kopya(n), P = function (p) { return fp(M, p); };
    if (M.tip === 'olcek' && !(M.k > 0)) return o;
    if (o.t === 'cizgi' || o.t === 'olcu') { o.p1 = P(o.p1); o.p2 = P(o.p2); if (o.t === 'olcu') { if (M.tip === 'olcek') o.ofs *= M.k; if (M.tip === 'yansit') o.ofs = -o.ofs; if (M.tip === 'olcek' && o.h) o.h *= M.k; } }
    else if (o.t === 'pl' || o.t === 'tarama') { o.p = o.p.map(P); if (o.t === 'tarama') { o.aci = mod360(acidon(M, o.aci)); if (M.tip === 'olcek') o.aralik *= M.k; } }
    else if (o.t === 'daire') { var c = P([o.x, o.y]); o.x = c[0]; o.y = c[1]; if (M.tip === 'olcek') o.r *= M.k; }
    else if (o.t === 'yay') {
      var c2 = P([o.x, o.y]); o.x = c2[0]; o.y = c2[1];
      if (M.tip === 'dondur') { o.a1 = mod360(o.a1 + M.a); o.a2 = mod360(o.a2 + M.a); }
      else if (M.tip === 'yansit') { var a1 = acidon(M, o.a1), a2 = acidon(M, o.a2); o.a1 = mod360(a2); o.a2 = mod360(a1); }
      else if (M.tip === 'olcek') o.r *= M.k;
    }
    else if (o.t === 'yazi') { var c3 = P([o.x, o.y]); o.x = c3[0]; o.y = c3[1]; if (M.tip === 'dondur') o.rot = mod360(o.rot + M.a); if (M.tip === 'olcek') o.h *= M.k; }
    else if (o.t === 'ekle') {
      var c4 = P([o.x, o.y]); o.x = c4[0]; o.y = c4[1];
      if (M.tip === 'dondur') o.rot = mod360(o.rot + M.a); else if (M.tip === 'olcek') o.olcek *= M.k;
      else if (M.tip === 'yansit') { o.rot = mod360(acidon(M, o.rot) + 180); o.ayna = !o.ayna; }
    }
    noktaYuvarla(o); if (o.t === 'yay' || o.t === 'tarama') { if (sayi(o.a1)) { o.a1 = yv(o.a1); o.a2 = yv(o.a2); } if (sayi(o.aci)) o.aci = yv(o.aci); }
    return o;
  }
  function uygula(pl, ids, M, kopyala) {   // yerinde dönüştürür; kopyala: yeni nesneler üretir ve kimliklerini döndürür
    var s = sv(pl), yeni = [], say = 0;
    ids.forEach(function (id) { var n = bul(pl, id); if (!n || katmanKilitli(pl, n.katman)) return;
      var o = don(n, M); if (dogrula(o)) return;
      if (kopyala) { o.id = kimlik(s); s.n.push(o); yeni.push(o.id); } else { var i = s.n.indexOf(n); o.id = n.id; s.n[i] = o; }
      say++; });
    return { ok: say > 0, say: say, idler: yeni, msg: say ? '' : 'Taşınabilir nesne yok (kilitli katman olabilir)' };
  }
  function tasi(pl, ids, dx, dy, kopyala) { return uygula(pl, ids, { tip: 'tasi', dx: dx, dy: dy }, kopyala); }
  function dondur(pl, ids, c, a, kopyala) { return uygula(pl, ids, { tip: 'dondur', c: c, a: a }, kopyala); }
  function yansit(pl, ids, a, b, kopyala) { if (dist(a, b) < 1e-6) return { ok: false, msg: 'Yansıma ekseni için iki farklı nokta gerekir' }; return uygula(pl, ids, { tip: 'yansit', a: a, b: b }, kopyala); }
  function olcekle(pl, ids, c, k, kopyala) { if (!(k > 0)) return { ok: false, msg: 'Ölçek sıfırdan büyük olmalı' }; return uygula(pl, ids, { tip: 'olcek', c: c, k: k }, kopyala); }
  function dizi(pl, ids, o) {   // dikdörtgen dizi: sat x sut, aralık dx, dy (kaynak nesneler yerinde kalır)
    var sat = Math.max(1, Math.round(o.sat || 1)), sut = Math.max(1, Math.round(o.sut || 1)); if (sat * sut > 400) return { ok: false, msg: 'Dizi en çok 400 kopya olabilir' }; if (sat * sut < 2) return { ok: false, msg: 'Satır ya da sütun sayısı en az 2 olmalı' };
    var yeni = []; for (var i = 0; i < sat; i++) for (var j = 0; j < sut; j++) { if (!i && !j) continue; var r = tasi(pl, ids, j * o.dx, i * o.dy, true); (r.idler || []).forEach(function (x) { yeni.push(x); }); }
    return { ok: yeni.length > 0, idler: yeni, say: yeni.length };
  }

  // ------------------------------------------------------------------ sınırlar ve yakınlık (seçim)
  function sinirNokta(pts) { var b = [Infinity, Infinity, -Infinity, -Infinity]; pts.forEach(function (p) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); }); return b; }
  function yaziGen(n) { return String(n.s).length * n.h * 0.6; }
  function ptSeg(p, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L < 1e-12 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)); return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy)); }
  function polyD(p, pts, kapali) { var d = Infinity, n = pts.length; for (var i = 1; i < n; i++) d = Math.min(d, ptSeg(p, pts[i - 1], pts[i])); if (kapali && n > 2) d = Math.min(d, ptSeg(p, pts[n - 1], pts[0])); return d; }
  function icinde(p, poly) { var c = false; for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) { var a = poly[i], b = poly[j]; if (((a[1] > p[1]) !== (b[1] > p[1])) && (p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0])) c = !c; } return c; }
  function yayIcinde(n, ang) { var d = mod360(ang - n.a1), top = yayAcisi(n); return d <= top + 1e-9; }
  function yayNokta(n, a) { var r = a * PI / 180; return [n.x + n.r * Math.cos(r), n.y + n.r * Math.sin(r)]; }
  function mesafe(pl, n, w, tol) {   // fare noktasına uzaklık; seçilebilir değilse Infinity
    var t = n.t;
    if (t === 'cizgi') return ptSeg(w, n.p1, n.p2);
    if (t === 'pl') return polyD(w, n.p, n.kapali);
    if (t === 'daire') return Math.abs(dist(w, [n.x, n.y]) - n.r);
    if (t === 'yay') { var ang = mod360(Math.atan2(w[1] - n.y, w[0] - n.x) * 180 / PI); if (yayIcinde(n, ang)) return Math.abs(dist(w, [n.x, n.y]) - n.r); return Math.min(dist(w, yayNokta(n, n.a1)), dist(w, yayNokta(n, n.a2))); }
    if (t === 'yazi') { var r = n.rot * PI / 180, c = Math.cos(r), s = Math.sin(r), dx = w[0] - n.x, dy = w[1] - n.y, u = dx * c + dy * s, v = -dx * s + dy * c, W = yaziGen(n);
      var ex = Math.max(0, -u, u - W), ey = Math.max(0, -n.h * 0.2 - v, v - n.h * 1.0); return Math.hypot(ex, ey); }
    if (t === 'olcu') { var g = olcuGeo(n, 1); return Math.min(ptSeg(w, g.d1, g.d2), ptSeg(w, n.p1, g.d1), ptSeg(w, n.p2, g.d2)); }
    if (t === 'tarama') { var dd = polyD(w, n.p, true); return icinde(w, n.p) ? Math.min(dd, tol * 0.9) : dd; }
    if (t === 'ekle') { var b = blokSinir(pl, n.blok); if (!b) return Infinity; var P0 = blokNoktalari(n, b), k = polyD(w, P0, true); return icinde(w, P0) ? Math.min(k, tol * 0.9) : k; }
    return Infinity;
  }
  function enYakin(pl, w, tol) {   // { n, d } ya da null; kilitli / kapalı katmandaki nesneler seçilmez
    var N = (pl && pl.cad && pl.cad.serbest && pl.cad.serbest.n) || [], en = null;
    N.forEach(function (n) { if (katmanKilitli(pl, n.katman)) return; var d = mesafe(pl, n, w, tol); if (d <= tol && (!en || d < en.d)) en = { n: n, d: d }; });
    return en;
  }
  function pencereSec(pl, p1, p2, kes) {   // pencere (soldan sağa: tamamen içeride, sağdan sola: kesişen) — kes=true kesişen
    var x1 = Math.min(p1[0], p2[0]), y1 = Math.min(p1[1], p2[1]), x2 = Math.max(p1[0], p2[0]), y2 = Math.max(p1[1], p2[1]), o = [];
    ((pl && pl.cad && pl.cad.serbest && pl.cad.serbest.n) || []).forEach(function (n) { if (katmanKilitli(pl, n.katman)) return; var b = sinir(pl, n); if (!b) return;
      var ic = b[0] >= x1 && b[2] <= x2 && b[1] >= y1 && b[3] <= y2, kesisir = !(b[2] < x1 || b[0] > x2 || b[3] < y1 || b[1] > y2); if (kes ? kesisir : ic) o.push(n.id); });
    return o;
  }
  function sinir(pl, n) {
    var t = n.t;
    if (t === 'cizgi') return sinirNokta([n.p1, n.p2]); if (t === 'pl' || t === 'tarama') return sinirNokta(n.p);
    if (t === 'daire') return [n.x - n.r, n.y - n.r, n.x + n.r, n.y + n.r];
    if (t === 'yay') { var pts = [yayNokta(n, n.a1), yayNokta(n, n.a2)], top = yayAcisi(n); for (var a = 0; a < 360; a += 90) if (yayIcinde(n, a)) pts.push(yayNokta(n, a)); void top; return sinirNokta(pts); }
    if (t === 'yazi') { var r = n.rot * PI / 180, W = yaziGen(n), c = Math.cos(r), s = Math.sin(r); return sinirNokta([[n.x, n.y], [n.x + W * c, n.y + W * s], [n.x - n.h * s, n.y + n.h * c], [n.x + W * c - n.h * s, n.y + W * s + n.h * c]]); }
    if (t === 'olcu') { var g = olcuGeo(n, 1); return sinirNokta([n.p1, n.p2, g.d1, g.d2]); }
    if (t === 'ekle') { var b = blokSinir(pl, n.blok); return b ? sinirNokta(blokNoktalari(n, b)) : null; }
    return null;
  }
  function tumSinir(pl) { var b = null; ((pl && pl.cad && pl.cad.serbest && pl.cad.serbest.n) || []).forEach(function (n) { var s = sinir(pl, n); if (!s) return; b = b ? [Math.min(b[0], s[0]), Math.min(b[1], s[1]), Math.max(b[2], s[2]), Math.max(b[3], s[3])] : s; }); return b; }

  // ------------------------------------------------------------------ bloklar
  function blokVar(pl, ad) { var s = pl && pl.cad && pl.cad.serbest; return !!(s && s.bloklar && s.bloklar[ad]); }
  function blokSinir(pl, ad) { var B = pl && pl.cad && pl.cad.serbest && pl.cad.serbest.bloklar && pl.cad.serbest.bloklar[ad]; if (!B) return null; var b = null; B.n.forEach(function (n) { var s = n.t === 'ekle' ? null : sinir(pl, n); if (!s) return; b = b ? [Math.min(b[0], s[0]), Math.min(b[1], s[1]), Math.max(b[2], s[2]), Math.max(b[3], s[3])] : s; }); return b || [0, 0, 0, 0]; }
  function ekleDon(n, p) {   // blok yerel noktasını yerleşim noktasına taşır: ayna (x ters) → ölçek → döndür → taşı
    var q = [p[0] * (n.ayna ? -1 : 1) * n.olcek, p[1] * n.olcek], r = n.rot * PI / 180, c = Math.cos(r), s = Math.sin(r); return [n.x + q[0] * c - q[1] * s, n.y + q[0] * s + q[1] * c];
  }
  function blokNoktalari(n, b) { return [ekleDon(n, [b[0], b[1]]), ekleDon(n, [b[2], b[1]]), ekleDon(n, [b[2], b[3]]), ekleDon(n, [b[0], b[3]])]; }
  function blokTanimla(pl, ad, ids, taban, yerineEkle) {
    ad = String(ad == null ? '' : ad).trim().toUpperCase().replace(/[^A-Z0-9_\-ÇĞİÖŞÜ]/g, '_').slice(0, 30); if (!ad) return { ok: false, msg: 'Blok adı boş olamaz' };
    var s = sv(pl); if (s.bloklar[ad]) return { ok: false, msg: 'Bu adla bir blok zaten var: ' + ad };
    var sec = ids.map(function (i) { return bul(pl, i); }).filter(Boolean); if (!sec.length) return { ok: false, msg: 'Blok için nesne seçilmedi' };
    var M = { tip: 'tasi', dx: -taban[0], dy: -taban[1] };
    s.bloklar[ad] = { n: sec.map(function (n) { var o = don(n, M); delete o.id; return o; }) };
    if (yerineEkle) { sil(pl, ids); var r = ekle(pl, { t: 'ekle', blok: ad, x: taban[0], y: taban[1], rot: 0, olcek: 1, katman: sec[0].katman, ci: sec[0].ci }); return { ok: true, ad: ad, n: r.n }; }
    return { ok: true, ad: ad };
  }
  function blokPatlat(pl, id) {   // yerleşimi içindeki nesnelere ayırır
    var n = bul(pl, id); if (!n || n.t !== 'ekle') return { ok: false, msg: 'Bir blok seçin' };
    var ic = blokNesneleri(pl, n, 0), s = sv(pl), yeni = []; sil(pl, [id]);
    ic.forEach(function (o) { if (dogrula(o)) return; o.id = kimlik(s); s.n.push(o); yeni.push(o.id); }); return { ok: true, idler: yeni, say: yeni.length };
  }
  function blokNesneleri(pl, n, derinlik) {   // bir yerleşimin dünya koordinatındaki nesneleri (iç içe bloklar açılır; en çok 4 seviye)
    var B = pl.cad.serbest.bloklar[n.blok], out = []; if (!B || derinlik > 3) return out;
    B.n.forEach(function (o) {
      var k = kopya(o); k.katman = n.katman === KATMAN0 ? k.katman : n.katman;
      var t = don(k, { tip: 'olcek', c: [0, 0], k: Math.abs(n.olcek) });
      if (n.ayna) t = don(t, { tip: 'yansit', a: [0, 0], b: [0, 1] });
      t = don(t, { tip: 'dondur', c: [0, 0], a: n.rot }); t = don(t, { tip: 'tasi', dx: n.x, dy: n.y });
      if (n.olcek < 0) t = don(t, { tip: 'dondur', c: [n.x, n.y], a: 180 });
      if (t.t === 'ekle') blokNesneleri(pl, t, derinlik + 1).forEach(function (q) { out.push(q); }); else out.push(t);
    });
    return out;
  }

  // ------------------------------------------------------------------ çıktı elemanları (ekran, PDF, DXF)
  function renkHex(ci) { return ACI[ci] || ACI[7]; }
  function olcuGeo(n, sz) {
    var dx = n.p2[0] - n.p1[0], dy = n.p2[1] - n.p1[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux, f = n.ofs < 0 ? -1 : 1, tas = Math.abs(n.ofs);
    var bo = Math.min(0.05, tas * 0.3) * 1;   // kaynak noktadan uzantı çizgisi başlangıç boşluğu
    return { L: L, ux: ux, uy: uy, nx: nx, ny: ny, f: f, d1: [n.p1[0] + nx * n.ofs, n.p1[1] + ny * n.ofs], d2: [n.p2[0] + nx * n.ofs, n.p2[1] + ny * n.ofs], bo: bo, ac: Math.atan2(dy, dx) * 180 / PI, sz: sz };
  }
  function metinOlcu(L) { return (Math.round(L * 100) / 100).toFixed(2).replace('.', ','); }
  function taramaCizgileri(poly, aciDeg, aralik) {
    var a = -aciDeg * PI / 180, ca = Math.cos(a), sa = Math.sin(a), q = poly.map(function (p) { return [p[0] * ca - p[1] * sa, p[0] * sa + p[1] * ca]; }), b = sinirNokta(q), out = [], gb = aciDeg * PI / 180, cg = Math.cos(gb), sg = Math.sin(gb), say = 0;
    for (var y = b[1] + aralik / 2; y < b[3] && say < 3000; y += aralik, say++) {
      var xs = []; for (var i = 0; i < q.length; i++) { var p1 = q[i], p2 = q[(i + 1) % q.length]; if ((p1[1] <= y && p2[1] > y) || (p2[1] <= y && p1[1] > y)) xs.push(p1[0] + (y - p1[1]) / (p2[1] - p1[1]) * (p2[0] - p1[0])); }
      xs.sort(function (u, v) { return u - v; });
      for (var k = 0; k + 1 < xs.length; k += 2) if (xs[k + 1] - xs[k] > 1e-6) out.push([xs[k] * cg - y * sg, xs[k] * sg + y * cg, xs[k + 1] * cg - y * sg, xs[k + 1] * sg + y * cg]);
    }
    return out;
  }
  function elemanlar(pl, n, sz, E0) {
    var E = E0 || [], c = renkHex(n.ci), dk = n.katman, t = n.t;
    var L = function (a, b, d) { if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 1e-9) return; var e = { t: 'L', k: 'TP_LINYE', dk: dk, x1: a[0], y1: a[1], x2: b[0], y2: b[1], c: c, ci: n.ci, sv: n.id }; if (d || n.d) e.d = true; E.push(e); };
    if (t === 'cizgi') L(n.p1, n.p2);
    else if (t === 'pl') { for (var i = 1; i < n.p.length; i++) L(n.p[i - 1], n.p[i]); if (n.kapali && n.p.length > 2) L(n.p[n.p.length - 1], n.p[0]); }
    else if (t === 'daire') E.push({ t: 'C', k: 'TP_LINYE', dk: dk, x: n.x, y: n.y, r: n.r, c: c, ci: n.ci, sv: n.id, d: n.d ? true : undefined });
    else if (t === 'yay') {   // ekranda / PDF'te kısa parçalar; ilk parça yayın açılarını taşır (DXF'te tek ARC kurulur — kat.js yay ile aynı yöntem)
      var top = yayAcisi(n), np = Math.max(6, Math.ceil(top / 5)), pr = null;
      for (var k = 0; k <= np; k++) { var pt = yayNokta(n, n.a1 + top * k / np); if (pr) { var e = { t: 'L', k: 'TP_LINYE', dk: dk, x1: pr[0], y1: pr[1], x2: pt[0], y2: pt[1], c: c, ci: n.ci, sv: n.id, arkParca: true }; if (n.d) e.d = true; if (k === 1) e.ark = { a1: mod360(n.a1), a2: mod360(n.a1 + top), n: np }; E.push(e); } pr = pt; }
    }
    else if (t === 'yazi') E.push({ t: 'T', k: 'TP_YAZI', dk: dk, x: n.x, y: n.y, h: n.h, s: n.s, rot: n.rot || 0, c: c, ci: n.ci, sv: n.id });
    else if (t === 'olcu') {
      var g = olcuGeo(n, sz), tik = Math.max(0.04, (n.h || sz * 0.45) * 0.5), f = g.f, ek = tik * 0.6;
      L([n.p1[0] + g.nx * g.bo * f, n.p1[1] + g.ny * g.bo * f], [g.d1[0] + g.nx * ek * f, g.d1[1] + g.ny * ek * f]);
      L([n.p2[0] + g.nx * g.bo * f, n.p2[1] + g.ny * g.bo * f], [g.d2[0] + g.nx * ek * f, g.d2[1] + g.ny * ek * f]);
      L(g.d1, g.d2);
      [g.d1, g.d2].forEach(function (q) { var dx = (g.ux + g.nx) * tik * 0.7071, dy = (g.uy + g.ny) * tik * 0.7071; L([q[0] - dx, q[1] - dy], [q[0] + dx, q[1] + dy]); });
      var h = n.h || sz * 0.45, s = n.metin != null ? n.metin : metinOlcu(g.L), ac = g.ac; if (ac > 90 || ac <= -90) ac = ac > 90 ? ac - 180 : ac + 180;
      var ar = ac * PI / 180, gen = String(s).length * h * 0.6, mid = [(g.d1[0] + g.d2[0]) / 2, (g.d1[1] + g.d2[1]) / 2], ust = h * 0.35, dn = [-Math.sin(ar) * ust, Math.cos(ar) * ust];
      E.push({ t: 'T', k: 'TP_YAZI', dk: dk, x: mid[0] - Math.cos(ar) * gen / 2 + dn[0], y: mid[1] - Math.sin(ar) * gen / 2 + dn[1], h: h, s: String(s), rot: Math.abs(ac) < 1e-9 ? 0 : mod360(ac), c: c, ci: n.ci, sv: n.id });
    }
    else if (t === 'tarama') {
      taramaCizgileri(n.p, n.aci, n.aralik).forEach(function (q) { L([q[0], q[1]], [q[2], q[3]]); });
      if (n.capraz) taramaCizgileri(n.p, n.aci + 90, n.aralik).forEach(function (q) { L([q[0], q[1]], [q[2], q[3]]); });
      if (n.sinir !== false) for (var j = 0; j < n.p.length; j++) L(n.p[j], n.p[(j + 1) % n.p.length]);
    }
    else if (t === 'ekle') blokNesneleri(pl, n, 0).forEach(function (o) { elemanlar(pl, o, sz, E); });
    return E;
  }
  function planE(E, pl, sz, opt) {   // pl.cad.serbest nesnelerini E'ye ekler (kapalı katmanlar girmez)
    var s = pl && pl.cad && pl.cad.serbest; if (!s || !s.n || !s.n.length) return;
    s.n.forEach(function (n) { if (katmanKapali(pl, n.katman)) return; elemanlar(pl, n, sz || 0.35, E); });
  }
  function katmanlar(pl) { var o = {}; ((pl && pl.cad && pl.cad.serbest && pl.cad.serbest.n) || []).forEach(function (n) { o[n.katman] = (o[n.katman] || 0) + 1; }); return o; }
  function ozet(pl) { var o = {}; ((pl && pl.cad && pl.cad.serbest && pl.cad.serbest.n) || []).forEach(function (n) { o[n.t] = (o[n.t] || 0) + 1; }); return o; }

  // ------------------------------------------------------------------ DXF ankrajı (AutoCAD gidiş-dönüş)
  // Dışa aktarılan DXF'e iki görünmez (0,2 mm) yazı konur: "BEY|plan|px|py" — kâğıttaki konumları ve plan koordinatları dönüşte
  // ölçek ve başlangıcı geri verir (paftaya yerleşim ve küçültme ne olursa olsun).
  var ANKRAJ_KATMAN = 'BEY_ANKRAJ';
  function ankrajMetni(planId, px, py) { return 'BEY|' + String(planId || '') + '|' + yv(px) + '|' + yv(py); }
  function ankrajBul(ents) {
    var o = []; (ents || []).forEach(function (e) {
      if (e.tip !== 'YAZI' || String(e.katman).toUpperCase() !== ANKRAJ_KATMAN) return;
      var m = /^BEY\|([^|]*)\|(-?[0-9.]+)\|(-?[0-9.]+)$/.exec(String(e.s).replace(/\s+/g, '')); if (m) o.push({ plan: m[1], dxf: [e.x, e.y], pl: [parseFloat(m[2]), parseFloat(m[3])] });
    });
    return o;
  }
  function ankrajDonusum(liste, planId) {   // iki ankrajdan { f(p): DXF → plan metresi, olcek: DXF birimi / metre }
    var a = liste.filter(function (x) { return !planId || x.plan === planId; }); if (a.length < 2) a = liste; if (a.length < 2) return null;
    var p = a[0], q = a[1], d1 = dist(p.dxf, q.dxf), d2 = dist(p.pl, q.pl); if (d1 < 1e-9 || d2 < 1e-9) return null;
    var k = d1 / d2; return { olcek: k, f: function (r) { return [p.pl[0] + (r[0] - p.dxf[0]) / k, p.pl[1] + (r[1] - p.dxf[1]) / k]; } };
  }

  // ------------------------------------------------------------------ DXF geri okuma
  // girdi: plan.js oku(buf, {ham:true}) sonucu { ents, bloklar, atlanan, insunits }. Hiçbir şey kendiliğinden elektriksel bağlantıya dönüşmez:
  // 'hat' seçilen katmanlar yalnız yeni (bağlantısız, linyesiz) hat olur; 'serbest' katmanlar bu modülün nesneleri olur.
  function sistemKatman(ad) { return /^(TP_|SEMA_|AG_|ELEKTRIK_|ZAYIF_|MIMARI|BEY_|DEFPOINTS)/i.test(String(ad)); }
  function katmanTaslak(ham, pl, ankrajli) {   // katman → { say, oneri: 'serbest' | 'hat' | 'atla' }
    var L = {}; var say = function (e) { var k = String(e.katman || '0'); L[k] = L[k] || { ad: k, say: 0 }; L[k].say++; };
    var gez = function (liste, d) { liste.forEach(function (e) { say(e); }); };
    gez(ham.ents || []);
    var sk = katmanlar(pl);
    Object.keys(L).forEach(function (k) {
      var K = L[k]; K.oneri = 'serbest';
      if (/^BEY_ANKRAJ$/i.test(k)) K.oneri = 'atla'; else if (sistemKatman(k)) K.oneri = 'atla';
      else if (ankrajli && !(k in sk) && k.toUpperCase() !== KATMAN0) K.oneri = 'atla';   // bizim dışa aktardığımız pafta: yalnız serbest katmanlar önerilir
    });
    return Object.keys(L).map(function (k) { return L[k]; }).sort(function (a, b) { return a.ad < b.ad ? -1 : 1; });
  }
  function bulgeNoktalari(p, kapali) {
    var out = [], n = p.length;
    for (var i = 0; i < n; i++) {
      var P = p[i], Q = p[(i + 1) % n], b = P[2] || 0; out.push([P[0], P[1]]);
      if (!b || (i === n - 1 && !kapali)) continue;
      var th = 4 * Math.atan(b), dx = Q[0] - P[0], dy = Q[1] - P[1], c = Math.hypot(dx, dy); if (c < 1e-9) continue;
      var sh = c / 2 / Math.tan(th / 2), cx = (P[0] + Q[0]) / 2 - dy / c * sh, cy = (P[1] + Q[1]) / 2 + dx / c * sh, r = Math.hypot(P[0] - cx, P[1] - cy), a0 = Math.atan2(P[1] - cy, P[0] - cx), m = Math.max(2, Math.ceil(Math.abs(th) / (7.5 * PI / 180)));
      for (var j = 1; j < m; j++) { var a = a0 + th * j / m; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    }
    return out;
  }
  function esit(a, b, tol) { return a.length === b.length && a.every(function (p, i) { return dist(p, b[i]) <= tol; }); }
  function zincirle(parcalar, tol) {   // bitişik doğru parçalarını çoklu çizgilere birleştirir
    var kal = parcalar.slice(), out = [];
    while (kal.length) {
      var z = kal.shift().slice(), uzadi = true;
      while (uzadi) { uzadi = false;
        for (var i = 0; i < kal.length; i++) { var s = kal[i], a = z[0], b = z[z.length - 1];
          if (dist(b, s[0]) <= tol) { z = z.concat(s.slice(1)); } else if (dist(b, s[s.length - 1]) <= tol) { z = z.concat(s.slice(0, -1).reverse()); } else if (dist(a, s[s.length - 1]) <= tol) { z = s.slice(0, -1).concat(z); } else if (dist(a, s[0]) <= tol) { z = s.slice(1).reverse().concat(z); } else continue;
          kal.splice(i, 1); uzadi = true; break; }
      }
      out.push(z);
    }
    return out;
  }
  function dxfAl(pl, ham, o) {
    o = o || {}; var C = cad(), rapor = { serbest: {}, hat: 0, hatAtlanan: 0, silinen: 0, atlanan: {}, bloklar: 0, uyari: [] }, s = sv(pl), secim = o.katmanlar || {}, don0 = o.donusum || null, carp = o.carp > 0 ? o.carp : 1;
    var F = function (p) { var q = don0 ? don0(p) : [p[0] * carp, p[1] * carp]; return [yv(q[0]), yv(q[1])]; }, bos = Math.max(0.0001, o.tol || 0.001);
    var uzF = function (v) { return don0 ? dist(don0([0, 0]), don0([v, 0])) : v * carp; };
    var mod = function (e) { return secim[String(e.katman || '0')] || 'atla'; };
    var yeni = [], hatParca = {}, say = function (t) { rapor.serbest[t] = (rapor.serbest[t] || 0) + 1; };
    var ciKodu = function (e) { var c = e.renk | 0; return c >= 1 && c <= 9 ? c : 7; };
    var mimar = function (e) { return e.ez < 0 ? -1 : 1; };
    function katmanSerbest(e) { var k = String(e.katman || '0'); return k === '0' ? KATMAN0 : katmanAdi(k); }
    function donustur(e, katman, kayit, ofs, bd, derinlik) {   // bir DXF nesnesini serbest nesne (ya da hat parçası) olarak üretir; ofs: blokta yerel koordinat dönüşümü
      var T = ofs || F, ci = ciKodu(e), kt = katman;
      if (e.tip === 'LINE') kayit.push({ t: 'cizgi', p1: T([e.x, e.y]), p2: T([e.x2 || 0, e.y2 || 0]), katman: kt, ci: ci });
      else if (e.tip === 'POLY') { var pts = bulgeNoktalari(e.p, e.kapali).map(function (q) { return T([q[0] * mimar(e), q[1]]); }); if (pts.length >= 2) kayit.push({ t: 'pl', p: pts, kapali: !!e.kapali, katman: kt, ci: ci }); }
      else if (e.tip === 'ARC') {
        var cx = T([e.x * mimar(e), e.y]), r = bd ? e.r * bd : uzF(e.r); if (!(r > 1e-4)) return;
        var a1 = e.a1 || 0, a2 = e.a2 == null ? 360 : e.a2; if (e.ez < 0) { var t1 = 180 - a2, t2 = 180 - a1; a1 = t1; a2 = t2; }
        if (Math.abs(a2 - a1) >= 359.999 || (a1 === 0 && a2 === 360)) kayit.push({ t: 'daire', x: cx[0], y: cx[1], r: r, katman: kt, ci: ci }); else kayit.push({ t: 'yay', x: cx[0], y: cx[1], r: r, a1: mod360(a1), a2: mod360(a2), katman: kt, ci: ci });
      }
      else if (e.tip === 'YAZI') { var p0 = T([e.x * mimar(e), e.y]), h = bd ? (e.h || 0.2) * bd : uzF(e.h || 0.25); kayit.push({ t: 'yazi', x: p0[0], y: p0[1], h: h > 0 ? h : 0.2, s: String(e.s || ''), rot: sayi(e.rot) ? e.rot : 0, katman: kt, ci: ci }); }
    }
    function blokTani(ad, derinlik) {   // DXF bloğunu serbest blok tanımına çevirir; kullanılacak ad döner
      var B = ham.bloklar && ham.bloklar[ad]; if (!B || derinlik > 3) return null; var yd = ad.replace(/^[*$]/, 'B').toUpperCase().replace(/[^A-Z0-9_\-ÇĞİÖŞÜ]/g, '_').slice(0, 26) || 'BLOK';
      if (o._blokEs && o._blokEs[ad]) return o._blokEs[ad]; o._blokEs = o._blokEs || {};
      var ad2 = yd, k = 1; while (s.bloklar[ad2]) ad2 = yd + '_' + (++k);
      o._blokEs[ad] = ad2; var kayit = [], T = function (p) { return [yv((p[0] - B.x) * uzF(1)), yv((p[1] - B.y) * uzF(1))]; };
      B.ents.forEach(function (e) {
        if (e.tip === 'INSERT') { var ic = blokTani(e.ad, derinlik + 1); if (ic) { var q = T([e.x, e.y]); kayit.push({ t: 'ekle', blok: ic, x: q[0], y: q[1], rot: e.rot || 0, olcek: Math.abs(e.sx || 1), ayna: (e.sx || 1) < 0, katman: KATMAN0, ci: 7 }); } }
        else donustur(e, KATMAN0, kayit, T, uzF(1), derinlik);
      });
      s.bloklar[ad2] = { n: kayit.filter(function (q) { return !dogrula(varsayilan(q)); }).map(function (q) { return varsayilan(q); }) }; rapor.bloklar++; return ad2;
    }
    if (o.yerineKoy !== false) {   // seçilen serbest katmanlardaki mevcut nesneler silinir (AutoCAD'de düzenlenip geri alınan katman yerine geçer)
      var sK = {}; Object.keys(secim).forEach(function (k) { if (secim[k] === 'serbest') sK[katmanAdi(k === '0' ? KATMAN0 : k)] = 1; });
      var n0 = s.n.length; s.n = s.n.filter(function (n) { return !sK[n.katman]; }); rapor.silinen = n0 - s.n.length;
    }
    (ham.ents || []).forEach(function (e) {
      var m = mod(e); if (m === 'atla') { rapor.atlanan[e.tip] = (rapor.atlanan[e.tip] || 0) + 1; return; }
      if (m === 'hat') {
        if (e.tip === 'LINE') { (hatParca[e.katman] = hatParca[e.katman] || []).push([F([e.x, e.y]), F([e.x2 || 0, e.y2 || 0])]); return; }
        if (e.tip === 'POLY') { var pp = bulgeNoktalari(e.p, e.kapali).map(function (q) { return F(q); }); if (e.kapali && pp.length > 2) pp.push(pp[0]); (hatParca[e.katman] = hatParca[e.katman] || []).push(pp); return; }
      }
      var kt = katmanSerbest(e);
      if (e.tip === 'INSERT') { var ad = blokTani(e.ad, 0); if (!ad) { rapor.atlanan.INSERT = (rapor.atlanan.INSERT || 0) + 1; return; }
        if (Math.abs(Math.abs(e.sx || 1) - Math.abs(e.sy || 1)) > 1e-6) rapor.uyari.push('Eş olmayan ölçekli blok (' + e.ad + '): X ölçeği uygulandı');
        var q = F([e.x * mimar(e), e.y]); yeni.push({ t: 'ekle', blok: ad, x: q[0], y: q[1], rot: e.rot || 0, olcek: Math.abs(e.sx || 1), ayna: (e.sx || 1) < 0 !== (e.ez < 0), katman: kt, ci: ciKodu(e) }); return; }
      var once = yeni.length; donustur(e, kt, yeni); if (yeni.length === once) rapor.atlanan[e.tip] = (rapor.atlanan[e.tip] || 0) + 1;
    });
    // hat olarak alınacak katmanlar: bitişik parçalar çoklu çizgiye birleştirilir; mevcut bir hatla aynı olan atlanır
    var mevcut = (pl.cad && pl.cad.hatlar) || [], yeniHat = [];
    Object.keys(hatParca).forEach(function (k) {
      zincirle(hatParca[k], bos).forEach(function (z) {
        var yok = mevcut.some(function (h) { return esit(h.pts, z, 0.01) || esit(h.pts, z.slice().reverse(), 0.01); }) || yeniHat.some(function (q) { return esit(q, z, 0.01); });
        if (yok) { rapor.hatAtlanan++; return; } yeniHat.push(z);
      });
    });
    yeni.forEach(function (n0) { var n = varsayilan(kopya(n0)); var h = dogrula(n); if (h) { rapor.atlanan[n.t] = (rapor.atlanan[n.t] || 0) + 1; return; } n.id = kimlik(s); noktaYuvarla(n); s.n.push(n); say(n.t); });
    if (yeniHat.length && C) yeniHat.forEach(function (z) { var r = C.hatEkle(pl, z); if (r.ok) rapor.hat++; else rapor.uyari.push('Hat eklenemedi: ' + (r.msg || '')); });
    Object.keys(ham.atlanan || {}).forEach(function (k) { rapor.atlanan[k] = (rapor.atlanan[k] || 0) + ham.atlanan[k]; });
    return rapor;
  }
  function raporMetni(r) {
    var p = [], ad = function (k) { return TUR_AD[k] || k; }, ks = Object.keys(r.serbest).map(function (k) { return r.serbest[k] + ' ' + ad(k).toLowerCase(); });
    if (ks.length) p.push('Serbest çizim: ' + ks.join(', ')); if (r.hat) p.push(r.hat + ' hat (linyesiz)'); if (r.hatAtlanan) p.push(r.hatAtlanan + ' hat zaten vardı, atlandı');
    if (r.silinen) p.push(r.silinen + ' eski serbest nesne yerine kondu'); if (r.bloklar) p.push(r.bloklar + ' blok tanımı');
    var at = Object.keys(r.atlanan).map(function (k) { return r.atlanan[k] + ' ' + k; }); if (at.length) p.push('Alınmayan: ' + at.join(', '));
    return p.join(' · ') || 'Aktarılacak nesne bulunamadı';
  }

  var api = {
    KATMAN0: KATMAN0, ACI: ACI, TURLER: TURLER, TUR_AD: TUR_AD, ANKRAJ_KATMAN: ANKRAJ_KATMAN,
    yay3: yay3, sv: sv, varMi: varMi, bul: bul, dogrula: dogrula, ekle: ekle, sil: sil, ozellik: ozellik, katmanAdi: katmanAdi,
    don: don, tasi: tasi, dondur: dondur, yansit: yansit, olcekle: olcekle, dizi: dizi,
    mesafe: mesafe, enYakin: enYakin, pencereSec: pencereSec, sinir: sinir, tumSinir: tumSinir, icinde: icinde,
    blokTanimla: blokTanimla, blokPatlat: blokPatlat, blokVar: blokVar, blokNesneleri: blokNesneleri, blokSinir: blokSinir,
    elemanlar: elemanlar, planE: planE, katmanlar: katmanlar, ozet: ozet, taramaCizgileri: taramaCizgileri, olcuGeo: olcuGeo, metinOlcu: metinOlcu, yayNokta: yayNokta, yayAcisi: yayAcisi, renkHex: renkHex,
    ankrajMetni: ankrajMetni, ankrajBul: ankrajBul, ankrajDonusum: ankrajDonusum, katmanTaslak: katmanTaslak, dxfAl: dxfAl, raporMetni: raporMetni, bulgeNoktalari: bulgeNoktalari, zincirle: zincirle
  };
  if (typeof module !== 'undefined') module.exports = api; else root.TuelsanSerbest = api;
})(typeof window !== 'undefined' ? window : this);
