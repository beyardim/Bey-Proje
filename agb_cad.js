/* AG bağlantı hattı vaziyet planı için AutoCAD benzeri düzenleme geometrisi (v183). Saf modül: DOM yok, Node'da da çalışır.
   Koordinatlar görsel pikselidir (ölçek: Z.olcek m / px); metre ↔ piksel çevirisi arayüzde yapılır.
   Bu modül yalnız nokta dizileri üzerinde çalışır; AG verisinin (parsel, bina, yol, açık çizgi) yapısını bilmez ve hesaba dokunmaz.
   Şekil = { pts: [[x,y]..], kapali: bool }. Her işlev girdiyi DEĞİŞTİRMEZ, yeni dizi döndürür. */
(function (root) {
  'use strict';
  var EPS = 1e-9;
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function kop(pts) { return pts.map(function (q) { return [q[0], q[1]]; }); }
  function yuv(v) { return Math.round(v * 1000) / 1000; }
  function yq(q) { return [yuv(q[0]), yuv(q[1])]; }
  function aciDeg(a, b) { var d = Math.atan2(a[1] - b[1], b[0] - a[0]) * 180 / Math.PI; return d < 0 ? d + 360 : d; }   // ekran y aşağı: ekranda saat yönünün tersi pozitif
  // ---- dönüşümler
  function tasi(pts, dx, dy) { return pts.map(function (q) { return yq([q[0] + dx, q[1] + dy]); }); }
  function dondur(pts, c, deg) {   // c çevresinde, ekranda saat yönünün tersi pozitif (AutoCAD gibi)
    var r = -deg * Math.PI / 180, co = Math.cos(r), si = Math.sin(r);
    return pts.map(function (q) { var x = q[0] - c[0], y = q[1] - c[1]; return yq([c[0] + x * co - y * si, c[1] + x * si + y * co]); });
  }
  function olcekle(pts, c, k) { return pts.map(function (q) { return yq([c[0] + (q[0] - c[0]) * k, c[1] + (q[1] - c[1]) * k]); }); }
  function yansit(pts, a, b) {   // a-b eksenine göre ayna
    var dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy; if (L2 < EPS) return kop(pts);
    return pts.map(function (q) { var t = ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / L2, fx = a[0] + t * dx, fy = a[1] + t * dy; return yq([2 * fx - q[0], 2 * fy - q[1]]); });
  }
  function dizi(pts, dx, dy, n) { var o = []; for (var i = 1; i <= n; i++) o.push(tasi(pts, dx * i, dy * i)); return o; }
  // ---- kesişim, dik ayak, yakın nokta
  function segKesis(a, b, c, d, dogruUzat) {   // [a,b] ile [c,d]; dogruUzat: ilk doğrunun ucunu sonsuza uzat (ışın b yönünde). { p, t, u } ya da null
    var rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], den = rx * sy - ry * sx; if (Math.abs(den) < EPS) return null;
    var t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / den, u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / den;
    if (u < -1e-9 || u > 1 + 1e-9) return null; if (dogruUzat ? t < 1e-9 : (t < -1e-9 || t > 1 + 1e-9)) return null;
    return { p: [a[0] + t * rx, a[1] + t * ry], t: t, u: u };
  }
  function dikAyak(p, a, b) {   // p'nin a-b doğrusu (parçası) üzerindeki dik ayağı; parça dışındaysa null
    var dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy; if (L2 < EPS) return null;
    var t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2; if (t < 0 || t > 1) return null; return [a[0] + t * dx, a[1] + t * dy];
  }
  function segYakin(a, b, p) {
    var dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, t = L2 < EPS ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)), q = [a[0] + t * dx, a[1] + t * dy];
    return { p: q, d: dist(p, q), t: t };
  }
  function polyYakin(pts, p, kapali) {   // { p, d, seg, s (başlangıçtan yay boyu) }
    var en = null, s = 0, n = kapali ? pts.length : pts.length - 1;
    for (var i = 0; i < n; i++) { var a = pts[i], b = pts[(i + 1) % pts.length], r = segYakin(a, b, p), L = dist(a, b); if (!en || r.d < en.d) en = { p: r.p, d: r.d, seg: i, s: s + r.t * L }; s += L; }
    return en;
  }
  function uzunluk(pts, kapali) { var s = 0, n = kapali ? pts.length : pts.length - 1; for (var i = 0; i < n; i++) s += dist(pts[i], pts[(i + 1) % pts.length]); return s; }
  function alan(pts) { var s = 0; for (var i = 0; i < pts.length; i++) { var a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
  // ---- OFFSET (köşelerde miter; kapalı şekil için iç / dış)
  function dogruKes(p1, d1, p2, d2) { var den = d1[0] * d2[1] - d1[1] * d2[0]; if (Math.abs(den) < 1e-9) return null; var t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / den; return [p1[0] + t * d1[0], p1[1] + t * d1[1]]; }
  function kendiniKesiyor(pts, kapali) {
    var n = pts.length, m = kapali ? n : n - 1;
    for (var i = 0; i < m; i++) for (var j = i + 1; j < m; j++) {
      if (j === i + 1 || (kapali && i === 0 && j === m - 1)) continue;
      if (segKesis(pts[i], pts[(i + 1) % n], pts[j], pts[(j + 1) % n])) return true;
    }
    return false;
  }
  // taraf: açık şekilde 'sol' | 'sag' (gidiş yönüne göre, ekranda), kapalı şekilde 'ic' | 'dis'. d > 0. Sonuç kendini kesiyorsa / çökerse ok:false
  function ofset(pts, d, taraf, kapali) {
    var n = pts.length; if (n < 2 || !(d > 0)) return { ok: false, msg: 'Mesafe sıfırdan büyük olmalı' };
    var yon;   // +1: yön vektörünün (dx,dy) ekran solu = (dy,-dx) ... aşağıda tutarlı tanım
    if (kapali) { var A = alan(pts); yon = (taraf === 'ic') === (A > 0) ? -1 : 1; } else yon = taraf === 'sol' ? 1 : -1;   // ekranda (y aşağı) gidiş yönünün SOLU = (dy, -dx)
    var seg = [], i, m = kapali ? n : n - 1;
    for (i = 0; i < m; i++) { var a = pts[i], b = pts[(i + 1) % n], L = dist(a, b); if (L < EPS) continue; var ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, nx = uy * yon, ny = -ux * yon; seg.push({ a: [a[0] + nx * d, a[1] + ny * d], u: [ux, uy] }); }
    if (!seg.length) return { ok: false, msg: 'Şekil çok kısa' };
    var o = [], k = seg.length;
    if (!kapali) { o.push([seg[0].a[0], seg[0].a[1]]); for (i = 1; i < k; i++) { var c = dogruKes(seg[i - 1].a, seg[i - 1].u, seg[i].a, seg[i].u); o.push(c || seg[i].a.slice()); } var son = seg[k - 1], b2 = pts[n - 1], Ls = dist(pts[n - 2], b2); var sx = son.u[0], sy = son.u[1], nx2 = sy * yon, ny2 = -sx * yon; o.push([b2[0] + nx2 * d, b2[1] + ny2 * d]); }
    else for (i = 0; i < k; i++) { var c2 = dogruKes(seg[(i + k - 1) % k].a, seg[(i + k - 1) % k].u, seg[i].a, seg[i].u); o.push(c2 || seg[i].a.slice()); }
    o = o.map(yq);
    if (kendiniKesiyor(o, kapali)) return { ok: false, msg: 'Sonuç kendini kesiyor (mesafe çok büyük ya da köşe çok dar)' };
    for (i = 0; i < k; i++) { var sg0 = seg[i], e0 = o[i], e1 = o[(i + 1) % o.length]; if (i + 1 >= o.length && !kapali) break; if ((e1[0] - e0[0]) * sg0.u[0] + (e1[1] - e0[1]) * sg0.u[1] <= 1e-6) return { ok: false, msg: 'Mesafe çok büyük: parça tersine döndü' }; }
    if (kapali && alan(o) * alan(pts) <= 0) return { ok: false, msg: 'Mesafe şekli çökertti' };
    if (kapali && taraf === 'ic' && Math.abs(alan(o)) >= Math.abs(alan(pts))) return { ok: false, msg: 'İç ofset şekli çöktürdü' };
    if (kapali && taraf === 'dis' && Math.abs(alan(o)) <= Math.abs(alan(pts))) return { ok: false, msg: 'Dış ofset beklenmedik sonuç verdi' };
    return { ok: true, pts: o };
  }
  // ---- EXTEND: açık şeklin bir ucunu, kendi doğrultusunda ilk kesen kenara kadar uzatır. kenarlar: [[a,b],...]
  function uzat(pts, uc, kenarlar) {   // uc: 0 ya da pts.length - 1
    var n = pts.length; if (n < 2 || (uc !== 0 && uc !== n - 1)) return { ok: false, msg: 'Yalnız uç noktalar uzatılır' };
    var p = pts[uc], q = pts[uc === 0 ? 1 : n - 2], L = dist(p, q); if (L < EPS) return { ok: false, msg: 'Parça çok kısa' };
    var uzak = L * 1e4, e = [p[0] + (p[0] - q[0]) / L * uzak, p[1] + (p[1] - q[1]) / L * uzak], en = null;
    kenarlar.forEach(function (k) { var r = segKesis(p, e, k[0], k[1], true); if (r && r.t * uzak > 1e-6 && (!en || r.t < en.t)) en = r; });
    if (!en) return { ok: false, msg: 'Uzatma doğrultusunda kesen kenar yok' };
    var o = kop(pts); o[uc] = yq(en.p); return { ok: true, pts: o, uzunluk: dist(p, en.p) };
  }
  // ---- BREAK: şekli p noktasında ikiye böler (açık) ya da p noktasından açar (kapalı)
  function kir(pts, p, kapali) {
    var y = polyYakin(pts, p, kapali), n = pts.length; if (!y) return { ok: false, msg: 'Şekil bulunamadı' };
    var q = yq(y.p), a = pts[y.seg], b = pts[(y.seg + 1) % n];
    if (kapali) { var o = [q]; for (var m = 1; m <= n; m++) o.push([pts[(y.seg + m) % n][0], pts[(y.seg + m) % n][1]]); o.push(q); var t2 = [o[0]]; for (var z = 1; z < o.length; z++) if (dist(o[z], t2[t2.length - 1]) > 1e-3) t2.push(o[z]); return { ok: true, parcalar: [t2] }; }
    if (dist(q, pts[0]) < 1e-3 || dist(q, pts[n - 1]) < 1e-3) return { ok: false, msg: 'Uç noktada bölünmez' };
    var p1 = pts.slice(0, y.seg + 1), p2 = pts.slice(y.seg + 1);
    if (dist(q, a) > 1e-3) p1.push(q); else p2.unshift(q);
    if (dist(q, b) > 1e-3 && dist(q, a) > 1e-3) p2.unshift(q);
    return { ok: true, parcalar: [kop(p1), kop(p2)] };
  }
  // ---- JOIN: iki açık şekli, uçları tol içinde ise birleştirir
  function birlestir(a, b, tol) {
    tol = tol || 1; var A = kop(a), B = kop(b), na = A.length, nb = B.length, adayl = [[A[na - 1], B[0], 0], [A[na - 1], B[nb - 1], 1], [A[0], B[0], 2], [A[0], B[nb - 1], 3]], en = null;
    adayl.forEach(function (x) { var d = dist(x[0], x[1]); if (d <= tol && (!en || d < en.d)) en = { d: d, t: x[2] }; });
    if (!en) return { ok: false, msg: 'Uçlar birbirine yakın değil' };
    var o; if (en.t === 0) o = A.concat(B.slice(1)); else if (en.t === 1) o = A.concat(B.slice(0, -1).reverse()); else if (en.t === 2) o = A.slice().reverse().concat(B.slice(1)); else o = B.concat(A.slice(1));
    var kapali = dist(o[0], o[o.length - 1]) <= tol && o.length > 3; if (kapali) o.pop();
    return { ok: true, pts: o, kapali: kapali };
  }
  // ---- FILLET (yuvarlat, yarıçap r) ve CHAMFER (pah, mesafe r): k. köşede; kapali ise köşe sırası dönerek
  function koseIsle(pts, k, r, kapali, yay) {
    var n = pts.length, ip = kapali ? (k + n - 1) % n : k - 1, sn = kapali ? (k + 1) % n : k + 1;
    if (ip < 0 || sn >= n || k < 0 || k >= n) return { ok: false, msg: 'Köşe iç köşe olmalı' };
    if (!(r > 0)) return { ok: false, msg: 'Yarıçap / mesafe sıfırdan büyük olmalı' };
    var P = pts[k], A = pts[ip], B = pts[sn], l1 = dist(P, A), l2 = dist(P, B); if (l1 < EPS || l2 < EPS) return { ok: false, msg: 'Parça çok kısa' };
    var u1 = [(A[0] - P[0]) / l1, (A[1] - P[1]) / l1], u2 = [(B[0] - P[0]) / l2, (B[1] - P[1]) / l2], cos = Math.max(-1, Math.min(1, u1[0] * u2[0] + u1[1] * u2[1])), th = Math.acos(cos);
    if (th < 1e-3 || Math.abs(th - Math.PI) < 1e-3) return { ok: false, msg: 'Köşe doğrusal' };
    var t = yay ? r / Math.tan(th / 2) : r;   // köşeden teğet noktalarına uzaklık
    if (t > l1 - 1e-6 || t > l2 - 1e-6) return { ok: false, msg: 'Mesafe çok büyük: parçalardan uzun' };
    var T1 = [P[0] + u1[0] * t, P[1] + u1[1] * t], T2 = [P[0] + u2[0] * t, P[1] + u2[1] * t], ara = [];
    if (yay) {
      var bx = u1[0] + u2[0], by = u1[1] + u2[1], bl = Math.hypot(bx, by), h = r / Math.sin(th / 2), C = [P[0] + bx / bl * h, P[1] + by / bl * h];
      var a1 = Math.atan2(T1[1] - C[1], T1[0] - C[0]), a2 = Math.atan2(T2[1] - C[1], T2[0] - C[0]), da = a2 - a1; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      var adim = Math.max(2, Math.ceil(Math.abs(da) / (Math.PI / 12)));
      for (var i = 0; i <= adim; i++) { var an = a1 + da * i / adim; ara.push([C[0] + r * Math.cos(an), C[1] + r * Math.sin(an)]); }
      ara[0] = T1; ara[ara.length - 1] = T2;
    } else ara = [T1, T2];
    var o = []; for (var j = 0; j < n; j++) { if (j === k) ara.forEach(function (z) { o.push(yq(z)); }); else o.push([pts[j][0], pts[j][1]]); }
    return { ok: true, pts: o };
  }
  function koseYuvarla(pts, k, r, kapali) { return koseIsle(pts, k, r, kapali, true); }
  function koseKes(pts, k, r, kapali) { return koseIsle(pts, k, r, kapali, false); }
  // ---- yakalama yardımcıları
  function kesisimler(sekiller) {   // [{pts,kapali}] tüm kenar çiftlerinin kesişim noktaları
    var kenar = [], o = [];
    sekiller.forEach(function (s, si) { var n = s.pts.length, m = s.kapali ? n : n - 1; for (var i = 0; i < m; i++) kenar.push({ a: s.pts[i], b: s.pts[(i + 1) % n], si: si, i: i, n: m, kapali: !!s.kapali }); });
    for (var i = 0; i < kenar.length; i++) for (var j = i + 1; j < kenar.length; j++) {
      var x = kenar[i], y = kenar[j]; if (x.si === y.si && (Math.abs(x.i - y.i) <= 1 || (x.kapali && Math.abs(x.i - y.i) === x.n - 1))) continue;
      var r = segKesis(x.a, x.b, y.a, y.b); if (r) o.push(yq(r.p));
    }
    return o;
  }
  function polarKisitla(ref, q, acilar, tol) {   // ref'ten q'ya doğrultu, listedeki açıya tol° içindeyse o açıya oturtur (ekran açısı, saat yönünün tersi pozitif)
    var L = dist(ref, q); if (L < EPS) return { p: q.slice(), tip: null };
    var a = aciDeg(ref, q), en = null; (acilar || []).forEach(function (x) { var f = Math.abs(((a - x + 540) % 360) - 180); if (f <= (tol == null ? 4 : tol) && (!en || f < en.f)) en = { f: f, x: x }; });
    if (!en) return { p: q.slice(), tip: null };
    var r = en.x * Math.PI / 180; return { p: [ref[0] + Math.cos(r) * L, ref[1] - Math.sin(r) * L], tip: 'polar', aci: en.x };
  }
  var api = { dist: dist, aciDeg: aciDeg, tasi: tasi, dondur: dondur, olcekle: olcekle, yansit: yansit, dizi: dizi, segKesis: segKesis, dikAyak: dikAyak, segYakin: segYakin, polyYakin: polyYakin, uzunluk: uzunluk, alan: alan,
    ofset: ofset, uzat: uzat, kir: kir, birlestir: birlestir, koseYuvarla: koseYuvarla, koseKes: koseKes, kesisimler: kesisimler, polarKisitla: polarKisitla, kendiniKesiyor: kendiniKesiyor };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TuelsanAgbCad = api;
})(typeof window !== 'undefined' ? window : this);
