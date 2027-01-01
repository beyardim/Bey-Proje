/* v239: paralel çizim (var olan linyenin yolunu izleme), hatları düzenleme (iç içe, kesişmesiz dizme) ve sembol çoğaltma yerleri. Saf modül. Koordinatlar metre. */
(function (root) {
  'use strict';
  var nd = typeof module !== 'undefined' && module.exports;
  function Kt() { return nd ? Kt.m || (Kt.m = require('./kat.js')) : root.TuelsanKat; }
  function Cd() { return nd ? Cd.m || (Cd.m = require('./tesisat_cad.js')) : root.TuelsanCad; }
  function Dz() { return nd ? Dz.m || (Dz.m = require('./tesisat_duzen.js')) : root.TuelsanDuzen; }
  function Ln() { return nd ? Ln.m || (Ln.m = require('./linyele.js')) : root.TuelsanLinye; }
  var SERIT = 0.05, ARA_ = 0.1, YAKIN = 2.5;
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
    var y0 = anlik(pl), A = paralelAday(pl, Mi, ham, tol); if (!A.length) return { ok: false, yok: true, msg: 'Çizdiğiniz yolun yakınında izlenecek linye yok; normal çiziliyor' }; var a = A[sira % A.length], h = paralelHam(pl, ham, a, tol), r = Ln().cizimUygula(pl, Mi, h.ham, { tol: Math.max(0.12, Math.min(tol, 0.3)), izin: h.izin }); if (!r.ok) return r;
    if (h.sonra.length) { var r2 = Ln().tikla(pl, Mi, h.sonra, r.no); if (r2.ok) r.sembol += r2.say; r.uyari = r.uyari.concat(r2.uyari || []); } r = icindenCek(pl, Mi, y0, r); r.pSira = panoSirala(pl, Mi).degisen; r.izlenen = a.no; r.aday = A.length; r.sira = sira % A.length; return r;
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
  function modelden(pl) { return pl.cad.hatlar.filter(function (h) { return h.linye && h.linye.kitap; }).map(function (h) { return { id: h.id, no: h.linye.no, lamba: !!h.lamba, sap: h.sap, pts: h.pts.map(function (p) { return p.slice(); }) }; }); }
  function seritDiz(pl, Mi, o) {
    o = o || {}; Ln().hepsiniCevir(pl, Mi, null); var C = Cd(), H = modelden(pl); if (!H.length) return { ok: false, msg: 'Düzenlenecek hat yok' };
    var once = olc(H, pl), QS = {}, duv = Mi ? Kt().duvarlar(Mi) : [], bagN = {}, panoB = {}, pn = pl.pano, bas = Date.now(), sure = o.sure || 4000;
    pl.cad.baglar.forEach(function (b) { bagN[b.hat + '|' + b.k] = b.hedef.tip; if (b.hedef.tip === 'pano') panoB[b.hat + '|' + b.k] = b; }); var dug = {}; pl.cad.dugumler.forEach(function (d) { d.dallar.forEach(function (x) { dug[x.hat + '|' + x.k] = d; }); });
    var Z = zincirler(H); Z.forEach(function (z) { z.c0 = z.c; z.sabit = z.u.some(function (u) { return bagN[H[u[0]].id + '|' + u[1]] === 'sembol'; }); z.pano = z.u.some(function (u) { return panoB[H[u[0]].id + '|' + u[1]]; }); z.uc = {}; });
    // zincir noktaları: zincire dokunan dik parçaların uçları da birlikte gider
    Z.forEach(function (z) { z.P = []; H.forEach(function (h, hi) { if (h.no !== z.no) return; h.pts.forEach(function (p, i) { if (Math.abs(p[z.k] - z.c) < 0.004 && p[1 - z.k] > z.lo - 0.004 && p[1 - z.k] < z.hi + 0.004) z.P.push([hi, i]); }); }); if (z.P.some(function (u) { return bagN[H[u[0]].id + '|' + u[1]] === 'sembol'; })) z.sabit = true; });
    var T = null, y0 = 0; if (pn) { var G = C.panoGeo(pn); T = G.t; y0 = Ln().panoYari(pl) - 0.02; }
    var SEG = {}, CB = new WeakMap(), kutula = function (S) { var B = [Infinity, -Infinity, Infinity, -Infinity]; S.forEach(function (s) { s[4] = Math.min(s[0][0], s[1][0]); s[5] = Math.max(s[0][0], s[1][0]); s[6] = Math.min(s[0][1], s[1][1]); s[7] = Math.max(s[0][1], s[1][1]); if (s[4] < B[0]) B[0] = s[4]; if (s[5] > B[1]) B[1] = s[5]; if (s[6] < B[2]) B[2] = s[6]; if (s[7] > B[3]) B[3] = s[7]; }); S.kutu = B; };
    // parçaların uçları yerinde değişir (koy): kutu ve ikili bedel, linyenin SEG dizisi yenilenene kadar geçerlidir
    var segle = function (no) { var S = []; H.forEach(function (h) { if (h.no !== no) return; for (var i = 1; i < h.pts.length; i++) if (dist(h.pts[i - 1], h.pts[i]) > 0.002) S.push([h.pts[i - 1], h.pts[i], h.lamba, !h.lamba && Ln().sapMi(h.pts[i - 1], h.pts[i], QS[no] = QS[no] || Ln().duvarSem(pl, no))]); }); kutula(S); return SEG[no] = S; }, nolar = Object.keys(H.reduce(function (t, h) { t[h.no] = 1; return t; }, {})).map(Number); nolar.forEach(segle); nolar.forEach(function (n) { QS[n] = QS[n] || []; });
    var cift = function (A, B) { var t = 0, U = A.kutu, V = B.kutu; if (U[1] < V[0] - 0.05 || V[1] < U[0] - 0.05 || U[3] < V[2] - 0.05 || V[3] < U[2] - 0.05) return 0; for (var i = 0; i < A.length; i++) for (var j = 0; j < B.length; j++) { var p = A[i], q = B[j]; if (p[5] < q[4] - 0.05 || q[5] < p[4] - 0.05 || p[7] < q[6] - 0.05 || q[7] < p[6] - 0.05) continue;
      if (!p[2] && !q[2]) { var e = Math.abs(p[0][0] - p[1][0]) < 0.004 ? 0 : 1; if (Math.abs(q[0][e] - q[1][e]) < 0.004 && Math.abs(p[0][e] - p[1][e]) < 0.004) { var or = Math.min(Math.max(p[0][1 - e], p[1][1 - e]), Math.max(q[0][1 - e], q[1][1 - e])) - Math.max(Math.min(p[0][1 - e], p[1][1 - e]), Math.min(q[0][1 - e], q[1][1 - e])); if (or > 0.02 && Math.abs(p[0][e] - q[0][e]) < SERIT * 0.7) t += 3 + or * 6; continue; } }
      if (p[2] && q[2] || p[3] || q[3]) continue; if (C.segKesis(p[0], p[1], q[0], q[1])) t += p[2] || q[2] ? 0.3 : 2; } return t; };
    var ikili = function (a, b) { var A = SEG[a], B = SEG[b], m = CB.get(A), v; if (!m) CB.set(A, m = new Map()); v = m.get(B); if (v === undefined) m.set(B, v = cift(A, B) + 0.8 * (Ln().onKes(QS[a], A, B) + Ln().onKes(QS[b], B, A))); return v; };
    var tek = function (no) { return Z.reduce(function (t, z) { if (z.no !== no) return t; var d = Math.abs(z.c - z.c0); t += d * (0.4 + 0.12 * Math.min(6, z.hi - z.lo)); if (z.dw != null && d > 0.001 && z.hi - z.lo > 0.3) { var yn = z.c0 > z.dw ? 1 : -1, v = (z.c - z.dw) * yn, ara = Z.reduce(function (m, q) { if (q === z || q.k !== z.k) return m; var w = (q.c - z.dw) * yn; return w > 0.02 && w < v - 0.01 && Math.min(q.hi, z.hi) - Math.max(q.lo, z.lo) > 0.3 ? m + 1 : m; }, 0), faz = v - Math.max(z.v0, 0.1 + ara * SERIT); if (faz > 0.01) t += faz * Math.min(6, z.hi - z.lo) * 5 + 0.3; }   // hat duvardan boş yere uzaklaşmaz
       if (z.hi - z.lo > 0.15) for (var i = 0; i < z.W.length; i++) if (Math.abs(z.W[i][0] - z.c) < 0.04 && Math.min(z.W[i][2], z.hi) - Math.max(z.W[i][1], z.lo) > 0.1) t += 4; return t; }, 0) + SEG[no].reduce(function (t, s) { return t + dist(s[0], s[1]) * 0.05 + (!s[2] && Ln().govdeden(pl, s[0], s[1], y0) ? 5 : 0); }, 0); };
    Z.forEach(function (z) { z.W = duv.filter(function (w) { return Math.abs(w[z.k] - w[2 + z.k]) < 0.01 && Math.abs(w[z.k] - z.c0) < 1; }).map(function (w) { return [w[z.k], Math.min(w[1 - z.k], w[3 - z.k]), Math.max(w[1 - z.k], w[3 - z.k])]; }); z.dw = null; z.W.forEach(function (w) { var u = Math.abs(w[0] - z.c0); if (u < 0.6 && Math.min(w[2], z.hi) - Math.max(w[1], z.lo) > (z.hi - z.lo) * 0.3 && (z.dw == null || u < Math.abs(z.dw - z.c0))) z.dw = w[0]; }); z.v0 = z.dw == null ? 0 : Math.min(0.1, Math.abs(z.dw - z.c0)); });
    var bedel = function (nn) { var t = 0; nn.forEach(function (a, i) { t += tek(a); nolar.forEach(function (b) { if (b === a || nn.indexOf(b) >= 0 && nn.indexOf(b) < i) return; t += ikili(a, b); }); }); return t; };
    var uygun = function (z, c) { if (z.sabit) return Math.abs(c - z.c) < 0.0005; if (Math.abs(c - z.c0) > 0.45) return false; if (z.pano) { if (!T || Math.abs(T[z.k]) < 0.9 || Math.abs((c - pn[z.k ? 'y' : 'x']) * T[z.k]) > y0) return false; } var lo = Math.min(c, z.c0), hi = Math.max(c, z.c0); return !z.W.some(function (w) { return w[0] > lo + 0.001 && w[0] < hi - 0.001 && Math.min(w[2], z.hi) - Math.max(w[1], z.lo) > 0.05; }); };
    var koy = function (z, c) { z.P.forEach(function (u) { H[u[0]].pts[u[1]][z.k] = c; }); z.c = c; }, aralik = function (no) { Z.forEach(function (z) { if (z.no !== no) return; var a = Infinity, b = -Infinity; z.P.forEach(function (u) { var v = H[u[0]].pts[u[1]][1 - z.k]; a = Math.min(a, v); b = Math.max(b, v); }); z.lo = a; z.hi = b; }); };
    var dene = function (L) {   // [[zincir, yeni c]…]: iyileşirse kalır
      for (var i = 0; i < L.length; i++) if (!uygun(L[i][0], L[i][1])) return false; var nn = []; L.forEach(function (x) { if (nn.indexOf(x[0].no) < 0) nn.push(x[0].no); }); var e = bedel(nn), es = L.map(function (x) { return x[0].c; }), eS = nn.map(function (n) { return SEG[n]; }); L.forEach(function (x) { koy(x[0], r3(x[1])); }); nn.forEach(function (n) { aralik(n); segle(n); }); if (bedel(nn) < e - 1e-4) return true; L.forEach(function (x, j) { koy(x[0], es[j]); }); nn.forEach(function (n, j) { aralik(n); SEG[n] = eS[j]; }); return false; };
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

  // v240: çizimin kusur dökümü. ters: uzun hat duvardan, kısa hat duvara yakın; kirik: düz gidebilecekken yapılan küçük basamak; duvar: duvar çizgisi üstünde ya da duvarın içinde boyuna giden hat (m); govde: pano içinden geçen parça
  function kusur(pl, Mi) {
    var X = Ln(), H = modelden(pl), o = olc(H, pl), Z = zincirler(H), pn = pl.pano, Q = X.duvarSem(pl), duv = Mi ? Kt().duvarlar(Mi) : []; o.ters = 0; o.kirik = 0; o.duvar = 0; o.govde = 0; o.boy = 0;
    var isikNo = {}; pl.cad.hatlar.forEach(function (h) { if (h.linye && h.linye.tur === 'isik') isikNo[h.linye.no] = 1; });   // v243: aydınlatma linyesi en az kesildiği şeritte durur, uzunluk sırasına girmez
    var yakinP = function (a, b) { return pn && Cd().segYakin(a, b, [pn.x, pn.y]).d < 0.9; }, uclar = function (z) { var a = [0, 0], b = [0, 0]; a[z.k] = b[z.k] = z.c; a[1 - z.k] = z.lo; b[1 - z.k] = z.hi; return [a, b]; };
    H.forEach(function (h) { for (var i = 1; i < h.pts.length; i++) { var a = h.pts[i - 1], b = h.pts[i]; if (h.lamba) continue; o.boy += dist(a, b); if (X.govdeden(pl, a, b)) o.govde++; }
      for (var j = 2; j < h.pts.length - 1; j++) { var p = h.pts[j - 1], q = h.pts[j], u = h.pts[j - 2], v = h.pts[j + 1], L = dist(p, q); if (h.lamba || L > 0.36 || L < 0.004 || dist(u, p) < 0.02 || dist(q, v) < 0.02 || yakinP(p, q)) continue; if (((p[0] - u[0]) * (v[0] - q[0]) + (p[1] - u[1]) * (v[1] - q[1])) / (dist(u, p) * dist(q, v)) > 0.95) o.kirik++; } });
    // hattın iki yanındaki duvar çizgileri (duvar içinde mi) ve en yakın duvar yüzü
    Z = Z.filter(function (z) { var e = uclar(z); return z.hi - z.lo > 0.25 && !yakinP(e[0], e[1]) && !X.sapMi(e[0], e[1], Q); }); Z.forEach(function (z) { var W = duv.filter(function (w) { return Math.abs(w[z.k] - w[2 + z.k]) < 0.01 && Math.abs(w[z.k] - z.c) < 0.6; }).map(function (w) { return { c: w[z.k], lo: Math.max(z.lo, Math.min(w[1 - z.k], w[3 - z.k])), hi: Math.min(z.hi, Math.max(w[1 - z.k], w[3 - z.k])) }; }).filter(function (w) { return w.hi - w.lo > 0.1; });
      z.dw = null; W.forEach(function (w) { if (w.hi - w.lo > (z.hi - z.lo) * 0.3 && (z.dw == null || Math.abs(w.c - z.c) < Math.abs(z.dw - z.c))) z.dw = w.c; }); var n = Math.max(1, Math.round((z.hi - z.lo) / 0.1)), ad = (z.hi - z.lo) / n; for (var i = 0; i < n; i++) { var t = z.lo + ad * (i + 0.5), al = 9, us = 9; W.forEach(function (w) { if (t < w.lo || t > w.hi) return; var f = w.c - z.c; if (f <= 0) al = Math.min(al, -f); if (f >= 0) us = Math.min(us, f); }); if (Math.min(al, us) < 0.03 || al + us < 0.26) o.duvar += ad; } });
    for (var i = 0; i < Z.length; i++) for (var j = i + 1; j < Z.length; j++) { var a = Z[i], b = Z[j]; if (a.no === b.no || isikNo[a.no] || isikNo[b.no] || a.k !== b.k || a.dw == null || b.dw == null || Math.abs(a.dw - b.dw) > 0.02 || (a.c > a.dw) !== (b.c > b.dw) || Math.min(a.hi, b.hi) - Math.max(a.lo, b.lo) < 0.4) continue; var f = (a.hi - a.lo) - (b.hi - b.lo), g = Math.abs(a.c - a.dw) - Math.abs(b.c - b.dw); if (Math.abs(f) > 0.5 && Math.abs(g) > 0.01 && f * g > 0) o.ters++; }
    // gece 2026-12-30: kapının açıklığından geçen linye (kural: kapıdan değil köşeden)
    o.kapi = 0; if (Mi && Dz()) Dz().kapilar(Mi).forEach(function (d) { var g = {}; H.forEach(function (h) { if (h.lamba || g[h.no]) return; for (var i = 1; i < h.pts.length; i++) { var a = h.pts[i - 1], b = h.pts[i], n = Math.max(1, Math.round(dist(a, b) / 0.04)); for (var j = 0; j <= n; j++) { var x = a[0] + (b[0] - a[0]) * j / n - d.x, y = a[1] + (b[1] - a[1]) * j / n - d.y; if (Math.abs(x * d.nx + y * d.ny) < d.t / 2 && Math.abs(x * d.ux + y * d.uy) < d.w / 2 - 0.12) { g[h.no] = 1; o.kapi++; return; } } } }); });
    o.dis = hatDis(pl, Mi, function (h) { return h.linye.kitap; }); var yb = yabanci(pl, Mi, H); o.kuru = yb.kuru; o.islak = yb.islak; o.duvar = r3(o.duvar); o.boy = r3(o.boy); o.puan = o.kesisme * 2 + o.binme * 3 + o.sap * 0.5 + o.ters * 2 + o.kirik * 1.5 + o.duvar * 1.5 + o.govde * 6 + o.dis * 6 + o.boy * 0.4 + o.kuru * 0.8 + o.islak * 20; o.lam = 0; H.forEach(function (h) { if (!h.lamba) return; H.forEach(function (g) { if (g.lamba || g.no === h.no) return; for (var i = 1; i < h.pts.length; i++) if (h.sap !== i) for (var j = 1; j < g.pts.length; j++) if (Cd().segKesis(h.pts[i - 1], h.pts[i], g.pts[j - 1], g.pts[j])) o.lam++; }); }); o.puan += o.lam * 0.8; return o;
  }
  // linyeleri (hangi sembol hangi linyede) koruyup güzergâhı baştan çektirir. Sembolü olmayan ya da eski usul çizilmiş hatlara dokunmaz
  function yenidenCek(pl, Mi) {
    Cd().veri(pl); var var_ = {}, S = pl.semboller || []; S.forEach(function (q) { if (typeof q.l === 'number') var_[q.l] = 1; }); var id = pl.cad.hatlar.filter(function (h) { return h.linye && h.linye.kitap && var_[h.linye.no]; }).map(function (h) { return h.id; }); if (!id.length) { Ln().hepsiniCevir(pl, Mi, null); return true; }
    var L = S.map(function (q) { return [q, q.l, q.lel]; }); Ln().hatSil(pl, id); L.forEach(function (z) { if (z[1] != null) z[0].l = z[1]; if (z[2]) z[0].lel = z[2]; }); Ln().hepsiniCevir(pl, Mi, null); return true;
  }
  // v242: hattın sortisi olmayan bir odanın içinden gittiği boy (m). Hol, antre, koridor, giriş ve panonun odası serbesttir; ıslak hacim ayrı döner
  function yabanci(pl, Mi, H) {
    var o = { kuru: 0, islak: 0 }; if (!Mi || !Dz()) return o; var D = Dz(), O = Kt().odalar(Mi), ad = {}, var_ = {}, pn = pl.pano; O.forEach(function (x) { ad[x.i] = String(x.isim || ''); }); (pl.semboller || []).forEach(function (q) { if (typeof q.l !== 'number') return; var v = var_[q.l] = var_[q.l] || {}, so = D.sortiOda(Mi, q); if ((Kt().TUR[q.t] || {}).g === 'isik' && D.islakMi && D.islakMi(ad[so])) return; v[so] = 1; });   // gece 2027-01-01: banyo lambası dışarıdaki anahtardan beslenir; linyesinin banyodan geçmesi için gerekçe değildir
    var pO = pn && pn.r != null ? D.odaNo(Mi, pn.x + Math.cos(pn.r * Math.PI / 180) * 0.3, pn.y + Math.sin(pn.r * Math.PI / 180) * 0.3, 1) : -1;
    H.forEach(function (h) { if (h.lamba) return; for (var i = 1; i < h.pts.length; i++) { var a = h.pts[i - 1], b = h.pts[i], L = dist(a, b), n = Math.max(1, Math.round(L / 0.1)); for (var j = 0; j < n; j++) { var u = (j + 0.5) / n, od = D.odaNo(Mi, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 0); if (od < 0 || od === pO || (var_[h.no] || {})[od] || /\b(hol|antre|koridor|giri[sş]|geçit)\b|GİRİŞ/i.test(ad[od] || '')) continue; if (D.islakMi && D.islakMi(ad[od])) o.islak += L / n; else o.kuru += L / n; } } });
    o.kuru = r3(o.kuru); o.islak = r3(o.islak); return o;
  }
  // v242: demetin yolun ortasındaki ortak basamağı (hepsi birden 5–40 cm yana kayıyor) silinir: basamağın bir yanındaki parçalar öbür yanın hizasına çekilir.
  // Demet birlikte, olmazsa linye linye denenir; kusur puanı düşmüyorsa hiçbir şey değişmez. Dönüş: silinen basamak sayısı
  function basamakSil(pl, Mi, sure) {
    var C = Cd(), bas = Date.now(), top = 0, k0 = kusur(pl, Mi), ilkK = k0.kapi, dene = function (L) {   // kapı açıklığından yeni geçiş açılmaz. L: [[no, k, eski c, lo, hi, yeni c]]
      var y = JSON.stringify(pl.cad), sb = {}; pl.cad.baglar.forEach(function (b) { if (b.hedef.tip !== 'hat') sb[b.hat + '|' + b.k] = 1; }); var olmaz = false, dg = [];
      L.forEach(function (z) { pl.cad.hatlar.forEach(function (h) { if (!h.linye || !h.linye.kitap || h.linye.no !== z[0]) return; h.pts.forEach(function (p, i) { if (h.lamba && (i % (h.pts.length - 1) || sb[h.id + '|' + i])) return; if (Math.abs(p[z[1]] - z[2]) < 0.004 && p[1 - z[1]] > z[3] - 0.004 && p[1 - z[1]] < z[4] + 0.004) { if (sb[h.id + '|' + i]) olmaz = true; else dg.push([p, z[1], z[5], h.id, i]); } }); }); });
      if (!olmaz) { dg.forEach(function (d) { d[0][d[1]] = d[2]; }); pl.cad.dugumler.forEach(function (d) { d.dallar.forEach(function (x) { var h = C.hatBul(pl, x.hat); if (h && h.linye && L.some(function (z) { return z[0] === h.linye.no; })) { d.x = h.pts[x.k][0]; d.y = h.pts[x.k][1]; } }); }); var k1 = kusur(pl, Mi); if (k1.puan < k0.puan - 0.2 && k1.govde <= k0.govde && k1.dis <= k0.dis + 0.05 && k1.duvar <= k0.duvar + 0.1 && k1.kapi <= ilkK) { k0 = k1; L.forEach(function (z) { pl.cad.hatlar.forEach(function (h) { if (h.linye && h.linye.no === z[0]) delete h.linye.oto; }); }); return true; } }
      pl.cad = JSON.parse(y); return false; };
    for (var tur = 0; tur < 12 && Date.now() - bas < (sure || 2500); tur++) {
      var Z = zincirler(modelden(pl)), B = []; Z.forEach(function (a, i) { Z.forEach(function (b, j) { if (j <= i || a.no !== b.no || a.k !== b.k) return; var f = b.c - a.c; if (Math.abs(f) < 0.04 || Math.abs(f) > 0.42 || Math.min(a.hi - a.lo, b.hi - b.lo) < 0.15) return; var or = Math.min(a.hi, b.hi) - Math.max(a.lo, b.lo); if (or < -0.02 || or > 0.06) return; if (a.lo > b.lo) { var t = a; a = b; b = t; f = -f; } var u = (a.hi + b.lo) / 2; if (!Z.some(function (z) { return z.no === a.no && z.k === 1 - a.k && Math.abs(z.c - u) < 0.04 && z.lo <= Math.min(a.c, b.c) + 0.01 && z.hi >= Math.max(a.c, b.c) - 0.01; })) return; B.push({ a: a, b: b, u: u, f: f, k: a.k }); }); });
      if (!B.length) break; var G = []; B.forEach(function (x) { var g = G.filter(function (g) { return g[0].k === x.k && g[0].f * x.f > 0 && g.some(function (y) { return Math.abs(y.u - x.u) < 0.35 && Math.abs(y.a.c - x.a.c) < 0.35; }); })[0]; if (g) g.push(x); else G.push([x]); }); G.sort(function (p, q) { return q.length - p.length; });
      var cek = function (g, w) { return g.map(function (x) { var z = w ? x.a : x.b, h = w ? x.b : x.a; return [z.no, z.k, z.c, z.lo, z.hi, h.c]; }); }, iyi = G.some(function (g) { return Date.now() - bas < (sure || 2500) && (dene(cek(g, 0)) || dene(cek(g, 1)) || (g.length > 1 && g.some(function (x) { return dene(cek([x], 0)) || dene(cek([x], 1)); }))); });
      if (!iyi) break; top++; }
    return top;
  }
  // v242: lamba–anahtar hattı. Duvar kesiyorsa ya da başka linyeleri çok kesiyorsa odanın içinden tek köşeyle döner (L biçimli oda). Dönüş: değişen hat sayısı
  function lampKes(H, a, b, no) { var t = 0, C = Cd(), x0 = Math.min(a[0], b[0]) - 1e-5, x1 = Math.max(a[0], b[0]) + 1e-5, y0 = Math.min(a[1], b[1]) - 1e-5, y1 = Math.max(a[1], b[1]) + 1e-5, p, q; H.forEach(function (h) { if (h.lamba || !h.linye || h.linye.no === no) return; for (var i = 1; i < h.pts.length; i++) { p = h.pts[i - 1]; q = h.pts[i]; if (p[0] < x0 && q[0] < x0 || p[0] > x1 && q[0] > x1 || p[1] < y0 && q[1] < y0 || p[1] > y1 && q[1] > y1) continue; if (C.segKesis(a, b, p, q)) t++; } }); return t; }
  // gece 2026-12-30: önünden başka linyeler geçen anahtarın sapı onların dışına uzar (kat.js planE ile aynı ölçü); lamba hattı sapın ucundan da çıkabilir. Dönüş: ayaktan ölçülen uzaklıklar
  function sapUz(H, no, A, n, ofs) { var k = Math.abs(n[0]) > 0.7 ? 0 : 1, V = [], D = []; H.forEach(function (h) { if (h.lamba || !h.linye) return; for (var i = 1; i < h.pts.length; i++) { var p = h.pts[i - 1], q = h.pts[i], w = (p[k] - A[k]) * n[k]; if (Math.abs(p[1 - k] - q[1 - k]) < 0.004) D.push([p[1 - k] - A[1 - k], w, (q[k] - A[k]) * n[k]]);
      if (h.linye.no === no || Math.abs(p[k] - q[k]) > 0.004 || Math.abs(p[1 - k] - q[1 - k]) < 0.02 || Math.min(p[1 - k], q[1 - k]) > A[1 - k] + 0.03 || Math.max(p[1 - k], q[1 - k]) < A[1 - k] - 0.03 || w < 0.02 || w > 0.9) continue; V.push(w); } });
    var v = Kt().sapUzat(ofs, V, 0.2, function () { return D; }, true); return v > ofs + 1e-9 ? [v + 0.03 - ofs, v + 0.05 - ofs] : []; }
  // anahtarın ayağı: kendi linyesinin, duvardan n yönünde geçtiği uzaklık
function ayakOfs(H, no, A, n) { var en = 0, t = [-n[1], n[0]]; H.forEach(function (h) { if (h.lamba || !h.linye || h.linye.no !== no) return; for (var i = 1; i < h.pts.length; i++) { var p = h.pts[i - 1], q = h.pts[i], v = (p[0] - A[0]) * n[0] + (p[1] - A[1]) * n[1], v2 = (q[0] - A[0]) * n[0] + (q[1] - A[1]) * n[1], u = (p[0] - A[0]) * t[0] + (p[1] - A[1]) * t[1], u2 = (q[0] - A[0]) * t[0] + (q[1] - A[1]) * t[1]; if (Math.abs(v - v2) > 0.004 || Math.min(u, u2) > 0.006 || Math.max(u, u2) < -0.006) continue; if (v > 0.02 && v < 0.7 && (!en || v < en)) en = v; } }); return en; }
  // gece 2026-12-30: dal aktarma. Başka linyeleri kesen bir dal, aynı linyenin yakından geçen öbür koluna bağlanınca kesişme azalıyorsa oradan beslenir
  // (iki kollu linyede dal uzaktaki koldan demeti kesip geliyordu). Hiçbir kusur artmaz, hat uzamaz; olmuyorsa dal yerinde kalır. Dönüş: aktarılan dal sayısı
  function dalAktar(pl, Mi, sure) {
    var C = Cd(), X = Ln(), pn = pl.pano, n = 0, t0 = Date.now(); if (!Mi || !pn || pn.r == null || !pl.cad) return 0; sure = sure || 1500;
    var kesSay = function (P, no) { var t = 0; for (var i = 1; i < P.length; i++) t += lampKes(pl.cad.hatlar, P[i - 1], P[i], no); return t; }, an = function (p) { return Math.round(p[0] * 500) + ',' + Math.round(p[1] * 500); }, k0 = null, kotu = ['binme', 'sap', 'ters', 'kirik', 'duvar', 'govde', 'dis', 'islak', 'kuru', 'kapi', 'lam'];
    var dene = function () {
      var HL = pl.cad.hatlar.filter(function (h) { return h.linye && h.linye.kitap && !h.lamba && h.pts.length > 1; }), ad = [];
      HL.forEach(function (h) {
        var no = h.linye.no, k = kesSay(h.pts, no); if (!k || dist(h.pts[0], h.pts[h.pts.length - 1]) < 0.3) return; var K = HL.filter(function (g) { return g.linye.no === no && g !== h; }), uc = {}, kol = function (g) { return [g.pts[0], g.pts[g.pts.length - 1]]; };
        var A = [], kal = K.slice(), pan = function (g) { return [0, g.pts.length - 1].some(function (j) { var b = C.baglantiBul(pl, g.id, j); return b && b.hedef.tip === 'pano'; }); }; if (pan(h)) return; kal = kal.filter(function (g) { if (!pan(g)) return true; A.push(g); kol(g).forEach(function (p) { uc[an(p)] = 1; }); return false; }); if (!A.length) return;
        for (var ek = true; ek;) { ek = false; kal = kal.filter(function (g) { if (!kol(g).some(function (p) { return uc[an(p)]; })) return true; A.push(g); kol(g).forEach(function (p) { uc[an(p)] = 1; }); ek = true; return false; }); }
        var B = [], bV = {}; kol(h).forEach(function (p) { if (!uc[an(p)]) { B.push(p); bV[an(p)] = 1; } }); if (B.length !== 1) return; kal.forEach(function (g) { kol(g).forEach(function (p) { if (!bV[an(p)]) { bV[an(p)] = 1; B.push(p); } }); }); var L0 = 0; for (var i = 1; i < h.pts.length; i++) L0 += dist(h.pts[i - 1], h.pts[i]);
        B.forEach(function (b) { A.forEach(function (g) { for (var i = 1; i < g.pts.length; i++) { var y = C.segYakin(g.pts[i - 1], g.pts[i], b); if (y.d < 0.02 || y.d > 1.5) continue; var a = [r3(y.p[0]), r3(y.p[1])], yol = Math.abs(a[0] - b[0]) < 0.004 || Math.abs(a[1] - b[1]) < 0.004 ? [[b, a]] : [[b, [b[0], a[1]], a], [b, [a[0], b[1]], a]]; yol.forEach(function (P) { var L = 0; for (var j = 1; j < P.length; j++) L += dist(P[j - 1], P[j]); if (L > L0) return; var kk = kesSay(P, no); if (kk < k) ad.push({ h: h, no: no, P: P, f: kk - k, L: L }); }); } }); }); });
      if (!ad.length) return false; k0 = k0 || kusur(pl, Mi); ad.sort(function (p, q) { return p.f - q.f || p.L - q.L; });
      return ad.slice(0, 6).some(function (z) { if (Date.now() - t0 > sure) return false; var y = kop1(pl), L = [], hl = pl.cad.hatlar.filter(function (h) { return h.linye && h.linye.no === z.no; }), tur = z.h.linye.tur;
        hl.forEach(function (h) { if (h.id === z.h.id) return; if (h.lamba) { L.push({ t: 'D', p: [h.pts[0], h.pts[h.pts.length - 1]] }); return; } for (var i = 1; i < h.pts.length; i++) L.push({ t: 'L', p: [h.pts[i - 1], h.pts[i]] }); }); for (var i = 1; i < z.P.length; i++) L.push({ t: 'L', p: [z.P[i - 1], z.P[i]] });
        var kay = y.semboller.map(function (q) { return [q, q.l, q.lel]; }); X.hatSil(y, hl.map(function (h) { return h.id; })); kay.forEach(function (q) { if (q[1] != null) q[0].l = q[1]; if (q[2]) q[0].lel = q[2]; }); if (!X.elleCevir(y, Mi, z.no, { no: z.no, tur: tur, rota: { parca: L } })) return false; lampKir(y, Mi); panoSirala(y, Mi);
        var k = kusur(y, Mi); if (k.kesisme >= k0.kesisme || k.boy > k0.boy + 0.05 || kotu.some(function (a) { return k[a] > k0[a] + 0.02; }) || X.kopukSem(y).length > X.kopukSem(pl).length || C.kopukUclar(y).length > C.kopukUclar(pl).length) { if (dalAktar.iz) dalAktar.iz(z, k0, k); return false; }
        pl.cad = y.cad; if (y.pano) pl.pano = y.pano; pl.semboller = y.semboller; k0 = k; n++; return true; }); };
    while (n < 6 && Date.now() - t0 < sure && dene()); return n;
  }
  // gece 2027-01-01: linye panodan iki koldan çıkmışken kollardan birinin beslediği anahtar öbür kola geçince panodan çıkıp boşta biten kol kalıyordu; silinir. Dönüş: silinen kol sayısı
  function bosKol(pl) {
    var C = Cd(), X = Ln(), n = 0, pano = function (h) { return [0, h.pts.length - 1].filter(function (k) { var b = C.baglantiBul(pl, h.id, k); return b && b.hedef.tip === 'pano'; }); }; if (!pl.cad) return 0;
    var gov = function () { return pl.cad.hatlar.filter(function (h) { return h.linye && h.linye.kitap && !h.lamba && h.pts.length > 1; }); };
    gov().forEach(function (h) { var k = pano(h), no = h.linye.no, H = gov().filter(function (g) { return g !== h && g.linye.no === no; }); if (k.length !== 1 || !H.some(function (g) { return pano(g).length; })) return;
      var u = k[0] ? 0 : h.pts.length - 1, p = h.pts[u]; if (C.baglantiBul(pl, h.id, u) || C.dugumBul(pl, h.id, u) || pl.cad.dugumler.some(function (d) { return d.ana === h.id; }) || H.some(function (g) { return C.polyYakin(g.pts, p).d < 0.012 || [0, g.pts.length - 1].some(function (j) { return C.polyYakin(h.pts, g.pts[j]).d < 0.012; }); }) || pl.semboller.some(function (q) { return q.l === no && X.linyelenir(q) && C.polyYakin(h.pts, [q.x, q.y]).d < 0.02; })) return;
      pl.cad.hatlar = pl.cad.hatlar.filter(function (g) { return g !== h; }); pl.cad.baglar = pl.cad.baglar.filter(function (b) { return b.hat !== h.id; }); n++; });
    return n;
  }
  function lampKir(pl, Mi) {
    if (!Mi || !Dz()) return 0; var C = Cd(), D = Dz(), W = Kt().duvarlar(Mi), H = pl.cad.hatlar, n = 0, sem = function (id) { return (pl.semboller || []).filter(function (q) { return q.id === id; })[0]; };
    // gece 2026-12-30: anahtarı başka odada olan lamba: hat önce kendi linyesi boyunca köşeye kadar gider, oradan lambaya döner (öbür linyenin köşesini iki kez kesmez)
    var disKir = function (h, A, L, li) {
      if (h.pts.length > 3 || h.pts.length === 3 && !H.some(function (g) { return !g.lamba && g.linye && g.linye.no === h.linye.no && C.polyYakin(g.pts, h.pts[1]).d < 0.01; })) return;   // kullanıcının büktüğü hat yerinde kalır
      var kes = function (p, q) { return lampKes(H, p, q, h.linye.no); }, dv = function (p, q) { return W.reduce(function (t, w) { return t + (C.segKesis(p, q, [w[0], w[1]], [w[2], w[3]]) ? 1 : 0); }, 0); }, k0 = kes(A, L), en = null; if (!k0 && h.pts.length === 2) return; var d0 = dv(A, L);
      if (k0) H.forEach(function (g) { if (g.lamba || !g.linye || g.linye.no !== h.linye.no) return; for (var i = 1; i < g.pts.length; i++) { if (C.segYakin(g.pts[i - 1], g.pts[i], A).d > 0.006) continue; [g.pts[i - 1], g.pts[i]].forEach(function (p) { if (dist(p, A) < 0.12 || dist(p, A) > 1.2 || dist(p, L) < 0.3) return; var k = kes(A, p) + kes(p, L), b = dist(A, p) + dist(p, L); if (k < k0 && dv(p, L) <= d0 && b < dist(A, L) + 0.6 && (!en || k < en.k || k === en.k && b < en.b - 1e-6)) en = { k: k, b: b, p: [r3(p[0]), r3(p[1])] }; }); } });
      if (!en && h.pts.length === 2) return; delete h.sap; h.pts = en ? (li ? [A, en.p, L] : [L, en.p, A]) : li ? [A, L] : [L, A]; var son = h.pts.length - 1;
      pl.cad.baglar.forEach(function (b) { if (b.hat === h.id && b.k > 0) b.k = son; }); pl.cad.dugumler.forEach(function (d) { d.dallar.forEach(function (x) { if (x.hat === h.id && x.k > 0) x.k = son; }); }); n++; };
    H.forEach(function (h) {
      if (!h.lamba || !h.linye || !h.linye.kitap || h.pts.length < 2) return; var u = [C.baglantiBul(pl, h.id, 0), C.baglantiBul(pl, h.id, h.pts.length - 1)].map(function (b) { return b && b.hedef.tip === 'sembol' ? sem(b.hedef.id) : null; }), li = u.findIndex(function (q) { return q && (Kt().TUR[q.t] || {}).g === 'isik'; }), L, A, qa; if (li < 0) return; L = h.pts[li ? h.pts.length - 1 : 0]; A = h.pts[li ? 0 : h.pts.length - 1]; qa = u[li ? 0 : 1]; var ayakta = false; if (!qa) { qa = (pl.semboller || []).filter(function (q) { var m = q.l === h.linye.no && (Kt().TUR[q.t] || {}).g === 'anahtar' && yonu(q), v; if (!m) return false; v = (A[0] - q.x) * m[0] + (A[1] - q.y) * m[1]; return v > -0.01 && v < 0.7 && Math.abs(-(A[0] - q.x) * m[1] + (A[1] - q.y) * m[0]) < 0.006; })[0] || null; ayakta = !!qa; }
      var od = D.odaNo(Mi, L[0], L[1], 1), nr = qa && yonu(qa), A2 = nr ? [A[0] + nr[0] * 0.12, A[1] + nr[1] * 0.12] : A, duv = function (p, q) { var t = 0, x0 = Math.min(p[0], q[0]) - 1e-5, x1 = Math.max(p[0], q[0]) + 1e-5, y0 = Math.min(p[1], q[1]) - 1e-5, y1 = Math.max(p[1], q[1]) + 1e-5; for (var j = 0; j < W.length; j++) { var w = W[j]; if (w[0] < x0 && w[2] < x0 || w[0] > x1 && w[2] > x1 || w[1] < y0 && w[3] < y0 || w[1] > y1 && w[3] > y1) continue; if (C.segKesis(p, q, [w[0], w[1]], [w[2], w[3]])) t++; } return t; }; if (od < 0) { disKir(h, A, L, li); return; }
      if (!(nr ? [0.12, 0.3, 0.5] : [0]).some(function (v) { return D.odaNo(Mi, A[0] + (nr ? nr[0] * v : 0), A[1] + (nr ? nr[1] * v : 0), 1) === od; })) { disKir(h, A, L, li); return; }   // anahtar başka odada (banyo, balkon): düz hat doğrudur; yalnız kendi linyesinin köşesinden dönmek kesişmeyi azaltıyorsa oradan gider
      var d0 = duv(A2, L), k0 = lampKes(H, A, L, h.linye.no); if (h.pts.length === 2 && !d0 && !k0) return; var ofs = nr && !ayakta ? ayakOfs(H, h.linye.no, A, nr) : 0, en = { b: d0 * 5 + k0 + dist(A, L) * 0.3, p: null }, X = [Math.min(A2[0], L[0]) - 1.2, Math.max(A2[0], L[0]) + 1.2], Y = [Math.min(A2[1], L[1]) - 1.2, Math.max(A2[1], L[1]) + 1.2], ad = [];
      [0.3, 0.45, 0.6, 0.8].forEach(function (v) { if (!nr) return; var p = [A[0] + nr[0] * v, A[1] + nr[1] * v]; ad.push(Math.abs(nr[0]) > 0.7 ? [p[0], L[1]] : [L[0], p[1]]); }); ad.push([L[0], A2[1]], [A2[0], L[1]]); for (var x = X[0]; x <= X[1]; x += 0.2) for (var y = Y[0]; y <= Y[1]; y += 0.2) ad.push([x, y, 0.4]);
      // v243: hat anahtarın sapı üstünden çıkıp demeti geçtikten sonra lambaya döner; sap zaten sembolün parçası olduğu için yeni kesişme doğmaz
      if (nr) [0.12, 0.2, 0.28].concat(sapUz(H, h.linye.no, A, nr, ofs)).forEach(function (v) { var p = [A[0] + nr[0] * (ofs + v), A[1] + nr[1] * (ofs + v)], g = (L[0] - p[0]) * nr[0] + (L[1] - p[1]) * nr[1]; if (dist(p, L) < 0.3 || g < -0.05) return; var b = (ofs + v + dist(p, L)) * 0.3 + 0.1 + duv(p, L) * 5 + lampKes(H, p, L, h.linye.no); if (b < en.b - 1e-6) en = { b: b, p: [r3(p[0]), r3(p[1])], sap: 1 }; });
      ad.forEach(function (p) { if (D.odaNo(Mi, p[0], p[1], 0) !== od || dist(p, L) < 0.3 || dist(p, A) < 0.2) return; var b0 = (dist(A, p) + dist(p, L)) * 0.3 + (p[2] || 0) + 0.6; if (b0 >= en.b) return; var b = b0 + (duv(A2, p) + duv(p, L)) * 5; if (b >= en.b) return; b += lampKes(H, A, p, h.linye.no) + lampKes(H, p, L, h.linye.no); if (b < en.b - 1e-6) en = { b: b, p: [r3(p[0]), r3(p[1])] }; });
      delete h.sap; if (!en.p) { if (h.pts.length === 2) return; h.pts = li ? [A, L] : [L, A]; } else h.pts = li ? [A, en.p, L] : [L, en.p, A]; if (en.sap) h.sap = li ? 1 : 2; pl.cad.baglar.forEach(function (b) { if (b.hat === h.id && b.k > 0) b.k = h.pts.length - 1; }); pl.cad.dugumler.forEach(function (d) { d.dallar.forEach(function (x) { if (x.hat === h.id && x.k > 0) x.k = h.pts.length - 1; }); }); n++; });
    return n;
  }
  // v243: aydınlatma linyesinin demetteki yeri. Kullanıcı isteği: armatür hattı en az kesilsin. Aydınlatma linyesi yanındaki linyeyle yer değiştirir (bütün ortak yol boyunca, olmazsa tek parçada); kesişmeler azalıyorsa kalır.
  function isikSira(pl, Mi, sure) {
    var C = Cd(), bas = Date.now(), n = 0, isik = {}, k0; pl.cad.hatlar.forEach(function (h) { if (h.linye && h.linye.kitap && h.linye.tur === 'isik') isik[h.linye.no] = 1; }); if (!Object.keys(isik).length) return 0; var de = function (p) { var y = kop1(p); lampKir(y, Mi); panoSirala(y, Mi); return { p: y, k: kusur(y, Mi) }; }, e0 = de(pl); k0 = e0.k; var enIyi = null, cal = pl;
    for (var tur = 0; tur < 8 && Date.now() - bas < (sure || 4000); tur++) {
      var Z = zincirler(modelden(cal)), G = {}; Z.forEach(function (a) { if (!isik[a.no]) return; Z.forEach(function (b) { if (b.no === a.no || b.k !== a.k || Math.abs(a.c - b.c) > 0.075 || Math.abs(a.c - b.c) < 0.03 || Math.min(a.hi, b.hi) - Math.max(a.lo, b.lo) < 0.2) return; (G[a.no + '|' + b.no] = G[a.no + '|' + b.no] || []).push([a, b]); }); });
      var ad = [];
      // demetin en dışına / en içine alma: aradaki linyeler birer şerit kayar
      Object.keys(isik).forEach(function (no) { [1, -1].forEach(function (yon) { var L = [], gor = [], hep = []; Z.forEach(function (a) { if (a.no !== +no || a.hi - a.lo < 0.3) return; var W = duvarYani(Mi, a); if (!W) return; var kume = [a], ek = true; while (ek) { ek = false; Z.forEach(function (b) { if (kume.indexOf(b) >= 0 || b.k !== a.k || b.no === a.no || Math.min(a.hi, b.hi) - Math.max(a.lo, b.lo) < 0.2) return; if (kume.some(function (c) { return Math.abs(c.c - b.c) < 0.075 && Math.abs(c.c - b.c) > 0.02; })) { kume.push(b); ek = true; } }); }
          kume.sort(function (p, q) { return (p.c - q.c) * W * yon; }); var i = kume.indexOf(a); if (!i || kume.some(function (z) { return gor.indexOf(z) >= 0; })) return; kume.forEach(function (z) { gor.push(z); }); var c0 = kume.map(function (z) { return z.c; }); L.push([a.no, a.k, a.c, a.lo, a.hi, c0[0]]); for (var j = 0; j < i; j++) L.push([kume[j].no, kume[j].k, kume[j].c, kume[j].lo, kume[j].hi, c0[j + 1]]); hep.push(1); }); if (L.length) ad.push({ L: L }); }); });
      Object.keys(G).forEach(function (x) { ad.push(G[x]); if (G[x].length > 1) G[x].forEach(function (y) { ad.push([y]); }); }); var iyi = null;
      ad.some(function (g) { if (Date.now() - bas > (sure || 4000)) return true; var y = kop1(cal), L = g.L || [], gor = []; if (!g.L) g.forEach(function (z) { if (gor.indexOf(z[0]) >= 0 || gor.indexOf(z[1]) >= 0) return; gor.push(z[0], z[1]); L.push([z[0].no, z[0].k, z[0].c, z[0].lo, z[0].hi, z[1].c], [z[1].no, z[1].k, z[1].c, z[1].lo, z[1].hi, z[0].c]); }); if (!tasi(y, L)) return false; var e = de(y); if (e.k.puan < k0.puan - 0.15 && e.k.kesisme + e.k.lam <= k0.kesisme + k0.lam && e.k.binme <= k0.binme && e.k.govde <= k0.govde) { k0 = e.k; iyi = y; enIyi = e.p; n++; return true; } return false; });
      if (!iyi) break; cal = iyi; }
    if (enIyi) { pl.cad = enIyi.cad; if (enIyi.pano) pl.pano = enIyi.pano; } return n;
  }
  // zincirin duvarı hangi yanda: 1: duvar küçük c yönünde, -1: büyük c yönünde, 0: yok
  function duvarYani(Mi, z) { if (!Mi) return 0; var en = null; Kt().duvarlar(Mi).forEach(function (w) { if (Math.abs(w[z.k] - w[2 + z.k]) > 0.01) return; var f = z.c - w[z.k], or = Math.min(z.hi, Math.max(w[1 - z.k], w[3 - z.k])) - Math.max(z.lo, Math.min(w[1 - z.k], w[3 - z.k])); if (Math.abs(f) > 0.7 || Math.abs(f) < 0.02 || or < (z.hi - z.lo) * 0.3) return; if (!en || Math.abs(f) < Math.abs(en)) en = f; }); return en ? (en > 0 ? 1 : -1) : 0; }
  function kop1(p) { return JSON.parse(JSON.stringify(p)); }
  // L: [[linye, eksen, eski c, lo, hi, yeni c]]: parçalar yana kayar. Sembole ya da panoya bağlı uç kayacaksa hiçbir şey yapılmaz
  function tasi(pl, L) {
    var C = Cd(), sb = {}, dg = [], olmaz = false; pl.cad.baglar.forEach(function (b) { if (b.hedef.tip !== 'hat') sb[b.hat + '|' + b.k] = 1; });
    L.forEach(function (z) { pl.cad.hatlar.forEach(function (h) { if (!h.linye || !h.linye.kitap || h.linye.no !== z[0]) return; h.pts.forEach(function (p, i) { if (h.lamba && (i % (h.pts.length - 1) || sb[h.id + '|' + i])) return; if (Math.abs(p[z[1]] - z[2]) < 0.004 && p[1 - z[1]] > z[3] - 0.004 && p[1 - z[1]] < z[4] + 0.004) { if (sb[h.id + '|' + i]) olmaz = true; else dg.push([p, z[1], z[5]]); } }); }); }); if (olmaz) return false;
    dg.forEach(function (d) { d[0][d[1]] = d[2]; }); pl.cad.dugumler.forEach(function (d) { d.dallar.forEach(function (x) { var h = C.hatBul(pl, x.hat); if (h && h.linye && L.some(function (z) { return z[0] === h.linye.no; })) { d.x = h.pts[x.k][0]; d.y = h.pts[x.k][1]; } }); }); return true;
  }
  // v242: armatürün en iyi yeri. n armatür için oda eşit parçalara bölünür, her armatür parçasının ortasına gelir (aydınlık en düzgün dağılır). merkez: odanın tam ortası
  // Dikdörtgen olmayan odada (L biçimli, girintili) içine sığan en büyük dikdörtgen esas alınır
  function enBuyukDik(Mi, o) {
    var Z = Mi._odaIz; if (!Z) return null; var i1 = Math.max(0, Math.floor((o.x1 - Z.ox) / Z.res)), i2 = Math.min(Z.nx - 1, Math.floor((o.x2 - Z.ox) / Z.res)), j1 = Math.max(0, Math.floor((o.y1 - Z.oy) / Z.res)), j2 = Math.min(Z.ny - 1, Math.floor((o.y2 - Z.oy) / Z.res)), n = i2 - i1 + 1, H = new Array(n + 1).fill(0), en = { A: 0 };
    for (var j = j1; j <= j2; j++) { for (var i = 0; i < n; i++) H[i] = Z.et[j * Z.nx + i1 + i] === o.i ? H[i] + 1 : 0; H[n] = 0; var S = []; for (var k = 0; k <= n; k++) { while (S.length && H[S[S.length - 1]] >= H[k]) { var h = H[S.pop()], sol = S.length ? S[S.length - 1] + 1 : 0; if (h * (k - sol) > en.A) en = { A: h * (k - sol), a: i1 + sol, b: i1 + k, c: j - h + 1, d: j + 1 }; } S.push(k); } }
    return en.A * Z.res * Z.res >= o.A * 0.5 ? { x1: Z.ox + en.a * Z.res, x2: Z.ox + en.b * Z.res, y1: Z.oy + en.c * Z.res, y2: Z.oy + en.d * Z.res } : null;
  }
  function armYer(Mi, o, n) { var K = Kt(), d = o.dikdortgen === false ? enBuyukDik(Mi, o) : null, q = d ? Object.assign({}, o, d) : o, m = o.dikdortgen === false && !d ? K.odaYerlesim(Mi, o, 1).p[0] : [r3((q.x1 + q.x2) / 2), r3((q.y1 + q.y2) / 2)], y = K.odaYerlesim(Mi, q, Math.max(1, n || 1)); return { merkez: m, yer: n > 1 ? y.p : [m], nx: y.nx, ny: y.ny, x1: q.x1, x2: q.x2, y1: q.y1, y2: q.y2 }; }
  function armatur(q) { var T = Kt().TUR[q.t]; return !!T && T.g === 'isik' && !/^(aplik|acil|cikis|spot)$/.test(q.t); }
  // armatürleri bulunduğu odada en iyi yerlere taşır (adet değişmez). sec: yalnız bu armatürlerin odaları. Dönüş: taşınan armatür
  function armOrtala(pl, Mi, sec) {
    var K = Kt(), D = Dz(), O = Mi ? K.odalar(Mi) : [], n = 0; O.forEach(function (o) { var A = pl.semboller.filter(function (q) { return armatur(q) && D.odaNo(Mi, q.x, q.y, 1) === o.i; }); if (!A.length || (sec && !A.some(function (q) { return sec.indexOf(q) >= 0; }))) return;
      var Y = armYer(Mi, o, A.length).yer.slice(0, A.length), kal = A.slice(); Y.forEach(function (p) { var q = kal.sort(function (a, b) { return dist([a.x, a.y], p) - dist([b.x, b.y], p); }).shift(); if (!q) return; if (dist([q.x, q.y], p) > 0.005) n++; q.x = r3(p[0]); q.y = r3(p[1]); }); });
    if (n && pl.cad) (pl.cad.baglar || []).forEach(function (b) { if (b.hedef.tip !== 'sembol') return; var q = pl.semboller.filter(function (s) { return s.id === b.hedef.id; })[0], h = Cd().hatBul(pl, b.hat); if (q && h && armatur(q) && h.lamba) h.pts[b.k] = [q.x, q.y]; }); return n;
  }
  // Adaylar: eldeki hâl, yolları koruyup şeritleri dizmek, yolları baştan çektirmek (iki türlü). En az kusurlu olan kalır; kazanç küçükse kullanıcının yolu korunur.
  // gece 2026-12-31: düzenleme ve kurulum adım adım da çalışır (ekran donmasın): yield edilen her yerde çağıran ara verebilir. duzenle / kurDuzenle aynı adımları durmadan bitirir, sonuç aynıdır.
  function bitir(g) { for (var q = g.next(); !q.done;) q = g.next(); return q.value; }
  function duzenle(pl, Mi, o) { return bitir(duzenleG(pl, Mi, o)); }
  function* duzenleG(pl, Mi, o) {
    o = o || {}; var X = Ln(), D = Dz(), kop = function (p) { return JSON.parse(JSON.stringify(p || pl)); }, O = kop(); X.hepsiniCevir(O, Mi, null); if (!modelden(O).length) return { ok: false, msg: 'Düzenlenecek hat yok' };
    var kO = kusur(O, Mi), en = { p: O, k: kO, yeni: false, eski: true }, bak = function (p, yeni, esik) { basamakSil(p, Mi, 1500); panoSirala(p, Mi); var k = kusur(p, Mi); if (kz(k) < kz(en.k) - esik) en = { p: p, k: k, yeni: yeni }; return k; }, kz = function (k) { return k.puan + 1.6 * Math.max(0, k.kapi - kO.kapi); };   // düzenleme kapı açıklığından yeni geçiş açmaz; baştan var olan geçiş başka kusurla ödenmez
    yield 0.1; var A = kop(O), rA = seritDiz(A, Mi, o); yield 0.2; if (rA.ok) bak(A, false, 0.05); yield 0.3; var A2 = kop(O); bak(A2, false, 0.05);   // kullanıcının yolu: şeritler dizilir / yalnız basamaklar ve pano önü düzelir
    var vard = ((pl.cad || {}).hatlar || []).some(function (h) { return h.linye && h.linye.kitap; }), B = vard ? kop() : null; if (B) yenidenCek(B, Mi); yield 0.35; { if (B) { var B1 = kop(B); bak(B, true, en.yeni ? 0.1 : 1); yield 0.4; if ((en.k.kesisme || en.k.binme || en.k.ters > 2) && seritDiz(B1, Mi, { sure: 2000 }).ok) bak(B1, true, en.yeni ? 0.1 : 1); }
      yield 0.45; if (Mi && D && D.kapiDuz) { var C2 = kop(); D.kapiDuz(Mi, function () { yenidenCek(C2, Mi); }); yield 0.55; var C3 = kop(C2); bak(C2, true, 0.3); yield 0.6; if ((en.k.kesisme || en.k.binme || en.k.ters > 2) && seritDiz(C3, Mi, { sure: 2000 }).ok) bak(C3, true, 0.3); } }   // kapı sövesinin dibinden düz geçiş
    yield 0.7; if (en.yeni) { var S2 = kop(en.p); if (seritDiz(S2, Mi, { sure: 1500 }).ok) bak(S2, true, 0.05); }   // ikinci basışta kalan iyileşme kalmasın
    if (en.eski) { var O2 = kop(O); if (panoSirala(O2, Mi).degisen) en = { p: O2, k: kusur(O2, Mi), yeni: false }; }
    yield 0.8; var is = kop(en.p); if (isikSira(is, Mi)) { var ki = kusur(is, Mi); en = { p: is, k: ki, yeni: en.yeni }; }
    yield 0.9; if (en.k.kesisme) { var da = kop(en.p); if (dalAktar(da, Mi)) en = { p: da, k: kusur(da, Mi), yeni: en.yeni }; }
    yield 0.95; var lk = kop(en.p), ln = lampKir(lk, Mi); if (ln) en = { p: lk, k: kusur(lk, Mi), yeni: en.yeni };
    if (bosKol(en.p)) { panoSirala(en.p, Mi); en.k = kusur(en.p, Mi); en.eski = false; }
    if (en.eski) return { ok: true, degisen: 0, once: kO, sonra: kO, yeni: false }; X.toparla(en.p, Mi, 1); var sec = en.p, iz = function (p, n) { return JSON.stringify(p.cad.hatlar.filter(function (h) { return h.linye && h.linye.no === n; }).map(function (h) { return h.pts; })); }, no = {}; [O, sec].forEach(function (p) { p.cad.hatlar.forEach(function (h) { if (h.linye) no[h.linye.no] = 1; }); }); var dg = Object.keys(no).filter(function (n) { return iz(O, +n) !== iz(sec, +n); }).length;
    pl.cad = sec.cad; if (sec.pano) pl.pano = sec.pano; (pl.semboller || []).forEach(function (q, i) { var y = sec.semboller[i]; Object.keys(q).forEach(function (a) { if (!(a in y)) delete q[a]; }); Object.assign(q, y); });
    return { ok: true, degisen: dg, once: kO, sonra: en.k, yeni: en.yeni };
  }

  // gece 2026-12-29: "Daire tesisatını kur" için: hatlar düzenlenir; kesişme ya da ters sıra kaldıysa güzergâh birkaç ayrı başlangıçtan baştan aranır (pl.hatSecim, tesisat_duzen.js).
  // En iyi iki aday düzenlenir; ancak kesişmesi azalan ve hiçbir kusuru artmayan alınır (kablo en çok %15 uzayabilir), yoksa olağan sonuç kalır. sure: aramanın üst süresi (ms)
  var KUR_TOHUM = [[1, 0], [10, 0], [10, 784], [1, 118], [10, 192], [1, 525]];
  function kurDuzenle(pl, Mi, o) { return bitir(kurDuzenleG(pl, Mi, o)); }
  // adım adım: her adımda { oran: 0–1, ad } verir
  function* ara(g, bas, son, ad) { for (var q = g.next(); !q.done; q = g.next()) yield { oran: bas + (son - bas) * q.value, ad: ad }; return q.value; }
  function* kurDuzenleG(pl, Mi, o) {
    o = o || {}; var X = Ln(), kop = function (p) { return JSON.parse(JSON.stringify(p)); }, P0 = kop(pl), r = yield* ara(duzenleG(pl, Mi), 0, 0.4, 'Hatlar düzenleniyor'); if (!r.ok || !Mi || !pl.pano || ((P0.cad || {}).hatlar || []).length || (P0.semboller || []).length > 80) return r;
    // kopuk: hattı kopuk sembol, boş uç ve sembolün 3 cm yanından geçen hat (sembole değmiyor görünür)
    // sembolün 3 cm yanından düz geçen, sembole kılçık gibi kısa parçayla bağlanan hat: [{ g: geçen hat, i, v: sembolün hizası }]
    var kilcik = function (p) { var o = []; p.cad.hatlar.forEach(function (h) { if (!h.linye || h.lamba || h.pts.length !== 2 || dist(h.pts[0], h.pts[1]) > 0.03 || dist(h.pts[0], h.pts[1]) < 0.003) return; [0, 1].some(function (s) { var a = h.pts[s], b = h.pts[1 - s], k = Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1]) ? 0 : 1; if (!p.semboller.some(function (q) { return dist([q.x, q.y], a) < 0.006; })) return false;
      return p.cad.hatlar.some(function (g) { if (g === h || g.lamba || !g.linye || g.linye.no !== h.linye.no) return false; for (var i = 1; i < g.pts.length; i++) { var u = g.pts[i - 1], v = g.pts[i]; if (Math.abs(u[k] - v[k]) < 0.004 && Math.abs(u[k] - b[k]) < 0.004 && dist(u, v) > 0.05 && Cd().segYakin(u, v, b).d < 0.006) { o.push({ g: g.id, i: i, v: a[k] }); return true; } } return false; }); }); }); return o; };
    var hizala = function (p) { kilcik(p).forEach(function (z) { X.parcaTasi(p, z.g, z.i, z.v); }); };
    var kopuk = function (p, k) { k.kopuk = X.kopukSem(p).length + Cd().kopukUclar(p).length + kilcik(p).length; return k; };
    // sapı uzayan sembollerin çizildiği yerde üst üste gelen çiftler (karşılıklı iki duvarın anahtarları dar antrede birbirine biniyordu)
    var ustUste = function (p) { var iz = {}, P, n = 0; try { Kt().planE(p, Mi, { sz: 0.2, iz: iz, hatKesit: function () { return null; }, girisYazi: {} }); } catch (e) { return 0; } P = p.semboller.filter(function (q) { return q.r != null && /^(anahtar|priz|priz3|cihaz)$/.test((Kt().TUR[q.t] || {}).g); }).map(function (q) { var a = q.r * Math.PI / 180, f = ((iz.sapV || {})[q.id] || 0) + 0.2; return [q.x + Math.cos(a) * f, q.y + Math.sin(a) * f]; }); P.forEach(function (u, i) { for (var j = i + 1; j < P.length; j++) if (dist(u, P[j]) < 0.16) n++; }); return n; };
    var son = function (p) { X.toparla(p, Mi); lampKir(p, Mi); var k = kopuk(p, kusur(p, Mi)); k.ustUste = ustUste(p); return k; }, b; yield { oran: 0.4, ad: 'Kesişmeler sayılıyor' }; b = son(kop(pl)); if (b.kesisme + b.lam + b.ters < 3) return r;
    var nl = {}, gor = {}, A = [], t0 = Date.now(), sure = o.sure || 12000; P0.semboller.forEach(function (q) { if (typeof q.l === 'number') nl[q.l] = 1; }); nl = Object.keys(nl).length;
    var olmaz = function (k, pay) { return k.islak > b.islak + 0.01 || k.dis > b.dis + 0.01 + pay || k.boy > b.boy * 1.15 + pay * 5 || k.kopuk > b.kopuk; };
    var pay9 = function (k, az, cok) { return k.puan < b.puan - 8 ? cok : az; };   // belirgin iyileşmede ölçü payı
    var tohum = function (z, i) { if (i > 1 && Date.now() - t0 > sure) return; try { var p = kop(P0); p.hatSecim = { a: 1, k: z[0], n: nl }; if (z[1]) p.hatSecim.t = z[1]; var hs = p.hatSecim; X.hepsiniCevir(p, Mi, null); hizala(p); var k = kopuk(p, kusur(p, Mi)), an = [k.kesisme, k.lam, k.ters, k.boy].join(); if (gor[an] || olmaz(k, 1)) return; gor[an] = 1; A.push({ p: p, hs: hs, puan: k.puan }); } catch (e) { } };
    for (var ti = 0; ti < KUR_TOHUM.length; ti++) { yield { oran: 0.42 + ti * 0.03, ad: 'Daha az kesişen yol aranıyor (' + (ti + 1) + '/' + KUR_TOHUM.length + ')' }; tohum(KUR_TOHUM[ti], ti); }
    var En3 = A.sort(function (x, y) { return x.puan - y.puan; }).slice(0, 3), dene = function (a) { hizala(a.p); var k = son(kop(a.p));
      if (k.kesisme > b.kesisme || k.kesisme + k.lam + k.ters >= b.kesisme + b.lam + b.ters && k.puan > b.puan - 5 || olmaz(k, 0) || ['lam', 'ters', 'binme', 'govde', 'kirik', 'ustUste'].some(function (n) { return k[n] > b[n]; }) || k.duvar > b.duvar + pay9(k, 0.05, 0.21) || k.kuru > b.kuru + pay9(k, 0.1, 0.3) || k.puan >= b.puan) return false;
      pl.cad = a.p.cad; if (a.p.pano) pl.pano = a.p.pano; pl.semboller.forEach(function (q, i) { var y = a.p.semboller[i]; Object.keys(q).forEach(function (n) { if (!(n in y)) delete q[n]; }); Object.assign(q, y); }); pl.hatSecim = a.hs; r = { ok: true, degisen: r.degisen, once: r.once, sonra: k, yeni: true, secim: a.hs }; return true; };
    for (var ei = 0; ei < En3.length; ei++) { if (ei > 1 && Date.now() - t0 > sure) continue; var d3; try { d3 = yield* ara(duzenleG(En3[ei].p, Mi), 0.6 + ei * 0.13, 0.73 + ei * 0.13, 'Bulunan yol düzenleniyor (' + (ei + 1) + '/' + En3.length + ')'); } catch (e) { continue; } if (d3.ok && dene(En3[ei])) break; }
    return r;
  }
  // gece 2026-12-31: kurulan planda programın koyduğu bir sembolün yerini değiştirir, yalnız kendi hattını yeniden bağlar. Hiçbir ölçü kötüleşmemeli (yerDene null döner); kullanıcının sembolüne dokunulmaz
  function yerOlc(p, Mi) { var X = Ln(); X.toparla(p, Mi); lampKir(p, Mi); var k = kusur(p, Mi); k.kopuk = X.kopukSem(p).length + Cd().kopukUclar(p).length; k.karisik = X.karisik(p).length; return k; }
  function yerDene(pl, Mi, i, y, a) {
    var TK = nd ? require('./tasikopya.js') : root.TuelsanTasi, p = kop1(pl), e = kop1({ semboller: p.semboller, cad: p.cad }), z = p.semboller[i], k; z.x = y.x; z.y = y.y; z.r = y.r; try { TK.yenile(p, Mi, e); k = yerOlc(p, Mi); } catch (h) { return null; }
    return ['kesisme', 'lam', 'ters', 'binme', 'govde', 'kopuk', 'kapi', 'kirik', 'karisik'].some(function (m) { return k[m] > a[m]; }) || ['islak', 'dis', 'duvar', 'kuru'].some(function (m) { return k[m] > a[m] + 0.02; }) || k.boy > a.boy + 1 ? null : { p: p, k: k };
  }
  function yerAl(pl, p) { pl.cad = p.cad; if (p.pano) pl.pano = p.pano; pl.semboller.forEach(function (w, j) { var y = p.semboller[j]; Object.keys(w).forEach(function (m) { if (!(m in y)) delete w[m]; }); Object.assign(w, y); }); }
  // Kapı ile köşe arasındaki dar duvara (25 cm'den az) konan anahtarın önünden demet geçiyorsa lamba hatları bütün demeti kesiyordu; pervazdan sonra orada yer de kalmaz.
  // Anahtar köşeyi dönen yan duvara alınır; kesişme azalmıyorsa yerinde kalır. Dönüş: taşınan sayısı
  function anahtarYan(pl, Mi) {
    var D = Dz(), n = 0; if (!Mi || !pl.cad) return 0; var KP = D.kapilar(Mi), a = yerOlc(kop1(pl), Mi);
    pl.semboller.forEach(function (q, i) {
      if (a.lam < 2 || q.oto !== 'duzen' || q.r == null || (Kt().TUR[q.t] || {}).g !== 'anahtar') return; var o = D.sortiOda(Mi, q), en = null, d = KP.filter(function (k) { return k.oda.indexOf(o) >= 0 && Math.min(Math.hypot(q.x - k.E1[0], q.y - k.E1[1]), Math.hypot(q.x - k.E2[0], q.y - k.E2[1])) < 0.35; })[0]; if (!d) return;
      var s = d.oda[0] === o ? 1 : -1; if (D.kilitPay(Mi, d, s, o) >= 0.25) return;
      D.yanDuvar(Mi, d, s, o).forEach(function (y) { if (Math.abs(((y.r - q.r) % 180 + 180) % 180 - 90) > 5 || pl.semboller.some(function (z) { return z !== q && Math.hypot(z.x - y.x, z.y - y.y) < 0.25; })) return; var c = yerDene(pl, Mi, i, y, a); if (c && c.k.lam < a.lam && c.k.puan < a.puan && (!en || c.k.puan < en.k.puan)) en = c; });
      if (en) { a = en.k; n++; yerAl(pl, en.p); } });
    return n;
  }
  // çizildiği yerde (sapı uzadıktan sonra) üst üste gelen semboller: [[i, j]]
  function binenler(pl, Mi) {
    var iz = {}, T = Kt().TUR, L = []; Kt().planE(pl, Mi, { sz: 0.2, iz: iz, hatKesit: function () { return null; }, girisYazi: {} }); var P = pl.semboller.map(function (q) { if (!T[q.t] || T[q.t].g === 'zayif') return null; if (q.r == null) return [q.x, q.y]; var a = q.r * Math.PI / 180, f = ((iz.sapV || {})[q.id] || 0) + 0.17; return [q.x + Math.cos(a) * f, q.y + Math.sin(a) * f]; });
    P.forEach(function (u, i) { for (var j = i + 1; u && j < P.length; j++) if (P[j] && dist(u, P[j]) < 0.18) L.push([i, j]); }); return L;
  }
  // üst üste gelen iki sembolden programın koyduğu, duvar boyunca en az kayacağı boş yere kayar (en çok 60 cm; kapı açıklığına ve başka odaya geçmez). Dönüş: kayan sayısı
  function binenAyir(pl, Mi) {
    if (!Mi || !pl.cad) return 0; var D = Dz(), K = Kt(), n = 0, B = binenler(pl, Mi), a, KP; if (!B.length) return 0; KP = D.kapilar(Mi); a = yerOlc(kop1(pl), Mi);
    for (var t = 0; t < 6 && B.length; t++) { var al = B.some(function (c) { return c.slice().reverse().some(function (i) { var q = pl.semboller[i]; if (!/^(daire|duzen)$/.test(q.oto) || q.r == null) return false; var r = q.r * Math.PI / 180, o = D.sortiOda(Mi, q);
        return [0.1, -0.1, 0.15, -0.15, 0.2, -0.2, 0.25, -0.25, 0.3, -0.3, 0.4, -0.4, 0.5, -0.5, 0.6, -0.6].some(function (u) { var y = { x: r3(q.x - Math.sin(r) * u), y: r3(q.y + Math.cos(r) * u), r: q.r }, w = K.enYakinDuvar(Mi, y.x + Math.cos(r) * 0.03, y.y + Math.sin(r) * 0.03, 0.05); if (!w || w.nx * Math.cos(r) + w.ny * Math.sin(r) < 0.9 || D.odaNo(Mi, y.x + Math.cos(r) * 0.15, y.y + Math.sin(r) * 0.15, 1) !== o) return false;
          if (KP.some(function (k) { return Math.hypot(k.x - y.x, k.y - y.y) < k.w / 2 + 0.08; }) || pl.semboller.concat([pl.pano]).some(function (z, m, A) { return z && z !== q && (m === A.length - 1 ? Math.hypot(z.x - y.x, z.y - y.y) < 0.6 : z.r === q.r && Math.hypot(z.x - y.x, z.y - y.y) < 0.2); })) return false;
          var e = yerDene(pl, Mi, i, y, a); if (!e || binenler(e.p, Mi).length >= B.length) return false; a = e.k; yerAl(pl, e.p); n++; return true; }); }); }); if (!al) break; B = binenler(pl, Mi); }
    return n;
  }
  // "Tesisatı kur"un ağır bölümü, adım adım: linyelere ayırma, düzenleme, dar yerdeki anahtarlar. o: { sec, eksik: yalnız linyesizler ayrılır }
  function* kurHepsiG(pl, Mi, o) {
    var D = Dz(); if (!Mi || !D || !D.gecKanat || !D.kapilar(Mi).some(function (d) { return D.gecisYay(Mi, d); })) return yield* kurHepsiTekG(pl, Mi, o);
    var P0 = kop1(pl), g1 = kurHepsiTekG(pl, Mi, o), q1, r, k1; for (q1 = g1.next(); !q1.done; q1 = g1.next()) yield { oran: q1.value.oran / 2, ad: q1.value.ad }; r = q1.value; if (!r.r.ok) return r;
    // gece 2027-01-01: kanadı çizilmiş ama geçiş diye tanınan kapı varsa ve çizim kusurluysa kurulum, o kapılar kapı sayılarak bir kez daha denenir. Hiçbir kusuru artmayan ve daha az kesişen alınır
    var olc = function (p) { var y = kop1(p), k = yerOlc(y, Mi); k.binen = binenler(y, Mi).length; return k; }, top = function (k) { return k.kesisme + k.lam + k.ters; }; k1 = olc(pl); if (top(k1) < 3) return r;
    var P = kop1(P0), g = kurHepsiTekG(P, Mi, o), adim = function () { return D.gecKanat(Mi, function () { return g.next(); }); }, q; try { for (q = adim(); !q.done; q = adim()) yield { oran: 0.5 + q.value.oran / 2, ad: 'İkinci yol: ' + q.value.ad }; } catch (e) { return r; }
    if (!q.value.r.ok) return r; var k2 = olc(P); if (top(k2) >= top(k1) || k2.boy > k1.boy * 1.1 || ['kesisme', 'lam', 'ters', 'binme', 'govde', 'kopuk', 'karisik', 'binen'].some(function (n) { return k2[n] > k1[n]; }) || k2.kirik > k1.kirik + 1 || k2.kapi > k1.kapi + 2 || k2.islak > k1.islak + 0.01 || k2.dis > k1.dis + 0.01 || k2.kuru > k1.kuru + 0.3) return r;
    Object.keys(pl).forEach(function (a) { if (!(a in P)) delete pl[a]; }); Object.assign(pl, P); return q.value;
  }
  function* kurHepsiTekG(pl, Mi, o) {
    o = o || {}; var X = Ln(), K = Kt(); yield { oran: 0, ad: 'Linyelere ayrılıyor' }; if (o.eksik) X.otomatik(pl, Mi, o.sec, false); else { K.otoLinye(pl, Mi, o.sec); if (Mi && pl.stil === 'proje') Dz().anahtarTamamla(pl, Mi, false); if (pl.numara === 'sag') K.numaraSag(pl, Mi, true); }
    var y = anlik(pl), r; try { r = yield* kurDuzenleG(pl, Mi); } catch (e) { r = { ok: false }; } if (!r.ok) { y = JSON.parse(y); pl.semboller = y[0]; if (y[1]) pl.cad = y[1]; else delete pl.cad; if (y[2]) pl.pano = y[2]; return { r: r, yan: 0 }; }
    yield { oran: 0.97, ad: 'Anahtar yerleri denetleniyor' }; var y2 = anlik(pl), n = 0; try { n = anahtarYan(pl, Mi); binenAyir(pl, Mi); } catch (e) { y2 = JSON.parse(y2); pl.semboller = y2[0]; pl.cad = y2[1]; if (y2[2]) pl.pano = y2[2]; } return { r: r, yan: n };
  }
  // gece 2026-12-29: pencerenin altından, içeriden giden hat dışarıda sayılmaz (duvar çizgisi pencerede kesildiği için sayılıyordu); şaftın ve bacanın içine taşan hat ise sayılır
  // v240: hattın dairenin dışında kalan boyu (m): bina dışı, asansör / şaft, merdiven ve sahanlık, hiçbir odaya ve duvara ait olmayan yer
  function disBoy(Mi, P) {
    if (!Mi || !Dz()) return 0; var O = Kt().odalar(Mi), D = Dz(), kotu = {}, t = 0, KP, oz = (Mi._ozel || []).filter(function (o) { return /^(saft|baca)$/.test(o.tip); }), pen = (Mi._aciklik || (Mi.an || {}).bosluk || []).filter(function (b) { return b.tip === 'pencere'; }); if (!O.length) return 0; KP = D.kapilar(Mi); O.forEach(function (o) { if (/asans|şaft|saft|baca|merdiven|sahanl|kat hol|bina hol/i.test(o.isim || '')) kotu[o.i] = 1; });
    P.forEach(function (s) { var L = dist(s[0], s[1]), n = Math.max(1, Math.round(L / 0.05)); for (var i = 0; i < n; i++) { var u = (i + 0.5) / n, x = s[0][0] + (s[1][0] - s[0][0]) * u, y = s[0][1] + (s[1][1] - s[0][1]) * u, od = D.odaNo(Mi, x, y, 0), e; if (oz.some(function (o) { return x > o.x1 + 0.02 && x < o.x2 - 0.02 && y > o.y1 + 0.02 && y < o.y2 - 0.02; })) { t += L / n; continue; } if (od >= 0 ? kotu[od] : D.disMi(Mi, x, y) || (!(e = Kt().enYakinDuvar(Mi, x, y, 0.3)) || e.d > 0.25) && !KP.some(function (k) { return Math.hypot(x - k.x, y - k.y) < k.w / 2 + 0.15; }) && !pen.some(function (b) { return Math.abs((x - b.x) * Math.cos(b.a) + (y - b.y) * Math.sin(b.a)) < b.w / 2 + 0.15 && Math.abs(-(x - b.x) * Math.sin(b.a) + (y - b.y) * Math.cos(b.a)) < 0.35; })) t += L / n; } }); return r3(t);
  }
  // v247: ayrık sembolleri bağlar. Az ayrıkta (3'ten az) yalnız eksik parça çekilir, çizilmiş hatlara dokunulmaz. Çoksa iki yol denenir: eksikleri eklemek ya da aydınlatmayı
  // (çizilmiş anahtar ↔ armatür eşleri korunarak) baştan çekmek; daha az kopuk, sonra daha düzgün olan kalır. Dönüş: { once, son, yeni: baştan çekildi mi }
  function onar(pl, Mi, sec, duz) {
    var X = Ln(), once = X.kopukSem(pl), al = function () { return JSON.stringify([pl.semboller, pl.cad || null, pl.pano || null]); }, ver = function (y) { y = JSON.parse(y); pl.semboller = y[0]; if (y[1]) pl.cad = y[1]; else delete pl.cad; if (y[2]) pl.pano = y[2]; }; var kr = X.cihazAyir(pl, Mi); if (kr) once = X.kopukSem(pl); if (!once.length) return { once: 0, son: 0, ayri: kr };
    var y0 = al(), is = /^(isik|anahtar)$/, cok = once.length >= 3 && once.some(function (q) { return is.test((Kt().TUR[q.t] || {}).g); }), dz = function () { try { var r = duzenle(pl, Mi); return (r.sonra || r.once || { puan: 1e9 }).puan; } catch (e) { return 1e9; } };
    X.onar(pl, Mi, sec); var a = { k: X.kopukSem(pl).length, p: 0 }; if (!cok && !duz) return { ayri: kr, once: once.length, son: a.k }; a.p = dz(); a.y = al(); if (!cok) return { ayri: kr, once: once.length, son: a.k };
    ver(y0); var b = null, r = X.aydTopla(pl, Mi, sec); if (r.ok) { if (X.kopukSem(pl).length) X.onar(pl, Mi, sec); b = { p: dz() }; b.k = X.kopukSem(pl).length; } if (b && (b.k < a.k || b.k === a.k && b.p < a.p)) return { ayri: kr, once: once.length, son: b.k, yeni: true, puan: [a.p, b.p] }; ver(a.y); return { ayri: kr, once: once.length, son: a.k, puan: [a.p, b && b.p] };
  }
  function hatDis(pl, Mi, sec) { var P = []; pl.cad.hatlar.forEach(function (h) { if (h.lamba || !h.linye || (sec && !sec(h))) return; for (var i = 1; i < h.pts.length; i++) P.push([h.pts[i - 1], h.pts[i]]); }); return disBoy(Mi, P); }
  // çizilen hat daire dışına taşıyorsa aynı semboller, aynı linye olarak duvar içinden yeniden çekilir (motorun yolu daha az taşıyorsa)
  function icindenCek(pl, Mi, once, r) {
    if (!r.ok || !Mi) return r; var id = {}; r.hatlar.forEach(function (x) { id[x] = 1; }); var d = hatDis(pl, Mi, function (h) { return id[h.id]; }); if (d < 0.15) return r;
    var sem = {}; pl.cad.baglar.forEach(function (b) { if (id[b.hat] && b.hedef.tip === 'sembol') sem[b.hedef.id] = 1; }); var y = JSON.parse(once), kp = { semboller: y[0], cad: y[1] || undefined, pano: y[2] || undefined }; kp = Object.assign(JSON.parse(JSON.stringify(pl)), kp); if (!y[1]) delete kp.cad;
    var S = kp.semboller.filter(function (q) { return sem[q.id]; }), X = Ln(), t; if (!S.length) return r; Cd().veri(kp); try { t = X.tikla(kp, Mi, S, r.yeni ? null : r.no); if (!t.ok) return r; X.elleCevir(kp, Mi, t.no); } catch (e) { return r; } if (hatDis(kp, Mi, function (h) { return h.linye.no === t.no; }) > d - 0.1) return r;
    pl.semboller = kp.semboller; pl.cad = kp.cad; if (kp.pano) pl.pano = kp.pano; return { ok: true, no: t.no, yeni: r.yeni, sembol: S.length, pano: true, icinden: d, hatlar: pl.cad.hatlar.filter(function (h) { return h.linye && h.linye.no === t.no; }).map(function (h) { return h.id; }), uyari: ['Çizdiğiniz yolun ' + d.toFixed(1).replace('.', ',') + ' metresi dairenin dışında kalıyordu; hat duvar boyunca içeriden çekildi'] };
  }
  function anlik(pl) { return JSON.stringify([pl.semboller, pl.cad || null, pl.pano || null]); }

  // ------------------------------------------------------------------ v240: PANO ÖNÜ SIRASI
  // Kullanıcı kuralı: soldan gelen hat panonun en solundaki, sağdan gelen en sağındaki ilk boşluğa girer. Duvara yakın gelen en dıştaki yeri alır; dönüşler iç içe olur, kesişme çıkmaz.
  // Yalnız pano önündeki parçalar değişir, hattın geri kalanı yerinde durur. Sıra kesişmeyi ya da binmeyi artıracaksa hiçbir şey değişmez.
  function panoSirala(pl, Mi) {
    var pn = pl.pano, C = Cd(), X = Ln(), bos = { ok: true, degisen: 0 }; if (!pn || pn.r == null || pl.stil !== 'proje' || !pl.cad || !pl.cad.hatlar.length) return bos; var a = pn.r * Math.PI / 180, n = [Math.round(Math.cos(a) * 1e6) / 1e6, Math.round(Math.sin(a) * 1e6) / 1e6]; if (Math.max(Math.abs(n[0]), Math.abs(n[1])) < 0.999) return bos;
    var t = [n[1], -n[0]], Y = X.panoYari(pl), gen = Y - 0.04, on = Dz().PROFIL.panoDer, L = function (p) { return [(p[0] - pn.x) * t[0] + (p[1] - pn.y) * t[1], (p[0] - pn.x) * n[0] + (p[1] - pn.y) * n[1]]; }, G = function (u, v) { return [r3(pn.x + t[0] * u + n[0] * v), r3(pn.y + t[1] * u + n[1] * v)]; };
    var E = [], sabit = []; pl.cad.baglar.forEach(function (b) { if (b.hedef.tip !== 'pano' || b.hedef.id !== 'ana') return; var h = C.hatBul(pl, b.hat); if (h && h.linye && h.linye.kitap && !h.lamba) E.push({ b: b, h: h, no: h.linye.no, ters: b.k > 0 }); });
    Kt().linyeler(pl, {}, Mi).forEach(function (l) { if (!l.manuel) X.parcalar(l).forEach(function (s) { if (!s.d) sabit.push([L(s.a), L(s.b)]); }); }); if (E.length < 1) return bos;
    var N = E.length + 1, Uw = Y + 0.15 + N * SERIT, Vh = on + 0.15 + 2 * N * SERIT, uclar = []; pl.cad.hatlar.forEach(function (h) { uclar.push({ h: h, p: h.pts[0] }, { h: h, p: h.pts[h.pts.length - 1] }); });
    E = E.filter(function (e) {
      var P = e.h.pts.map(L), i = 1, tut_ = function () { for (var k = 1; k < P.length; k++) sabit.push([P[k - 1], P[k]]); return false; }; if (e.ters) P.reverse(); if (Math.abs(P[0][1] - on) > 0.02 || Math.abs(P[0][0]) > Y + 0.02) return tut_(); while (i < P.length && Math.abs(P[i][0]) <= Uw && P[i][1] <= Vh && P[i][1] >= -0.02) i++; if (i >= P.length) return tut_();
      var q = P[i - 1], s = P[i], son = P.length - 1, dolu = function (k) { var g = e.ters ? son - k : k; return C.baglantiBul(pl, e.h.id, g) || C.dugumBul(pl, e.h.id, g); }; for (var k = 1; k < i; k++) if (dolu(k)) return tut_();
      var on_ = e.h.pts.slice(); if (e.ters) on_.reverse(); if (uclar.some(function (z) { return z.h !== e.h && z.h.linye && z.h.linye.no === e.no && C.polyYakin(on_.slice(0, i + 1), z.p).d < 0.005 && dist(z.p, on_[i]) > 0.005; })) return tut_();
      e.P = P; e.j = i; if (Math.abs(q[1] - s[1]) < 0.004) { e.tip = 'yan'; e.v = s[1]; e.yn = s[0] < q[0] ? -1 : 1; if (Math.abs(s[0]) <= Uw) return tut_(); } else if (Math.abs(q[0] - s[0]) < 0.004) { e.u = s[0]; if (s[1] < q[1]) { e.tip = 'ust'; e.yn = e.u < 0 ? -1 : 1; if (Math.abs(e.u) < Y + 0.03) return tut_(); } else { e.tip = 'on'; } } else return tut_(); return true; });
    if (!E.length) return bos;
    var bosMu = function (u) { return !sabit.some(function (s) { return C.segYakin(s[0], s[1], [u, on + 0.02]).d < SERIT * 0.7; }); }, yeni = [], enDip = on + ARA_, kul = [], al = function (yn) { for (var u = yn * gen; u * yn > -gen - 0.001; u -= yn * SERIT) { var v = r3(u); if (bosMu(v) && !kul.some(function (z) { return Math.abs(z - v) < SERIT * 0.7; })) { kul.push(v); return v; } } return null; }, olmaz = false;
    [-1, 1].forEach(function (yn) {
      var K = E.filter(function (e) { return e.tip !== 'on' && e.yn === yn; }), kat = on + ARA_, kol = Y + ARA_; K.sort(function (p, q) { return (p.tip === 'ust' ? 0 : 1) - (q.tip === 'ust' ? 0 : 1) || (p.tip === 'ust' ? Math.abs(p.u) - Math.abs(q.u) : p.v - q.v) || p.no - q.no; });
      K.forEach(function (e) { var u = al(yn); if (u == null) { olmaz = true; return; } var o = [[u, on]], v = kat;
        if (e.tip === 'ust') { o.push([u, v], [e.u, v]); kol = Math.max(kol, Math.abs(e.u) + SERIT); } else if (e.v >= kat - 0.004) { v = e.v; o.push([u, v]); } else { o.push([u, v], [yn * kol, v], [yn * kol, e.v]); kol += SERIT; }
        kat = r3(v + SERIT); enDip = Math.max(enDip, kat); yeni.push([e, o]); }); });
    var M = E.filter(function (e) { return e.tip === 'on'; }).sort(function (p, q) { return p.u - q.u || p.no - q.no; }), sol = kul.filter(function (u) { return E.some(function (e) { return e.yn === -1; }) && yeni.some(function (y) { return y[0].yn === -1 && y[1][0][0] === u; }); }), sag = kul.filter(function (u) { return sol.indexOf(u) < 0; }), lo = sol.length ? Math.max.apply(null, sol) + SERIT : -gen, hi = sag.length ? Math.min.apply(null, sag) - SERIT : gen, son = lo - SERIT;
    M.forEach(function (e, i) { var u = Math.max(son + SERIT, Math.min(hi - (M.length - 1 - i) * SERIT, Math.max(lo + i * SERIT, e.u))); for (var k = 0; k < 20 && !bosMu(u); k++) u += SERIT; if (u > gen + 0.03) olmaz = true; son = u; e.s = r3(u); });
    var ats = M.filter(function (e) { return e.u < e.s - 0.004; }), ats2 = M.filter(function (e) { return e.u > e.s + 0.004; }).reverse(); M.forEach(function (e) { var i = ats.indexOf(e) >= 0 ? ats.indexOf(e) : ats2.indexOf(e), o = [[e.s, on]]; if (i >= 0) { var v = r3(enDip + i * SERIT); if (v > e.P[e.j][1] - 0.02) olmaz = true; o.push([e.s, v], [e.u, v]); } else o[0][0] = r3(e.u); yeni.push([e, o]); });
    if (olmaz) return bos;
    var yed = anlik(pl), k0 = kusur(pl, Mi), dg = 0;
    yeni.forEach(function (z) { var e = z[0], o = z[1].filter(function (p, i, A) { return !i || Math.hypot(p[0] - A[i - 1][0], p[1] - A[i - 1][1]) > 0.004; }), eski = e.h.pts.slice(), m = eski.length; if (e.ters) eski.reverse(); var y = o.map(function (p) { return G(p[0], p[1]); }).concat(eski.slice(e.j)), fark = y.length - m; if (JSON.stringify(y) === JSON.stringify(eski)) return; dg++;
      var kay = function (x) { if (x.hat !== e.h.id) return; if (e.ters) { if (x.k === m - 1) x.k = y.length - 1; } else if (x.k > 0) x.k += fark; }; pl.cad.baglar.forEach(kay); pl.cad.dugumler.forEach(function (d) { d.dallar.forEach(kay); }); e.h.pts = e.ters ? y.reverse() : y; delete e.h.linye.oto;
      var bp = (pn.bp || []).filter(function (x) { return x.id === e.b.hedef.bp; })[0], G2 = C.panoGeo(pn), p0 = e.h.pts[e.b.k]; if (bp) bp.u = r3((p0[0] - G2.merkez[0]) * G2.t[0] + (p0[1] - G2.merkez[1]) * G2.t[1]); });
    if (!dg) return bos; var k1 = kusur(pl, Mi); if (k1.kesisme > k0.kesisme || k1.binme > k0.binme || k1.govde > k0.govde || k1.dis > k0.dis + 0.05) { var g = JSON.parse(yed); pl.semboller = g[0]; pl.cad = g[1]; pl.pano = g[2]; return Object.assign({ red: [k0, k1] }, bos); } return { ok: true, degisen: dg, once: k0, sonra: k1 };
  }
  // serbest çizim: düzeltilmiş hat + daire dışı denetimi + pano sırası
  function ciz(pl, Mi, ham, o) { var y = anlik(pl), r = icindenCek(pl, Mi, y, Ln().cizimUygula(pl, Mi, ham, o)); if (r.ok) r.sira = panoSirala(pl, Mi).degisen; return r; }

  // ------------------------------------------------------------------ 3) ÇOĞALT
  // kaynak sembolden imleç yönünde, duvar boyunca. o: { adet, aralik } sabit aralık | { adet, bol: true } imlece kadar eşit böl. Dönüş: { yer: [{x, y, r}], atlanan }
  function cogalt(pl, Mi, q, w, o) {
    var n = q.r == null || q.r === '' ? null : [Math.cos(q.r * Math.PI / 180), Math.sin(q.r * Math.PI / 180)], u, adet = Math.max(1, Math.min(50, Math.round(o.adet) || 1)); if (n) u = [-n[1], n[0]]; else u = Math.abs(w[0] - q.x) >= Math.abs(w[1] - q.y) ? [1, 0] : [0, 1];
    var t = (w[0] - q.x) * u[0] + (w[1] - q.y) * u[1]; if (Math.abs(t) < 0.05) return { yer: [], atlanan: 0 }; if (t < 0) { u = [-u[0], -u[1]]; t = -t; } var ar = o.bol ? t / adet : Math.max(0.1, o.aralik || 1.5), out = [], at = 0, D = Mi && Dz() ? Dz().kapilar(Mi) : [], K = Kt();
    var duvarda = function (x, y) { if (!n || !Mi) return true; return K.duvarlar(Mi).some(function (d) { var L = d[4], s = ((x - d[0]) * (d[2] - d[0]) + (y - d[1]) * (d[3] - d[1])) / (L * L), px = d[0] + (d[2] - d[0]) * s, py = d[1] + (d[3] - d[1]) * s; return s > -0.02 / L && s < 1 + 0.02 / L && Math.hypot(px - x, py - y) < 0.06 && Math.abs((d[2] - d[0]) / L * n[0] + (d[3] - d[1]) / L * n[1]) < 0.1; }); }, bosK = duvarda(q.x, q.y);
    for (var i = 1; i <= adet; i++) { var x = r3(q.x + u[0] * ar * i), y = r3(q.y + u[1] * ar * i); if ((bosK && !duvarda(x, y)) || (n && D.some(function (d) { return Math.hypot(d.x - x, d.y - y) < d.w / 2 + 0.1; })) || (Mi && (x < 0 || y < 0 || x > Mi.W || y > Mi.H)) || pl.semboller.some(function (z) { return z !== q && Math.hypot(z.x - x, z.y - y) < 0.2; })) { at++; continue; } out.push({ x: x, y: y, r: q.r }); }
    return { yer: out, atlanan: at, aralik: ar };
  }
  // ------------------------------------------------------------------ v241: SİMETRİK (arka arkaya) SEMBOL
  function yonu(q) { if (q.r == null || q.r === '') return null; var a = q.r * Math.PI / 180, n = [Math.round(Math.cos(a) * 1e6) / 1e6, Math.round(Math.sin(a) * 1e6) / 1e6]; return n; }
  // p noktası n yönüne bakan bir duvar yüzünün üstünde mi (uçtan 3 cm içeride)
  function yuzde(Mi, p, n) { return Kt().duvarlar(Mi).some(function (d) { var ux = (d[2] - d[0]) / d[4], uy = (d[3] - d[1]) / d[4]; if (Math.abs(ux * n[0] + uy * n[1]) > 0.05) return false; var s = (p[0] - d[0]) * ux + (p[1] - d[1]) * uy; return s >= 0.03 && s <= d[4] - 0.03 && Math.abs((p[0] - d[0]) * uy - (p[1] - d[1]) * ux) < 0.012; }); }
  // duvarın öbür yüzündeki tam karşılık. Dönüş: { x, y, r } | null (karşısı oda değil ya da duvar bitmiş)
  function karsi(pl, Mi, q) {
    var n = yonu(q); if (!n || !Mi) return null; var D = Dz(), en = null, od = function (p) { return D.odaNo(Mi, p[0] - n[0] * 0.15, p[1] - n[1] * 0.15, 0) >= 0; }, P = function (v) { return [r3(q.x - n[0] * v), r3(q.y - n[1] * v)]; };
    Kt().duvarlar(Mi).forEach(function (d) { var ux = (d[2] - d[0]) / d[4], uy = (d[3] - d[1]) / d[4]; if (Math.abs(ux * n[0] + uy * n[1]) > 0.05) return; var s = (q.x - d[0]) * ux + (q.y - d[1]) * uy, v = (q.x - d[0]) * n[0] + (q.y - d[1]) * n[1]; if (s < 0.03 || s > d[4] - 0.03 || v < 0.03 || v > 0.6) return; if (od(P(v)) && (en == null || v < en)) en = v; });
    if (en == null && od([q.x, q.y])) en = 0; if (en == null) return null; var p = P(en); return { x: p[0], y: p[1], r: Math.round((((q.r + 180) % 360) + 360) % 360 * 10) / 10 };
  }
  // q'nun arkasında, duvarın öbür yüzünde ve duvar boyunca en çok tol uzaktaki sembol
  function karsidaki(pl, Mi, q, tol) {
    var n = yonu(q), en = null; if (!n) return null; (pl.semboller || []).forEach(function (z) { if (z === q || (q.id && z.id === q.id)) return; var m = yonu(z); if (!m || m[0] * n[0] + m[1] * n[1] > -0.99) return; var v = (q.x - z.x) * n[0] + (q.y - z.y) * n[1], u = Math.abs(-(q.x - z.x) * n[1] + (q.y - z.y) * n[0]); if (v < -0.005 || v > 0.6 || u > tol) return; if (!en || u < en.u) en = { z: z, u: u }; }); return en && en.z;
  }
  function eslenik(q, z) { var n = yonu(q), t = [-n[1], n[0]], d = (z.x - q.x) * t[0] + (z.y - q.y) * t[1]; return { x: r3(q.x + t[0] * d), y: r3(q.y + t[1] * d) }; }
  // yerleştirirken / sürüklerken: karşıdaki sembolün tam hizasına oturur. Dönüş: karşıdaki sembol | null
  function simetriOturt(pl, Mi, q, tol) { var z = Mi && karsidaki(pl, Mi, q, tol || 0.25); if (!z) return null; var p = eslenik(q, z); if (!yuzde(Mi, [p.x, p.y], yonu(q))) return null; q.x = p.x; q.y = p.y; return z; }
  // plandaki hafif kaymış çiftler (aynı türden, en çok tol) tam karşılıklı olur; bağlı hattın ayağı sembolle birlikte kayar. sec: yalnız bu semboller (verilmezse yalnız priz ve cihazlar; anahtar ve zilin yeri kapıya bağlıdır). Dönüş: { say, kalan }
  function simetriHizala(pl, Mi, tol, sec) {
    var C = Cd(), K = Kt(), bit = [], say = 0, kalan = 0; if (!Mi) return { say: 0, kalan: 0 }; var bagli = function (q) { return q.id && ((pl.cad || {}).baglar || []).some(function (b) { return b.hedef.tip === 'sembol' && b.hedef.id === q.id; }); };
    pl.semboller.forEach(function (q) { if (bit.indexOf(q) >= 0) return; var z = karsidaki(pl, Mi, q, tol || 0.25); if (!z || bit.indexOf(z) >= 0 || (sec && sec.indexOf(q) < 0 && sec.indexOf(z) < 0) || (K.TUR[z.t] || {}).g !== (K.TUR[q.t] || {}).g || (!sec && !/^(priz|priz3|cihaz)$/.test((K.TUR[q.t] || {}).g))) return; bit.push(q, z);
      var a = bagli(q) && !bagli(z) ? z : bagli(z) && !bagli(q) ? q : z, b = a === z ? q : z, dene = function (a, b) {
        var p = eslenik(a, b), dx = p.x - a.x, dy = p.y - a.y; if (Math.hypot(dx, dy) < 0.0015) return 2; if (!yuzde(Mi, [p.x, p.y], yonu(a))) return 0; var yed = anlik(pl), ks = dx ? 0 : 1, nz = yonu(a), H = ((pl.cad || {}).hatlar || []).filter(function (h) { return h.linye && h.linye.no === a.l; }), N = {};
        // sembolden duvara dik giden ayağın bütün noktaları birlikte kayar
        H.forEach(function (h) { h.pts.forEach(function (w) { var u = Math.abs(ks ? w[1] - a.y : w[0] - a.x), v = Math.abs((w[0] - a.x) * nz[0] + (w[1] - a.y) * nz[1]); if (u < 0.005 && v < 0.6) N[key(w)] = 1; }); }); var eg0 = egri(H); H.forEach(function (h) { h.pts.forEach(function (w) { if (N[key(w)]) { w[0] = r3(w[0] + dx); w[1] = r3(w[1] + dy); } }); }); ((pl.cad || {}).dugumler || []).forEach(function (d) { if (N[key([d.x, d.y])] && d.dallar.some(function (x) { var h = C.hatBul(pl, x.hat); return h && h.linye && h.linye.no === a.l; })) { d.x = r3(d.x + dx); d.y = r3(d.y + dy); } });
        var i = pl.semboller.indexOf(a); a.x = p.x; a.y = p.y; if (egri(H) > eg0) { var g = JSON.parse(yed); Object.assign(pl.semboller[i], g[0][i]); if (g[1]) pl.cad = g[1]; return 0; } return 1; };
      var s = dene(a, b); if (!s) s = dene(b, a); if (s === 1) say++; else if (!s) kalan++; }); return { say: say, kalan: kalan };
  }
  function egri(H) { var n = 0; H.forEach(function (h) { if (!h.lamba) for (var i = 1; i < h.pts.length; i++) if (Math.abs(h.pts[i][0] - h.pts[i - 1][0]) > 0.004 && Math.abs(h.pts[i][1] - h.pts[i - 1][1]) > 0.004) n++; }); return n; }
  var api = { kusur: kusur, kurDuzenle: kurDuzenle, kurDuzenleG: kurDuzenleG, kurHepsiG: kurHepsiG, anahtarYan: anahtarYan, binenAyir: binenAyir, binenler: binenler, kurHepsi: function (pl, Mi, o) { return bitir(kurHepsiG(pl, Mi, o)); }, duzenleG: duzenleG, onar: onar, basamakSil: basamakSil, lampKir: lampKir, dalAktar: dalAktar, bosKol: bosKol, isikSira: isikSira, armYer: armYer, armOrtala: armOrtala, armatur: armatur, yabanci: yabanci, karsi: karsi, simetriOturt: simetriOturt, simetriHizala: simetriHizala, paralelAday: paralelAday, paralelUygula: paralelUygula, paralelHam: paralelHam, duzenle: duzenle, seritDiz: seritDiz, kusur: kusur, yenidenCek: yenidenCek, panoSirala: panoSirala, disBoy: disBoy, ciz: ciz, olc: olc, modelden: modelden, cogalt: cogalt };
  if (nd) module.exports = api; else root.TuelsanLinyeDuzen = api;
})(typeof window !== 'undefined' ? window : this);
