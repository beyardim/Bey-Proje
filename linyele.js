/* v233: tıklayarak ve çizerek linyeleme. Saf modül (DOM yok, Node'da da çalışır). Koordinatlar metre.
   - Tıklama: seçilen semboller tek linye olur; güzergâhı otomatik motor çizer. Linye elle çizilmişse sembol duvar dibinden o hatta bağlanır.
   - Çizim: kabaca çizilen kırık çizgi yatay / dikey yapılır, yakın duvarın dibine çekilir, ucu ve köşesi sembole / panoya / hatta bağlanır.
     Çizilen yol korunur: her parça yalnız kendi doğrultusuna dik, en çok CEK kadar kayar; başka güzergâh aranmaz.
   - Bu yolla çizilen hatların linyesinde kitap:1 vardır: pafta görünümü otomatik linyelerle aynıdır (kat.js planE).
   - Sembolde lel:1 = linyesini kullanıcı verdi; "Otomatik linyele" ona dokunmaz. */
(function (root) {
  'use strict';
  var nd = typeof module !== 'undefined' && module.exports;
  function Kt() { return nd ? require('./kat.js') : root.TuelsanKat; }
  function Cd() { return nd ? require('./tesisat_cad.js') : root.TuelsanCad; }
  function Dz() { return nd ? require('./tesisat_duzen.js') : root.TuelsanDuzen; }
  var ARA = 0.1, SERIT = 0.05, CEK = 0.7, SINIR = { priz: 7, isik: 9, priz3: 4 };
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function g(q) { var T = Kt().TUR[q.t]; return T ? T.g : ''; }
  function linyelenir(q) { var x = g(q); return !!x && x !== 'zayif'; }
  function nrm(q) { return q.r == null || q.r === '' ? null : [Math.round(Math.cos(q.r * Math.PI / 180) * 1e6) / 1e6, Math.round(Math.sin(q.r * Math.PI / 180) * 1e6) / 1e6]; }
  function tavanLamba(q) { return g(q) === 'isik' && q.t !== 'aplik'; }
  function linyesizler(pl) { return (pl.semboller || []).filter(function (q) { return linyelenir(q) && typeof q.l !== 'number'; }); }
  function enBuyuk(pl) { var m = 0; (pl.semboller || []).forEach(function (q) { if (typeof q.l === 'number') m = Math.max(m, q.l); }); ((pl.cad || {}).hatlar || []).forEach(function (h) { if (h.linye) m = Math.max(m, h.linye.no || 0); }); return m; }
  function manuelMi(pl, no) { return ((pl.cad || {}).hatlar || []).some(function (h) { return h.linye && h.linye.no === no; }); }
  function bagliMi(pl, q) { return !!q.id && ((pl.cad || {}).baglar || []).some(function (b) { return b.hedef.tip === 'sembol' && b.hedef.id === q.id; }); }

  // sınır aşımları ve karışık tür: engellemez, yalnız metin döner
  function uyarilar(pl, no) {
    var s = (pl.semboller || []).filter(function (q) { return q.l === no && linyelenir(q); }), n = { priz: 0, isik: 0, priz3: 0, cihaz: 0, anahtar: 0 }, u = [];
    s.forEach(function (q) { n[q.t === 'priz3' ? 'priz3' : g(q)]++; });
    if (n.priz > SINIR.priz) u.push('L' + no + ': ' + n.priz + ' priz var, en çok ' + SINIR.priz + ' olmalı');
    if (n.isik > SINIR.isik) u.push('L' + no + ': ' + n.isik + ' armatür var, en çok ' + SINIR.isik + ' olmalı');
    if (n.cihaz && s.length > 1) u.push('L' + no + ': fırın, bulaşık, çamaşır gibi cihazlar tek başına ayrı linye olmalı');
    else if ((n.priz || n.priz3) && (n.isik || n.anahtar)) u.push('L' + no + ': priz ve aydınlatma aynı linyede');
    else if (n.priz && n.priz3) u.push('L' + no + ': tek fazlı ve üç fazlı priz aynı linyede');
    return u;
  }

  // ------------------------------------------------------------------ otomatik linye: yalnız serbest semboller
  // hepsi: linyesiz yoksa kullanıcının vermediği linyeler yeniden dağıtılır. Dönüş: linyelenen sembol sayısı
  function otomatik(pl, Mi, sec, hepsi) {
    var K = Kt(), D = Dz(), S = linyesizler(pl);
    if (!S.length && hepsi) { S = (pl.semboller || []).filter(function (q) { return linyelenir(q) && !q.lel && !manuelMi(pl, q.l); }); S.forEach(function (q) { delete q.l; }); }
    if (!S.length) return 0;
    var m = enBuyuk(pl), aydVar = (pl.semboller || []).some(function (q) { return g(q) === 'isik' && typeof q.l === 'number'; });
    var alt = Object.assign({}, pl, { id: (pl.id || '') + '_lin', semboller: S, cad: undefined, rotaNokta: undefined, rotaAlt: undefined });
    K.otoLinye(alt, Mi, aydVar ? null : sec); S.forEach(function (q) { if (typeof q.l === 'number') q.l += m; delete q.lel; });
    anahtarEsle(pl, Mi, S); return S.length;
  }
  // anahtar, beslediği lambanın linyesini alır; yalnız "dokun" listesindeki lambaların elle hatta bağlı olmayan anahtarları değişir
  function anahtarEsle(pl, Mi, dokun) {
    var D = Dz(); if (!Mi || !D || pl.stil !== 'proje') return []; var S = pl.semboller, d, out = []; try { d = D.anahtarDagit(pl, Mi); } catch (e) { return []; }
    d.A.forEach(function (a) { var i0 = a.lam.filter(function (i) { return dokun.indexOf(S[i]) >= 0; })[0]; if (i0 == null) return; var sem = a.sem.slice(); (a.es || []).forEach(function (e) { sem = sem.concat(e.sem); });
      sem.forEach(function (i) { var q = S[i]; if (q.l === S[i0].l || bagliMi(pl, q) || (typeof q.l === 'number' && a.lam.some(function (k) { return S[k].l === q.l; }))) return; q.l = S[i0].l; if (S[i0].lel) q.lel = 1; else delete q.lel; out.push(q); }); });
    return out;
  }

  // ------------------------------------------------------------------ otomatik linyenin güzergâhını elle hatta çevirme
  function parcalar(l) {   // {a, b, d: lamba bağlantısı, sem}
    var o = []; if (!l.rota) return o;
    if (l.rota.parca) l.rota.parca.forEach(function (q) { if (q.p) o.push({ a: q.p[0], b: q.p[1], d: q.t === 'D', sem: q.sem }); });
    else { l.rota.yollar.forEach(function (p) { for (var i = 1; i < p.length; i++) o.push({ a: p[i - 1], b: p[i] }); }); l.rota.dug.forEach(function (k) { var c = [k[1][0], k[0][1]]; o.push({ a: k[0], b: c }); o.push({ a: c, b: k[1] }); }); }
    return o;
  }
  function yolla(P) {   // parça listesi → dallanma noktalarında bölünmüş kırık çizgiler
    var C = Cd(), n = function (p) { return [r3(p[0]), r3(p[1])]; }, uc = []; P = P.map(function (s) { return { a: n(s.a), b: n(s.b), d: s.d, sem: s.sem }; }).filter(function (s) { return dist(s.a, s.b) > 0.0015; });
    P.forEach(function (s) { uc.push(s.a, s.b); }); var key = function (p) { return Math.round(p[0] * 1000) + ',' + Math.round(p[1] * 1000); }, E = {}, N = {};
    P.forEach(function (s) { var L = dist(s.a, s.b), ic = [{ t: 0, p: s.a }, { t: 1, p: s.b }]; if (!s.d) uc.forEach(function (p) { var y = C.segYakin(s.a, s.b, p); if (y.d < 0.002 && y.t * L > 0.002 && (1 - y.t) * L > 0.002) ic.push({ t: y.t, p: p }); }); ic.sort(function (x, y) { return x.t - y.t; });
      for (var i = 1; i < ic.length; i++) { var k1 = key(ic[i - 1].p), k2 = key(ic[i].p); if (k1 === k2) continue; var k = k1 < k2 ? k1 + '|' + k2 : k2 + '|' + k1; if (!E[k]) { E[k] = { u: k1, v: k2, d: s.d, sem: s.sem }; [[k1, ic[i - 1].p], [k2, ic[i].p]].forEach(function (z) { N[z[0]] = N[z[0]] || { p: z[1], e: [] }; N[z[0]].e.push(k); }); } } });
    var gor = {}, out = [], ara = function (k) { var e = N[k].e; return e.length === 2 && !E[e[0]].d && !E[e[1]].d; };
    var yuru = function (bas, ek) { var pts = [N[bas].p], k = bas, e = ek; for (;;) { gor[e] = 1; k = E[e].u === k ? E[e].v : E[e].u; pts.push(N[k].p); if (E[e].d || !ara(k)) break; var s = N[k].e.filter(function (x) { return !gor[x]; })[0]; if (!s) break; e = s; } return { pts: sadele(pts), d: E[ek].d, sem: E[ek].sem }; };
    Object.keys(N).forEach(function (k) { if (ara(k)) return; N[k].e.forEach(function (e) { if (!gor[e]) out.push(yuru(k, e)); }); }); Object.keys(E).forEach(function (e) { if (!gor[e]) out.push(yuru(E[e].u, e)); });
    return out;
  }
  function sadele(p) {   // üst üste noktalar ve aynı doğrultudaki ara noktalar
    var o = []; p.forEach(function (q) { q = [r3(q[0]), r3(q[1])]; if (o.length && dist(o[o.length - 1], q) < 0.004) return; while (o.length > 1) { var a = o[o.length - 2], b = o[o.length - 1], L = dist(a, q); if (Math.abs((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) > 0.003 * Math.max(L, 0.05)) break; o.pop(); } if (o.length && dist(o[o.length - 1], q) < 0.004) return; o.push(q); }); return o;
  }
  function ozellik(no, tur) { return { no: no, ad: '', tur: tur || '', pano: 'ana', faz: '', kablo: 'NYM', kesit: '', koruma: '', aciklama: '', renk: null, kitap: 1 }; }
  function elleCevir(pl, Mi, no) {
    if (manuelMi(pl, no)) return true;
    var K = Kt(), C = Cd(), l = K.linyeler(pl, {}, Mi).filter(function (x) { return x.no === no; })[0]; if (!l) return false;
    var P = parcalar(l), S = pl.semboller.filter(function (q) { return q.l === no; }); if (!P.length) return false;
    var enY = function (p) { var en = null; P.forEach(function (s) { if (s.d) return; var y = C.segYakin(s.a, s.b, p); if (!en || y.d < en.d) en = y; }); return en; }, bag = [];
    S.forEach(function (q) { var p = [q.x, q.y]; if (P.some(function (s) { return dist(s.a, p) < 0.003 || dist(s.b, p) < 0.003; })) { bag.push(q); return; } var y = enY(p); if (y && y.d < 0.8) { P.push({ a: y.p, b: p }); bag.push(q); } });
    var pb = pl.pano ? enY([pl.pano.x, pl.pano.y]) : null, H = yolla(P).map(function (y) { var r = C.hatEkle(pl, y.pts); if (!r.ok) return null; r.hat.linye = ozellik(no, l.tur); if (y.d) r.hat.lamba = 1; return r.hat; }).filter(Boolean);
    if (pb && pb.d < 0.6) panoBagla(pl, H, pb.p);
    bag.forEach(function (q) { H.forEach(function (h) { [0, h.pts.length - 1].forEach(function (k) { if (dist(h.pts[k], [q.x, q.y]) < 0.005 && !C.baglantiBul(pl, h.id, k)) C.baglanti(pl, h.id, k, { tip: 'sembol', id: q.id, bp: 'c' }); }); }); });
    return true;
  }
  function panoBagla(pl, H, p, panoId) {
    var C = Cd(), id = panoId || 'ana', b = null; H.forEach(function (h) { [0, h.pts.length - 1].forEach(function (k) { if (C.baglantiBul(pl, h.id, k)) return; var d = dist(h.pts[k], p); if (d < 0.05 && (!b || d < b.d)) b = { d: d, h: h, k: k }; }); }); if (!b) return false;
    var pn = C.panoBul(pl, id), v = C.panoGeo(pn).bp.filter(function (x) { return dist(x.p, b.h.pts[b.k]) < 0.004; })[0], bp = v ? v.id : C.bpEkle(pl, { tip: 'pano', id: id }, b.h.pts[b.k], 'Linye çıkışı').id;
    return C.baglanti(pl, b.h.id, b.k, { tip: 'pano', id: id, bp: bp }).ok;
  }

  // ------------------------------------------------------------------ kabaca çizilen hattı düzeltme
  function cizgiler(pl, Mi, haricNo) {   // plandaki öbür hatlar
    var o = []; Kt().linyeler(pl, {}, Mi).forEach(function (l) { if (l.no === haricNo || l.manuel) return; parcalar(l).forEach(function (s) { o.push({ a: s.a, b: s.b, no: l.no, d: s.d }); }); });
    ((pl.cad || {}).hatlar || []).forEach(function (h) { if (h.linye && h.linye.no === haricNo) return; for (var i = 1; i < h.pts.length; i++) o.push({ a: h.pts[i - 1], b: h.pts[i], no: h.linye ? h.linye.no : null, hat: h.id, d: !!h.lamba }); }); return o;
  }
  // köşelerin neye değdiği: { tip: 'pano'|'sembol'|'hat'|'', p, q, no, hat }
  function tut(pl, Mi, ham, o) {
    var C = Cd(), T = o.tol || 0.4, ciz = null, son = ham.length - 1;
    return ham.map(function (p, i) {
      if (o.basHat && !i) return { tip: 'hat', no: o.basHat, p: p.slice() };
      var en = null; (pl.semboller || []).forEach(function (q) { if (!linyelenir(q) || !q.id) return; var n = nrm(q), d = Math.min(dist([q.x, q.y], p), n ? dist([q.x + n[0] * 0.15, q.y + n[1] * 0.15], p) : 9); if (d <= T && (!en || d < en.d)) en = { d: d, tip: 'sembol', q: q, p: [q.x, q.y] }; });
      if (i === 0 || i === son) C.panolar(pl).forEach(function (pn) { var d = Math.max(0, dist(C.panoGeo(pn).merkez, p) - 0.15); if (d <= T && (!en || d < en.d)) en = { d: d, tip: 'pano', pano: pn, p: [pn.x, pn.y] }; });
      if (!en && (i === 0 || i === son)) { ciz = ciz || cizgiler(pl, Mi, null); ciz.forEach(function (s) { if (s.d || s.no == null) return; var y = C.segYakin(s.a, s.b, p); if (y.d <= Math.min(T, 0.3) && (!en || y.d < en.d)) en = { d: y.d, tip: 'hat', no: s.no, hat: s.hat, p: y.p }; }); }
      if (en) en.ham = p.slice(); if (en && en.tip === 'sembol' && typeof en.q.l === 'number' && en.d > 0.12 && i !== 0 && i !== son) en = null;   // v235: hattın köşesine basılmış, sembole değil
      return en || { tip: '', p: p.slice() };
    }).filter(function (a, i, L) { var b = L[i - 1]; return !b || !(a.tip && a.tip === b.tip && (a.tip === 'sembol' ? a.q === b.q : a.tip === 'pano')) && dist(a.p, b.p) > 0.004; });
  }
  function odaBul(Mi) { var K = Kt(), D = Dz(); if (!Mi || !D) return function () { return -1; }; K.odalar(Mi); return function (x, y) { return D.odaNo(Mi, x, y, 0); }; }
  // parçayı (yon 0: yatay, c = y; yon 1: düşey, c = x) yakın paralel duvarın dibine çeker; öbür hatların üstüne bindirmez
  function duvaraCek(Mi, od, yon, c, s1, s2, taban, dolu, alt) {
    var u1 = Math.min(s1, s2), u2 = Math.max(s1, s2), L = u2 - u1, nk = function (s, v) { return yon ? od(v, s) : od(s, v); }, orn = [0.15, 0.35, 0.5, 0.65, 0.85].map(function (t) { return u1 + L * t; });
    var ev = {}, evN = 0; orn.forEach(function (s) { var k = nk(s, c); if (k >= 0) { ev[k] = (ev[k] || 0) + 1; evN++; } }); if (taban >= 0) { ev = {}; ev[taban] = 5; evN = 5; }
    var ad = []; (Mi ? Kt().duvarlar(Mi) : []).forEach(function (d) { var x = yon ? [d[1], d[0], d[3], d[2]] : [d[0], d[1], d[2], d[3]]; if (Math.abs(x[1] - x[3]) > 0.03 * d[4]) return; var w = (x[1] + x[3]) / 2, or = Math.min(u2, Math.max(x[0], x[2])) - Math.max(u1, Math.min(x[0], x[2])); if (Math.abs(w - c) > CEK + 0.3 || or < Math.min(0.25, L * 0.3)) return; [1, -1].forEach(function (sg) { ad.push({ w: w, sg: sg, or: or }); }); });
    var bos = function (v) { return !dolu.some(function (s) { var a = yon ? [s.a[1], s.a[0]] : s.a, b = yon ? [s.b[1], s.b[0]] : s.b; return Math.abs(a[1] - b[1]) < 0.01 && Math.abs(a[1] - v) < SERIT * 0.7 && Math.min(u2, Math.max(a[0], b[0])) - Math.max(u1, Math.min(a[0], b[0])) > 0.08; }); };
    var en = null; ad.forEach(function (a) { var ic = 0, v = null; orn.forEach(function (s) { var k = nk(s, a.w + a.sg * (ARA + 0.08)); if (k >= 0 && (!evN || ev[k])) ic++; }); if (ic < 3) return; for (var i = 0; i < 9; i++) { var z = a.w + a.sg * (ARA + i * SERIT); if (alt && (z - alt.v) * alt.sg < -1e-6) continue; if (bos(z)) { v = z; break; } } if (v == null || Math.abs(v - c) > CEK) return; var puan = Math.abs(v - c) + 0.35 * (1 - Math.min(1, a.or / Math.max(L, 0.1))); if (!en || puan < en.puan - 1e-6) en = { v: v, puan: puan }; });
    if (en) return r3(en.v); if (alt && (c - alt.v) * alt.sg < 0) c = alt.v; for (var j = 0; j < 9; j++) for (var s = 1; s >= -1; s -= 2) { var y = c + s * j * SERIT; if ((!alt || (y - alt.v) * alt.sg >= -1e-6) && bos(y)) return r3(y); } return r3(c);
  }
  function panoCikis(pl, pn, hedef, dolu, kac) { kac = kac || 0;   // pano önünde boş çıkış yeri
    var C = Cd(), G = C.panoGeo(pn), D = Dz(), pj = pl.stil === 'proje' && D && pn.r != null, v = pj ? D.PROFIL.panoDer : C.PANO_H, n = G.n, t = G.t, gen = 0.25, s0 = (hedef[0] - pn.x) * t[0] + (hedef[1] - pn.y) * t[1] < 0 ? -1 : 1, P = function (u) { return [pn.x + t[0] * u + n[0] * (G.v0 + v), pn.y + t[1] * u + n[1] * (G.v0 + v)]; };
    for (var i = 0; i * SERIT <= gen + 0.2; i++) for (var k = 0; k < (i ? 2 : 1); k++) { var u = i * SERIT * (k ? -s0 : s0) + 0, p = P(u); if (!dolu.some(function (s) { return C.segYakin(s.a, s.b, p).d < SERIT * 0.7; }) && !kac--) return { p: [r3(p[0]), r3(p[1])], n: n }; } var p0 = P(0); return { p: [r3(p0[0]), r3(p0[1])], n: n };
  }
  // A: tut() sonucu. Dönüş: { hatlar: [{pts, d}], (hepsi uç uca / dallı bağlı) }
  // v235: çizilen yol var olan bir hattı izliyorsa OFFSET gibi yanından gider. Taraf (gidiş yönüne göre sol / sağ) ve sıra bütün yol boyunca aynıdır;
  // binme ve kesişmesi en az olan taraf, sıra ve pano çıkışı seçilir.
  function duzelt(pl, Mi, A, no) {
    var dolu = cizgiler(pl, Mi, no), ilk = duzelt1(pl, Mi, A, no, { dolu: dolu, taraf: 0, n: 0, kac: 0 }), en = null, pano = A.some(function (a) { return a.tip === 'pano'; }), duv = Mi ? Kt().duvarlar(Mi) : [];
    var bak = function (r, ek) { r.puan = puanla(r, dolu, duv) + ek; if (!en || r.puan < en.puan - 1e-6) en = r; }; bak(ilk, ilk.izle ? 0.4 : 0); if (!ilk.izle && en.puan < 1) return ilk;
    for (var k = 0; k < (pano ? 6 : 1); k++) { if (!ilk.izle) { if (k) bak(duzelt1(pl, Mi, A, no, { dolu: dolu, taraf: 0, n: 0, kac: k }), k * 0.02); continue; } for (var n = 0; n <= 8; n++) [1, -1].forEach(function (t) { bak(duzelt1(pl, Mi, A, no, { dolu: dolu, taraf: t, n: n, kac: k }), n * 0.1 + k * 0.02); }); }
    return en;
  }
  function puanla(r, dolu, duv) {
    var C = Cd(), t = 0; r.parca.forEach(function (p) {
      var k = Math.abs(p.a[0] - p.b[0]) < 0.004 ? 0 : 1, a = Math.min(p.a[1 - k], p.b[1 - k]), b = Math.max(p.a[1 - k], p.b[1 - k]), c = p.a[k]; t += (b - a) * 0.02;
      dolu.forEach(function (s) { if (!p.d && !s.d && Math.abs(s.a[k] - s.b[k]) < 0.004) { var o = Math.min(b, Math.max(s.a[1 - k], s.b[1 - k])) - Math.max(a, Math.min(s.a[1 - k], s.b[1 - k])); if (Math.abs(s.a[k] - c) < SERIT * 0.7 && o > 0.02) t += 3 + o * 10; return; } if (C.segKesis(p.a, p.b, s.a, s.b)) t += p.d || s.d ? 0.4 : 1.5; });
      if (!p.d && b - a > 0.15) duv.forEach(function (w) { if (Math.abs(w[k] - w[2 + k]) > 0.01) return; var o = Math.min(b, Math.max(w[1 - k], w[3 - k])) - Math.max(a, Math.min(w[1 - k], w[3 - k])); if (o > 0.1 && Math.abs(w[k] - c) < 0.04) t += 4; }); });
    return t + r.ceza;
  }
  function duzelt1(pl, Mi, A, no, o) {
    var C = Cd(), od = odaBul(Mi), dolu = o.dolu, son = A.length - 1, P = [], V = [], i, izle = 0, ceza = 0;
    var kendi = []; ((pl.cad || {}).hatlar || []).forEach(function (h) { if (h.linye && h.linye.no === no) for (var k = 1; k < h.pts.length; k++) kendi.push({ a: h.pts[k - 1], b: h.pts[k] }); }); dolu = dolu.concat(kendi);
    A.forEach(function (a, j) { a = Object.assign({}, a); if (a.tip === 'pano') { a.c = panoCikis(pl, a.pano, (A[j ? j - 1 : 1] || a).p, dolu, o.kac); a.p = a.c.p; a.cik = [a.p[0] + a.c.n[0] * ARA, a.p[1] + a.c.n[1] * ARA]; a.nor = a.c.n; } else if (a.tip === 'sembol') { var n = nrm(a.q); a.nor = n; a.cik = n ? [a.p[0] + n[0] * ARA, a.p[1] + n[1] * ARA] : a.p.slice(); a.oda = Mi && Dz() ? Dz().sortiOda(Mi, a.q) : -1; } else a.cik = a.p.slice(); V.push(a); });
    // parçalar: lamba bağlantısı düz; öbürleri yatay / düşey, belirgin çaprazda köşe eklenir
    var lam = function (a) { return a.tip === 'sembol' && tavanLamba(a.q); }, W = [V[0]], S = [];
    for (i = 1; i <= son; i++) {
      var a = W[W.length - 1], b = V[i], dx = b.cik[0] - a.cik[0], dy = b.cik[1] - a.cik[1];
      if ((lam(a) || lam(b)) && a.tip === 'sembol' && b.tip === 'sembol' && (lam(a) ? g(b.q) === 'isik' || g(b.q) === 'anahtar' : g(a.q) === 'isik' || g(a.q) === 'anahtar')) { S.push({ d: true }); W.push(b); continue; }
      var kc = Math.min(Math.abs(dx), Math.abs(dy)), bu = Math.max(Math.abs(dx), Math.abs(dy)); if (kc < 0.004 || (kc <= 0.4 * bu && kc < 1.2)) { S.push({ yon: Math.abs(dx) >= Math.abs(dy) ? 0 : 1 }); W.push(b); continue; }
      // köşe: duvara yakın ve duvar kesmeyen taraf
      var puan = function (k) { var t = 0; [[a.cik, k], [k, b.cik]].forEach(function (s) { var m = [(s[0][0] + s[1][0]) / 2, (s[0][1] + s[1][1]) / 2], e = Mi ? Kt().enYakinDuvar(Mi, m[0], m[1], 1.5) : null; t += e ? e.d : 1.5; (Mi ? Kt().duvarlar(Mi) : []).forEach(function (d) { if (C.segKesis(s[0], s[1], [d[0], d[1]], [d[2], d[3]])) t += 0.6; }); }); if (Mi && od(k[0], k[1]) < 0) t += 3; return t; };
      var k1 = [b.cik[0], a.cik[1]], k2 = [a.cik[0], b.cik[1]], ilk = puan(k1) <= puan(k2); S.push({ yon: ilk ? 0 : 1 }); W.push({ tip: '', p: ilk ? k1 : k2, cik: ilk ? k1 : k2 }); S.push({ yon: ilk ? 1 : 0 }); W.push(b);
    }
    // art arda aynı yöndeki parçalar arada sembol yoksa tek parçadır (eğri çizgi düzelir)
    for (i = 1; i < S.length; i++) if (!S[i].d && !S[i - 1].d && S[i].yon === S[i - 1].yon && !W[i].tip) { S.splice(i, 1); W.splice(i, 1); i--; }
    S.forEach(function (s, k) {
      if (s.d) return; var a = W[k], b = W[k + 1], y = s.yon ? 0 : 1, x = s.yon ? 1 : 0, c, taban = -1, alt = null;
      var ser = [a, b].filter(function (z) { return !z.tip; }), bag = [a, b].filter(function (z) { return z.tip; }); c = bag.length === 1 && bag[0].tip === 'hat' ? bag[0].p[y] : ser.length ? ser.reduce(function (t, z) { return t + z.cik[y]; }, 0) / ser.length : (a.cik[y] + b.cik[y]) / 2;
      // sembol duvarın öbür yüzündeyse çizilen taraf korunur: hat çizilen odada kalır, sembole duvardan dik geçilir
      var yanO = -1; if (ser.length) { var say = {}, x1 = a.cik[x], x2 = b.cik[x]; [0.2, 0.35, 0.5, 0.65, 0.8].forEach(function (t) { var u = x1 + (x2 - x1) * t, k = s.yon ? od(c, u) : od(u, c); if (k >= 0) say[k] = (say[k] || 0) + 1; }); Object.keys(say).forEach(function (k) { if (say[k] >= 3) yanO = +k; }); }
      bag.forEach(function (z) { if (z.tip === 'sembol' && z.nor && Math.abs(z.nor[y]) > 0.9) { if (yanO >= 0 && z.oda >= 0 && yanO !== z.oda && (c - z.p[y]) * z.nor[y] < 0) return; c = z.cik[y]; taban = z.oda; } }); bag.forEach(function (z) { if (z.tip === 'pano' && Math.abs(z.nor[y]) > 0.9) alt = { v: z.cik[y], sg: z.nor[y] > 0 ? 1 : -1 }; });
      if (alt && taban >= 0) alt = null;
      // duvar sembolüne dik gelen parça sembolün tam hizasından iner; arkadaki odadan geliyorsa duvarı orada geçer
      var dikU = [[a, b], [b, a]].filter(function (z) { return z[0].tip === 'sembol' && z[0].nor && Math.abs(z[0].nor[x]) > 0.9; }).map(function (z) { var sy = z[0], ob = z[1]; if ((ob.cik[x] - sy.p[x]) * sy.nor[x] < 0) sy.cik = sy.p.slice(); return Math.abs(ob.cik[y] - sy.p[y]) < (Math.abs(ob.cik[x] - sy.p[x]) <= 1.2 ? 0.4 : 0.15) && (!ob.tip || ob.tip === 'hat' && Math.abs(ob.p[y] - sy.p[y]) < 0.004) ? sy : null; }).filter(Boolean)[0];
      if (dikU) { s.c = r3(dikU.p[y]); return; }
      // izlenen hat: çizginin üstünde ya da 20 cm yanında, boyunun en az üçte birinde paralel giden hat
      var hc = ser.length ? ser.reduce(function (t, z) { return t + z.cik[y]; }, 0) / ser.length : null, izl = {}, sec = null; if (hc != null) { var u1 = Math.min(a.cik[x], b.cik[x]), u2 = Math.max(a.cik[x], b.cik[x]);
        dolu.forEach(function (z) { if (z.d || Math.abs(z.a[y] - z.b[y]) > 0.004 || Math.abs(z.a[y] - hc) > 0.2) return; var bn = Math.min(u2, Math.max(z.a[x], z.b[x])) - Math.max(u1, Math.min(z.a[x], z.b[x])); if (bn > 0) { var kk = r3(z.a[y]); izl[kk] = (izl[kk] || 0) + bn; } });
        Object.keys(izl).forEach(function (kk) { if (izl[kk] < (u2 - u1) * 0.33 || izl[kk] < 0.1) return; if (sec == null || Math.abs(kk - hc) < Math.abs(sec - hc)) sec = +kk; }); }
      // sıra 0: o taraftaki ilk boş şerit
      var m0 = function (c0, yn) { if (o.n) return o.n; for (var m = 1; m < 12; m++) { var v = c0 + yn * m * SERIT; if (!dolu.some(function (z) { return !z.d && Math.abs(z.a[y] - z.b[y]) < 0.004 && Math.abs(z.a[y] - v) < SERIT * 0.7 && Math.min(Math.max(a.cik[x], b.cik[x]), Math.max(z.a[x], z.b[x])) - Math.max(Math.min(a.cik[x], b.cik[x]), Math.min(z.a[x], z.b[x])) > 0.05; })) return m; } return 1; };
      if (sec != null) { izle++; if (o.taraf) { var gd = b.cik[x] >= a.cik[x] ? 1 : -1; s.c = r3(sec + (s.yon ? -gd : gd) * o.taraf * m0(sec, (s.yon ? -gd : gd) * o.taraf) * SERIT); if (alt && (s.c - alt.v) * alt.sg < -1e-6) ceza += (alt.v - s.c) * alt.sg > 0.075 ? 5 : 1;
        var dv = Mi ? Kt().duvarlar(Mi) : [], lo = Math.min(sec, s.c), hi = Math.max(sec, s.c); dv.forEach(function (w) { if (Math.abs(w[y] - w[2 + y]) > 0.01 || w[y] <= lo || w[y] >= hi) return; if (Math.min(Math.max(a.cik[x], b.cik[x]), Math.max(w[x], w[2 + x])) - Math.max(Math.min(a.cik[x], b.cik[x]), Math.min(w[x], w[2 + x])) > 0.1) ceza += 6; }); return; } }
      s.c = duvaraCek(Mi, od, s.yon, c, a.cik[x], b.cik[x], taban, dolu, alt);
    });
    var pts = [], koy = function (p) { pts.push([r3(p[0]), r3(p[1])]); }, cik = [], dal = [];
    var kes = function () { var y = sadele(pts); if (y.length > 1) cik.push({ pts: y }); pts = []; };
    for (i = 0; i < W.length; i++) {
      var w = W[i], once = S[i - 1], ote = S[i], uc = !once || !ote, q = w.cik, kose = [once && !once.d && once.yon ? once.c : ote && !ote.d && ote.yon ? ote.c : q[0], once && !once.d && !once.yon ? once.c : ote && !ote.d && !ote.yon ? ote.c : q[1]];
      var duz = (once && once.d) || (ote && ote.d);
      if (once && once.d) { cik.push({ pts: [W[i - 1].p, w.p].map(function (p) { return [r3(p[0]), r3(p[1])]; }), d: 1 }); if (!ote) break; if (!ote.d) koy(w.p); }
      // hat sembolün arkasındaki odadan geliyorsa sembolün önüne dolanmaz, duvarı dik geçip tabanında biter
      var kn9 = uc ? (once || ote) : null, ark = !!(kn9 && !kn9.d && w.tip === 'sembol' && w.nor && Math.abs(w.nor[kn9.yon ? 0 : 1]) > 0.9 && (kn9.c - w.p[kn9.yon ? 0 : 1]) * w.nor[kn9.yon ? 0 : 1] < 0); if (ark) q = w.p;
      if (uc && !once && !(ote && ote.d)) { if (w.tip) koy(w.p); if (w.tip && w.tip !== 'hat') koy(q); koy(ote.yon ? [ote.c, q[1]] : [q[0], ote.c]); }
      else if (uc && !ote && !(once && once.d)) { koy(once.yon ? [once.c, q[1]] : [q[0], once.c]); if (w.tip && w.tip !== 'hat') koy(q); if (w.tip) koy(w.p); }
      else if (duz) { if (once && !once.d) { koy(once.yon ? [once.c, q[1]] : [q[0], once.c]); koy(q); koy(w.p); kes(); } if (ote && !ote.d) { koy(q); koy(ote.yon ? [ote.c, q[1]] : [q[0], ote.c]); } }
      else if (!uc) { if (once.yon === ote.yon) { koy(once.yon ? [once.c, q[1]] : [q[0], once.c]); koy(ote.yon ? [ote.c, q[1]] : [q[0], ote.c]); } else koy(kose); if (w.tip === 'sembol') dal.push(w); }
    }
    kes();
    var P2 = []; cik.forEach(function (h) { for (var k = 1; k < h.pts.length; k++) P2.push({ a: h.pts[k - 1], b: h.pts[k], d: !!h.d }); });
    dal.forEach(function (w) { var en = null; P2.forEach(function (s) { if (s.d) return; var y = C.segYakin(s.a, s.b, w.cik); if (!en || y.d < en.d - 1e-6) en = y; }); if (!en) return; var p = en.p, m = w.nor && Math.abs(w.nor[1]) > 0.9 ? [w.p[0], p[1]] : [p[0], w.p[1]]; if (!w.nor && Math.abs(p[0] - w.p[0]) > 0.004 && Math.abs(p[1] - w.p[1]) > 0.004) m = [w.p[0], p[1]]; P2.push({ a: p, b: m }); P2.push({ a: m, b: w.p }); });
    return { parca: P2, W: W, izle: izle, ceza: ceza };
  }
  // Çizilen hattı plana işler. o: { tol, hedef: linye no | null }. Dönüş: { ok, no, yeni, sembol, pano, uyari: [], msg }
  function cizimUygula(pl, Mi, ham, o) {
    o = o || {}; var C = Cd(), A = tut(pl, Mi, ham, o), uy = [], bagli = A.filter(function (a) { return a.tip; });
    if (A.length < 2) return { ok: false, msg: 'Hat çok kısa: en az iki ayrı nokta gerekir' }; if (!bagli.length) return { ok: false, serbest: true, msg: 'Çizilen hattın ucu ya da köşesi bir sembole, panoya ya da hatta değmiyor' };
    var sem = A.filter(function (a) { return a.tip === 'sembol'; }).map(function (a) { return a.q; }), pano = A.some(function (a) { return a.tip === 'pano'; }), hat = A.filter(function (a) { return a.tip === 'hat'; }), no = o.hedef > 0 ? +o.hedef : null, yeni = false;
    if (no == null && hat.length) no = hat[0].no;
    var elle = sem.filter(function (q) { return typeof q.l === 'number' && (!pano || manuelMi(pl, q.l)); });
    if (no == null && elle.length) no = elle[0].l;
    if (no == null) {   // panodan çizilen hat, otomatik linyenin bütün sembollerine değiyorsa o linyenin yeni güzergâhıdır
      var ot = sem.filter(function (q) { return typeof q.l === 'number'; }).map(function (q) { return q.l; })[0]; if (ot != null && pl.semboller.every(function (q) { return q.l !== ot || !linyelenir(q) || sem.indexOf(q) >= 0; })) no = ot; else { no = enBuyuk(pl) + 1; yeni = true; } }
    var yol = !yeni && !manuelMi(pl, no) && pano && !hat.length && !(o.hedef > 0);   // yeni güzergâh: eski otomatik yol çevrilmez
    if (!yeni && !yol && pl.semboller.some(function (q) { return q.l === no; })) elleCevir(pl, Mi, no);
    A = A.filter(function (a, i, X) { if (a.tip === 'hat' && a.no !== no) { uy.push('L' + a.no + ' hattına da değdi, L' + no + ' ile birleştirilmedi'); a.tip = ''; } if (a.tip === 'sembol' && a.q.l !== no && (bagliMi(pl, a.q) || (typeof a.q.l === 'number' && !pano))) { uy.push((Kt().TUR[a.q.t] || {}).ad + ' L' + a.q.l + ' linyesinde kaldı'); if (i === 0 || i === X.length - 1) return false; a.tip = ''; a.p = a.ham; delete a.q; } return true; });
    A.forEach(function (a) { if (a.tip !== 'hat') return; var en = null; pl.cad.hatlar.forEach(function (h) { if (!h.linye || h.linye.no !== no || h.lamba) return; var y = C.polyYakin(h.pts, a.p); if (!en || y.d < en.d) en = y; }); if (en) a.p = [r3(en.p[0]), r3(en.p[1])]; });
    if (A.length < 2) return { ok: false, msg: uy.join('; ') || 'Bağlanacak sembol kalmadı' };
    var D = duzelt(pl, Mi, A, no), semA = A.filter(function (a) { return a.tip === 'sembol'; }).map(function (a) { return a.q; }), tur = semA.map(function (q) { return q.t === 'priz3' ? 'priz3' : g(q) === 'anahtar' ? 'isik' : g(q); })[0] || '';
    var H0 = ((pl.cad || {}).hatlar || []).filter(function (h) { return h.linye && h.linye.no === no; })[0], oz = H0 ? H0.linye : null;
    var H = yolla(D.parca).map(function (y) { var r = C.hatEkle(pl, y.pts); if (!r.ok) return null; r.hat.linye = oz ? JSON.parse(JSON.stringify(oz)) : ozellik(no, tur); if (y.d) r.hat.lamba = 1; return r.hat; }).filter(Boolean);
    if (!H.length) return { ok: false, msg: 'Hat oluşturulamadı' };
    C.veri(pl).sonNo = Math.max(C.veri(pl).sonNo || 0, no);
    D.W.forEach(function (w) { if (w.tip === 'pano') panoBagla(pl, H, w.p, w.pano.id || 'ana'); });
    semA.forEach(function (q) { var n = 0; H.forEach(function (h) { [0, h.pts.length - 1].forEach(function (k) { if (dist(h.pts[k], [q.x, q.y]) < 0.005 && !C.baglantiBul(pl, h.id, k) && C.baglanti(pl, h.id, k, { tip: 'sembol', id: q.id, bp: 'c' }).ok) n++; }); if (!n) h.pts.forEach(function (p, k) { if (!n && dist(p, [q.x, q.y]) < 0.005 && !C.baglantiBul(pl, h.id, k) && C.baglanti(pl, h.id, k, { tip: 'sembol', id: q.id, bp: 'c' }).ok) n++; }); }); q.l = no; q.lel = 1; });
    // yeni hattın ucu eski hattın gövdesindeyse T bağlantısı
    A.forEach(function (a) { if (a.tip !== 'hat') return; H.forEach(function (h) { [0, h.pts.length - 1].forEach(function (k) { if (dist(h.pts[k], a.p) > 0.005 || C.dugumBul(pl, h.id, k)) return; var an = pl.cad.hatlar.filter(function (x) { return H.indexOf(x) < 0 && x.linye && x.linye.no === no && C.polyYakin(x.pts, a.p).d < 0.005; })[0]; if (an) C.tBagla(pl, an.id, h.id, k, a.p); }); }); });
    if (!C.linyeOlcu(pl, no).panoBagli) uy.push('L' + no + ' henüz panoya bağlı değil: panodan bu hatta bir hat çizin');
    return { ok: true, no: no, yeni: yeni, sembol: semA.length, pano: pano, hatlar: H.map(function (h) { return h.id; }), uyari: uy.concat(uyarilar(pl, no)) };
  }

  // ------------------------------------------------------------------ tıklayarak linyeleme
  // L: semboller, no: var olan linye ya da null (yeni). Dönüş: { ok, no, yeni, say, ek (anahtar), uyari, msg }
  function tikla(pl, Mi, L, no) {
    var uy = [], bag = L.filter(function (q) { return bagliMi(pl, q) && q.l !== no; }); L = L.filter(function (q) { return bag.indexOf(q) < 0 && linyelenir(q); });
    if (bag.length) uy.push(bag.length + ' sembol elle çizilmiş hatta bağlı, atlandı (önce hattı silin)'); if (!L.length) return { ok: false, msg: uy[0] || 'Linyelenecek sembol seçilmedi' };
    var yeni = !(no > 0); if (yeni) no = enBuyuk(pl) + 1; var elle = !yeni && manuelMi(pl, no), ilk = L.filter(function (q) { return q.l !== no || (elle && !bagliMi(pl, q)); });
    L.forEach(function (q) { if (!elle) q.l = no; q.lel = 1; }); var ek = elle ? [] : anahtarEsle(pl, Mi, L);
    // lamba, elle çizilmiş linyeye anahtarı üzerinden bağlanır: önce anahtar hatta, sonra düz lamba hattı
    var esi = function (q) { if (!Mi || !Dz() || pl.stil !== 'proje' || !tavanLamba(q)) return null; try { var S = pl.semboller, i = S.indexOf(q), a = Dz().anahtarDagit(pl, Mi).A.filter(function (z) { return z.lam.indexOf(i) >= 0 && z.sem.length; })[0]; return a ? S[a.sem[0]] : null; } catch (e) { return null; } };
    var bagla = function (q) { var a = esi(q); if (!a || (bagliMi(pl, a) && a.l !== no)) return hattaBagla(pl, Mi, q, no); if (!bagliMi(pl, a)) { delete a.l; if (!hattaBagla(pl, Mi, a, no)) return false; ek.push(a); } return cizimUygula(pl, Mi, [[a.x, a.y], [q.x, q.y]], { tol: 0.05, hedef: no }).ok && bagliMi(pl, q); };
    if (elle) ilk.slice().forEach(function (q) { if (bagliMi(pl, q)) return; delete q.l; if (!bagla(q)) { q.l = no; uy.push((Kt().TUR[q.t] || {}).ad + ' hatta bağlanamadı: "Hat çiz" ile bağlayın'); } });
    return { ok: true, no: no, yeni: yeni, say: L.length, ek: ek.length, uyari: uy.concat(uyarilar(pl, no)) };
  }
  // elle çizilmiş linyeye sembol ekleme: en yakın hat noktasından duvar kenarı yolu (motorun serbest güzergâhı), sonra aynı düzeltme
  function hattaBagla(pl, Mi, q, no) {
    var C = Cd(), n = nrm(q), p = n ? [q.x + n[0] * 0.15, q.y + n[1] * 0.15] : [q.x, q.y], A = []; pl.cad.hatlar.forEach(function (h) { if (!h.linye || h.linye.no !== no || h.lamba) return; var L = C.uzunluk(h.pts); for (var s = 0; s <= L + 0.49; s += 0.5) A.push(C.noktaBoy(h.pts, Math.min(s, L)).p); A.push(C.polyYakin(h.pts, p).p); });
    // arka arkaya sembol: linyenin hattı duvarın öbür yüzünden geçiyorsa duvar dik delinir
    if (n) { var ark = null, uz = [q.x - n[0] * 0.6, q.y - n[1] * 0.6]; pl.cad.hatlar.forEach(function (h) { if (!h.linye || h.linye.no !== no || h.lamba) return; for (var i = 1; i < h.pts.length; i++) { var k = C.segKesis([q.x, q.y], uz, h.pts[i - 1], h.pts[i]); if (k && (!ark || dist(k.p, [q.x, q.y]) < dist(ark, [q.x, q.y]))) ark = k.p; } h.pts.forEach(function (z) { if (C.segYakin([q.x, q.y], uz, z).d < 0.02 && (!ark || dist(z, [q.x, q.y]) < dist(ark, [q.x, q.y]))) ark = z; }); });
      if (ark && dist(ark, [q.x, q.y]) > 0.02) { var ra = cizimUygula(pl, Mi, [ark, [q.x, q.y]], { tol: 0.12, hedef: no, basHat: no }); if (ra.ok && bagliMi(pl, q)) return true; } }
    var yol = function (b) { if (!Mi) return [b, [q.x, q.y]]; try {   // aynı güzergâh motoru: başlangıç hat üzerindeki nokta, hedef yalnız bu sembol
        var sp = { id: '_lin', stil: pl.stil, profil: pl.profil, H: pl.H, pano: { x: r3(b[0]), y: r3(b[1]) }, semboller: [{ t: q.t, x: q.x, y: q.y, r: q.r, l: 1 }] }, l = Kt().linyeler(sp, {}, Mi)[0], P = parcalar(l).map(function (s) { return { a: s.a, b: s.b }; }); if (!P.length) return [b, [q.x, q.y]];
        var Y = yolla(P); if (Y.length !== 1) return null; var y = Y[0].pts; return dist(y[0], b) > dist(y[y.length - 1], b) ? y.slice().reverse() : y; } catch (e) { return null; } };
    var uzakP = A.filter(function (a) { return !pl.pano || dist(a, [pl.pano.x, pl.pano.y]) > 0.6; }); if (uzakP.length) A = uzakP;   // pano ağzından dal çıkmaz
    A = A.sort(function (a, b) { return dist(a, p) - dist(b, p); }).filter(function (a, i, X) { return !X.slice(0, i).some(function (z) { return dist(z, a) < 0.4; }); }).slice(0, 6);
    var en = null; A.forEach(function (b) { var y = yol(b); if (!y) return; var L = C.uzunluk(y) + 0.15 * y.length; if (!en || L < en.L) en = { L: L, b: b, y: y }; }); if (!en) return false;
    var ham = [en.b].concat(sadele(en.y).slice(1, -1), [[q.x, q.y]]), r = cizimUygula(pl, Mi, ham, { tol: 0.12, hedef: no, basHat: no }); return r.ok && bagliMi(pl, q);
  }
  // sembolü linyesinden çıkarır
  function cikar(pl, L) { var n = 0, at = 0; L.forEach(function (q) { if (bagliMi(pl, q)) { at++; return; } if (typeof q.l === 'number') n++; delete q.l; delete q.lel; }); return { say: n, atlanan: at }; }
  // elle çizilmiş hat silinince: kısa sembol bağlantıları da silinir, hattı kalmayan semboller linyesize döner
  function hatSil(pl, idler) {
    var C = Cd(), c = C.veri(pl), nolar = {}, tum = idler.slice(); idler.forEach(function (id) { var h = C.hatBul(pl, id); if (h && h.linye) nolar[h.linye.no] = 1; });
    var ilgili = {}, isle = function (set) { c.baglar.forEach(function (b) { if (b.hedef.tip === 'sembol' && set.indexOf(b.hat) >= 0) ilgili[b.hedef.id] = 1; }); }; isle(tum);
    var uclar = []; tum.forEach(function (id) { var h = C.hatBul(pl, id); if (h) uclar.push.apply(uclar, h.pts); });
    var r = C.sil(pl, tum), kisa = c.hatlar.filter(function (h) { return h.linye && nolar[h.linye.no] && h.linye.kitap && C.uzunluk(h.pts) <= 0.25 && c.baglar.some(function (b) { return b.hat === h.id && b.hedef.tip === 'sembol'; }) && [h.pts[0], h.pts[h.pts.length - 1]].some(function (p) { return uclar.some(function (u) { return dist(u, p) < 0.005; }) && !c.hatlar.some(function (x) { return x !== h && x.linye && x.linye.no === h.linye.no && C.polyYakin(x.pts, p).d < 0.005; }); }); }).map(function (h) { return h.id; });
    if (kisa.length) { isle(kisa); C.sil(pl, kisa); }
    var n = 0; pl.semboller.forEach(function (q) { if (ilgili[q.id] && !bagliMi(pl, q)) { delete q.l; delete q.lel; n++; } });
    Object.keys(nolar).forEach(function (no) { if (!manuelMi(pl, +no)) pl.semboller.forEach(function (q) { if (q.l === +no) { delete q.l; delete q.lel; n++; } }); }); r.linyesiz = n; return r;
  }
  // imlece en yakın linye (otomatik ya da elle)
  function hatBul(pl, Mi, p, tol) { var C = Cd(), en = null; cizgiler(pl, Mi, null).forEach(function (s) { if (s.no == null) return; var y = C.segYakin(s.a, s.b, p); if (y.d <= tol && (!en || y.d < en.d)) en = { d: y.d, no: s.no }; }); return en ? en.no : null; }

  var api = { linyesizler: linyesizler, linyelenir: linyelenir, uyarilar: uyarilar, otomatik: otomatik, tikla: tikla, cizimUygula: cizimUygula, duzelt: duzelt, tut: tut, elleCevir: elleCevir, hatSil: hatSil, cikar: cikar, hatBul: hatBul, manuelMi: manuelMi, bagliMi: bagliMi, anahtarEsle: anahtarEsle, sadele: sadele, yolla: yolla };
  if (nd) module.exports = api; else root.TuelsanLinye = api;
})(typeof window !== 'undefined' ? window : this);
