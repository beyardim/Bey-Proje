/* Taşı ve Kopyala (gece 2026-12-30). Saf modül (DOM yok, Node'da da çalışır). Koordinatlar metre.
   - kondur: taşınan ya da kopyalanan sembolün oturacağı yer. Duvar sembolü, imlecin bulunduğu odaya bakan en yakın duvar yüzüne oturur; duvarın öbür yanına geçmez.
   - yenile: taşınan sembolün hattı düzelir. Sembol aynı duvarda kaydıysa hattın yolu değişmez, yalnız ayağı kayar; değilse eski kolu kalkar, en yakın yerden duvar dibinden yeniden bağlanır.
   - hatTasi: çizilmiş hat paralel kayar, bağlı uçları dik parçayla bağlı kalır. Hiçbir işlem öbür linyelerin yolunu değiştirmez. */
(function (root) {
  'use strict';
  var nd = typeof module !== 'undefined' && module.exports;
  function Kt() { return nd ? Kt.m || (Kt.m = require('./kat.js')) : root.TuelsanKat; }
  function Cd() { return nd ? Cd.m || (Cd.m = require('./tesisat_cad.js')) : root.TuelsanCad; }
  function Dz() { return nd ? Dz.m || (Dz.m = require('./tesisat_duzen.js')) : root.TuelsanDuzen; }
  function Ln() { return nd ? Ln.m || (Ln.m = require('./linyele.js')) : root.TuelsanLinye; }
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function kop(o) { return JSON.parse(JSON.stringify(o)); }
  function yon(q) { if (q.r == null || q.r === '') return null; var a = q.r * Math.PI / 180; return [Math.round(Math.cos(a) * 1e6) / 1e6, Math.round(Math.sin(a) * 1e6) / 1e6]; }
  function no(q) { return typeof q.l === 'number' ? q.l : null; }

  // p: sembolün gideceği yer (yakalanmış olabilir); o: { yasla: false → serbest, ofs (m), yan: imlecin ham yeri, oda buna göre seçilir }. Dönüş: { x, y, r, duvar }
  function kondur(Mi, q, p, o) {
    o = o || {}; var y = { x: r3(p[0]), y: r3(p[1]), r: q.r, duvar: false }, n0 = yon(q); if (!Mi || o.yasla === false || !Kt().DUVAR_TUR[q.t]) return y;
    Kt().odalar(Mi); var D = Dz(), h = o.yan || p, od = D.odaNo(Mi, h[0], h[1], 0); if (od < 0 && n0) od = [0.1, 0.2, 0.3, 0.45, 0.6, 0.75, 0.9].reduce(function (s, v) { return s >= 0 ? s : D.odaNo(Mi, h[0] + n0[0] * v, h[1] + n0[1] * v, 0); }, -1); if (od < 0) od = D.odaNo(Mi, h[0], h[1], 3);
    var en = null; if (od >= 0) Kt().duvarlar(Mi).forEach(function (d) {
      var L = d[4], ux = (d[2] - d[0]) / L, uy = (d[3] - d[1]) / L, pay = Math.min(0.03, L / 3), s = Math.max(pay, Math.min(L - pay, (p[0] - d[0]) * ux + (p[1] - d[1]) * uy)), f = [d[0] + ux * s, d[1] + uy * s], u = dist(f, p); if (u > 0.9 || en && u >= en.b) return;
      [[-uy, ux], [uy, -ux]].forEach(function (n) { var b = u + (n0 && n[0] * n0[0] + n[1] * n0[1] < 0.9 ? 0.06 : 0); if (en && b >= en.b) return; if (![0.12, 0.2].some(function (v) { return D.odaNo(Mi, f[0] + n[0] * v, f[1] + n[1] * v, 0) === od; })) return; var o1 = [f[0] + n[0] * 0.01, f[1] + n[1] * 0.01], o2 = [f[0] + n[0] * 0.2, f[1] + n[1] * 0.2]; if (Kt().duvarlar(Mi).some(function (w) { return w !== d && Cd().segKesis(o1, o2, [w[0], w[1]], [w[2], w[3]]); })) return;   // duvarın arka yüzü değil
        en = { b: b, f: f, n: n }; }); });
    if (!en) return y; var of = o.ofs || 0; return { x: r3(en.f[0] + en.n[0] * of), y: r3(en.f[1] + en.n[1] * of), r: Math.round(Math.atan2(en.n[1], en.n[0]) * 1800 / Math.PI) / 10, duvar: true };
  }

  // ------------------------------------------------------------------ hat
  function gov(pl, n) { return pl.cad.hatlar.filter(function (h) { return !h.lamba && h.linye && h.linye.no === n; }); }
  function uc(h) { return [h.pts[0], h.pts[h.pts.length - 1]]; }
  function egri(pl, n) { var t = 0; gov(pl, n).forEach(function (h) { for (var i = 1; i < h.pts.length; i++) { var u = Math.min(Math.abs(h.pts[i][0] - h.pts[i - 1][0]), Math.abs(h.pts[i][1] - h.pts[i - 1][1])); if (u > 0.006) t += u; } }); return t; }   // eğri parçaların sapma toplamı (m)
  // linyenin duvar delmesi ve öbür linyelerle kesişmesi
  function kotu(pl, Mi, n) {
    var C = Cd(), S = [], O = [], t = 0; pl.cad.hatlar.forEach(function (h) { if (h.lamba || !h.linye) return; for (var i = 1; i < h.pts.length; i++) (h.linye.no === n ? S : O).push([h.pts[i - 1], h.pts[i]]); });
    var W = Mi ? Kt().duvarlar(Mi) : []; S.forEach(function (s) { W.forEach(function (w) { if (C.segKesis(s[0], s[1], [w[0], w[1]], [w[2], w[3]])) t += 0.5; }); O.forEach(function (z) { if (C.segKesis(s[0], s[1], z[0], z[1])) t++; }); }); return t;
  }
  function boy(pl, n) { return gov(pl, n).reduce(function (t, h) { return t + Cd().uzunluk(h.pts); }, 0); }
  function kopuk(pl, n) { return Ln().kopukSem(pl).filter(function (q) { return q.l === n; }).length; }
  function bag(pl, q) { return ((pl.cad || {}).baglar || []).filter(function (b) { return b.hedef.tip === 'sembol' && b.hedef.id === q.id; }); }

  // 1) aynı duvarda kayma: sembolün ve hat ayağının düğümü duvar boyunca kayar. Komşu düğümü geçerse ya da eğri parça çıkarsa olmaz
  function kaydir(pl, q, e) {
    var n = yon(e), m = yon(q), C = Cd(), Q0 = [e.x, e.y], Q1 = [q.x, q.y]; if (!n || !m || n[0] * m[0] + n[1] * m[1] < 0.99) return false; var k = Math.abs(n[0]) > 0.7 ? 1 : 0, d = Q1[k] - Q0[k]; if (Math.abs(n[k]) > 0.01 || Math.abs(Q1[1 - k] - Q0[1 - k]) > 0.006) return false;
    var G = gov(pl, q.l), D = [Q0], es = function (a, b) { return dist(a, b) < 0.006; }, dugum = function (p) { return D.some(function (z) { return es(z, p); }); };
    G.forEach(function (h) { [[0, 1], [h.pts.length - 1, h.pts.length - 2]].forEach(function (z) { var a = h.pts[z[0]], b = h.pts[z[1]]; if (es(a, Q0) && Math.abs(a[k] - b[k]) < 0.012 && Math.abs(a[1 - k] - b[1 - k]) > 0.012 && !dugum(b)) D.push(b.slice()); }); }); if (!G.some(function (h) { return uc(h).some(function (p) { return es(p, Q0); }); })) return false;
    if (pl.semboller.some(function (z) { return z !== q && z.l === q.l && Ln().linyelenir(z) && dugum([z.x, z.y]); })) return false;   // iki sembol aynı düğümde
    var olur = true; G.forEach(function (h) {
      var Y = h.pts.map(function (p) { if (!dugum(p)) return p; var z = p.slice(); z[k] = r3(p[k] + d); return z; });
      for (var i = 1; i < Y.length; i++) { var a = Y[i - 1], b = Y[i], x = h.pts[i - 1], y = h.pts[i]; if (Math.abs(a[0] - b[0]) > 0.006 && Math.abs(a[1] - b[1]) > 0.006 && (Math.abs(x[0] - y[0]) < 0.006 || Math.abs(x[1] - y[1]) < 0.006)) olur = false; if ((y[k] - x[k]) * (b[k] - a[k]) < -1e-9 || Math.abs(y[k] - x[k]) > 0.01 && Math.abs(b[k] - a[k]) < 0.04) olur = false; }
      h._y = Y; });
    // ayak, bölünmemiş bir hattın üstündeyse o hattın içinde kalmalı
    if (olur) G.forEach(function (h) { if (h.pts.some(dugum)) return; D.forEach(function (p) { if (C.polyYakin(h.pts, p).d < 0.006) { var z = p.slice(); z[k] = r3(p[k] + d); if (C.polyYakin(h.pts, z).d > 0.006) olur = false; } }); });
    G.forEach(function (h) { if (olur) h.pts = h._y; delete h._y; }); return olur;
  }
  // 2) eski kol kalkar, sembol yeni yerinden yeniden bağlanır
  function yeniden(pl, Mi, q, e) {
    var X = Ln(), C = Cd(), n = q.l, lel = q.lel, Q0 = [e.x, e.y], c = pl.cad, yal = {}; c.baglar = c.baglar.filter(function (b) { return !(b.hedef.tip === 'sembol' && b.hedef.id === q.id); });
    c.hatlar = c.hatlar.filter(function (h) { return !(h.linye && h.linye.no === n && Cd().uzunluk(h.pts) < 0.004 && dist(h.pts[0], Q0) < 0.006); }); var var_ = {}; c.hatlar.forEach(function (h) { var_[h.id] = 1; }); c.baglar = c.baglar.filter(function (b) { return var_[b.hat]; });
    gov(pl, n).forEach(function (h) { if (uc(h).some(function (p) { return dist(p, Q0) < 0.006; })) yal[h.id] = 1; }); delete q.l;
    // eski yerde başka bağlantısı kalmayan kol son bağlantıya kadar kısalır
    for (var t = 0; t < 6; t++) { var n0 = JSON.stringify(c.hatlar.map(function (h) { return h.pts; })); X.ucKis(pl, yal); if (JSON.stringify(c.hatlar.map(function (h) { return h.pts; })) === n0) break; gov(pl, n).forEach(function (h) { yal[h.id] = 1; }); }
    c = pl.cad; X.artikSil(pl, n); var ok = false, kalan = pl.semboller.some(function (z) { return z !== q && z.l === n && X.linyelenir(z); });
    if (gov(pl, n).length && kalan) { var r = X.tikla(pl, Mi, [q], n); ok = r.ok && q.l === n && X.bagliMi(pl, q); }
    if (!ok) { q.l = n; if (!kalan) { var L = c.hatlar.filter(function (h) { return h.linye && h.linye.no === n; }), oz = L[0] && kop(L[0].linye); C.sil(pl, L.map(function (h) { return h.id; })); X.elleCevir(pl, Mi, n); if (oz) pl.cad.hatlar.forEach(function (h) { if (h.linye && h.linye.no === n) h.linye = kop(oz); }); ok = gov(pl, n).length > 0; } }
    // yeni kol bağlandıktan sonra eski ayakta boşta kalan uç kısalır
    var ne = yon(e), ay = {}; gov(pl, n).forEach(function (h) { if (uc(h).some(function (p) { var dx = p[0] - Q0[0], dy = p[1] - Q0[1]; return ne ? Math.abs(-dx * ne[1] + dy * ne[0]) < 0.006 && Math.abs(dx * ne[0] + dy * ne[1]) < 0.8 : dist(p, Q0) < 0.006; })) ay[h.id] = 1; }); if (Object.keys(ay).length) X.ucKis(pl, ay);
    q.l = n; if (lel) q.lel = lel; else delete q.lel; return ok;
  }
  // 3) son çare: ayak hattın hizasında kalır, köşeyle sembole döner (eğri parça bırakmaz)
  function koseli(pl, q, e) {
    var Q0 = [e.x, e.y], Q1 = [q.x, q.y], n = yon(q) || yon(e), k = n && Math.abs(n[0]) > 0.7 ? 1 : 0; gov(pl, q.l).forEach(function (h) { [0, 1].forEach(function (s) {
      if (s) h.pts.reverse(); if (dist(h.pts[0], Q0) < 0.006) { var F = h.pts[1], K = k ? [F[0], Q1[1]] : [Q1[0], F[1]]; h.pts[0] = Q1.slice(); if (dist(K, F) > 0.004 && dist(K, Q1) > 0.004) { h.pts.splice(1, 0, K); pl.cad.baglar.forEach(function (b) { if (b.hat === h.id) { if (s) { if (b.k === 0 && 0) b.k = 0; } else if (b.k > 0) b.k++; } }); } } if (s) h.pts.reverse(); }); });
    bagK(pl); return true;
  }
  // bağların köşe numarası: sembolün üstündeki uca
  function bagK(pl) { pl.cad.baglar.forEach(function (b) { var h = Cd().hatBul(pl, b.hat), p = h && Cd().hedefNokta(pl, b.hedef); if (!p) return; var s = h.pts.length - 1; if (dist(h.pts[0], p) < 0.006) b.k = 0; else if (dist(h.pts[s], p) < 0.006) b.k = s; else if (b.k > s) b.k = s; }); }

  // Lamba hatları: armatür ucu armatürle, anahtar ucu anahtarla gider
  function lambalar(pl, tasinan) {
    pl.cad.hatlar.forEach(function (h) { if (!h.lamba || !h.linye) return; [0, 1].forEach(function (s) { var i = s ? h.pts.length - 1 : 0, p = h.pts[i], z = tasinan.filter(function (t) { var e = t.e, n = yon(e); if (h.linye.no !== t.q.l) return false; if (dist(p, [e.x, e.y]) < 0.006) return true; if (!n || (Kt().TUR[e.t] || {}).g !== 'anahtar') return false; var dx = p[0] - e.x, dy = p[1] - e.y, v = dx * n[0] + dy * n[1]; return v > -0.01 && v < 0.7 && Math.abs(-dx * n[1] + dy * n[0]) < 0.006; })[0];
      if (!z) return; h.pts[i] = [z.q.x, z.q.y]; if (h.pts.length > 2) { h.pts = [h.pts[0], h.pts[h.pts.length - 1]]; delete h.sap; } if (!pl.cad.baglar.some(function (b) { return b.hat === h.id && b.hedef.id === z.q.id; })) { var c = Cd().veri(pl); c.sayac.b = (c.sayac.b || 0) + 1; while (c.baglar.some(function (b) { return b.id === 'b' + c.sayac.b; })) c.sayac.b++; c.baglar.push({ id: 'b' + c.sayac.b, hat: h.id, k: s ? h.pts.length - 1 : 0, hedef: { tip: 'sembol', id: z.q.id, bp: 'c' } }); } }); });
  }

  // gece 2026-12-31: kendi hattı sembolün hemen önünden (en çok 30 cm) geçiyorsa sembol yandan dolaşan kolla değil, dik ayakla bağlanır (yakın iki anahtarda küçük boş uç kalıyordu)
  // gece 2027-01-01: kol duvarın arkasından geliyorsa da öndeki hatta bağlanır; öndeki hat sembolün hizasına en çok 6 cm kala bitiyorsa ayak o uca köşeyle oturur; dik çıkıp yandaki sembolün ayağına dolanan kısa kol da düzelir
  function duzAyak(pl, q) {
    var n = yon(q), C = Cd(), P = [q.x, q.y], c = pl.cad, on = function (p) { return (p[0] - P[0]) * n[0] + (p[1] - P[1]) * n[1]; }, yn = function (p) { return -(p[0] - P[0]) * n[1] + (p[1] - P[1]) * n[0]; }; if (!n || no(q) == null) return false; var kol = gov(pl, q.l).filter(function (h) { return uc(h).some(function (p) { return dist(p, P) < 0.006; }); }); if (kol.length !== 1) return false;
    var h = kol[0], u = dist(h.pts[0], P) < 0.006 ? 0 : h.pts.length - 1, b = h.pts[u ? u - 1 : 1], arka = on(b) < -0.02, dolas = on(b) > 0.006 && h.pts.length > 2 && C.uzunluk(h.pts) < 2, en = null; if (Math.abs(on(b)) > 0.006 && !arka && !dolas) return false;   // ayak zaten dik
    gov(pl, q.l).forEach(function (g) { if (g === h) return; for (var i = 1; i < g.pts.length; i++) { var s = g.pts[i - 1], e = g.pts[i], v = on(s), t1 = yn(s), t2 = yn(e), a = Math.min(t1, t2), z = Math.max(t1, t2), uz = a > 0 ? a : z < 0 ? -z : 0; if (Math.abs(v - on(e)) > 0.004 || v < 0.02 || v > 0.3 || z - a < 0.004 || uz > 0.06) continue; if (!en || uz < en.uz - 1e-6 || uz < en.uz + 1e-6 && v < en.v) en = { v: v, uz: uz, p: uz > 0.004 ? (Math.abs(t1) < Math.abs(t2) ? s : e).slice() : null }; } });
    if (!en || arka && en.v + en.uz > C.uzunluk(h.pts) || dolas && en.v + en.uz > C.uzunluk(h.pts) + 0.1) return false; var y = JSON.stringify([h.pts, c.baglar, c.dugumler]), k0 = kopuk(pl, q.l), u0 = C.kopukUclar(pl).length, diger = u ? 0 : h.pts.length - 1; c.baglar = c.baglar.filter(function (x) { return !(x.hat === h.id && x.k === diger); }); c.dugumler = (c.dugumler || []).filter(function (d) { return !d.dallar.some(function (x) { return x.hat === h.id; }); });
    h.pts = [[r3(P[0] + n[0] * en.v), r3(P[1] + n[1] * en.v)], P.slice()]; if (en.p) h.pts.unshift(en.p); c.baglar.forEach(function (x) { if (x.hat === h.id) x.k = h.pts.length - 1; }); if (kopuk(pl, q.l) > k0 || C.kopukUclar(pl).length > u0) { y = JSON.parse(y); h.pts = y[0]; c.baglar = y[1]; c.dugumler = y[2]; return false; } return true;
  }

  // Birlikte taşınan hattın ucu, taşınmayan bir şeye (sembol, pano, aynı linyenin öbür kolu) bağlıysa eski yerine dik parçayla bağlı kalır; bağlı sembol duvara oturunca uç onunla gider
  function sabitBag(pl, once, sabit) {
    var C = Cd(), E = { cad: once.cad, semboller: once.semboller, pano: pl.pano }; if (!Object.keys(sabit).length) return;
    once.cad.hatlar.forEach(function (h0) { var h = sabit[h0.id] && C.hatBul(pl, h0.id); if (!h || !h.linye || h.lamba || h.pts.length < 2) return; [0, 1].forEach(function (s) {
      var i = s ? h0.pts.length - 1 : 0, p0 = h0.pts[i], b = C.baglantiBul(E, h0.id, i), hd = b && C.hedefNokta(pl, b.hedef), hedef = hd ? hd.map(r3) : once.cad.hatlar.some(function (x) { return x !== h0 && !sabit[x.id] && !x.lamba && x.linye && x.linye.no === h0.linye.no && C.polyYakin(x.pts, p0).d < 0.006; }) ? p0 : null; if (!hedef) return;
      if (s) h.pts.reverse(); var a = h.pts[0], n = h.pts[1]; if (dist(a, hedef) > 0.004) { var yat = Math.abs(a[1] - n[1]) < 0.006, K = yat ? [hedef[0], a[1]] : [a[0], hedef[1]], Y = [hedef.slice()]; if (dist(K, hedef) > 0.004) Y.push(K); h.pts = Y.concat(h.pts.slice(1)); } if (s) h.pts.reverse(); }); });
    bagK(pl);
  }

  // once: { semboller, cad } taşımadan önceki hâl; pl: semboller yeni yerinde. sabit: { hatId: 1 } birlikte taşınan hatlar (yolları zaten doğru).
  // Dönüş: { say: hattı düzelen, kalan: bağlanamayan }
  function yenile(pl, Mi, once, sabit) {
    if (!once.cad || !once.cad.hatlar || !once.cad.hatlar.length) return { say: 0, kalan: 0 }; sabit = sabit || {}; var X = Ln(), eski = {}, T = [], TL = [], say = 0, kalan = 0; once.semboller.forEach(function (q) { if (q.id) eski[q.id] = q; });
    pl.semboller.forEach(function (q) { var e = q.id && eski[q.id]; if (e && (dist([e.x, e.y], [q.x, q.y]) > 0.002 || (yon(e) || []).join() !== (yon(q) || []).join()) && X.linyelenir(q) && no(q) != null && X.manuelMi({ cad: once.cad }, q.l)) { TL.push({ q: q, e: e }); if (!bag({ cad: once.cad }, q).some(function (b) { return sabit[b.hat]; })) T.push({ q: q, e: e }); } });
    if (!TL.length && !Object.keys(sabit).length) return { say: 0, kalan: 0 };
    // sabit hatlar taşınmış hâliyle, öbürleri taşımadan önceki hâliyle
    var yer = {}; pl.cad.hatlar.forEach(function (h) { if (sabit[h.id]) yer[h.id] = h.pts; }); pl.cad = kop(once.cad); pl.cad.hatlar.forEach(function (h) { if (yer[h.id]) h.pts = yer[h.id]; });
    sabitBag(pl, once, sabit); lambalar(pl, TL);
    var gb = T.filter(function (t) { return bag(pl, t.q).some(function (b) { var h = Cd().hatBul(pl, b.hat); return h && !h.lamba; }); });
    gb.forEach(function (t, sira) {
      var q = t.q, n = q.l, bekle = gb.slice(sira + 1).map(function (z) { var s = [z.q, z.q.x, z.q.y, z.q.r]; z.q.x = z.e.x; z.q.y = z.e.y; z.q.r = z.e.r; return s; }), e0 = egri(pl, n), k0, g0; q.x = [t.e.x, t.e.x = q.x][0]; q.y = [t.e.y, t.e.y = q.y][0]; k0 = kopuk(pl, n); g0 = kotu(pl, Mi, n); q.x = [t.e.x, t.e.x = q.x][0]; q.y = [t.e.y, t.e.y = q.y][0];
      var ADAY = [], dene = function (f, ek) { var y = JSON.stringify([pl.semboller, pl.cad]), ok = false; try { ok = f(); if (ok) bagK(pl); } catch (er) { ok = false; } var z = null; if (ok && egri(pl, n) <= e0 + 0.006 && kopuk(pl, n) <= k0) z = { p: (kotu(pl, Mi, n) - g0) * 3 + boy(pl, n) + ek, s: JSON.stringify(pl.cad), l: pl.semboller.map(function (w) { return [w.l, w.lel]; }) }; if (z) ADAY.push(z); y = JSON.parse(y); pl.cad = y[1]; pl.semboller.forEach(function (w, i) { ['l', 'lel'].forEach(function (a) { if (y[0][i][a] == null) delete w[a]; else w[a] = y[0][i][a]; }); }); return z; };
      dene(function () { return kaydir(pl, q, t.e); }, -1.5); if (Mi) dene(function () { return yeniden(pl, Mi, q, t.e); }, 0); if (!ADAY.length) dene(function () { return koseli(pl, q, t.e); }, 0);
      if (ADAY.length) { ADAY.sort(function (a, b) { return a.p - b.p; }); pl.cad = JSON.parse(ADAY[0].s); pl.semboller.forEach(function (w, i) { ['l', 'lel'].forEach(function (a, j) { var v = ADAY[0].l[i][j]; if (v == null) delete w[a]; else w[a] = v; }); }); say++; } else { koseli(pl, q, t.e); kalan++; }
      bekle.forEach(function (s) { s[0].x = s[1]; s[0].y = s[2]; if (s[3] == null) delete s[0].r; else s[0].r = s[3]; }); });
    gb.forEach(function (t) { duzAyak(pl, t.q); });
    lambalar(pl, []); pl.cad.baglar.forEach(function (b) { var h = Cd().hatBul(pl, b.hat), p = h && h.lamba && Cd().hedefNokta(pl, b.hedef); if (p) h.pts[b.k ? h.pts.length - 1 : 0] = p.map(r3); }); return { say: say, kalan: kalan };
  }

  // ------------------------------------------------------------------ hat taşıma: her parça kendi doğrultusuna dik kayar; bağlı uçlar (sembol, pano, aynı linyenin öbür kolları) kopmaz
  function hatTasi(pl, idler, dx, dy) {
    var C = Cd(), X = Ln(), d = [dx, dy], say = 0, serbest = [];
    idler.forEach(function (id) {
      var h = C.hatBul(pl, id); if (!h) return; if (!h.linye || !h.linye.kitap) { serbest.push(id); return; } if (h.lamba) return;
      var sb = {}; pl.cad.baglar.forEach(function (b) { if (b.hat === id && b.hedef.tip === 'sembol') sb[b.k] = 1; });
      var S = []; for (var i = 1; i < h.pts.length; i++) { var a = h.pts[i - 1], b = h.pts[i], k = Math.abs(a[0] - b[0]) < 0.004 ? 0 : Math.abs(a[1] - b[1]) < 0.004 ? 1 : -1; if (k < 0 || Math.abs(d[k]) < 0.0005) continue; if ((sb[i - 1] || sb[i]) && dist(a, b) < 0.5 && h.pts.length > 2) continue; S.push({ k: k, c: a[k], m: (a[1 - k] + b[1 - k]) / 2 }); }
      S.forEach(function (s) { var h1 = C.hatBul(pl, id), en = -1, ed = 1e9; for (var i = 1; i < h1.pts.length; i++) { var a = h1.pts[i - 1], b = h1.pts[i]; if (Math.abs(a[s.k] - s.c) > 0.004 || Math.abs(b[s.k] - s.c) > 0.004 || Math.abs(a[1 - s.k] - b[1 - s.k]) < 0.004) continue; var u = Math.abs((a[1 - s.k] + b[1 - s.k]) / 2 - s.m); if (u < ed) { ed = u; en = i; } } if (en > 0 && X.parcaTasi(pl, id, en, r3(s.c + d[s.k]), true).ok) say++; }); });
    if (serbest.length) { C.tasi(pl, { hatlar: serbest }, dx, dy); say += serbest.length; } return { ok: say > 0, say: say };
  }
  // ------------------------------------------------------------------ v259: hatlarıyla kopya
  // Seçimden kopyalanacak hatlar: iki ucu da kopyalanan sembole ya da kopyalanan başka hatta değenler. Panoya giden ya da boşta kalan kol alınmaz.
  function kaynak(pl, S, idler) {
    var C = Cd(), H = (idler || []).map(function (id) { return C.hatBul(pl, id); }).filter(function (h) { return h && h.linye && h.linye.kitap; }).map(kop), top = H.length, deg = true, ucOk = function (h, p) { return S.some(function (q) { return no(q) === h.linye.no && dist([q.x, q.y], p) < 0.006; }) || H.some(function (g) { return g !== h && g.linye.no === h.linye.no && C.polyYakin(g.pts, p).d < 0.006; }); };
    while (deg) { deg = false; H = H.filter(function (h) { var ok = uc(h).every(function (p) { return ucOk(h, p); }); if (!ok) deg = true; return ok; }); }
    // sembole hiç değmeyen küme (yalnız birbirine değen hatlar) alınmaz
    var N = {}; S.forEach(function (q) { if (H.some(function (h) { return h.linye.no === no(q) && h.pts.some(function (p) { return dist(p, [q.x, q.y]) < 0.006; }); })) N[no(q)] = 1; }); H = H.filter(function (h) { return N[h.linye.no]; });
    var uy = {}; S.forEach(function (q) { if (q.id && H.some(function (h) { return h.linye.no === no(q) && C.polyYakin(h.pts, [q.x, q.y]).d < 0.006; })) uy[q.id] = 1; }); return { hatlar: H, uy: uy, atlanan: top - H.length, S: kop(S) };
  }
  function delme(Mi, P) { var C = Cd(), t = 0; if (Mi) Kt().duvarlar(Mi).forEach(function (w) { for (var i = 1; i < P.length; i++) if (C.segKesis(P[i - 1], P[i], [w[0], w[1]], [w[2], w[3]])) t++; }); return t; }
  // K: kaynak(); es: eski sembol id → yeni sembol. Köşeler aynı hizada kalır (yatay parçanın y'si, düşey parçanın x'i ortaktır); yeni sembole göre kayar.
  function hatKopya(pl, Mi, K, es, dx, dy) {
    var C = Cd(), c = C.veri(pl), say = 0, not = '', nolar = [], yeni = {}, kir = {}; K.hatlar.forEach(function (h) { if (nolar.indexOf(h.linye.no) < 0) nolar.push(h.linye.no); });
    nolar.forEach(function (n0) {
      var H = K.hatlar.filter(function (h) { return h.linye.no === n0; }), V = [], ek = function (p) { for (var i = 0; i < V.length; i++) if (dist(V[i].p, p) < 0.004) return i; V.push({ p: p.slice() }); return V.length - 1; }, I = H.map(function (h) { return h.pts.map(ek); }), ata = [{}, {}], bul = function (e, i) { while (ata[e][i] != null) i = ata[e][i]; return i; }, bir = function (e, i, j) { i = bul(e, i); j = bul(e, j); if (i !== j) ata[e][i] = j; };
      H.forEach(function (h, hi) { for (var i = 1; i < h.pts.length; i++) { var a = h.pts[i - 1], b = h.pts[i], e = Math.abs(a[0] - b[0]) < 0.004 ? 0 : Math.abs(a[1] - b[1]) < 0.004 ? 1 : -1; if (e < 0) continue; bir(e, I[hi][i - 1], I[hi][i]); V.forEach(function (v, k) { if (C.segYakin(a, b, v.p).d < 0.005) bir(e, k, I[hi][i]); }); } });
      var D = [{}, {}], bozuk = false, eksik = false; K.S.forEach(function (q) { if (no(q) !== n0) return; var i = -1; V.forEach(function (v, k) { if (dist(v.p, [q.x, q.y]) < 0.006) i = k; }); if (i < 0) return; var y = es[q.id]; if (!y) { eksik = true; return; } [y.x - q.x, y.y - q.y].forEach(function (d, e) { var k = bul(e, i); if (D[e][k] != null && Math.abs(D[e][k] - d) > 0.006) bozuk = true; else D[e][k] = d; }); });
      if (eksik || bozuk) { kir[n0] = eksik ? 'yerinde başka sembol olduğu için' : 'duvarlar aynı hizada olmadığı için'; return; }
      var ort = [0, 1].map(function (e) { var L = Object.keys(D[e]).map(function (k) { return D[e][k]; }), d0 = e ? dy : dx; return L.length ? L.sort(function (a, b) { return Math.abs(a - d0) - Math.abs(b - d0); })[0] : d0; });
      var Y = H.map(function (h, hi) { return I[hi].map(function (i) { return [0, 1].map(function (e) { var d = D[e][bul(e, i)]; return r3(V[i].p[e] + (d == null ? ort[e] : d)); }); }); });
      if (Y.some(function (P, i) { return !H[i].lamba && delme(Mi, P) > delme(K.Mi || Mi, H[i].pts); })) { kir[n0] = 'duvardan geçeceği için'; return; }
      var nn = Math.max(c.sonNo || 0, pl.semboller.reduce(function (m, q) { return Math.max(m, no(q) || 0); }, 0), c.hatlar.reduce(function (m, h) { return Math.max(m, h.linye ? h.linye.no : 0); }, 0)) + 1; c.sonNo = nn; yeni[n0] = nn;
      var L = H.map(function (h, i) { var r = C.hatEkle(pl, Y[i]); if (!r.ok) return null; r.hat.linye = Object.assign(kop(h.linye), { no: nn }); delete r.hat.linye.oto; ['lamba', 'sap', 'bel', 'katman'].forEach(function (a) { if (h[a] != null) r.hat[a] = kop(h[a]); }); say++; return r.hat; }).filter(Boolean);
      K.S.forEach(function (q) { var y = es[q.id]; if (!y || no(q) !== n0) return; y.l = nn; y.lel = 1; var o = 0; L.forEach(function (h) { h.pts.forEach(function (p, k) { if ((k === 0 || k === h.pts.length - 1 || !o) && dist(p, [y.x, y.y]) < 0.006 && !C.baglantiBul(pl, h.id, k) && C.baglanti(pl, h.id, k, { tip: 'sembol', id: y.id, bp: 'c' }).ok) o++; }); }); });
      L.forEach(function (h) { [0, h.pts.length - 1].forEach(function (k) { if (C.baglantiBul(pl, h.id, k) || C.dugumBul(pl, h.id, k)) return; var an = L.filter(function (g) { return g !== h && C.polyYakin(g.pts, h.pts[k]).d < 0.005 && !uc(g).some(function (p) { return dist(p, h.pts[k]) < 0.005; }); })[0]; if (an) C.tBagla(pl, an.id, h.id, k, h.pts[k]); }); });
    });
    var ks = Object.keys(kir); if (ks.length) not = ks.length === nolar.length && nolar.length ? 'hatlar ' + kir[ks[0]] + ' gelmedi, "Hat çiz" ile bağlayın' : ks.map(function (n) { return 'L' + n; }).join(', ') + ' hattı ' + kir[ks[0]] + ' gelmedi'; else if (say) not = Object.keys(yeni).map(function (n) { return 'L' + yeni[n]; }).join(', ') + ' oldu, panoya hattı siz çizin';
    return { say: say, not: not, yeni: yeni };
  }
  // ------------------------------------------------------------------ v259: duvar sembolünün köşeden / kapı kenarından ölçüsü
  // Aynı doğrultuda uç uca gelen duvar çizgileri tek duvar sayılır. Dönüş: { d, e: köşe, u: köşeden sembole yön, L: duvar boyu } | null
  function duvarOlcu(Mi, q) {
    var n = yon(q); if (!Mi || !n) return null; var t = [-n[1], n[0]], A = [], od = function (p) { return p[0] * t[0] + p[1] * t[1]; }, s0 = od([q.x, q.y]); Kt().duvarlar(Mi).forEach(function (w) { if (Math.abs((w[2] - w[0]) * n[0] + (w[3] - w[1]) * n[1]) > 0.02 * w[4] || Math.abs((w[0] - q.x) * n[0] + (w[1] - q.y) * n[1]) > 0.03) return; var a = od([w[0], w[1]]), b = od([w[2], w[3]]); A.push([Math.min(a, b), Math.max(a, b)]); });
    var lo = null, hi = null; A.forEach(function (a) { if (a[0] <= s0 + 0.02 && a[1] >= s0 - 0.02) { lo = lo == null ? a[0] : Math.min(lo, a[0]); hi = hi == null ? a[1] : Math.max(hi, a[1]); } }); if (lo == null) return null;
    for (var dg = true; dg;) { dg = false; A.forEach(function (a) { if (a[0] < lo - 1e-6 && a[1] >= lo - 0.012) { lo = a[0]; dg = true; } if (a[1] > hi + 1e-6 && a[0] <= hi + 0.012) { hi = a[1]; dg = true; } }); }
    // köşede bu duvara dik gelen iç duvar da köşe sayılır
    Kt().duvarlar(Mi).forEach(function (w) { if (Math.abs((w[2] - w[0]) * t[0] + (w[3] - w[1]) * t[1]) > 0.02 * w[4]) return; var s = od([w[0], w[1]]), v1 = (w[0] - q.x) * n[0] + (w[1] - q.y) * n[1], v2 = (w[2] - q.x) * n[0] + (w[3] - q.y) * n[1]; if (Math.min(v1, v2) > 0.05 || Math.max(v1, v2) < 0.15) return; if (s <= s0 && s > lo) lo = s; if (s >= s0 && s < hi) hi = s; });
    var sol = s0 - lo <= hi - s0, d = sol ? s0 - lo : hi - s0, k = sol ? lo : hi; return { d: r3(Math.max(0, d)), e: [q.x + t[0] * (k - s0), q.y + t[1] * (k - s0)], u: sol ? t : [-t[0], -t[1]], L: hi - lo };
  }
  var api = { kaynak: kaynak, hatKopya: hatKopya, duvarOlcu: duvarOlcu, kondur: kondur, yenile: yenile, hatTasi: hatTasi, egri: egri };
  if (nd) module.exports = api; else root.TuelsanTasi = api;
})(typeof window !== 'undefined' ? window : this);
