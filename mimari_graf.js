/* Duvar grafiği (v136): kat.js analiz() sonucundaki duvar parçalarından (çift çizgi eşleri ve tek çizgi duvarlar) duvar nesneleri,
   birleşimler (L, T, X), eğrisel duvarlar ve açıkta kalan duvar uçları. Saf fonksiyon, arayüzden bağımsız; kendi duvar tanıması yapmaz
   (duvar tanıma tek yerdedir: kat.js analiz), yalnız bulunmuş parçaların birbirine nasıl bağlandığını çıkarır.
   Koordinatlar metre. Parça: { a (doğrultu, 0..π), o (eksenin doğrultuya dik uzaklığı), t (kalınlık), s1, s2 (doğrultu boyunca uçlar), tek? }
   duvarGrafi(an, sec) → { duvarlar, birlesimler, acikUclar, ozet } */
(function (root) {
  'use strict';
  var DER = Math.PI / 180;
  function nokta(a, o, s) { var ux = Math.cos(a), uy = Math.sin(a); return [ux * s - uy * o, uy * s + ux * o]; }
  function aciFark(a, b) { var d = Math.abs(a - b) % Math.PI; return Math.min(d, Math.PI - d); }

  // 1) aynı şeritteki (doğrultu ±0,5°, eksen 4 cm içinde) parçaları birleştir: aralık birleşim boşluğu (≤ kalınlık + 2 cm) ya da
  //    o şeritteki bir açıklık (kapı / pencere) ise tek duvar sayılır; açıklıklar duvara bağlanır.
  function seritBirlestir(parca, bosluk) {
    var gr = {};
    parca.forEach(function (p, i) { var k = Math.round(p.a / DER * 2) % 360; (gr[k] = gr[k] || []).push(i); });
    var duv = [];
    Object.keys(gr).forEach(function (k) {
      var l = gr[k].map(function (i) { return parca[i]; }).sort(function (a, b) { return a.o - b.o; }), seritler = [];
      l.forEach(function (p) { var s = seritler[seritler.length - 1]; if (s && Math.abs(p.o - s.o) <= 0.04) s.p.push(p); else seritler.push({ o: p.o, p: [p] }); });
      seritler.forEach(function (s) {
        var ps = s.p.sort(function (a, b) { return a.s1 - b.s1; }), cur = null;
        var aB = bosluk.filter(function (b) { return aciFark(b.a, ps[0].a) < 0.02 && Math.abs(b.o - s.o) <= Math.max(0.06, (b.t || 0.2) / 2 + 0.02); });
        ps.forEach(function (p) {
          if (cur) {
            var bosl = p.s1 - cur.s2, tol = Math.max(cur.t, p.t) + 0.02;
            var ac = aB.filter(function (b) { return b.g1 >= cur.s2 - 0.05 && b.g2 <= p.s1 + 0.05; });
            if (bosl <= tol || ac.length) { cur.s2 = Math.max(cur.s2, p.s2); cur.t = Math.max(cur.t, p.t); cur.tek = cur.tek && p.tek; cur.n++; ac.forEach(function (b) { if (cur.ac.indexOf(b) < 0) cur.ac.push(b); }); return; }
            duv.push(cur);
          }
          cur = { a: p.a, o: s.o, t: p.t, s1: p.s1, s2: p.s2, tek: !!p.tek, n: 1, ac: [] };
        });
        if (cur) duv.push(cur);
      });
    });
    return duv;
  }

  // 2) eğrisel duvar: yay kirişlerinden oluşan duvar zinciri (uçları 2·kalınlık içinde değen, doğrultusu 4–30° dönen, kısa ≤ 1,5 m parçalar)
  function egriZincir(duv) {
    var kisa = duv.map(function (w, i) { return i; }).filter(function (i) { return duv[i].s2 - duv[i].s1 <= 1.5; });
    var uc = function (w, z) { return nokta(w.a, w.o, z ? w.s2 : w.s1); }, kom = {};
    kisa.forEach(function (i) { kom[i] = []; });
    for (var x = 0; x < kisa.length; x++) for (var y = x + 1; y < kisa.length; y++) {
      var A = duv[kisa[x]], B = duv[kisa[y]], df = aciFark(A.a, B.a); if (df < 4 * DER || df > 30 * DER || Math.abs(A.t - B.t) > 0.03) continue;
      var tol = 2 * Math.max(A.t, B.t) + 0.05, deg = false;
      [0, 1].forEach(function (za) { [0, 1].forEach(function (zb) { var p = uc(A, za), q = uc(B, zb); if (Math.hypot(p[0] - q[0], p[1] - q[1]) <= tol) deg = true; }); });
      if (deg) { kom[kisa[x]].push(kisa[y]); kom[kisa[y]].push(kisa[x]); }
    }
    var gor = {}, zincir = [];
    kisa.forEach(function (i) {
      if (gor[i] || !kom[i].length) return;
      var z = [], yig = [i]; gor[i] = 1;
      while (yig.length) { var c = yig.pop(); z.push(c); kom[c].forEach(function (d) { if (!gor[d]) { gor[d] = 1; yig.push(d); } }); }
      if (z.length >= 3) zincir.push(z);   // en az 3 kiriş: tek bir eğik köşe değil, eğri
    });
    return zincir;
  }

  function duvarGrafi(an, sec) {
    sec = sec || {};
    var parca = (an && an.parcalar) || [], bosluk = (an && an.bosluk) || [];
    var ham = seritBirlestir(parca, bosluk), zin = egriZincir(ham), egriMi = {};
    var duvarlar = [];
    zin.forEach(function (z) {
      // zincirin noktaları: kirişlerin eksen uçları, komşuluk sırasına göre (en uzak iki uçtan başlayarak açılı sıralama yerine yürüyüş)
      var nk = []; z.forEach(function (i) { egriMi[i] = 1; var w = ham[i]; nk.push(nokta(w.a, w.o, w.s1), nokta(w.a, w.o, w.s2)); });
      var cx = 0, cy = 0; nk.forEach(function (p) { cx += p[0]; cy += p[1]; }); cx /= nk.length; cy /= nk.length;
      var L = z.reduce(function (s, i) { return s + ham[i].s2 - ham[i].s1; }, 0), t = z.reduce(function (s, i) { return Math.max(s, ham[i].t); }, 0);
      // yay yarıçapı ve merkezi: üç noktadan (zincirin iki ucu ve ortası) çember
      var uz = nk.slice().sort(function (p, q) { return Math.hypot(q[0] - cx, q[1] - cy) - Math.hypot(p[0] - cx, p[1] - cy); });
      duvarlar.push({ egri: true, t: +t.toFixed(3), uzunluk: +L.toFixed(3), parca: z.length, noktalar: nk.map(function (p) { return [+p[0].toFixed(3), +p[1].toFixed(3)]; }), ac: [] });
    });
    ham.forEach(function (w, i) {
      if (egriMi[i]) return;
      var p1 = nokta(w.a, w.o, w.s1), p2 = nokta(w.a, w.o, w.s2);
      duvarlar.push({ a: w.a, o: w.o, t: +w.t.toFixed(3), s1: w.s1, s2: w.s2, x1: +p1[0].toFixed(3), y1: +p1[1].toFixed(3), x2: +p2[0].toFixed(3), y2: +p2[1].toFixed(3),
        uzunluk: +(w.s2 - w.s1).toFixed(3), tek: w.tek, ac: w.ac.map(function (b) { return b.tip; }) });
    });
    duvarlar.forEach(function (d, i) { d.id = i; });
    // 3) birleşimler: doğru duvar çiftleri (aralarında ≥ 20°) eksenlerinin kesişimi, iki duvarın da ucuna / içine düşüyorsa
    var birlesimler = [], ucBagli = {};
    var duz = duvarlar.filter(function (d) { return !d.egri; });
    for (var x = 0; x < duz.length; x++) for (var y = x + 1; y < duz.length; y++) {
      var A = duz[x], B = duz[y]; if (aciFark(A.a, B.a) < 20 * DER) continue;
      var ax = Math.cos(A.a), ay = Math.sin(A.a), bx = Math.cos(B.a), by = Math.sin(B.a), det = ax * by - ay * bx; if (Math.abs(det) < 1e-9) continue;
      var dx = B.x1 - A.x1, dy = B.y1 - A.y1, tA = (dx * by - dy * bx) / det, tB = (dx * ay - dy * ax) / det;
      var X = [A.x1 + ax * tA, A.y1 + ay * tA], LA = A.s2 - A.s1, LB = B.s2 - B.s1;
      var tolA = B.t / 2 + A.t / 2 + 0.06, tolB = A.t / 2 + B.t / 2 + 0.06;   // parça uçları köşe karesinde değil iç yüzde biter
      if (tA < -tolA || tA > LA + tolA || tB < -tolB || tB > LB + tolB) continue;
      var ucA = tA <= tolA ? 1 : tA >= LA - tolA ? 2 : 0, ucB = tB <= tolB ? 1 : tB >= LB - tolB ? 2 : 0;
      var tip = ucA && ucB ? 'L' : ucA || ucB ? 'T' : 'X';
      birlesimler.push({ tip: tip, x: +X[0].toFixed(3), y: +X[1].toFixed(3), duvarlar: [A.id, B.id] });
      if (ucA) ucBagli[A.id + ':' + ucA] = 1; if (ucB) ucBagli[B.id + ':' + ucB] = 1;
    }
    // eğrisel duvar uçları: zincirin en uç noktalarına değen doğru duvarlar bağlı sayılır
    duvarlar.filter(function (d) { return d.egri; }).forEach(function (e) {
      duz.forEach(function (d) { [1, 2].forEach(function (u) { var px = u === 1 ? d.x1 : d.x2, py = u === 1 ? d.y1 : d.y2;
        if (e.noktalar.some(function (q) { return Math.hypot(q[0] - px, q[1] - py) <= e.t + d.t + 0.1; })) { ucBagli[d.id + ':' + u] = 1; e.bagli = (e.bagli || 0) + 1; } }); });
    });
    // 4) açık uçlar: hiçbir birleşime bağlanmayan ve bir açıklık kenarında olmayan doğru duvar uçları
    var acikUclar = [];
    duz.forEach(function (d) {
      [1, 2].forEach(function (u) {
        if (ucBagli[d.id + ':' + u]) return;
        var s = u === 1 ? d.s1 : d.s2, px = u === 1 ? d.x1 : d.x2, py = u === 1 ? d.y1 : d.y2;
        var acikKenar = bosluk.some(function (b) { return aciFark(b.a, d.a) < 0.02 && Math.abs(b.o - d.o) <= 0.1 && (Math.abs(b.g1 - s) <= 0.1 || Math.abs(b.g2 - s) <= 0.1); });
        if (!acikKenar) acikUclar.push({ x: px, y: py, duvar: d.id });
      });
    });
    var kal = {}; duvarlar.forEach(function (d) { var k = Math.round(d.t * 100); kal[k] = (kal[k] || 0) + d.uzunluk; });
    var say = function (t) { return birlesimler.filter(function (b) { return b.tip === t; }).length; };
    return { duvarlar: duvarlar, birlesimler: birlesimler, acikUclar: acikUclar,
      ozet: { duvar: duvarlar.length, egri: duvarlar.filter(function (d) { return d.egri; }).length, tek: duvarlar.filter(function (d) { return d.tek; }).length,
        L: say('L'), T: say('T'), X: say('X'), acikUc: acikUclar.length, kalinlik: Object.keys(kal).map(function (k) { return { cm: +k, m: +kal[k].toFixed(2) }; }).sort(function (a, b) { return b.m - a.m; }) } };
  }

  var api = { duvarGrafi: duvarGrafi };
  if (typeof module !== 'undefined') module.exports = api; else root.TuelsanMimariGraf = api;
})(this);
