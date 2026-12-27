/* v239: paralel çizim (var olan linyenin yolunu izleme), hatları düzenleme (iç içe, kesişmesiz dizme) ve sembol çoğaltma yerleri. Saf modül. Koordinatlar metre. */
(function (root) {
  'use strict';
  var nd = typeof module !== 'undefined' && module.exports;
  function Kt() { return nd ? require('./kat.js') : root.TuelsanKat; }
  function Cd() { return nd ? require('./tesisat_cad.js') : root.TuelsanCad; }
  function Dz() { return nd ? require('./tesisat_duzen.js') : root.TuelsanDuzen; }
  function Ln() { return nd ? require('./linyele.js') : root.TuelsanLinye; }
  var SERIT = 0.05, YAKIN = 2.5;
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function key(p) { return Math.round(p[0] * 1000) + ',' + Math.round(p[1] * 1000); }

  // ------------------------------------------------------------------ 1) PARALEL ÇİZ
  // linyenin (lambasız) hat ağı: düğümler ve komşuluk
  function ag(pl, l) {
    var X = Ln(), P = [], N = {}; if (l.manuel) pl.cad.hatlar.forEach(function (h) { if (h.linye && h.linye.no === l.no && !h.lamba) for (var i = 1; i < h.pts.length; i++) P.push({ a: h.pts[i - 1], b: h.pts[i] }); }); else P = X.parcalar(l).filter(function (s) { return !s.d; }).map(function (s) { return { a: s.a, b: s.b }; });
    var S = []; X.yolla(P).forEach(function (y) { for (var i = 1; i < y.pts.length; i++) S.push([y.pts[i - 1], y.pts[i]]); });
    S.forEach(function (s) { var a = key(s[0]), b = key(s[1]), L = dist(s[0], s[1]); N[a] = N[a] || { p: s[0], k: {} }; N[b] = N[b] || { p: s[1], k: {} }; N[a].k[b] = L; N[b].k[a] = L; }); return { S: S, N: N };
  }
  function enYakin(G, p) { var C = Cd(), en = null; G.S.forEach(function (s) { var y = C.segYakin(s[0], s[1], p); if (!en || y.d < en.d - 1e-9) en = { d: y.d, p: [r3(y.p[0]), r3(y.p[1])], s: s }; }); return en; }
  // ağ üzerinde iki nokta arasındaki en kısa yol (kırık çizgi)
  function agYol(G, A, B) {
    var D = {}, on = {}, gor = {}, son = null; if (A.s === B.s) return [A.p, B.p]; A.s.forEach(function (p) { D[key(p)] = dist(p, A.p); });
    for (;;) { var u = null; Object.keys(D).forEach(function (k) { if (!gor[k] && (u == null || D[k] < D[u])) u = k; }); if (u == null) break; gor[u] = 1; Object.keys(G.N[u].k).forEach(function (v) { var d = D[u] + G.N[u].k[v]; if (D[v] == null || d < D[v] - 1e-9) { D[v] = d; on[v] = u; } }); }
    B.s.forEach(function (p) { var k = key(p); if (D[k] != null && (son == null || D[k] + dist(p, B.p) < D[son.k] + son.e)) son = { k: k, e: dist(p, B.p) }; }); if (!son) return null; var y = [B.p], z = son.k; while (z) { y.unshift(G.N[z].p); z = on[z]; } y.unshift(A.p); return Ln().sadele(y);
  }
  function ornekle(P, ad) { var o = []; for (var i = 1; i < P.length; i++) { var L = dist(P[i - 1], P[i]), n = Math.max(1, Math.ceil(L / ad)); for (var j = 0; j < n; j++) o.push([P[i - 1][0] + (P[i][0] - P[i - 1][0]) * j / n, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * j / n]); } o.push(P[P.length - 1]); return o; }
  function yolUzak(Y, p) { var C = Cd(), d = Infinity; for (var i = 1; i < Y.length; i++) d = Math.min(d, C.segYakin(Y[i - 1], Y[i], p).d); return d; }
  // çizilen noktaların değdiği semboller (yalnız kullanıcının bastıkları bağlanır)
  function basilan(pl, ham, tol) { var X = Ln(); return ham.map(function (p) { var en = null; (pl.semboller || []).forEach(function (q) { if (!X.linyelenir(q) || !q.id) return; var a = q.r != null ? q.r * Math.PI / 180 : null, d = Math.min(dist([q.x, q.y], p), a != null ? dist([q.x + Math.cos(a) * 0.15, q.y + Math.sin(a) * 0.15], p) : 9); if (d <= tol && (!en || d < en.d)) en = { d: d, q: q }; }); return en && en.q; }); }
  // izlenebilecek linyeler, çizilen yola yakınlık sırasıyla: [{ no, puan, yol, uzak }]
  function paralelAday(pl, Mi, ham, tol) {
    var sem = basilan(pl, ham, tol), kendi = {}, pn = pl.pano, out = []; if (ham.length < 2) return out; sem.forEach(function (q) { if (q && typeof q.l === 'number') kendi[q.l] = 1; });
    var panodan = pn && dist(ham[0], Cd().panoGeo(Cd().panolar(pl)[0]).merkez) <= Math.max(tol, 0.3) + 0.3;
    Kt().linyeler(pl, {}, Mi).forEach(function (l) {
      if (l.tur === 'bos' || kendi[l.no]) return; var G = ag(pl, l); if (!G.S.length) return; var A = enYakin(G, panodan ? [pn.x, pn.y] : ham[0]); if (!A || A.d > (panodan ? 0.6 : 1.5)) return;
      // ayrılma yeri: hatta uzak düşen ilk noktaya (ya da son sembole) en yakın yer
      var j = 0; for (var i = 1; i < ham.length; i++) if (enYakin(G, ham[i]).d <= 0.8) j = i; var kuy = ham.slice(j + 1), hdf = kuy[0] || ham[ham.length - 1], q0 = sem[kuy.length ? j + 1 : ham.length - 1], h1 = q0 && !kuy.length ? [q0.x, q0.y] : hdf, B = enYakin(G, h1), Y = agYol(G, A, B); if (!Y) return; var boy = Cd().uzunluk(Y); if (boy < 0.8) return;
      var O = ornekle(ham.slice(0, ham.length), 0.25), t = O.reduce(function (s, p) { return s + Math.min(4, yolUzak(Y.concat(kuy), p)); }, 0) / O.length, son = kuy.length ? dist(B.p, kuy[0]) : B.d, puan = t + son * 0.25; if (t > YAKIN) return;
      out.push({ no: l.no, puan: puan, yol: Y, uzak: t, kuyruk: kuy, boy: boy }); });
    return out.sort(function (a, b) { return a.puan - b.puan || a.no - b.no; });
  }
  // seçilen linyenin yolundan çizim noktaları; ara semboller yol üstündeki yerlerine girer, uzaktakiler sonra bağlanır
  function paralelHam(pl, ham, a, tol) {
    var sem = basilan(pl, ham, tol), Y = a.yol.slice(), kl = {}, sonra = [], n0 = ham.length - a.kuyruk.length, C = Cd(), ara = [], s0 = sem[ham.length - 1];
    for (var i = 0; i < n0; i++) { var q = sem[i]; if (!q || kl[q.id] || (i === n0 - 1 && !a.kuyruk.length)) continue; kl[q.id] = 1; var y = C.polyYakin(Y, [q.x, q.y]); if (y.d <= 0.7) ara.push({ s: y.s, p: [q.x, q.y] }); else sonra.push(q); }
    var cu = 0, P = []; Y.forEach(function (p, k) { if (k) cu += dist(Y[k - 1], p); P.push({ s: cu, p: p, ko: 1 }); }); ara.forEach(function (z) { P = P.filter(function (w, k) { return !(k && k < P.length - 1 && dist(w.p, z.p) < 0.02); }); P.push(z); }); P.sort(function (u, v) { return u.s - v.s; });
    var o = P.map(function (z) { return z.p; }); if (pl.pano && dist(o[0], [pl.pano.x, pl.pano.y]) < 0.6) o[0] = C.panoGeo(C.panolar(pl)[0]).merkez; a.kuyruk.forEach(function (p, k) { var q = sem[n0 + k]; o.push(q ? [q.x, q.y] : p); }); if (!a.kuyruk.length) o.push(s0 ? [s0.x, s0.y] : ham[ham.length - 1]);
    var izin = {}; sem.forEach(function (q) { if (q && sonra.indexOf(q) < 0) izin[q.id] = 1; }); return { ham: o.filter(function (p, k) { return !k || dist(p, o[k - 1]) > 0.004; }), izin: izin, sonra: sonra };
  }
  function paralelUygula(pl, Mi, ham, sira, tol) {
    var A = paralelAday(pl, Mi, ham, tol); if (!A.length) return { ok: false, yok: true, msg: 'Çizdiğiniz yolun yakınında izlenecek linye yok; normal çiziliyor' }; var a = A[sira % A.length], h = paralelHam(pl, ham, a, tol), r = Ln().cizimUygula(pl, Mi, h.ham, { tol: Math.max(0.12, Math.min(tol, 0.3)), izin: h.izin }); if (!r.ok) return r;
    if (h.sonra.length) { var r2 = Ln().tikla(pl, Mi, h.sonra, r.no); if (r2.ok) r.sembol += r2.say; r.uyari = r.uyari.concat(r2.uyari || []); } r.izlenen = a.no; r.aday = A.length; r.sira = sira % A.length; return r;
  }

  // ------------------------------------------------------------------ 2) HATLARI DÜZENLE
  // Güzergâh ve bağlantılar aynı kalır; yalnız paralel parçaların şeridi (5 cm) değişir. Amaç: kesişme ve üst üste binme en az.
  function zincirler(H) {   // aynı doğrultuda uç uca giden parçalar tek zincir
    var Z = []; H.forEach(function (h, hi) { if (h.lamba) return; for (var i = 1; i < h.pts.length; i++) { var a = h.pts[i - 1], b = h.pts[i], k = Math.abs(a[0] - b[0]) < 0.004 ? 0 : Math.abs(a[1] - b[1]) < 0.004 ? 1 : -1; if (k < 0 || dist(a, b) < 0.004) continue; Z.push({ no: h.no, k: k, c: a[k], lo: Math.min(a[1 - k], b[1 - k]), hi: Math.max(a[1 - k], b[1 - k]), u: [[hi, i - 1], [hi, i]] }); } });
    for (var dg = true; dg;) { dg = false; for (var m = 0; m < Z.length && !dg; m++) for (var n = m + 1; n < Z.length; n++) { var u = Z[m], v = Z[n]; if (u.no === v.no && u.k === v.k && Math.abs(u.c - v.c) < 0.004 && u.lo <= v.hi + 0.004 && v.lo <= u.hi + 0.004) { u.lo = Math.min(u.lo, v.lo); u.hi = Math.max(u.hi, v.hi); u.u = u.u.concat(v.u); Z.splice(n, 1); dg = true; break; } } }
    return Z;
  }
  function olc(H, pl) {   // çizimde görünen kesişme ve binme sayısı (rapor)
    var S = [], C = Cd(), k = 0, b = 0, Q = pl ? Ln().duvarSem(pl) : []; H.forEach(function (h) { if (h.lamba) return; for (var i = 1; i < h.pts.length; i++) if (!Ln().sapMi(h.pts[i - 1], h.pts[i], Q)) S.push({ no: h.no, a: h.pts[i - 1], b: h.pts[i] }); });
    for (var i = 0; i < S.length; i++) for (var j = i + 1; j < S.length; j++) { var p = S[i], q = S[j]; if (p.no === q.no) continue; var e = Math.abs(p.a[0] - p.b[0]) < 0.004 ? 0 : 1; if (Math.abs(q.a[e] - q.b[e]) < 0.004 && Math.abs(p.a[e] - p.b[e]) < 0.004) { if (Math.abs(p.a[e] - q.a[e]) < 0.03 && Math.min(Math.max(p.a[1 - e], p.b[1 - e]), Math.max(q.a[1 - e], q.b[1 - e])) - Math.max(Math.min(p.a[1 - e], p.b[1 - e]), Math.min(q.a[1 - e], q.b[1 - e])) > 0.05) b++; } else if (C.segKesis(p.a, p.b, q.a, q.b)) k++; }
    var G = {}; H.forEach(function (h) { for (var i = 1; i < h.pts.length; i++) (G[h.no] = G[h.no] || []).push([h.pts[i - 1], h.pts[i], h.lamba]); }); var sap = 0; Q.forEach(function (q) { if (G[q.no]) Object.keys(G).forEach(function (n) { if (+n !== q.no) sap += Ln().onKes([q], G[q.no], G[n]); }); }); return { kesisme: k, binme: b, sap: sap };
  }
  function modelden(pl) { return pl.cad.hatlar.filter(function (h) { return h.linye && h.linye.kitap; }).map(function (h) { return { id: h.id, no: h.linye.no, lamba: !!h.lamba, pts: h.pts.map(function (p) { return p.slice(); }) }; }); }
  function duzenle(pl, Mi, o) {
    o = o || {}; Ln().hepsiniCevir(pl, Mi, null); var C = Cd(), H = modelden(pl); if (!H.length) return { ok: false, msg: 'Düzenlenecek hat yok' };
    var once = olc(H, pl), QS = {}, duv = Mi ? Kt().duvarlar(Mi) : [], bagN = {}, panoB = {}, pn = pl.pano, bas = Date.now(), sure = o.sure || 4000;
    pl.cad.baglar.forEach(function (b) { bagN[b.hat + '|' + b.k] = b.hedef.tip; if (b.hedef.tip === 'pano') panoB[b.hat + '|' + b.k] = b; }); var dug = {}; pl.cad.dugumler.forEach(function (d) { d.dallar.forEach(function (x) { dug[x.hat + '|' + x.k] = d; }); });
    var Z = zincirler(H); Z.forEach(function (z) { z.c0 = z.c; z.sabit = z.u.some(function (u) { return bagN[H[u[0]].id + '|' + u[1]] === 'sembol'; }); z.pano = z.u.some(function (u) { return panoB[H[u[0]].id + '|' + u[1]]; }); z.uc = {}; });
    // zincir noktaları: zincire dokunan dik parçaların uçları da birlikte gider
    Z.forEach(function (z) { z.P = []; H.forEach(function (h, hi) { if (h.no !== z.no) return; h.pts.forEach(function (p, i) { if (Math.abs(p[z.k] - z.c) < 0.004 && p[1 - z.k] > z.lo - 0.004 && p[1 - z.k] < z.hi + 0.004) z.P.push([hi, i]); }); }); if (z.P.some(function (u) { return bagN[H[u[0]].id + '|' + u[1]] === 'sembol'; })) z.sabit = true; });
    var T = null, y0 = 0; if (pn) { var G = C.panoGeo(pn); T = G.t; y0 = Ln().panoYari(pl) - 0.02; }
    var SEG = {}; var segle = function (no) { var S = []; H.forEach(function (h) { if (h.no !== no) return; for (var i = 1; i < h.pts.length; i++) if (dist(h.pts[i - 1], h.pts[i]) > 0.002) S.push([h.pts[i - 1], h.pts[i], h.lamba, !h.lamba && Ln().sapMi(h.pts[i - 1], h.pts[i], QS[no] = QS[no] || Ln().duvarSem(pl, no))]); }); return SEG[no] = S; }, nolar = Object.keys(H.reduce(function (t, h) { t[h.no] = 1; return t; }, {})).map(Number); nolar.forEach(segle); nolar.forEach(function (n) { QS[n] = QS[n] || []; });
    var cift = function (A, B) { var t = 0; for (var i = 0; i < A.length; i++) for (var j = 0; j < B.length; j++) { var p = A[i], q = B[j]; if (Math.max(p[0][0], p[1][0]) < Math.min(q[0][0], q[1][0]) - 0.05 || Math.max(q[0][0], q[1][0]) < Math.min(p[0][0], p[1][0]) - 0.05 || Math.max(p[0][1], p[1][1]) < Math.min(q[0][1], q[1][1]) - 0.05 || Math.max(q[0][1], q[1][1]) < Math.min(p[0][1], p[1][1]) - 0.05) continue;
      if (!p[2] && !q[2]) { var e = Math.abs(p[0][0] - p[1][0]) < 0.004 ? 0 : 1; if (Math.abs(q[0][e] - q[1][e]) < 0.004 && Math.abs(p[0][e] - p[1][e]) < 0.004) { var or = Math.min(Math.max(p[0][1 - e], p[1][1 - e]), Math.max(q[0][1 - e], q[1][1 - e])) - Math.max(Math.min(p[0][1 - e], p[1][1 - e]), Math.min(q[0][1 - e], q[1][1 - e])); if (or > 0.02 && Math.abs(p[0][e] - q[0][e]) < SERIT * 0.7) t += 3 + or * 6; continue; } }
      if (p[2] && q[2] || p[3] || q[3]) continue; if (C.segKesis(p[0], p[1], q[0], q[1])) t += p[2] || q[2] ? 0.3 : 2; } return t; };
    var tek = function (no) { return Z.reduce(function (t, z) { if (z.no !== no) return t; var d = Math.abs(z.c - z.c0); t += d * (0.4 + 0.12 * Math.min(6, z.hi - z.lo)); if (z.dw != null && d > 0.001 && z.hi - z.lo > 0.3) { var yn = z.c0 > z.dw ? 1 : -1, v = (z.c - z.dw) * yn, ara = Z.reduce(function (m, q) { if (q === z || q.k !== z.k) return m; var w = (q.c - z.dw) * yn; return w > 0.02 && w < v - 0.01 && Math.min(q.hi, z.hi) - Math.max(q.lo, z.lo) > 0.3 ? m + 1 : m; }, 0), faz = v - Math.max(z.v0, 0.1 + ara * SERIT); if (faz > 0.01) t += faz * Math.min(6, z.hi - z.lo) * 5 + 0.3; }   // hat duvardan boş yere uzaklaşmaz
       if (z.hi - z.lo > 0.15) for (var i = 0; i < z.W.length; i++) if (Math.abs(z.W[i][0] - z.c) < 0.04 && Math.min(z.W[i][2], z.hi) - Math.max(z.W[i][1], z.lo) > 0.1) t += 4; return t; }, 0) + SEG[no].reduce(function (t, s) { return t + dist(s[0], s[1]) * 0.05 + (!s[2] && Ln().govdeden(pl, s[0], s[1]) ? 5 : 0); }, 0); };
    Z.forEach(function (z) { z.W = duv.filter(function (w) { return Math.abs(w[z.k] - w[2 + z.k]) < 0.01 && Math.abs(w[z.k] - z.c0) < 1; }).map(function (w) { return [w[z.k], Math.min(w[1 - z.k], w[3 - z.k]), Math.max(w[1 - z.k], w[3 - z.k])]; }); z.dw = null; z.W.forEach(function (w) { var u = Math.abs(w[0] - z.c0); if (u < 0.6 && Math.min(w[2], z.hi) - Math.max(w[1], z.lo) > (z.hi - z.lo) * 0.3 && (z.dw == null || u < Math.abs(z.dw - z.c0))) z.dw = w[0]; }); z.v0 = z.dw == null ? 0 : Math.min(0.1, Math.abs(z.dw - z.c0)); });
    var bedel = function (nn) { var t = 0; nn.forEach(function (a, i) { t += tek(a); nolar.forEach(function (b) { if (b === a || nn.indexOf(b) >= 0 && nn.indexOf(b) < i) return; t += cift(SEG[a], SEG[b]) + 0.8 * (Ln().onKes(QS[a], SEG[a], SEG[b]) + Ln().onKes(QS[b], SEG[b], SEG[a])); }); }); return t; };
    var uygun = function (z, c) { if (z.sabit) return Math.abs(c - z.c) < 0.0005; if (Math.abs(c - z.c0) > 0.45) return false; if (z.pano) { if (!T || Math.abs(T[z.k]) < 0.9 || Math.abs((c - pn[z.k ? 'y' : 'x']) * T[z.k]) > y0) return false; } var lo = Math.min(c, z.c0), hi = Math.max(c, z.c0); return !z.W.some(function (w) { return w[0] > lo + 0.001 && w[0] < hi - 0.001 && Math.min(w[2], z.hi) - Math.max(w[1], z.lo) > 0.05; }); };
    var koy = function (z, c) { z.P.forEach(function (u) { H[u[0]].pts[u[1]][z.k] = c; }); z.c = c; }, aralik = function (no) { Z.forEach(function (z) { if (z.no !== no) return; var a = Infinity, b = -Infinity; z.P.forEach(function (u) { var v = H[u[0]].pts[u[1]][1 - z.k]; a = Math.min(a, v); b = Math.max(b, v); }); z.lo = a; z.hi = b; }); };
    var dene = function (L) {   // [[zincir, yeni c]…]: iyileşirse kalır
      for (var i = 0; i < L.length; i++) if (!uygun(L[i][0], L[i][1])) return false; var nn = []; L.forEach(function (x) { if (nn.indexOf(x[0].no) < 0) nn.push(x[0].no); }); var e = bedel(nn), es = L.map(function (x) { return x[0].c; }); L.forEach(function (x) { koy(x[0], r3(x[1])); }); nn.forEach(function (n) { aralik(n); segle(n); }); if (bedel(nn) < e - 1e-4) return true; L.forEach(function (x, j) { koy(x[0], es[j]); }); nn.forEach(function (n) { aralik(n); segle(n); }); return false; };
    var yan = function (a, b, t) { return a.k === b.k && Math.abs(a.c - b.c) < t && Math.min(a.hi, b.hi) - Math.max(a.lo, b.lo) > -0.12; }, doldu = function () { return Date.now() - bas > sure; }, tur = 0;
    for (var iyi = true; iyi && tur < 25 && !doldu(); tur++) { iyi = false;
      for (var i = 0; i < Z.length && !doldu(); i++) { var z = Z[i]; if (z.sabit) continue; for (var m = 1; m <= 8; m++) { if (dene([[z, z.c + m * SERIT]]) || dene([[z, z.c - m * SERIT]])) { iyi = true; m = 0; if (doldu()) break; } } }
      // iki linyenin yan yana gittiği yerlerde sırayı değiştir: tek yerde, art arda birkaç yerde ya da hepsinde
      for (var a = 0; a < nolar.length && !doldu(); a++) for (var b = a + 1; b < nolar.length && !doldu(); b++) { var CF = []; Z.forEach(function (u) { if (u.no !== nolar[a]) return; Z.forEach(function (v) { if (v.no === nolar[b] && yan(u, v, 0.35)) CF.push([u, v]); }); }); if (CF.length > 8) CF = CF.slice(0, 8); for (var n = CF.length; n >= 1; n--) for (var s = 0; s + n <= CF.length; s++) { var L = [], kul = []; CF.slice(s, s + n).forEach(function (x) { if (kul.indexOf(x[0]) >= 0 || kul.indexOf(x[1]) >= 0) return; kul.push(x[0], x[1]); L.push([x[0], x[1].c], [x[1], x[0].c]); }); if (L.length && dene(L)) iyi = true; }
        // bir linyeyi öbürünün dışına al: yan yana gittiği bütün parçalarda aynı yönde
        [0, 1].forEach(function (w) { [1, -1].forEach(function (y) { var L2 = [], k2 = []; CF.forEach(function (x) { var u = x[w], v = x[1 - w]; if (k2.indexOf(u) >= 0) return; k2.push(u); L2.push([u, v.c + (v.c - u.c || SERIT) * 0 + y * SERIT * (u.c > v.c ? 1 : -1)]); }); if (L2.length > 1 && dene(L2)) iyi = true; }); }); }
    }
    // sonucu plana yaz
    var degisen = {}; Z.forEach(function (z) { if (Math.abs(z.c - z.c0) > 0.0005) degisen[z.no] = 1; }); var sonra = olc(H, pl), top = function (z) { return z.kesisme + z.binme * 2 + z.sap * 0.4; };
    if (top(sonra) >= top(once) - 1e-6 || !Object.keys(degisen).length) return { ok: true, degisen: 0, once: once, sonra: once };
    H.forEach(function (h) { C.hatBul(pl, h.id).pts = h.pts; });
    pl.cad.baglar.forEach(function (b) { if (b.hedef.tip !== 'pano') return; var h = C.hatBul(pl, b.hat), q = b.hedef.id === 'ana' ? pn : pl.cad.panolar.filter(function (x) { return x.id === b.hedef.id; })[0]; if (!h || !q || !h.linye || !degisen[h.linye.no]) return; var bp = (q.bp || []).filter(function (x) { return x.id === b.hedef.bp; })[0], G2 = C.panoGeo(q), p = h.pts[b.k]; if (bp) bp.u = r3((p[0] - G2.merkez[0]) * G2.t[0] + (p[1] - G2.merkez[1]) * G2.t[1]); });
    pl.cad.dugumler.forEach(function (d) { d.dallar.forEach(function (x) { var h = C.hatBul(pl, x.hat); if (h && h.linye && degisen[h.linye.no]) { d.x = h.pts[x.k][0]; d.y = h.pts[x.k][1]; } }); }); pl.cad.hatlar.forEach(function (h) { if (h.linye && degisen[h.linye.no]) delete h.linye.oto; });
    return { ok: true, degisen: Object.keys(degisen).length, once: once, sonra: sonra, tur: tur };
  }

  // ------------------------------------------------------------------ 3) ÇOĞALT
  // kaynak sembolden imleç yönünde, duvar boyunca. o: { adet, aralik } sabit aralık | { adet, bol: true } imlece kadar eşit böl. Dönüş: { yer: [{x, y, r}], atlanan }
  function cogalt(pl, Mi, q, w, o) {
    var n = q.r == null || q.r === '' ? null : [Math.cos(q.r * Math.PI / 180), Math.sin(q.r * Math.PI / 180)], u, adet = Math.max(1, Math.min(50, Math.round(o.adet) || 1)); if (n) u = [-n[1], n[0]]; else u = Math.abs(w[0] - q.x) >= Math.abs(w[1] - q.y) ? [1, 0] : [0, 1];
    var t = (w[0] - q.x) * u[0] + (w[1] - q.y) * u[1]; if (Math.abs(t) < 0.05) return { yer: [], atlanan: 0 }; if (t < 0) { u = [-u[0], -u[1]]; t = -t; } var ar = o.bol ? t / adet : Math.max(0.1, o.aralik || 1.5), out = [], at = 0, D = Mi && Dz() ? Dz().kapilar(Mi) : [], K = Kt();
    var duvarda = function (x, y) { if (!n || !Mi) return true; return K.duvarlar(Mi).some(function (d) { var L = d[4], s = ((x - d[0]) * (d[2] - d[0]) + (y - d[1]) * (d[3] - d[1])) / (L * L), px = d[0] + (d[2] - d[0]) * s, py = d[1] + (d[3] - d[1]) * s; return s > -0.02 / L && s < 1 + 0.02 / L && Math.hypot(px - x, py - y) < 0.06 && Math.abs((d[2] - d[0]) / L * n[0] + (d[3] - d[1]) / L * n[1]) < 0.1; }); }, bosK = duvarda(q.x, q.y);
    for (var i = 1; i <= adet; i++) { var x = r3(q.x + u[0] * ar * i), y = r3(q.y + u[1] * ar * i); if ((bosK && !duvarda(x, y)) || (n && D.some(function (d) { return Math.hypot(d.x - x, d.y - y) < d.w / 2 + 0.1; })) || (Mi && (x < 0 || y < 0 || x > Mi.W || y > Mi.H)) || pl.semboller.some(function (z) { return z !== q && Math.hypot(z.x - x, z.y - y) < 0.2; })) { at++; continue; } out.push({ x: x, y: y, r: q.r }); }
    return { yer: out, atlanan: at, aralik: ar };
  }
  var api = { paralelAday: paralelAday, paralelUygula: paralelUygula, paralelHam: paralelHam, duzenle: duzenle, olc: olc, modelden: modelden, cogalt: cogalt };
  if (nd) module.exports = api; else root.TuelsanLinyeDuzen = api;
})(typeof window !== 'undefined' ? window : this);
